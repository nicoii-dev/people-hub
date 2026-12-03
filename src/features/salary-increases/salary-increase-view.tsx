"use client";

import * as React from "react";
import { Plus, SearchX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { FormDialog } from "@/components/shared/form-dialog";
import { FormField } from "@/components/shared/form-field";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/search-input";
import { useAuth, usePermission } from "@/features/auth/hooks";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useEmployees } from "@/hooks/use-employees";
import {
  useApproveSalaryIncrease,
  useRejectSalaryIncrease,
  useSalaryIncreases,
} from "@/hooks/use-salary-increases";
import type { Employee } from "@/types/employee";
import type { SalaryIncreaseRequest, SalaryIncreaseStatus } from "@/types/salary-increase";
import { approverRoleForUserRole } from "./salary-increase-access";
import { SalaryIncreaseFormDialog } from "./components/salary-increase-form-dialog";
import { SalaryIncreaseRequestsTable } from "./components/salary-increase-requests-table";

const EMPTY_EMPLOYEES: Employee[] = [];
const STATUS_OPTIONS: Array<{ value: SalaryIncreaseStatus | "all"; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

export function SalaryIncreaseView() {
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState<SalaryIncreaseStatus | "all">("all");
  const [formOpen, setFormOpen] = React.useState(false);
  const [decision, setDecision] = React.useState<{
    request: SalaryIncreaseRequest;
    action: "approve" | "reject";
  } | null>(null);
  const [comments, setComments] = React.useState("");

  const debouncedSearch = useDebouncedValue(search, 300);
  const filterKey = `${debouncedSearch}|${status}`;
  const [pageState, setPageState] = React.useState({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;

  const canCreate = usePermission("salary-increases:create");
  const canApprove = usePermission("salary-increases:approve");
  const { user } = useAuth();
  const approverRole = approverRoleForUserRole(user?.role);

  const employeesQuery = useEmployees({ limit: 100 });
  const requestsQuery = useSalaryIncreases({
    page,
    limit: 10,
    search: debouncedSearch || undefined,
    status: status === "all" ? undefined : status,
    sort: "createdAt",
    order: "desc",
  });
  const approveMutation = useApproveSalaryIncrease();
  const rejectMutation = useRejectSalaryIncrease();

  const employees = employeesQuery.data?.data.items ?? EMPTY_EMPLOYEES;
  const requests = requestsQuery.data?.data.items ?? [];
  const meta = requestsQuery.data?.data.meta;
  const hasFilters = Boolean(search || status !== "all");

  async function submitDecision() {
    if (!decision) return;
    try {
      if (decision.action === "approve") {
        await approveMutation.mutateAsync({ id: decision.request.id, comments: comments.trim() || undefined });
        toast.success("Salary increase request approved");
      } else {
        await rejectMutation.mutateAsync({ id: decision.request.id, comments: comments.trim() || undefined });
        toast.success("Salary increase request rejected");
      }
      setDecision(null);
      setComments("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The request could not be updated.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Salary Increases"
        description="Request salary increases and track role-based approvals. Approved increases take effect on their effective date."
        actions={
          canCreate ? (
            <Button onClick={() => setFormOpen(true)}>
              <Plus />
              New request
            </Button>
          ) : undefined
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search employee or reason…"
            className="w-full sm:max-w-sm"
          />
          <Select value={status} onValueChange={(v) => setStatus(v as SalaryIncreaseStatus | "all")}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {requestsQuery.isError ? (
          <div className="p-4">
            <ErrorState
              title="Salary increases unavailable"
              description="Salary increase requests could not be loaded."
              error={requestsQuery.error}
              onRetry={() => void requestsQuery.refetch()}
            />
          </div>
        ) : requestsQuery.isPending ? (
          <div className="p-4">
            <LoadingSkeleton variant="table" count={8} />
          </div>
        ) : requests.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<SearchX className="size-5" />}
              title={hasFilters ? "No matching requests" : "No salary increase requests yet"}
              description={
                hasFilters
                  ? "Try a different filter or clear the active filters."
                  : "Submit a salary increase request to get started."
              }
              action={
                hasFilters ? (
                  <Button variant="outline" onClick={() => { setSearch(""); setStatus("all"); }}>
                    Clear filters
                  </Button>
                ) : canCreate ? (
                  <Button onClick={() => setFormOpen(true)}>
                    <Plus />
                    New request
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <SalaryIncreaseRequestsTable
              requests={requests}
              canApprove={canApprove}
              approverRole={approverRole}
              onApprove={(request) => { setDecision({ request, action: "approve" }); setComments(""); }}
              onReject={(request) => { setDecision({ request, action: "reject" }); setComments(""); }}
            />
            {meta ? <Pagination meta={meta} onPageChange={(p) => setPageState({ key: filterKey, page: p })} /> : null}
          </>
        )}
      </Card>

      <SalaryIncreaseFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        employees={employees}
      />

      <FormDialog
        open={Boolean(decision)}
        onOpenChange={(open) => { if (!open) { setDecision(null); setComments(""); } }}
        title={decision?.action === "approve" ? "Approve salary increase?" : "Reject salary increase?"}
        description={
          decision
            ? `${decision.request.employee.firstName} ${decision.request.employee.lastName}`
            : ""
        }
      >
        <div className="space-y-4">
          <FormField label="Comments (optional)" htmlFor="decisionComments">
            <Textarea id="decisionComments" value={comments} onChange={(e) => setComments(e.target.value)} />
          </FormField>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button variant="outline" onClick={() => { setDecision(null); setComments(""); }}>
              Cancel
            </Button>
            <Button
              variant={decision?.action === "reject" ? "destructive" : "default"}
              disabled={approveMutation.isPending || rejectMutation.isPending}
              onClick={() => void submitDecision()}
            >
              {approveMutation.isPending || rejectMutation.isPending
                ? "Saving…"
                : decision?.action === "approve"
                  ? "Approve"
                  : "Reject"}
            </Button>
          </div>
        </div>
      </FormDialog>
    </div>
  );
}
