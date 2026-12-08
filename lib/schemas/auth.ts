import { z } from "zod";

// For quick feedback only. The backend validates again and is the authority.
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .max(254, "That email address is too long.")
    .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "Enter a full email address, like name@school.in."),
  password: z.string().min(1, "Enter your password.").max(128, "That password is too long."),
});

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Enter your current password."),
    new_password: z
      .string()
      .min(10, "Use at least 10 characters.")
      .max(128, "Use at most 128 characters."),
    repeat_password: z.string().min(1, "Repeat the new password."),
  })
  .refine((values) => values.new_password === values.repeat_password, {
    path: ["repeat_password"],
    message: "The two new passwords do not match.",
    when: () => true,
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
