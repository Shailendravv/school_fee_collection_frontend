import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse } from "msw";
import { http } from "msw/http";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { location, router } from "@/test/navigation";
import { api, failure, server, tokenBody } from "@/test/server";

import { LoginForm } from "./login-form";
import { SessionProvider } from "./session-provider";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);

const renderForm = () =>
  render(
    <SessionProvider>
      <LoginForm />
    </SessionProvider>,
  );

async function submit(email = "sample.cashier@example.test", password = "purple tractor sings") {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginForm", () => {
  beforeEach(() => {
    router.replace.mockClear();
    location.search = "";
  });

  it("asks for both fields and sends nothing until they are filled", async () => {
    renderForm();

    await userEvent.setup().click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Enter your email address.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });

  it("shows the server's reason when sign-in is refused", async () => {
    server.use(
      http.post(api("/auth/login"), () =>
        failure(401, "INVALID_CREDENTIALS", "Email or password is incorrect."),
      ),
    );
    renderForm();

    await submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("returns to the page the person was on", async () => {
    location.search = "next=%2Fhome%3Ftab%3D2";
    server.use(http.post(api("/auth/login"), () => HttpResponse.json(tokenBody())));
    renderForm();

    await submit();

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/home?tab=2"));
  });

  it("never sends the person to another site", async () => {
    location.search = "next=https%3A%2F%2Fevil.example";
    server.use(http.post(api("/auth/login"), () => HttpResponse.json(tokenBody())));
    renderForm();

    await submit();

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/home"));
  });

  it("sends a temporary password straight to the change screen", async () => {
    server.use(
      http.post(api("/auth/login"), () =>
        HttpResponse.json(tokenBody({ must_change_password: true })),
      ),
    );
    renderForm();

    await submit();

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/change-password"));
  });
});
