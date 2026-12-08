"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { useSession } from "@/components/auth/session-provider";
import { LoadError } from "@/components/load-error";
import { UserDialog, type DialogState } from "@/components/settings/user-dialog";
import { UsersTable, type RowAction } from "@/components/settings/users-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { listUsers, PAGE_SIZE, type StaffUser } from "@/lib/api/users";

export function UsersScreen() {
  const { state } = useSession();
  if (state.status !== "signed-in") return null;
  // Convenience only: the backend refuses these calls for anyone but an admin.
  if (state.user.role !== "admin") {
    return (
      <p className="text-muted-foreground">
        You don&apos;t have permission to do this. Ask an administrator.
      </p>
    );
  }
  return <UsersList currentUserId={state.user.id} />;
}

function UsersList({ currentUserId }: { currentUserId: number }) {
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  // Where the keyboard goes back to when a dialog closes.
  const opener = useRef<HTMLElement | null>(null);
  const users = useQuery({
    queryKey: ["users", page],
    queryFn: () => listUsers(page),
    placeholderData: keepPreviousData,
  });

  const open = (next: DialogState, from: HTMLElement) => {
    opener.current = from;
    setDialog(next);
  };
  const onAction = (action: RowAction, user: StaffUser, from: HTMLElement) =>
    open({ kind: action, user }, from);

  return (
    <>
      <div>
        <Button onClick={(event) => open({ kind: "create" }, event.currentTarget)}>Add user</Button>
      </div>
      <Card>
        <CardContent>
          {users.isPending ? (
            <div className="grid gap-3" aria-busy="true">
              <span className="sr-only">Loading users</span>
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
            </div>
          ) : users.isError ? (
            <LoadError error={users.error} onRetry={() => void users.refetch()} />
          ) : users.data.meta.total === 0 ? (
            <p className="text-muted-foreground">No staff accounts yet.</p>
          ) : (
            <UsersTable users={users.data.data} currentUserId={currentUserId} onAction={onAction} />
          )}
        </CardContent>
      </Card>
      {/* Counts follow the rows on screen, which lag the requested page while it loads. */}
      {users.data && users.data.meta.total > 0 ? (
        <Pagination page={users.data.meta.page} total={users.data.meta.total} onChange={setPage} />
      ) : null}
      <UserDialog
        state={dialog}
        currentUserId={currentUserId}
        returnFocusTo={opener}
        onChange={setDialog}
      />
    </>
  );
}

interface PaginationProps {
  page: number;
  total: number;
  onChange: (page: number) => void;
}

function Pagination({ page, total, onChange }: PaginationProps) {
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);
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
