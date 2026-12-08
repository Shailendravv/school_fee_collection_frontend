import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ApiError } from "@/lib/api/client";
import { postCollection, type NewCollection } from "@/lib/api/collections";
import { NO_DETAILS, type Details, type Picked } from "@/lib/checkout";
import { newKey } from "@/lib/new-key";

/**
 * refused: the server said no and nothing was taken, so it can be corrected.
 * unknown: no clear answer; it may have been taken, so only the very same request may be resent.
 * used: this checkout already took a different payment.
 */
export type Failure = "refused" | "unknown" | "used";

function classify(error: Error): Failure {
  if (!(error instanceof ApiError) || error.status === 0 || error.status >= 500) return "unknown";
  return error.code === "IDEMPOTENCY_KEY_REUSED" ? "used" : "refused";
}

/** One checkout for one student: its choices, and the one key it pays under. */
export function useCheckout(onPosted: (receiptNo: string) => void) {
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<Picked>({});
  const [details, setDetails] = useState<Details>(NO_DETAILS);
  const [key, setKey] = useState(newKey);
  const reload = () => {
    void queryClient.invalidateQueries({ queryKey: ["students"] });
    void queryClient.invalidateQueries({ queryKey: ["invoices"] });
  };
  const payment = useMutation({
    mutationFn: (body: NewCollection) => postCollection(body, key),
    // Offline must fail here, not wait quietly and take the money later.
    networkMode: "always",
    onSuccess: (result) => {
      reload();
      onPosted(result.receipt_no);
    },
    onError: (error) => {
      if (classify(error) === "refused") reload();
    },
  });
  const failure = payment.error ? classify(payment.error) : null;

  return {
    picked,
    setPicked,
    details,
    setDetails,
    payment,
    failure,
    /** Nothing may be changed while a payment is, or might be, in progress. */
    frozen: payment.isPending || failure === "unknown" || failure === "used",
    retry: () => {
      if (payment.variables) payment.mutate(payment.variables);
    },
    startOver: () => {
      payment.reset();
      setPicked({});
      setDetails(NO_DETAILS);
      setKey(newKey());
      reload();
    },
  };
}
