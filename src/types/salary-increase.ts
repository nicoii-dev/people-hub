import type { ListParams } from "./api";

export type SalaryIncreaseStatus = "pending" | "approved" | "rejected" | "cancelled";
export type SalaryIncreaseApproverRole = "ADMIN" | "HR_HEAD" | "FINANCE_HEAD";
export type SalaryIncreaseApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface SalaryIncreaseApproval {
  id: string;
  approverRole: SalaryIncreaseApproverRole;
  status: SalaryIncreaseApprovalStatus;
  actedBy: { id: string; firstName: string; lastName: string; email: string } | null;
  actedAt: string | null;
  comments: string | null;
}

export interface SalaryIncreaseRequest {
  id: string;
  companyId: string;
  employee: { id: string; employeeNumber: string; firstName: string; lastName: string };
  requestedBy: { id: string; firstName: string; lastName: string; email: string };
  currentBasicSalary: number | null;
  proposedBasicSalary: number;
  currentAllowance: number | null;
  proposedAllowance: number | null;
  effectiveDate: string;
  reason: string | null;
  status: SalaryIncreaseStatus;
  appliedAt: string | null;
  rejectedAt: string | null;
  rejectedBy: { id: string; firstName: string; lastName: string; email: string } | null;
  approvals: SalaryIncreaseApproval[];
  createdAt: string;
  updatedAt: string;
}

export interface SalaryIncreaseCreateInput {
  employeeId: string;
  proposedBasicSalary: number;
  proposedAllowance?: number | null;
  effectiveDate: string;
  reason?: string;
}

export interface SalaryIncreaseQueryParams extends ListParams {
  employeeId?: string;
  status?: SalaryIncreaseStatus;
}
