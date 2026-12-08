import { InvoiceStatus } from "@/components/invoices/invoice-status";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Invoice } from "@/lib/api/invoices";
import { formatDate, formatMoney, formatMonth } from "@/lib/format";

interface InvoicesTableProps {
  invoices: Invoice[];
  onView: (invoice: Invoice) => void;
  /** Left out on a student's own page. */
  withStudent?: boolean;
}

export function InvoicesTable({ invoices, onView, withStudent = false }: InvoicesTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">{withStudent ? "Student" : "Month"}</TableHead>
          {withStudent ? (
            <TableHead scope="col" className="max-md:hidden">
              Month
            </TableHead>
          ) : null}
          <TableHead scope="col" className="max-md:hidden">
            Due date
          </TableHead>
          <TableHead scope="col" className="text-right">
            Total
          </TableHead>
          <TableHead scope="col" className="max-md:hidden">
            Status
          </TableHead>
          <TableHead scope="col">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.id}>
            <TableCell className="whitespace-normal">
              {withStudent ? (
                <>
                  <p className="font-medium">{invoice.student_name}</p>
                  <p className="font-mono text-sm text-muted-foreground">{invoice.admission_no}</p>
                  <p className="text-sm text-muted-foreground md:hidden">
                    {formatMonth(invoice.period_key)}
                  </p>
                </>
              ) : (
                <p className="font-medium">{formatMonth(invoice.period_key)}</p>
              )}
              <div className="mt-1 md:hidden">
                <InvoiceStatus status={invoice.status} />
              </div>
            </TableCell>
            {withStudent ? (
              <TableCell className="max-md:hidden">{formatMonth(invoice.period_key)}</TableCell>
            ) : null}
            <TableCell className="max-md:hidden">{formatDate(invoice.due_date)}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatMoney(invoice.total_amount)}
            </TableCell>
            <TableCell className="max-md:hidden">
              <InvoiceStatus status={invoice.status} />
            </TableCell>
            <TableCell className="text-right">
              <Button
                variant="ghost"
                aria-label={
                  withStudent
                    ? `View invoice for ${invoice.student_name}`
                    : `View invoice for ${formatMonth(invoice.period_key)}`
                }
                onClick={() => onView(invoice)}
              >
                View
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
