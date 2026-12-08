"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { updateUser, type StaffUser } from "@/lib/api/users";

const ACTIONS = {
  reset: {
    title: "Reset password for",
    consequence:
      "Their old password stops working and they are signed out. You get a temporary one to give them.",
    button: "Reset password",
    changes: { reset_password: true },
    done: "Password reset",
    destructive: false,
  },
  deactivate: {
    title: "Deactivate",
    consequence: "They are signed out and cannot sign in. Their past entries stay in the records.",
    button: "Deactivate account",
    changes: { is_active: false },
    done: "Account deactivated",
    destructive: true,
  },
  reactivate: {
    title: "Reactivate",
    consequence: "They can sign in again with their existing password.",
    button: "Reactivate account",
    changes: { is_active: true },
    done: "Account reactivated",
    destructive: false,
  },
} as const;

interface ConfirmActionProps {
  action: keyof typeof ACTIONS;
  user: StaffUser;
  onPassword: (user: StaffUser, password: string) => void;
  onDone: () => void;
}

export function ConfirmAction({ action, user, onPassword, onDone }: ConfirmActionProps) {
  const queryClient = useQueryClient();
  const { title, consequence, button, changes, done, destructive } = ACTIONS[action];
  const apply = useMutation({
    gcTime: 0,
    mutationFn: () => updateUser(user.id, changes),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      if (result.temporary_password) return onPassword(result.user, result.temporary_password);
      toast.success(done);
      onDone();
    },
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle>{`${title} ${user.full_name}?`}</DialogTitle>
        <DialogDescription>{consequence}</DialogDescription>
      </DialogHeader>
      <FormError message={apply.error?.message} />
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">Cancel</Button>
        </DialogClose>
        <Button
          variant={destructive ? "destructive" : "default"}
          disabled={apply.isPending}
          onClick={() => apply.mutate()}
        >
          {apply.isPending ? "Working…" : button}
        </Button>
      </DialogFooter>
    </>
  );
}
