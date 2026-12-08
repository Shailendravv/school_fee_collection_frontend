import type { Metadata } from "next";

import { UsersScreen } from "@/components/settings/users-screen";

export const metadata: Metadata = { title: "Users" };

export default function UsersPage() {
  return (
    <div className="grid max-w-5xl gap-4">
      <h1 className="text-2xl font-semibold">Users</h1>
      <UsersScreen />
    </div>
  );
}
