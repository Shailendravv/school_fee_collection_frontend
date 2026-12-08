"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { useSession } from "@/components/auth/session-provider";
import { FormError } from "@/components/form-error";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ApiError } from "@/lib/api/client";
import { createUser, updateUser, type StaffChanges, type StaffUser } from "@/lib/api/users";
import { ROLE_LABELS, STAFF_ROLES } from "@/lib/navigation";
import { staffSchema, type StaffValues } from "@/lib/schemas/users";

interface UserFormProps {
  /** Absent when adding someone new. */
  user?: StaffUser;
  isSelf: boolean;
  onCreated: (user: StaffUser, password: string) => void;
  onDone: () => void;
}

function changedFields(user: StaffUser, values: StaffValues): StaffChanges {
  const changes: StaffChanges = {};
  if (values.full_name !== user.full_name) changes.full_name = values.full_name;
  if (values.email !== user.email) changes.email = values.email;
  if (values.role !== user.role) changes.role = values.role;
  return changes;
}

export function UserForm({ user, isSelf, onCreated, onDone }: UserFormProps) {
  const queryClient = useQueryClient();
  const { profileChanged } = useSession();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<StaffValues>({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      full_name: user?.full_name ?? "",
      email: user?.email ?? "",
      role: user && user.role !== "parent" ? user.role : "cashier",
    },
  });

  const save = useMutation({
    // The answer can carry a password: keep it out of the cache.
    gcTime: 0,
    mutationFn: async (values: StaffValues) => {
      if (!user) return createUser(values);
      const changes = changedFields(user, values);
      return Object.keys(changes).length ? updateUser(user.id, changes) : null;
    },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      if (!result) return onDone();
      if (result.temporary_password) {
        return onCreated(result.user, result.temporary_password);
      }
      if (isSelf) profileChanged(result.user);
      toast.success("Changes saved");
      onDone();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === "EMAIL_TAKEN") {
        setError("email", { message: error.message }, { shouldFocus: true });
      }
    },
  });

  const failure =
    save.error && !(save.error instanceof ApiError && save.error.code === "EMAIL_TAKEN")
      ? save.error.message
      : undefined;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{user ? `Edit ${user.full_name}` : "Add user"}</DialogTitle>
        <DialogDescription>
          {user
            ? "Changing the role signs this person out."
            : "They get a temporary password to change at first sign-in."}
        </DialogDescription>
      </DialogHeader>
      <form
        method="post"
        noValidate
        className="grid gap-4"
        onSubmit={handleSubmit((values) => save.mutate(values))}
      >
        <FormError message={failure} />
        <FormField
          id="full_name"
          label="Full name"
          autoComplete="off"
          error={errors.full_name?.message}
          {...register("full_name")}
        />
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="off"
          error={errors.email?.message}
          {...register("email")}
        />
        <div className="grid gap-2">
          <Label htmlFor="role">Role</Label>
          <NativeSelect
            id="role"
            className="w-full"
            disabled={isSelf}
            aria-describedby={isSelf ? "role-hint" : undefined}
            {...register("role")}
          >
            {STAFF_ROLES.map((role) => (
              <NativeSelectOption key={role} value={role}>
                {ROLE_LABELS[role]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {isSelf ? (
            <p id="role-hint" className="text-sm text-muted-foreground">
              Another admin has to change your role.
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? "Saving…" : user ? "Save changes" : "Create user"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
