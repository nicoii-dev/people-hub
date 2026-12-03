"use client";

import * as React from "react";
import { Controller, useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormDialog } from "@/components/shared/form-dialog";
import { FormField } from "@/components/shared/form-field";
import { NO_SELECTION } from "@/config/constants";
import { useCreateSalaryIncrease } from "@/hooks/use-salary-increases";
import { formatCurrency } from "@/lib/utils";
import type { Employee } from "@/types/employee";
import {
  salaryIncreaseFormSchema,
  salaryIncreaseFormToInput,
  type SalaryIncreaseFormValues,
} from "../schemas";

interface SalaryIncreaseFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: Employee[];
  defaultEmployeeId?: string;
}

export function SalaryIncreaseFormDialog({
  open,
  onOpenChange,
  employees,
  defaultEmployeeId,
}: SalaryIncreaseFormDialogProps) {
  const mutation = useCreateSalaryIncrease();
  const form = useForm<SalaryIncreaseFormValues>({
    resolver: zodResolver(salaryIncreaseFormSchema) as Resolver<SalaryIncreaseFormValues>,
    defaultValues: {
      employeeId: defaultEmployeeId ?? "",
      proposedBasicSalary: 0,
      proposedAllowance: "",
      effectiveDate: "",
      reason: "",
    },
  });
  const { control, register, handleSubmit, reset, setValue, formState } = form;
  const employeeId = useWatch({ control, name: "employeeId" });
  const selectedEmployee = employees.find((e) => e.id === employeeId);
  const availableEmployees = employees.filter((e) => e.employmentStatus !== "archived");

  React.useEffect(() => {
    reset({
      employeeId: defaultEmployeeId ?? "",
      proposedBasicSalary: 0,
      proposedAllowance: "",
      effectiveDate: "",
      reason: "",
    });
  }, [defaultEmployeeId, open, reset]);

  React.useEffect(() => {
    if (!selectedEmployee) return;
    if (selectedEmployee.basicSalary !== null) {
      setValue("proposedBasicSalary", selectedEmployee.basicSalary);
    }
    setValue("proposedAllowance", selectedEmployee.allowance !== null ? selectedEmployee.allowance : "");
  }, [selectedEmployee, setValue]);

  async function onSubmit(values: SalaryIncreaseFormValues) {
    try {
      const parsed = salaryIncreaseFormSchema.parse(values);
      await mutation.mutateAsync(salaryIncreaseFormToInput(parsed));
      toast.success("Salary increase request submitted");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The request could not be submitted.");
    }
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Request salary increase"
      description="Submit a salary increase request. It takes effect on the selected date after all required approvals."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormField label="Employee" error={formState.errors.employeeId?.message}>
          <Controller
            control={control}
            name="employeeId"
            render={({ field }) => (
              <Select value={field.value || NO_SELECTION} onValueChange={field.onChange}>
                <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_SELECTION} disabled>Select employee</SelectItem>
                  {availableEmployees.map((employee) => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.firstName} {employee.lastName} · {employee.employeeNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        {selectedEmployee ? (
          <div className="rounded-lg border bg-muted/40 p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Current basic salary</span>
              <span className="font-medium">
                {selectedEmployee.basicSalary !== null ? formatCurrency(selectedEmployee.basicSalary) : "—"}
              </span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-muted-foreground">Current allowance</span>
              <span className="font-medium">
                {selectedEmployee.allowance !== null ? formatCurrency(selectedEmployee.allowance) : "—"}
              </span>
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Proposed basic salary" htmlFor="proposedBasicSalary" error={formState.errors.proposedBasicSalary?.message as string | undefined}>
            <Input id="proposedBasicSalary" type="number" min="0" step="0.01" {...register("proposedBasicSalary")} />
          </FormField>
          <FormField label="Proposed allowance (optional)" htmlFor="proposedAllowance" error={formState.errors.proposedAllowance?.message as string | undefined}>
            <Input id="proposedAllowance" type="number" min="0" step="0.01" {...register("proposedAllowance")} />
          </FormField>
        </div>

        <FormField label="Effective date" htmlFor="effectiveDate" error={formState.errors.effectiveDate?.message}>
          <Input id="effectiveDate" type="date" {...register("effectiveDate")} />
        </FormField>

        <FormField label="Reason (optional)" htmlFor="reason" error={formState.errors.reason?.message}>
          <Textarea id="reason" {...register("reason")} />
        </FormField>

        <div className="flex justify-end gap-2 border-t pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Submitting…" : "Submit request"}
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
