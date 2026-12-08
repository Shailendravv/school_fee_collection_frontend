"use client";

import { useRef } from "react";

import { Modal } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import type { NewCollection } from "@/lib/api/collections";
import type { Student } from "@/lib/api/students";
import { formatDate, formatMoney } from "@/lib/format";
import { MODE_LABELS } from "@/lib/labels";

interface ConfirmPaymentProps {
  payment: NewCollection;
  student: Student;
  /** The screen's preview of the total, as a money string. */
  total: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmPayment({
  payment,
  student,
  total,
  onConfirm,
  onClose,
}: ConfirmPaymentProps) {
  const take = useRef<HTMLButtonElement>(null);
  const count = payment.lines.length;
  const facts = [
    ["Student", `${student.name} (${student.admission_no})`],
    ["Fees", count === 1 ? "1 item" : `${count} items`],
    ["Mode", MODE_LABELS[payment.payment_mode]],
    ...(payment.reference ? [["Reference", payment.reference]] : []),
    ...(payment.cheque
      ? [
          [
            "Number, bank, date",
            `${payment.cheque.number}, ${payment.cheque.bank}, ${formatDate(payment.cheque.date)}`,
          ],
        ]
      : []),
  ];
  return (
    <Modal
      title="Take this payment?"
      description="A payment can't be reversed yet. Check it before taking it."
      initialFocus={take}
      onClose={onClose}
    >
      <p className="text-2xl font-semibold tabular-nums">{formatMoney(total)}</p>
      <dl className="grid gap-2">
        {facts.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="text-right break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">Go back</Button>
        </DialogClose>
        <Button ref={take} onClick={onConfirm}>
          {`Take ${formatMoney(total)}`}
        </Button>
      </DialogFooter>
    </Modal>
  );
}
