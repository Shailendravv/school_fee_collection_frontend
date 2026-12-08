"use client";

import { useState } from "react";

import { Checkout } from "@/components/collect/checkout";
import { ReceiptView } from "@/components/collect/receipt-view";
import { StudentSearch } from "@/components/collect/student-search";
import { RoleGate } from "@/components/staff/role-gate";
import { Button } from "@/components/ui/button";
import { STAFF_ROLES } from "@/lib/navigation";

interface CollectScreenProps {
  /** Set when arriving from a student's page. */
  studentId?: number;
}

export function CollectScreen({ studentId }: CollectScreenProps) {
  return <RoleGate roles={STAFF_ROLES}>{() => <Counter initial={studentId} />}</RoleGate>;
}

type Step = { at: "search" } | { at: "pay"; studentId: number } | { at: "done"; receiptNo: string };

function Counter({ initial }: { initial?: number }) {
  const [step, setStep] = useState<Step>(
    initial ? { at: "pay", studentId: initial } : { at: "search" },
  );
  const restart = () => setStep({ at: "search" });

  if (step.at === "done") {
    return (
      <ReceiptView receiptNo={step.receiptNo} focusPrint>
        <Button variant="outline" onClick={restart}>
          New collection
        </Button>
      </ReceiptView>
    );
  }
  if (step.at === "pay") {
    return (
      // Keyed so another student can never inherit this one's choices or key.
      <Checkout
        key={step.studentId}
        studentId={step.studentId}
        onLeave={restart}
        onPosted={(receiptNo) => setStep({ at: "done", receiptNo })}
      />
    );
  }
  return <StudentSearch onPick={(id) => setStep({ at: "pay", studentId: id })} />;
}
