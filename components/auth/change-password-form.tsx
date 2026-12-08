"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useSession } from "@/components/auth/session-provider";
import { FormError } from "@/components/form-error";
import { FormField } from "@/components/form-field";
import { SessionPending } from "@/components/session-pending";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { HOME } from "@/lib/navigation";
import { changePasswordSchema, type ChangePasswordValues } from "@/lib/schemas/auth";

export function ChangePasswordForm() {
  const router = useRouter();
  const { state, changePassword, retry } = useSession();
  const [failure, setFailure] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current_password: "", new_password: "", repeat_password: "" },
  });

  useEffect(() => {
    if (state.status === "signed-out") router.replace("/login");
  }, [state, router]);

  const onSubmit = handleSubmit(async (values) => {
    setFailure(undefined);
    try {
      await changePassword(values);
      router.replace(HOME);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      setFailure(error.message);
    }
  });

  if (state.status !== "signed-in") {
    return <SessionPending unreachable={state.status === "unreachable"} onRetry={retry} />;
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-4">
      <FormError message={failure} />
      <FormField
        id="current_password"
        label="Current password"
        type="password"
        autoComplete="current-password"
        autoFocus
        error={errors.current_password?.message}
        {...register("current_password")}
      />
      <FormField
        id="new_password"
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 10 characters. A short sentence works well."
        error={errors.new_password?.message}
        {...register("new_password")}
      />
      <FormField
        id="repeat_password"
        label="Repeat new password"
        type="password"
        autoComplete="new-password"
        error={errors.repeat_password?.message}
        {...register("repeat_password")}
      />
      <Button type="submit" size="xl" disabled={isSubmitting}>
        {isSubmitting ? "Changing…" : "Change password"}
      </Button>
    </form>
  );
}
