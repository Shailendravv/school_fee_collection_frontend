import { z } from "zod";

import { toMoney } from "@/lib/format";

// For quick feedback only. The backend validates again and is the authority.
export const yearSchema = z
  .object({
    label: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}$/, "Write it like 2026-27."),
    starts_on: z.string().min(1, "Choose the first day."),
    ends_on: z.string().min(1, "Choose the last day."),
  })
  .refine((year) => !year.starts_on || !year.ends_on || year.ends_on > year.starts_on, {
    path: ["ends_on"],
    message: "The year must end after it starts.",
  });

export const classSchema = z.object({
  name: z.string().trim().min(1, "Enter the class name.").max(20, "Use at most 20 characters."),
  sort: z
    .string()
    .trim()
    .regex(/^\d{1,4}$/, "Enter a whole number, such as 1."),
});

export const headSchema = z.object({
  name: z.string().trim().min(1, "Enter the fee's name.").max(50, "Use at most 50 characters."),
  // Term fees are left out: they can't be billed until the school's terms are set up.
  frequency: z.enum(["monthly", "quarterly", "annual", "one_time"]),
});

export const amountSchema = z.object({
  amount: z
    .string()
    .refine((value) => toMoney(value) !== null, "Enter an amount, such as 1500 or 1500.50."),
  due_day: z
    .string()
    .trim()
    .refine(
      (value) => /^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 28,
      "Enter a day from 1 to 28.",
    ),
});

export type YearValues = z.infer<typeof yearSchema>;
export type ClassValues = z.infer<typeof classSchema>;
export type HeadValues = z.infer<typeof headSchema>;
export type AmountValues = z.infer<typeof amountSchema>;
