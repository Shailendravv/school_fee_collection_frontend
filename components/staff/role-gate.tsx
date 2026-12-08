"use client";

import { useSession } from "@/components/auth/session-provider";
import type { Role, User } from "@/lib/api/client";

interface RoleGateProps {
  roles: readonly Role[];
  children: (user: User) => React.ReactNode;
}

/** Convenience only: the backend refuses these calls for other roles. */
export function RoleGate({ roles, children }: RoleGateProps) {
  const { state } = useSession();
  if (state.status !== "signed-in") return null;
  if (!roles.includes(state.user.role)) {
    return (
      <p className="text-muted-foreground">
        You don&apos;t have permission to do this. Ask an administrator.
      </p>
    );
  }
  return children(state.user);
}
