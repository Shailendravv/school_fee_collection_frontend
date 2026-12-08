import type { CounterMode, NewCollection } from "@/lib/api/collections";
import type { Dues } from "@/lib/api/students";
import { formatMoney, toMoney, toPaise } from "@/lib/format";

export type DueLine = Dues["lines"][number];
/** What was ticked: invoice line id to the amount typed for it. */
export type Picked = Record<number, string>;

export interface Details {
  mode: CounterMode;
  reference: string;
  number: string;
  bank: string;
  date: string;
}

export type DetailErrors = Partial<Record<Exclude<keyof Details, "mode">, string>>;

export const NO_DETAILS: Details = {
  mode: "cash",
  reference: "",
  number: "",
  bank: "",
  date: "",
};

export const usesReference = (mode: CounterMode) => mode === "upi" || mode === "card";
export const usesCheque = (mode: CounterMode) => mode === "cheque" || mode === "dd";

// Quick feedback only. The backend checks all of this again and is the authority.
export function amountError(line: DueLine, typed: string): string | undefined {
  const amount = toMoney(typed);
  if (amount === null || toPaise(amount) === 0) return "Enter an amount above 0.";
  if (toPaise(amount) > toPaise(line.outstanding)) {
    return `At most ${formatMoney(line.outstanding)}.`;
  }
  return undefined;
}

export function detailErrors(details: Details): DetailErrors {
  const errors: DetailErrors = {};
  if (usesReference(details.mode) && !details.reference.trim()) {
    errors.reference = "Enter the payment reference.";
  }
  if (usesCheque(details.mode)) {
    if (!/^\d{6}$/.test(details.number)) errors.number = "Enter the 6-digit number.";
    if (!details.bank.trim()) errors.bank = "Enter the bank.";
    if (!details.date) errors.date = "Enter the date.";
  }
  return errors;
}

export function pickedLines(lines: DueLine[], picked: Picked): DueLine[] {
  return lines.filter((line) => line.invoice_line_id in picked);
}

/** A preview for the screen. The server adds up the real total. */
export function previewPaise(lines: DueLine[], picked: Picked): number {
  return pickedLines(lines, picked).reduce(
    (sum, line) => sum + toPaise(toMoney(picked[line.invoice_line_id]) ?? "0"),
    0,
  );
}

export function toCollection(
  studentId: number,
  lines: DueLine[],
  picked: Picked,
  details: Details,
): NewCollection {
  const { mode } = details;
  return {
    student_id: studentId,
    payment_mode: mode,
    ...(usesReference(mode) ? { reference: details.reference.trim() } : {}),
    ...(usesCheque(mode)
      ? { cheque: { number: details.number, bank: details.bank.trim(), date: details.date } }
      : {}),
    lines: pickedLines(lines, picked).map((line) => ({
      invoice_line_id: line.invoice_line_id,
      amount: toMoney(picked[line.invoice_line_id]) ?? "",
    })),
  };
}
