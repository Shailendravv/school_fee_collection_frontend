"use client";

import { useRef } from "react";

import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ModalProps {
  title: string;
  description?: string;
  onClose: () => void;
  /** What the keyboard starts on, instead of the first control. */
  initialFocus?: React.RefObject<HTMLElement | null>;
  children?: React.ReactNode;
}

/** A dialog opened from state. Closing it puts the keyboard back where it was. */
export function Modal({ title, description, onClose, initialFocus, children }: ModalProps) {
  const opener = useRef<HTMLElement | null>(null);
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        {...(description ? {} : { "aria-describedby": undefined })}
        onOpenAutoFocus={(event) => {
          opener.current = document.activeElement as HTMLElement | null;
          if (!initialFocus) return;
          event.preventDefault();
          initialFocus.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          opener.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

interface ModalFormProps {
  submitLabel?: string;
  pending: boolean;
  error?: string;
  destructive?: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  children?: React.ReactNode;
}

/** The form inside a Modal, with its Cancel and submit buttons. */
export function ModalForm({
  submitLabel = "Save",
  pending,
  error,
  destructive,
  onSubmit,
  children,
}: ModalFormProps) {
  return (
    <form method="post" noValidate className="grid gap-4" onSubmit={onSubmit}>
      <FormError message={error} />
      {children}
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function FormDialog({
  title,
  description,
  onClose,
  ...form
}: ModalFormProps & Omit<ModalProps, "children">) {
  return (
    <Modal title={title} description={description} onClose={onClose}>
      <ModalForm {...form} />
    </Modal>
  );
}
