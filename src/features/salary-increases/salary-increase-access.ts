import type { Role } from "@/config/permissions";
import type { SalaryIncreaseApproverRole } from "@/types/salary-increase";

export const SALARY_INCREASE_APPROVER_ROLES: SalaryIncreaseApproverRole[] = [
  "ADMIN",
  "HR_HEAD",
  "FINANCE_HEAD",
];

/** Frontend roles map to a single approval slot. `company_admin` is normalized to `admin`. */
export function approverRoleForUserRole(
  role: Role | undefined,
): SalaryIncreaseApproverRole | undefined {
  switch (role) {
    case "admin":
      return "ADMIN";
    case "hr_head":
      return "HR_HEAD";
    case "finance_head":
      return "FINANCE_HEAD";
    default:
      return undefined;
  }
}

export function hasPendingApprovalSlot(
  approvals: Array<{ approverRole: SalaryIncreaseApproverRole; status: string }>,
  approverRole: SalaryIncreaseApproverRole | undefined,
): boolean {
  if (!approverRole) return false;
  return approvals.some(
    (approval) =>
      approval.approverRole === approverRole && approval.status === "PENDING",
  );
}
