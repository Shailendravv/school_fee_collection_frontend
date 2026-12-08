import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse } from "msw";
import { http } from "msw/http";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SessionProvider } from "@/components/auth/session-provider";
import type { User } from "@/lib/api/client";
import { location, router } from "@/test/navigation";
import { api, failure, server, tokenBody } from "@/test/server";

import { StaffShell } from "./staff-shell";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);

const signedIn = (user: Partial<User> = {}) =>
  server.use(http.post(api("/auth/refresh"), () => HttpResponse.json(tokenBody(user))));

const renderShell = () =>
  render(
    <SessionProvider>
      <StaffShell>
        <p>Page content</p>
      </StaffShell>
    </SessionProvider>,
  );

describe("StaffShell", () => {
  beforeEach(() => {
    router.replace.mockClear();
    location.pathname = "/home";
  });

  it("sends a signed-out visitor to sign in, remembering the page", async () => {
    renderShell();

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login?next=%2Fhome"));
    expect(screen.queryByText("Page content")).not.toBeInTheDocument();
  });

  it("holds everything back until a temporary password is changed", async () => {
    signedIn({ must_change_password: true });

    renderShell();

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/change-password"));
    expect(screen.queryByText("Page content")).not.toBeInTheDocument();
  });

  it("shows who is signed in, their menu and the page", async () => {
    signedIn({ role: "accountant", full_name: "Sample Accountant" });

    renderShell();

    expect(await screen.findByText("Page content")).toBeInTheDocument();
    expect(screen.getByText("Sample Accountant")).toBeInTheDocument();
    expect(screen.getByText("Accountant")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  });

  it("signs out and goes to a clean sign-in page", async () => {
    signedIn();
    server.use(http.post(api("/auth/logout"), () => new HttpResponse(null, { status: 204 })));
    renderShell();

    await userEvent.setup().click(await screen.findByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
    expect(router.replace).not.toHaveBeenCalledWith("/login?next=%2Fhome");
  });

  it("stays signed in and says so when sign-out cannot reach the server", async () => {
    signedIn();
    server.use(http.post(api("/auth/logout"), () => HttpResponse.error()));
    renderShell();

    await userEvent.setup().click(await screen.findByRole("button", { name: "Sign out" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("still signed in");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("offers a retry when the server cannot be reached", async () => {
    server.use(http.post(api("/auth/refresh"), () => failure(503, "DATABASE_UNAVAILABLE")));
    renderShell();

    const retry = await screen.findByRole("button", { name: "Try again" });
    signedIn();
    await userEvent.setup().click(retry);

    expect(await screen.findByText("Page content")).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
