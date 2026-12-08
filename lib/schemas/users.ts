import { z } from "zod";

// For quick feedback only. The backend validates again and is the authority.
export const staffSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(1, "Enter the person's name.")
    .max(200, "That name is too long."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter their email address.")
    .max(254, "That email address is too long.")
    .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "Enter a full email address, like name@school.in."),
  role: z.enum(["cashier", "accountant", "admin"]),
});

export type StaffValues = z.infer<typeof staffSchema>;
