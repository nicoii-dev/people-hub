import { Check, MoreHorizontal, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { hasPendingApprovalSlot } from "../salary-increase-access";
import type {
  SalaryIncreaseApproverRole,
  SalaryIncreaseRequest,
} from "@/types/salary-increase";

const ROLE_LABELS: Record<SalaryIncreaseApproverRole, string> = {
  ADMIN: "Admin",
  HR_HEAD: "HR Head",
  FINANCE_HEAD: "Finance Head",
};

function approvalVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  if (status === "APPROVED") return "default";
  if (status === "REJECTED") return "destructive";
  return "secondary";
}

interface SalaryIncreaseRequestsTableProps {
  requests: SalaryIncreaseRequest[];
  canApprove: boolean;
  approverRole?: SalaryIncreaseApproverRole;
  onApprove: (request: SalaryIncreaseRequest) => void;
  onReject: (request: SalaryIncreaseRequest) => void;
}

export function SalaryIncreaseRequestsTable({
  requests,
  canApprove,
  approverRole,
  onApprove,
  onReject,
}: SalaryIncreaseRequestsTableProps) {
  const columns: DataTableColumn<SalaryIncreaseRequest>[] = [
    {
      id: "employee",
      header: "Employee",
      cellClassName: "min-w-44",
      cell: (request) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {request.employee.firstName} {request.employee.lastName}
          </p>
          <p className="truncate text-xs text-muted-foreground">{request.employee.employeeNumber}</p>
        </div>
      ),
    },
    {
      id: "current",
      header: "Current",
      cell: (request) => (
        <div className="text-xs text-muted-foreground">
          <p>Basic: {request.currentBasicSalary !== null ? formatCurrency(request.currentBasicSalary) : "—"}</p>
          <p>Allowance: {request.currentAllowance !== null ? formatCurrency(request.currentAllowance) : "—"}</p>
        </div>
      ),
    },
    {
      id: "proposed",
      header: "Proposed",
      cell: (request) => (
        <div className="text-xs">
          <p>Basic: <span className="font-medium">{formatCurrency(request.proposedBasicSalary)}</span></p>
          <p>Allowance: <span className="font-medium">{request.proposedAllowance !== null ? formatCurrency(request.proposedAllowance) : "—"}</span></p>
        </div>
      ),
    },
    {
      id: "effectiveDate",
      header: "Effective",
      cell: (request) => <span className="text-sm">{formatDate(request.effectiveDate)}</span>,
    },
    {
      id: "approvals",
      header: "Approvals",
      cellClassName: "min-w-56",
      cell: (request) => (
        <div className="flex flex-wrap gap-1">
          {request.approvals.map((approval) => (
            <Badge key={approval.id} variant={approvalVariant(approval.status)} className="text-[10px]">
              {ROLE_LABELS[approval.approverRole]}: {approval.status}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (request) => (
        <div className="space-y-1">
          <StatusBadge status={request.status} />
          {request.appliedAt ? (
            <p className="text-[10px] text-muted-foreground">Applied {formatDate(request.appliedAt)}</p>
          ) : null}
        </div>
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">Actions</span>,
      cell: (request) => {
        const canDecide =
          canApprove &&
          request.status === "pending" &&
          hasPendingApprovalSlot(request.approvals, approverRole);

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" disabled={!canDecide} aria-label={`Actions for ${request.id}`}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Review request</DropdownMenuLabel>
              <DropdownMenuItem disabled={!canDecide} onSelect={() => onApprove(request)}>
                <Check />
                Approve
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!canDecide}
                onSelect={() => onReject(request)}
                className="text-destructive focus:text-destructive"
              >
                <X />
                Reject
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return <DataTable columns={columns} data={requests} getRowId={(request) => request.id} />;
}
