import type { Role } from "@/config/permissions";
import { mockUsers } from "@/features/auth/mock-auth.service";
import { store } from "@/store";
import { setUser } from "@/store/slices/auth";
import { resetMockData } from "../mock/persistence";
import { salaryIncreaseService } from "../salary-increase.service";

const createInput = {
  employeeId: "EMP-1",
  proposedBasicSalary: 30_000,
  effectiveDate: "2026-12-31",
};

function setRole(role: Role) {
  store.dispatch(setUser(mockUsers[role]));
}

describe("salary increase service (mock mode)", () => {
  beforeEach(() => {
    resetMockData();
  });

  it.each([
    ["admin", "ADMIN"],
    ["hr_head", "HR_HEAD"],
    ["finance_head", "FINANCE_HEAD"],
  ] as const)("auto-approves only the %s slot on request", async (role, slot) => {
    setRole(role);

    const response = await salaryIncreaseService.create(createInput);
    const approvals = response.data.approvals;

    expect(approvals.find((a) => a.approverRole === slot)?.status).toBe("APPROVED");
    expect(
      approvals.filter((a) => a.approverRole !== slot).every((a) => a.status === "PENDING"),
    ).toBe(true);
    expect(response.data.status).toBe("pending");
  });

  it("approves only the signed-in approver slot until all three are approved", async () => {
    setRole("hr_head");
    const created = await salaryIncreaseService.create(createInput);
    expect(created.data.approvals.find((a) => a.approverRole === "HR_HEAD")?.status).toBe(
      "APPROVED",
    );

    setRole("finance_head");
    const afterFinance = await salaryIncreaseService.approve(created.data.id, "Approved by Finance");
    expect(afterFinance.data.status).toBe("pending");
    expect(afterFinance.data.approvals.find((a) => a.approverRole === "ADMIN")?.status).toBe(
      "PENDING",
    );
    expect(afterFinance.data.approvals.find((a) => a.approverRole === "HR_HEAD")?.status).toBe(
      "APPROVED",
    );
    expect(afterFinance.data.approvals.find((a) => a.approverRole === "FINANCE_HEAD")).toMatchObject({
      status: "APPROVED",
      comments: "Approved by Finance",
      actedBy: { email: mockUsers.finance_head.email },
    });

    setRole("admin");
    const afterAdmin = await salaryIncreaseService.approve(created.data.id);
    expect(afterAdmin.data.status).toBe("approved");
    expect(afterAdmin.data.approvals.every((a) => a.status === "APPROVED")).toBe(true);
  });

  it("rejects only the signed-in approver slot", async () => {
    setRole("finance_head");
    const created = await salaryIncreaseService.create(createInput);

    setRole("admin");
    const rejected = await salaryIncreaseService.reject(created.data.id, "Budget constraint");
    expect(rejected.data.status).toBe("rejected");
    expect(rejected.data.approvals.find((a) => a.approverRole === "ADMIN")?.status).toBe(
      "REJECTED",
    );
    expect(rejected.data.approvals.find((a) => a.approverRole === "HR_HEAD")?.status).toBe("PENDING");
    expect(rejected.data.approvals.find((a) => a.approverRole === "FINANCE_HEAD")?.status).toBe(
      "APPROVED",
    );
  });
});
