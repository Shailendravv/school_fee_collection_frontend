"use client";

import { FormDialog } from "@/components/form-dialog";
import { useSave } from "@/lib/use-save";

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  /** Query keys to reload afterwards. */
  invalidates: string[];
  action: () => Promise<unknown>;
  onClose: () => void;
}

export function ConfirmDialog({
  confirmLabel,
  invalidates,
  action,
  onClose,
  ...dialog
}: ConfirmDialogProps) {
  const save = useSave(action, { invalidates, onSaved: onClose });
  return (
    <FormDialog
      {...dialog}
      onClose={onClose}
      submitLabel={confirmLabel}
      pending={save.isPending}
      error={save.error?.message}
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(undefined);
      }}
    />
  );
}
