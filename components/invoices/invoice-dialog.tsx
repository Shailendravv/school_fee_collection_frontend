"use client";

import { useQuery } from "@tanstack/react-query";

import { Modal } from "@/components/form-dialog";
import { QueryView } from "@/components/query-view";
import { getInvoice, type Invoice } from "@/lib/api/invoices";
import { formatDate, formatMoney, formatMonth } from "@/lib/format";

interface InvoiceDialogProps {
  invoice: Invoice;
  onClose: () => void;
}

export function InvoiceDialog({ invoice, onClose }: InvoiceDialogProps) {
  const detail = useQuery({
    queryKey: ["invoices", invoice.id],
    queryFn: () => getInvoice(invoice.id),
  });
  return (
    <Modal
      title={`Invoice for ${formatMonth(invoice.period_key)}`}
      description={`${invoice.student_name} (${invoice.admission_no}), due ${formatDate(invoice.due_date)}`}
      onClose={onClose}
    >
      <QueryView query={detail} label="invoice">
        {(data) => (
          <dl className="divide-y">
            {data.lines.map((line) => (
              <div key={line.id} className="flex justify-between gap-3 py-2">
                <dt>{line.description}</dt>
                <dd className="tabular-nums">{formatMoney(line.amount)}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-3 py-2 font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatMoney(data.total_amount)}</dd>
            </div>
          </dl>
        )}
      </QueryView>
    </Modal>
  );
}
