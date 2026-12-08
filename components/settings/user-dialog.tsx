"use client";

import type { RefObject } from "react";

import { ConfirmAction } from "@/components/settings/confirm-action";
import { TemporaryPassword } from "@/components/settings/temporary-password";
import { UserForm } from "@/components/settings/user-form";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { StaffUser } from "@/lib/api/users";

export type DialogState =
  | { kind: "create" }
  | { kind: "edit" | "reset" | "deactivate" | "reactivate"; user: StaffUser }
  /** The password is held here only, and is gone when the dialog closes. */
  | { kind: "password"; user: StaffUser; password: string };

interface UserDialogProps {
  state: DialogState | null;
  currentUserId: number;
  returnFocusTo: RefObject<HTMLElement | null>;
  onChange: (state: DialogState | null) => void;
}

export function UserDialog({ state, currentUserId, returnFocusTo, onChange }: UserDialogProps) {
  const close = () => onChange(null);
  const showPassword = (user: StaffUser, password: string) =>
    onChange({ kind: "password", user, password });
  // A stray click or Escape must not throw away a password that cannot be shown again.
  const holdOpen = (event: Event) => {
    if (state?.kind === "password") event.preventDefault();
  };

  return (
    <Dialog open={state !== null} onOpenChange={(open) => (open ? undefined : close())}>
      {state ? (
        <DialogContent
          showCloseButton={state.kind !== "password"}
          onEscapeKeyDown={holdOpen}
          onInteractOutside={holdOpen}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocusTo.current?.focus();
          }}
        >
          {state.kind === "create" || state.kind === "edit" ? (
            <UserForm
              user={state.kind === "edit" ? state.user : undefined}
              isSelf={state.kind === "edit" && state.user.id === currentUserId}
              onCreated={showPassword}
              onDone={close}
            />
          ) : state.kind === "password" ? (
            <TemporaryPassword user={state.user} password={state.password} onDone={close} />
          ) : (
            <ConfirmAction
              action={state.kind}
              user={state.user}
              onPassword={showPassword}
              onDone={close}
            />
          )}
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
