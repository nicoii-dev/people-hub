import { env } from "@/config/env";
import {
  approverRoleForUserRole,
  SALARY_INCREASE_APPROVER_ROLES,
} from "@/features/salary-increases/salary-increase-access";
import { paginate } from "@/lib/pagination";
import { success } from "@/lib/result";
import { store } from "@/store";
import type { Paginated, ServiceResult } from "@/types/api";
import type {
  SalaryIncreaseApproval,
  SalaryIncreaseApprovalStatus,
  SalaryIncreaseCreateInput,
  SalaryIncreaseQueryParams,
  SalaryIncreaseRequest,
} from "@/types/salary-increase";
import {
  fromSalaryIncreaseCreate,
  mapPage,
  toSalaryIncrease,
  toSalaryIncreaseQuery,
  type BackendRecord,
} from "./api/adapters";
import { apiClient } from "./api/client";
import { API_ENDPOINTS } from "./api/endpoints";
import {
  MOCK_COLLECTIONS,
  mockDelay,
  readCollection,
  writeCollection,
} from "./mock/persistence";

export interface SalaryIncreaseService {
  list(params?: SalaryIncreaseQueryParams): ServiceResult<Paginated<SalaryIncreaseRequest>>;
  getById(id: string): ServiceResult<SalaryIncreaseRequest>;
  create(input: SalaryIncreaseCreateInput): ServiceResult<SalaryIncreaseRequest>;
  approve(id: string, comments?: string): ServiceResult<SalaryIncreaseRequest>;
  reject(id: string, comments?: string): ServiceResult<SalaryIncreaseRequest>;
}

function salaryIncreaseCollection() {
  return readCollection<SalaryIncreaseRequest>(MOCK_COLLECTIONS.salaryIncreases, []);
}

function currentMockUser() {
  return store.getState().auth.user;
}

function mockUserRef(user: NonNullable<ReturnType<typeof currentMockUser>>) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
  };
}

function makeMockApprovals(now: Date): SalaryIncreaseApproval[] {
  const user = currentMockUser();
  const autoApprovedRole = approverRoleForUserRole(user?.role);

  return SALARY_INCREASE_APPROVER_ROLES.map((approverRole, index) => {
    const autoApproved = approverRole === autoApprovedRole;
    return {
      id: `sia-${now.getTime()}-${index + 1}`,
      approverRole,
      status: (autoApproved ? "APPROVED" : "PENDING") as SalaryIncreaseApprovalStatus,
      actedBy: autoApproved && user ? mockUserRef(user) : null,
      actedAt: autoApproved ? now.toISOString() : null,
      comments: autoApproved ? "Auto-approved: requester role" : null,
    };
  });
}

async function applyMockDecision(
  id: string,
  decision: "APPROVED" | "REJECTED",
  comments?: string,
): ServiceResult<SalaryIncreaseRequest> {
  const user = currentMockUser();
  const approverRole = approverRoleForUserRole(user?.role);
  if (!user || !approverRole) {
    throw new Error("You are not an approver for this salary increase request.");
  }

  const items = salaryIncreaseCollection();
  const index = items.findIndex((item) => item.id === id);
  if (index < 0) throw new Error("Salary increase request not found.");
  const current = items[index]!;
  if (current.status !== "pending") {
    throw new Error("Only pending salary increase requests can be decided.");
  }

  const target = current.approvals.find(
    (approval) =>
      approval.approverRole === approverRole && approval.status === "PENDING",
  );
  if (!target) {
    throw new Error(
      `Your ${approverRole} approval slot is already decided or not pending.`,
    );
  }

  const now = new Date();
  const actedAt = now.toISOString();
  const approvals = current.approvals.map((approval) =>
    approval.id === target.id
      ? {
          ...approval,
          status: decision,
          actedBy: mockUserRef(user),
          actedAt,
          comments: comments?.trim() || null,
        }
      : approval,
  );
  const allApproved =
    decision === "APPROVED" &&
    approvals.every((approval) => approval.status === "APPROVED");
  const updated: SalaryIncreaseRequest = {
    ...current,
    approvals,
    status:
      decision === "REJECTED"
        ? "rejected"
        : allApproved
          ? "approved"
          : current.status,
    rejectedAt: decision === "REJECTED" ? actedAt : current.rejectedAt,
    rejectedBy: decision === "REJECTED" ? mockUserRef(user) : current.rejectedBy,
    appliedAt:
      allApproved && current.effectiveDate <= actedAt.slice(0, 10)
        ? actedAt
        : current.appliedAt,
    updatedAt: actedAt,
  };

  items[index] = updated;
  writeCollection(MOCK_COLLECTIONS.salaryIncreases, items);
  return success(
    updated,
    decision === "APPROVED"
      ? "Salary increase request approved"
      : "Salary increase request rejected",
  );
}

const mockSalaryIncreaseService: SalaryIncreaseService = {
  async list(params = {}) {
    await mockDelay();
    let items = [...salaryIncreaseCollection()];
    if (params.employeeId) items = items.filter((i) => i.employee.id === params.employeeId);
    if (params.status) items = items.filter((i) => i.status === params.status);
    const search = params.search?.trim().toLowerCase();
    if (search) {
      items = items.filter((i) =>
        `${i.employee.firstName} ${i.employee.lastName} ${i.employee.employeeNumber} ${i.reason ?? ""}`
          .toLowerCase()
          .includes(search),
      );
    }
    return paginate(items, params, "Salary increase requests retrieved successfully");
  },

  async getById(id) {
    await mockDelay();
    const item = salaryIncreaseCollection().find((i) => i.id === id);
    if (!item) throw new Error("Salary increase request not found.");
    return success(item, "Salary increase request retrieved successfully");
  },

  async create(input) {
    await mockDelay();
    const items = salaryIncreaseCollection();
    const now = new Date();
    const approvals = makeMockApprovals(now);
    const request: SalaryIncreaseRequest = {
      id: `si-${now.getTime()}`,
      companyId: "mock-company",
      employee: {
        id: input.employeeId,
        employeeNumber: "",
        firstName: "Employee",
        lastName: input.employeeId.slice(0, 6),
      },
      requestedBy: currentMockUser()
        ? mockUserRef(currentMockUser()!)
        : {
            id: "mock-user",
            firstName: "Mock",
            lastName: "User",
            email: "mock@peoplehub.com",
          },
      currentBasicSalary: null,
      proposedBasicSalary: input.proposedBasicSalary,
      currentAllowance: null,
      proposedAllowance: input.proposedAllowance ?? null,
      effectiveDate: input.effectiveDate,
      reason: input.reason ?? null,
      status: approvals.every((a) => a.status === "APPROVED") ? "approved" : "pending",
      appliedAt: null,
      rejectedAt: null,
      rejectedBy: null,
      approvals,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    writeCollection(MOCK_COLLECTIONS.salaryIncreases, [request, ...items]);
    return success(request, "Salary increase request submitted successfully");
  },

  async approve(id, comments) {
    await mockDelay();
    return applyMockDecision(id, "APPROVED", comments);
  },

  async reject(id, comments) {
    await mockDelay();
    return applyMockDecision(id, "REJECTED", comments);
  },
};

const apiSalaryIncreaseService: SalaryIncreaseService = {
  async list(params = {}) {
    return apiClient
      .get<Paginated<BackendRecord>>(API_ENDPOINTS.salaryIncreases(), toSalaryIncreaseQuery(params))
      .then((response) => mapPage(response, toSalaryIncrease));
  },

  async getById(id) {
    return apiClient
      .get<unknown>(API_ENDPOINTS.salaryIncrease(id))
      .then((response) => ({ ...response, data: toSalaryIncrease(response.data) }));
  },

  async create(input) {
    return apiClient
      .post<unknown>(API_ENDPOINTS.salaryIncreases(), fromSalaryIncreaseCreate(input))
      .then((response) => ({ ...response, data: toSalaryIncrease(response.data) }));
  },

  async approve(id, comments) {
    return apiClient
      .post<unknown>(API_ENDPOINTS.salaryIncreaseApprove(id), {
        ...(comments?.trim() ? { comments: comments.trim() } : {}),
      })
      .then((response) => ({ ...response, data: toSalaryIncrease(response.data) }));
  },

  async reject(id, comments) {
    return apiClient
      .post<unknown>(API_ENDPOINTS.salaryIncreaseReject(id), {
        ...(comments?.trim() ? { comments: comments.trim() } : {}),
      })
      .then((response) => ({ ...response, data: toSalaryIncrease(response.data) }));
  },
};

export const salaryIncreaseService: SalaryIncreaseService = env.useMockData
  ? mockSalaryIncreaseService
  : apiSalaryIncreaseService;
