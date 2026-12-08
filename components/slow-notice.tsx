"use client";

import { useEffect, useState } from "react";

/** Free hosting sleeps when idle; say so instead of looking stuck. Mount only while waiting. */
export function SlowNotice({ afterMs = 3000 }: { afterMs?: number }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), afterMs);
    return () => clearTimeout(timer);
  }, [afterMs]);

  return (
    <p role="status" className="text-sm text-muted-foreground">
      {slow ? "Waking up the server, this can take up to a minute." : ""}
    </p>
  );
}
