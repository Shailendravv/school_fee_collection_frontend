import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";

interface LoadErrorProps {
  error: Error;
  onRetry: () => void;
}

export function LoadError({ error, onRetry }: LoadErrorProps) {
  const requestId = error instanceof ApiError ? error.requestId : undefined;
  return (
    <div className="grid justify-items-start gap-3">
      <FormError message={error.message} />
      {requestId ? (
        <p className="text-sm text-muted-foreground">
          Request id: <span className="font-mono">{requestId}</span>
        </p>
      ) : null}
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
