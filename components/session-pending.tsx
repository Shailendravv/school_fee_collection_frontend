import { FormError } from "@/components/form-error";
import { SlowNotice } from "@/components/slow-notice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface SessionPendingProps {
  unreachable: boolean;
  onRetry: () => void;
}

/** Shown while we find out who is signed in, or when the server cannot be asked. */
export function SessionPending({ unreachable, onRetry }: SessionPendingProps) {
  if (unreachable) {
    return (
      <div className="grid justify-items-start gap-3">
        <FormError message="Can't reach the server. Your work is safe; try again in a moment." />
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  return (
    <div className="grid gap-3" aria-busy="true">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-9 w-full" />
      <SlowNotice />
    </div>
  );
}
