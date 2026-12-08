import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, HttpResponse } from "msw";
import { http } from "msw/http";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SessionProvider } from "@/components/auth/session-provider";
import { StaffShell } from "@/components/staff/staff-shell";
import type { StaffUser } from "@/lib/api/users";
import { location, router } from "@/test/navigation";
import { api, failure, server, tokenBody } from "@/test/server";

import { UsersScreen } from "./users-screen";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);

const admin: StaffUser = {
  id: 1,
  email: "sample.admin@example.test",
  full_name: "Sample Admin",
  role: "admin",
  must_change_password: false,
  is_active: true,
};
const cashier: StaffUser = {
  id: 2,
  email: "sample.cashier@example.test",
  full_name: "Sample Cashier",
  role: "cashier",
  must_change_password: true,
  is_active: true,
};
const former: StaffUser = {
  id: 3,
  email: "sample.former@example.test",
  full_name: "Sample Former",
  role: "accountant",
  must_change_password: false,
  is_active: false,
};

const page = (users: StaffUser[], total = users.length, number = 1) =>
  HttpResponse.json({ data: users, meta: { page: number, page_size: 20, total } });

const signedInAs = (user: Partial<StaffUser> = admin) =>
  server.use(http.post(api("/auth/refresh"), () => HttpResponse.json(tokenBody(user))));

const lists = (users: StaffUser[] = [admin, cashier, former]) =>
  server.use(http.get(api("/users"), () => page(users)));

/** Records what the screen sends when it changes a user. */
function patches(reply: Partial<StaffUser> = {}, temporary: string | null = null) {
  const sent: { id: string; body: unknown }[] = [];
  server.use(
    http.patch(api("/users/:id"), async ({ request, params }) => {
      sent.push({ id: String(params.id), body: await request.json() });
      return HttpResponse.json({
        data: { user: { ...cashier, ...reply }, temporary_password: temporary },
      });
    }),
  );
  return sent;
}

const renderScreen = () =>
  render(
    <SessionProvider>
      <StaffShell>
        <UsersScreen />
      </StaffShell>
    </SessionProvider>,
  );

const row = async (name: string) =>
  (await screen.findByText(name, { selector: "td *" })).closest("tr")!;

async function choose(name: string, action: string) {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: `Actions for ${name}` }));
  await user.click(await screen.findByRole("menuitem", { name: action }));
  return user;
}

describe("UsersScreen", () => {
  beforeEach(() => {
    router.replace.mockClear();
    location.pathname = "/settings/users";
  });

  it("tells a non-admin they lack permission and asks the server for nothing", async () => {
    signedInAs({ ...cashier, must_change_password: false });
    renderScreen();

    expect(await screen.findByText(/don't have permission/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add user" })).not.toBeInTheDocument();
  });

  it("lists staff with their role and status in words", async () => {
    signedInAs();
    lists();
    renderScreen();

    expect(await row("Sample Cashier")).toHaveTextContent("Cashier");
    expect(await row("Sample Cashier")).toHaveTextContent("Temporary password");
    expect(await row("Sample Former")).toHaveTextContent("Deactivated");
    expect(await row("Sample Admin")).toHaveTextContent("Active");
    expect(await row("Sample Admin")).toHaveTextContent("You");
  });

  it("offers only editing on your own account", async () => {
    signedInAs();
    lists();
    renderScreen();

    await userEvent
      .setup()
      .click(await screen.findByRole("button", { name: "Actions for Sample Admin" }));

    expect(await screen.findByRole("menuitem", { name: "Edit" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Reset password" })).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Deactivate" })).not.toBeInTheDocument();
  });

  it("shows the server's message and a retry when the list cannot load", async () => {
    signedInAs();
    server.use(http.get(api("/users"), () => failure(500, "INTERNAL_ERROR", "It broke.")));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("It broke.");
    lists();
    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Sample Cashier")).toBeInTheDocument();
  });

  it("pages through a long list", async () => {
    signedInAs();
    server.use(
      http.get(api("/users"), ({ request }) =>
        new URL(request.url).searchParams.get("page") === "2"
          ? page([former], 21, 2)
          : page([cashier], 21, 1),
      ),
    );
    renderScreen();

    expect(await screen.findByText("Showing 1–20 of 21")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    await userEvent.setup().click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByText("Showing 21–21 of 21")).toBeInTheDocument();
    expect(screen.getByText("Sample Former")).toBeInTheDocument();
  });

  it("keeps describing the rows on screen until the next page arrives", async () => {
    signedInAs();
    server.use(
      http.get(api("/users"), async ({ request }) => {
        if (new URL(request.url).searchParams.get("page") !== "2") return page([cashier], 21, 1);
        await delay(150);
        return page([former], 21, 2);
      }),
    );
    renderScreen();
    await screen.findByText("Showing 1–20 of 21");

    await userEvent.setup().click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByText("Showing 1–20 of 21")).toBeInTheDocument();
    expect(await screen.findByText("Showing 21–21 of 21")).toBeInTheDocument();
  });

  it("creates a user and shows the temporary password once", async () => {
    signedInAs();
    lists([admin]);
    let body: unknown;
    server.use(
      http.post(api("/users"), async ({ request }) => {
        body = await request.json();
        lists([admin, cashier]);
        return HttpResponse.json(
          { data: { user: cashier, temporary_password: "one-time-secret" } },
          { status: 201 },
        );
      }),
    );
    renderScreen();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Add user" }));
    await user.type(screen.getByLabelText("Full name"), "Sample Cashier");
    await user.type(screen.getByLabelText("Email"), "sample.cashier@example.test");
    await user.selectOptions(screen.getByLabelText("Role"), "cashier");
    await user.click(screen.getByRole("button", { name: "Create user" }));

    expect(await screen.findByText("one-time-secret")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveTextContent("shown only once");
    expect(body).toEqual({
      full_name: "Sample Cashier",
      email: "sample.cashier@example.test",
      role: "cashier",
    });

    await user.click(screen.getByRole("button", { name: "Done" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.queryByText("one-time-secret")).not.toBeInTheDocument();
    expect(await screen.findByText("Sample Cashier")).toBeInTheDocument();
  });

  it("does not lose the temporary password to a stray Escape", async () => {
    signedInAs();
    lists([admin]);
    server.use(
      http.post(api("/users"), () =>
        HttpResponse.json(
          { data: { user: cashier, temporary_password: "one-time-secret" } },
          { status: 201 },
        ),
      ),
    );
    renderScreen();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Add user" }));
    await user.type(screen.getByLabelText("Full name"), "Sample Cashier");
    await user.type(screen.getByLabelText("Email"), "sample.cashier@example.test");
    await user.click(screen.getByRole("button", { name: "Create user" }));
    await screen.findByText("one-time-secret");

    await user.keyboard("{Escape}");

    expect(screen.getByText("one-time-secret")).toBeInTheDocument();
  });

  it("checks the form and puts a taken email next to the field", async () => {
    signedInAs();
    lists([admin]);
    server.use(
      http.post(api("/users"), () =>
        failure(409, "EMAIL_TAKEN", "Another account already uses this email."),
      ),
    );
    renderScreen();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Add user" }));

    await user.click(screen.getByRole("button", { name: "Create user" }));
    expect(await screen.findByText("Enter the person's name.")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Full name"), "Sample Cashier");
    await user.type(screen.getByLabelText("Email"), "sample.admin@example.test");
    await user.click(screen.getByRole("button", { name: "Create user" }));

    expect(await screen.findByText("Another account already uses this email.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });

  it("sends only what changed when editing", async () => {
    signedInAs();
    lists();
    const sent = patches({ role: "accountant" });
    renderScreen();

    const user = await choose("Sample Cashier", "Edit");
    await user.selectOptions(screen.getByLabelText("Role"), "accountant");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(sent).toEqual([{ id: "2", body: { role: "accountant" } }]));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("does not let you change your own role, and shows your new name at once", async () => {
    signedInAs();
    lists();
    server.use(
      http.patch(api("/users/1"), () =>
        HttpResponse.json({
          data: { user: { ...admin, full_name: "Sample Principal" }, temporary_password: null },
        }),
      ),
    );
    renderScreen();

    const user = await choose("Sample Admin", "Edit");
    expect(screen.getByLabelText("Role")).toBeDisabled();
    await user.clear(screen.getByLabelText("Full name"));
    await user.type(screen.getByLabelText("Full name"), "Sample Principal");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await within(screen.getByRole("banner")).findByText("Sample Principal")).toBeVisible();
  });

  it("asks before resetting a password, then shows the new one", async () => {
    signedInAs();
    lists();
    const sent = patches({}, "fresh-secret");
    renderScreen();

    const user = await choose("Sample Cashier", "Reset password");
    expect(screen.getByRole("dialog")).toHaveTextContent("signed out");
    expect(sent).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    expect(await screen.findByText("fresh-secret")).toBeInTheDocument();
    expect(sent).toEqual([{ id: "2", body: { reset_password: true } }]);
  });

  it("deactivates only after confirming", async () => {
    signedInAs();
    lists();
    const sent = patches({ is_active: false });
    renderScreen();

    const user = await choose("Sample Cashier", "Deactivate");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(sent).toEqual([]);

    await choose("Sample Cashier", "Deactivate");
    await user.click(screen.getByRole("button", { name: "Deactivate account" }));

    await waitFor(() => expect(sent).toEqual([{ id: "2", body: { is_active: false } }]));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("offers to reactivate a deactivated account", async () => {
    signedInAs();
    lists();
    const sent = patches({ ...former, is_active: true });
    renderScreen();

    const user = await choose("Sample Former", "Reactivate");
    await user.click(screen.getByRole("button", { name: "Reactivate account" }));

    await waitFor(() => expect(sent).toEqual([{ id: "3", body: { is_active: true } }]));
  });

  it("keeps the dialog open with the server's reason when a change is refused", async () => {
    signedInAs();
    lists();
    server.use(
      http.patch(api("/users/2"), () =>
        failure(422, "LAST_ADMIN", "At least one active admin is required."),
      ),
    );
    renderScreen();

    const user = await choose("Sample Cashier", "Deactivate");
    await user.click(screen.getByRole("button", { name: "Deactivate account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "At least one active admin is required.",
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
