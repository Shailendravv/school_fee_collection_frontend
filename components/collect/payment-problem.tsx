import Link from "next/link";

import type { Failure } from "@/components/collect/use-checkout";
import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";

interface PaymentProblemProps {
  failure: Failure | null;
  error: Error | null;
  busy: boolean;
  onRetry: () => void;
  onStartOver: () => void;
}

export function PaymentProblem({
  failure,
  error,
  busy,
  onRetry,
  onStartOver,
}: PaymentProblemProps) {
  if (!failure || !error) return null;
  if (failure === "refused") return <FormError message={error.message} />;

  const receipt = error instanceof ApiError ? error.details?.receipt_no : undefined;
  return (
    <div className="grid gap-3">
      <FormError
        message={
          failure === "unknown"
            ? "No clear answer from the server: the payment may or may not have gone through. Try again to find out; it will not be taken twice."
            : error.message
        }
      />
      {typeof receipt === "string" ? (
        <p>
          It is on receipt{" "}
          <Link href={`/receipts/${receipt}`} className="font-mono text-primary underline">
            {receipt}
          </Link>
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {failure === "unknown" ? (
          <Button type="button" autoFocus disabled={busy} onClick={onRetry}>
            Try again
          </Button>
        ) : null}
        <Button type="button" variant="outline" disabled={busy} onClick={onStartOver}>
          Start over
        </Button>
      </div>
      {failure === "unknown" ? (
        <p className="text-sm text-muted-foreground">
          Before starting over, look at the student&apos;s receipts so you don&apos;t take the money
          twice.
        </p>
      ) : null}
    </div>
  );
}
