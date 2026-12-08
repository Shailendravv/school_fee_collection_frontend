"use client";

import { EllipsisIcon } from "lucide-react";
import { useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { StaffUser } from "@/lib/api/users";
import { ROLE_LABELS } from "@/lib/navigation";

export type RowAction = "edit" | "reset" | "deactivate" | "reactivate";

interface UsersTableProps {
  users: StaffUser[];
  currentUserId: number;
  onAction: (action: RowAction, user: StaffUser, from: HTMLElement) => void;
}

export function UsersTable({ users, currentUserId, onAction }: UsersTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Name</TableHead>
          <TableHead scope="col" className="max-md:hidden">
            Role
          </TableHead>
          <TableHead scope="col" className="max-md:hidden">
            Status
          </TableHead>
          <TableHead scope="col">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              <p className="font-medium">
                <span>{user.full_name}</span>
                {user.id === currentUserId ? (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">You</span>
                ) : null}
              </p>
              <p className="text-sm break-all text-muted-foreground">{user.email}</p>
              <p className="text-sm text-muted-foreground md:hidden">{ROLE_LABELS[user.role]}</p>
              <div className="mt-1 md:hidden">
                <StatusBadges user={user} />
              </div>
            </TableCell>
            <TableCell className="max-md:hidden">{ROLE_LABELS[user.role]}</TableCell>
            <TableCell className="max-md:hidden">
              <StatusBadges user={user} />
            </TableCell>
            <TableCell className="text-right">
              <RowMenu user={user} isSelf={user.id === currentUserId} onAction={onAction} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function StatusBadges({ user }: { user: StaffUser }) {
  return (
    <div className="flex flex-wrap gap-1">
      {user.is_active ? (
        <Badge variant="success">Active</Badge>
      ) : (
        <Badge variant="neutral">Deactivated</Badge>
      )}
      {user.is_active && user.must_change_password ? (
        <Badge variant="warning">Temporary password</Badge>
      ) : null}
    </div>
  );
}

interface RowMenuProps {
  user: StaffUser;
  isSelf: boolean;
  onAction: UsersTableProps["onAction"];
}

function RowMenu({ user, isSelf, onAction }: RowMenuProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const choose = (action: RowAction) => {
    if (trigger.current) onAction(action, user, trigger.current);
  };
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          ref={trigger}
          variant="ghost"
          size="icon-lg"
          aria-label={`Actions for ${user.full_name}`}
        >
          <EllipsisIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => choose("edit")}>Edit</DropdownMenuItem>
        {/* Resetting or deactivating yourself would sign you out midway. */}
        {isSelf ? null : user.is_active ? (
          <>
            <DropdownMenuItem onSelect={() => choose("reset")}>Reset password</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => choose("deactivate")}>
              Deactivate
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem onSelect={() => choose("reactivate")}>Reactivate</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
