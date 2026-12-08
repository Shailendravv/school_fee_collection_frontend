"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { StaffUser } from "@/lib/api/users";

interface TemporaryPasswordProps {
  user: StaffUser;
  password: string;
  onDone: () => void;
}

export function TemporaryPassword({ user, password, onDone }: TemporaryPasswordProps) {
  const [copyNote, setCopyNote] = useState("");

  const copy = () => {
    // The clipboard is unavailable on plain http from another computer: say what to do.
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(password))
      .then(() => setCopyNote("Copied."))
      .catch(() => setCopyNote("Couldn't copy. Select the password and copy it yourself."));
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{`Temporary password for ${user.full_name}`}</DialogTitle>
        <DialogDescription>
          It is shown only once. Give it to them directly; they must change it when they sign in.
        </DialogDescription>
      </DialogHeader>
      <div className="flex items-center gap-2 rounded-md border bg-muted p-3">
        <code className="min-w-0 flex-1 font-mono text-lg break-all select-all">{password}</code>
        <Button variant="outline" onClick={copy}>
          Copy
        </Button>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {copyNote}
      </p>
      <DialogFooter>
        <Button onClick={onDone}>Done</Button>
      </DialogFooter>
    </>
  );
}
