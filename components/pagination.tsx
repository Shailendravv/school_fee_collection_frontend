"use client";

import { Button } from "@/components/ui/button";
import type { PageMeta } from "@/lib/api/client";

interface PaginationProps {
  /** From the rows on screen, which lag the requested page while it loads. */
  meta: PageMeta | undefined;
  onChange: (page: number) => void;
}

export function Pagination({ meta, onChange }: PaginationProps) {
  if (!meta || meta.total === 0) return null;
  const { page, page_size, total } = meta;
  const first = (page - 1) * page_size + 1;
  const last = Math.min(page * page_size, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">{`Showing ${first}–${last} of ${total}`}</p>
      <div className="flex gap-2">
        <Button variant="outline" disabled={page === 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button variant="outline" disabled={last >= total} onClick={() => onChange(page + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
}
