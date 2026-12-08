import { describe, expect, it } from "vitest";

import { NAV_ITEMS, safeNext, visibleNavItems, type NavItem } from "./navigation";

describe("safeNext", () => {
  it("keeps a path inside the app", () => {
    expect(safeNext("/reports/dcr?day=1")).toBe("/reports/dcr?day=1");
  });

  it.each([
    null,
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "javascript:alert(1)",
    "/login",
    "/change-password",
  ])("falls back to the home page for %j", (value) => {
    expect(safeNext(value)).toBe("/home");
  });
});

describe("visibleNavItems", () => {
  const items: NavItem[] = [
    { href: "/home", label: "Home", roles: ["cashier", "accountant", "admin"] },
    { href: "/settings/users", label: "Users", roles: ["admin"] },
  ];

  it("puts Users in the menu for admins only", () => {
    const labels = (role: "admin" | "cashier" | "accountant") =>
      visibleNavItems(role, NAV_ITEMS).map((item) => item.label);

    expect(labels("admin")).toContain("Users");
    expect(labels("cashier")).not.toContain("Users");
    expect(labels("accountant")).not.toContain("Users");
  });

  it("hides what a role cannot use", () => {
    expect(visibleNavItems("cashier", items).map((item) => item.label)).toEqual(["Home"]);
    expect(visibleNavItems("admin", items).map((item) => item.label)).toEqual(["Home", "Users"]);
    expect(visibleNavItems("parent", items)).toEqual([]);
  });
});

describe("the menu", () => {
  const labels = (role: "admin" | "cashier" | "accountant") =>
    visibleNavItems(role).map((item) => item.label);

  it("gives every staff role the counter, students and invoices", () => {
    expect(labels("cashier")).toEqual(["Collect", "Home", "Students", "Invoices"]);
  });

  it("adds fee setup for accountants and admins", () => {
    expect(labels("accountant")).toEqual(["Collect", "Home", "Students", "Invoices", "Fee setup"]);
    expect(labels("admin")).toEqual([
      "Collect",
      "Home",
      "Students",
      "Invoices",
      "Fee setup",
      "Users",
    ]);
  });
});
