"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { QueryView } from "@/components/query-view";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getReceipt, type Receipt } from "@/lib/api/collections";
import { formatDate, formatDateTime, formatMoney, formatMonth } from "@/lib/format";
import { MODE_LABELS } from "@/lib/labels";
import { useShortcut } from "@/lib/use-shortcut";

const CHEQUE_STATUS = {
  pending: "Awaiting clearance",
  cleared: "Cleared",
  bounced: "Bounced",
} as const;

interface ReceiptViewProps {
  receiptNo: string;
  /** For reprints: anything but the copy printed right after paying. */
  duplicate?: boolean;
  focusPrint?: boolean;
  /** Extra buttons beside Print. */
  children?: React.ReactNode;
}

export function ReceiptView({ receiptNo, duplicate, focusPrint, children }: ReceiptViewProps) {
  const receipt = useQuery({
    queryKey: ["receipts", receiptNo],
    queryFn: () => getReceipt(receiptNo),
  });
  const print = useRef<HTMLButtonElement>(null);
  const loaded = Boolean(receipt.data);
  useShortcut("p", () => window.print());
  useEffect(() => {
    if (focusPrint) print.current?.focus();
  }, [focusPrint, loaded]);

  return (
    <div className="grid max-w-2xl gap-4">
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button ref={print} onClick={() => window.print()}>
          Print
        </Button>
        {children}
      </div>
      <Card className="print:border-0 print:shadow-none">
        <CardContent>
          {/* The number is known even if the details fail to load: the money was taken. */}
          {receipt.data ? null : <p className="mb-3 font-mono text-lg">{receiptNo}</p>}
          <QueryView query={receipt} label="receipt">
            {(data) => <Sheet receipt={data} duplicate={duplicate} />}
          </QueryView>
        </CardContent>
      </Card>
    </div>
  );
}

function Sheet({ receipt, duplicate }: { receipt: Receipt; duplicate?: boolean }) {
  const { cheque } = receipt;
  const facts = [
    ["Date", formatDateTime(receipt.issued_at)],
    ["Student", receipt.student_name],
    ["Admission number", receipt.admission_no],
    ["Class", receipt.section ? `${receipt.class}-${receipt.section}` : receipt.class],
    ["Paid by", MODE_LABELS[receipt.payment_mode]],
    ...(receipt.reference ? [["Reference", receipt.reference]] : []),
    ...(cheque
      ? [
          [
            "Number, bank, date",
            [cheque.number, cheque.bank, cheque.date && formatDate(cheque.date)]
              .filter(Boolean)
              .join(", "),
          ],
          ["Status", CHEQUE_STATUS[cheque.status]],
        ]
      : []),
    ["Received by", receipt.collected_by],
  ];

  return (
    <article className="grid gap-4">
      <header>
        <p className="text-lg font-semibold">{receipt.school_name ?? "School name not set"}</p>
        <p className="text-sm text-muted-foreground">Fee receipt</p>
        <h2 className="mt-2 font-mono text-xl font-semibold">{receipt.receipt_no}</h2>
        {duplicate ? <p className="font-semibold">Duplicate copy</p> : null}
      </header>
      <dl className="grid gap-1">
        {facts.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="text-right break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <table className="w-full border-t">
        <caption className="sr-only">Fees paid</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Fee</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {receipt.lines.map((line, index) => (
            <tr key={index} className="border-b">
              <td className="py-2">{`${line.description}, ${formatMonth(line.period_key)}`}</td>
              <td className="py-2 text-right tabular-nums">{formatMoney(line.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="text-lg font-semibold">
            <th scope="row" className="py-2 text-left">
              Total
            </th>
            <td className="py-2 text-right tabular-nums">{formatMoney(receipt.total)}</td>
          </tr>
        </tfoot>
      </table>
    </article>
  );
}
