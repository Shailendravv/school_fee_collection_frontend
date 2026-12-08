import type { components } from "@/lib/api/schema";

export type Category = components["schemas"]["FeeStructureCreate"]["category"];
export type Frequency = components["schemas"]["Frequency"];

export const CATEGORY_LABELS: Record<Category, string> = {
  general: "General",
  scholarship: "Scholarship",
  sibling: "Sibling",
  staff_ward: "Staff ward",
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[];

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  annual: "Annual",
  term: "Term",
  one_time: "One-time",
};

/** The API sends categories as plain text on reads. */
export const categoryLabel = (value: string): string => CATEGORY_LABELS[value as Category] ?? value;

export const MODE_LABELS: Record<components["schemas"]["PaymentMode"], string> = {
  cash: "Cash",
  upi: "UPI",
  cheque: "Cheque",
  dd: "DD",
  card: "Card",
  online: "Online",
};
