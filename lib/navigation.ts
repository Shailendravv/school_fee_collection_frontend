import type { Role } from "@/lib/api/client";

export const HOME = "/home";

export const STAFF_ROLES: readonly Role[] = ["cashier", "accountant", "admin"];

export const ROLE_LABELS: Record<Role, string> = {
  cashier: "Cashier",
  accountant: "Accountant",
  admin: "Admin",
  parent: "Parent",
};

export interface NavItem {
  href: string;
  label: string;
  roles: readonly Role[];
}

/** Only screens that exist are listed. The backend enforces access; this is for convenience. */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/collect", label: "Collect", roles: STAFF_ROLES },
  { href: HOME, label: "Home", roles: STAFF_ROLES },
  { href: "/students", label: "Students", roles: STAFF_ROLES },
  { href: "/invoices", label: "Invoices", roles: STAFF_ROLES },
  { href: "/settings/fees", label: "Fee setup", roles: ["accountant", "admin"] },
  { href: "/settings/users", label: "Users", roles: ["admin"] },
];

export function visibleNavItems(role: Role, items: readonly NavItem[] = NAV_ITEMS): NavItem[] {
  return items.filter((item) => item.roles.includes(role));
}

/** A page to return to after sign-in. Anything that could leave this site is ignored. */
export function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/")) return HOME;
  const base = "http://app.invalid";
  const url = new URL(value, base);
  if (url.origin !== base || url.pathname.startsWith("//")) return HOME;
  if (url.pathname === "/login" || url.pathname === "/change-password") return HOME;
  return `${url.pathname}${url.search}`;
}
