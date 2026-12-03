"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { salaryIncreaseService } from "@/services/salary-increase.service";
import type {
  SalaryIncreaseCreateInput,
  SalaryIncreaseQueryParams,
} from "@/types/salary-increase";
import { queryKeys } from "./query-keys";

export function useSalaryIncreases(params: SalaryIncreaseQueryParams = {}) {
  return useQuery({
    queryKey: [...queryKeys.salaryIncreases, params],
    queryFn: () => salaryIncreaseService.list(params),
  });
}

export function useSalaryIncrease(id: string | undefined) {
  return useQuery({
    queryKey: id ? queryKeys.salaryIncrease(id) : [...queryKeys.salaryIncreases, "none"],
    queryFn: () => salaryIncreaseService.getById(id!),
    enabled: Boolean(id),
  });
}

function useInvalidateSalaryIncreases() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.salaryIncreases });
    void queryClient.invalidateQueries({ queryKey: queryKeys.employees });
  };
}

export function useCreateSalaryIncrease() {
  const invalidate = useInvalidateSalaryIncreases();
  return useMutation({
    mutationFn: (input: SalaryIncreaseCreateInput) => salaryIncreaseService.create(input),
    onSuccess: invalidate,
  });
}

export function useApproveSalaryIncrease() {
  const invalidate = useInvalidateSalaryIncreases();
  return useMutation({
    mutationFn: ({ id, comments }: { id: string; comments?: string }) =>
      salaryIncreaseService.approve(id, comments),
    onSuccess: invalidate,
  });
}

export function useRejectSalaryIncrease() {
  const invalidate = useInvalidateSalaryIncreases();
  return useMutation({
    mutationFn: ({ id, comments }: { id: string; comments?: string }) =>
      salaryIncreaseService.reject(id, comments),
    onSuccess: invalidate,
  });
}
