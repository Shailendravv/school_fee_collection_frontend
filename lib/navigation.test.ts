import { describe, expect, it } from "vitest";

import { safeNext, visibleNavItems, type NavItem } from "./navigation";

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

  it("hides what a role cannot use", () => {
    expect(visibleNavItems("cashier", items).map((item) => item.label)).toEqual(["Home"]);
    expect(visibleNavItems("admin", items).map((item) => item.label)).toEqual(["Home", "Users"]);
    expect(visibleNavItems("parent", items)).toEqual([]);
  });
});
