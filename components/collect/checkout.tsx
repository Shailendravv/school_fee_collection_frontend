"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ConfirmPayment } from "@/components/collect/confirm-payment";
import { DuesChecklist } from "@/components/collect/dues-checklist";
import { PaymentFields } from "@/components/collect/payment-fields";
import { PaymentProblem } from "@/components/collect/payment-problem";
import { StudentStrip } from "@/components/collect/student-strip";
import { useCheckout } from "@/components/collect/use-checkout";
import { QueryView } from "@/components/query-view";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { NewCollection } from "@/lib/api/collections";
import { getDues, getStudent, type Dues, type Student } from "@/lib/api/students";
import {
  amountError,
  detailErrors,
  pickedLines,
  previewPaise,
  toCollection,
  type DetailErrors,
} from "@/lib/checkout";
import { formatMoney, fromPaise } from "@/lib/format";
import { useShortcut } from "@/lib/use-shortcut";

interface CheckoutProps {
  studentId: number;
  onPosted: (receiptNo: string) => void;
  onLeave: () => void;
}

export function Checkout({ studentId, onPosted, onLeave }: CheckoutProps) {
  const student = useQuery({
    queryKey: ["students", studentId],
    queryFn: () => getStudent(studentId),
  });
  const dues = useQuery({
    queryKey: ["students", studentId, "dues"],
    queryFn: () => getDues(studentId),
  });
  return (
    <QueryView query={student} label="student">
      {(person) => (
        <QueryView query={dues} label="dues">
          {(owed) => <Till student={person} dues={owed} onPosted={onPosted} onLeave={onLeave} />}
        </QueryView>
      )}
    </QueryView>
  );
}

interface TillProps {
  student: Student;
  dues: Dues;
  onPosted: (receiptNo: string) => void;
  onLeave: () => void;
}

function Till({ student, dues, onPosted, onLeave }: TillProps) {
  const checkout = useCheckout(onPosted);
  const { picked, details, frozen, payment, failure } = checkout;
  const [errors, setErrors] = useState<DetailErrors>({});
  const [confirming, setConfirming] = useState<NewCollection | null>(null);
  useShortcut("/", () => {
    if (!frozen) onLeave();
  });

  const chosen = pickedLines(dues.lines, picked);
  const invalid = chosen.some((line) => amountError(line, picked[line.invoice_line_id]));
  const total = fromPaise(previewPaise(dues.lines, picked));
  const stuck = failure === "unknown" || failure === "used";

  const review = (event: React.FormEvent) => {
    event.preventDefault();
    if (frozen || chosen.length === 0 || invalid) return;
    const found = detailErrors(details);
    setErrors(found);
    if (Object.keys(found).length === 0) {
      setConfirming(toCollection(student.id, dues.lines, picked, details));
    }
  };

  return (
    <>
      <StudentStrip student={student} onChange={frozen ? undefined : onLeave} />
      {dues.lines.length === 0 && !stuck ? (
        <Card>
          <CardContent>
            <p className="text-muted-foreground">Nothing is owed.</p>
          </CardContent>
        </Card>
      ) : (
        // A column below 1280px, so the total can stick to the bottom of the whole form.
        <form
          noValidate
          onSubmit={review}
          className="flex flex-col gap-4 xl:grid xl:grid-cols-12 xl:items-start"
        >
          <div className="xl:col-span-7">
            <DuesChecklist
              lines={dues.lines}
              picked={picked}
              disabled={frozen}
              onChange={checkout.setPicked}
            />
          </div>
          <div className="contents xl:sticky xl:top-4 xl:col-span-5 xl:grid xl:gap-4">
            <Card>
              <CardContent>
                <PaymentFields
                  details={details}
                  errors={errors}
                  disabled={frozen}
                  onChange={checkout.setDetails}
                />
              </CardContent>
            </Card>
            <Card className="max-xl:sticky max-xl:bottom-0 max-xl:z-10 max-xl:shadow-md">
              <CardContent className="grid gap-3">
                <PaymentProblem
                  failure={failure}
                  error={payment.error}
                  busy={payment.isPending}
                  onRetry={checkout.retry}
                  onStartOver={checkout.startOver}
                />
                <div className="flex flex-wrap items-center justify-between gap-3 xl:grid">
                  <div>
                    <p className="text-sm text-muted-foreground">Total to take (preview)</p>
                    <output
                      aria-label="Total to take"
                      className="text-3xl font-semibold tabular-nums"
                    >
                      {formatMoney(total)}
                    </output>
                  </div>
                  {stuck ? null : (
                    <Button
                      type="submit"
                      size="lg"
                      className="min-h-11"
                      disabled={payment.isPending || chosen.length === 0 || invalid}
                    >
                      {payment.isPending ? "Posting…" : "Post payment"}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </form>
      )}
      {confirming ? (
        <ConfirmPayment
          payment={confirming}
          student={student}
          total={total}
          onClose={() => setConfirming(null)}
          onConfirm={() => {
            setConfirming(null);
            payment.mutate(confirming);
          }}
        />
      ) : null}
    </>
  );
}
