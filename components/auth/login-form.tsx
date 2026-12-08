"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useSession } from "@/components/auth/session-provider";
import { FormError } from "@/components/form-error";
import { FormField } from "@/components/form-field";
import { SlowNotice } from "@/components/slow-notice";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { safeNext } from "@/lib/navigation";
import { loginSchema, type LoginValues } from "@/lib/schemas/auth";

export function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { state, signIn } = useSession();
  const [failure, setFailure] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  // Covers both a fresh sign-in and arriving here while already signed in.
  useEffect(() => {
    if (state.status !== "signed-in") return;
    router.replace(state.user.must_change_password ? "/change-password" : safeNext(next));
  }, [state, next, router]);

  const onSubmit = handleSubmit(async (values) => {
    setFailure(undefined);
    try {
      await signIn(values);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      setFailure(error.message);
    }
  });

  return (
    // method="post" keeps the password out of the address bar if scripts have not loaded yet.
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-4">
      <FormError message={failure} />
      <FormField
        id="email"
        label="Email"
        type="email"
        autoComplete="username"
        autoFocus
        error={errors.email?.message}
        {...register("email")}
      />
      <FormField
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <Button type="submit" size="xl" disabled={isSubmitting}>
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
      {isSubmitting ? <SlowNotice /> : null}
      <p className="text-sm text-muted-foreground">
        Forgot your password? Ask an admin to reset it.
      </p>
    </form>
  );
}
