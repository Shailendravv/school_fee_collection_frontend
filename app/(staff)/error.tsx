"use client";

import { Button } from "@/components/ui/button";

/** A crash inside a screen keeps the menu and Sign out on the page. */
export default function StaffError({ reset }: { reset: () => void }) {
  return (
    <div className="grid justify-items-start gap-3">
      <h1 className="text-2xl font-semibold">This screen stopped working</h1>
      <p className="text-muted-foreground">Try again. If it keeps happening, tell your admin.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
