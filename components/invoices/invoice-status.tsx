import { Badge } from "@/components/ui/badge";
import type { Invoice } from "@/lib/api/invoices";

export const STATUS = {
  open: { label: "Unpaid", variant: "warning" },
  partial: { label: "Part paid", variant: "warning" },
  paid: { label: "Paid", variant: "success" },
  cancelled: { label: "Cancelled", variant: "neutral" },
} as const;

export function InvoiceStatus({ status }: { status: Invoice["status"] }) {
  return <Badge variant={STATUS[status].variant}>{STATUS[status].label}</Badge>;
}
