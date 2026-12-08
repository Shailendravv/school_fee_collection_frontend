import { z } from "zod";

// Mirrors the backend's rule so a typo is caught at once. The backend normalises and decides.
const PHONE = /^(?:(?:\+91|91|0)?\d{10}|\+\d{8,14})$/;

export const studentSchema = z.object({
  admission_no: z
    .string()
    .trim()
    .min(1, "Enter the admission number.")
    .max(30, "Use at most 30 characters."),
  name: z.string().trim().min(1, "Enter the student's name.").max(200, "That name is too long."),
  class_id: z.string().min(1, "Choose a class."),
  section: z.string().trim().max(5, "Use at most 5 characters."),
  parent_name: z.string().trim().max(200, "That name is too long."),
  parent_phone: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || PHONE.test(value.replace(/[\s\-()]/g, "")),
      "Enter a valid phone number, such as 98765 43210.",
    ),
  category: z.enum(["general", "scholarship", "sibling", "staff_ward"]),
});

export type StudentValues = z.infer<typeof studentSchema>;
