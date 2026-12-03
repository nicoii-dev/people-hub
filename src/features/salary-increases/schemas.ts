import { z } from "zod";
import type { SalaryIncreaseCreateInput } from "@/types/salary-increase";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const salaryIncreaseFormSchema = z.object({
  employeeId: z.string().min(1, "Select an employee"),
  proposedBasicSalary: z.coerce
    .number()
    .min(0, "Basic salary must be 0 or greater")
    .max(1_000_000_000, "Basic salary is too large"),
  proposedAllowance: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.coerce.number().min(0, "Allowance must be 0 or greater").max(1_000_000_000).optional(),
  ),
  effectiveDate: z.string().regex(DATE_PATTERN, "Select a valid effective date"),
  reason: z.string().trim().max(1000).optional().or(z.literal("")),
});

export type SalaryIncreaseFormValues = z.input<typeof salaryIncreaseFormSchema>;

export function salaryIncreaseFormToInput(values: z.output<typeof salaryIncreaseFormSchema>): SalaryIncreaseCreateInput {
  return {
    employeeId: values.employeeId,
    proposedBasicSalary: values.proposedBasicSalary,
    ...(values.proposedAllowance !== undefined ? { proposedAllowance: values.proposedAllowance } : {}),
    effectiveDate: values.effectiveDate,
    ...(values.reason?.trim() ? { reason: values.reason.trim() } : {}),
  };
}
