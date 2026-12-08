import type { UseQueryResult } from "@tanstack/react-query";

import { LoadError } from "@/components/load-error";
import { Skeleton } from "@/components/ui/skeleton";

interface QueryViewProps<T> {
  query: UseQueryResult<T>;
  label: string;
  children: (data: T) => React.ReactNode;
}

/** The loading and error states every list and record shares. */
export function QueryView<T>({ query, label, children }: QueryViewProps<T>) {
  if (query.isPending) {
    return (
      <div className="grid gap-3" aria-busy="true">
        <span className="sr-only">{`Loading ${label}`}</span>
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    );
  }
  if (query.isError) {
    return <LoadError error={query.error} onRetry={() => void query.refetch()} />;
  }
  return children(query.data);
}
