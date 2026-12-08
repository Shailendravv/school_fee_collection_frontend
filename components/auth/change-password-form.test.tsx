import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse } from "msw";
import { http } from "msw/http";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { router } from "@/test/navigation";
import { api, failure, server, tokenBody } from "@/test/server";

import { ChangePasswordForm } from "./change-password-form";
import { SessionProvider } from "./session-provider";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);

const signedIn = () =>
  server.use(
    http.post(api("/auth/refresh"), () =>
      HttpResponse.json(tokenBody({ must_change_password: true })),
    ),
  );

const renderForm = () =>
  render(
    <SessionProvider>
      <ChangePasswordForm />
    </SessionProvider>,
  );

async function submit(next: string, repeat = next) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("Current password"), "temporary-one");
  await user.type(screen.getByLabelText("New password"), next);
  await user.type(screen.getByLabelText("Repeat new password"), repeat);
  await user.click(screen.getByRole("button", { name: "Change password" }));
}

describe("ChangePasswordForm", () => {
  beforeEach(() => router.replace.mockClear());

  it("sends a signed-out visitor to sign in", async () => {
    renderForm();

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
  });

  it("checks length and that both new entries match", async () => {
    signedIn();
    renderForm();

    await submit("short", "other");

    expect(await screen.findByText("Use at least 10 characters.")).toBeInTheDocument();
    expect(screen.getByText("The two new passwords do not match.")).toBeInTheDocument();
  });

  it("changes the password and opens the app", async () => {
    signedIn();
    let body: unknown;
    server.use(
      http.post(api("/auth/password"), async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderForm();

    await submit("silver kettle hums");

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/home"));
    expect(body).toEqual({
      current_password: "temporary-one",
      new_password: "silver kettle hums",
    });
  });

  it("shows the server's reason when the change is refused", async () => {
    signedIn();
    server.use(
      http.post(api("/auth/password"), () =>
        failure(422, "INVALID_CURRENT_PASSWORD", "The current password is incorrect."),
      ),
    );
    renderForm();

    await submit("silver kettle hums");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The current password is incorrect.",
    );
  });
});
