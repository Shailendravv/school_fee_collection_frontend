import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse } from "msw";
import { http } from "msw/http";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { counterBackend } from "@/test/collect";
import { location } from "@/test/navigation";
import { api, failure, server } from "@/test/server";
import { renderStaff, signedInAs } from "@/test/staff";

import { CollectScreen } from "./collect-screen";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);

type User = ReturnType<typeof userEvent.setup>;

interface Sent {
  key: string | null;
  body: unknown;
}

/** Records each payment sent. `answers` are used in turn; the last one repeats. */
function payments(...answers: (() => Response)[]) {
  const sent: Sent[] = [];
  const posted = () =>
    HttpResponse.json(
      {
        data: {
          receipt_no: "REC-2026-0042",
          total: "1200.00",
          transaction_ids: [1],
          pdf_url: null,
        },
      },
      { status: 201 },
    );
  server.use(
    http.post(api("/collections"), async ({ request }) => {
      sent.push({ key: request.headers.get("idempotency-key"), body: await request.json() });
      const answer = answers[Math.min(sent.length, answers.length) - 1] ?? posted;
      return answer();
    }),
  );
  return { sent, posted };
}

async function pickStudent(user: User) {
  await user.type(await screen.findByRole("combobox", { name: "Find a student" }), "sample");
  await screen.findByRole("option", { name: /Sample Student 005/ });
  await user.keyboard("{Enter}");
  await screen.findByRole("checkbox", { name: /Sample Tuition, April 2026/ });
}

async function open() {
  signedInAs("cashier");
  counterBackend();
  renderStaff(<CollectScreen />);
  const user = userEvent.setup();
  await pickStudent(user);
  return user;
}

const tuition = () => screen.getByRole("checkbox", { name: /Sample Tuition, April 2026/ });
const post = () => screen.getByRole("button", { name: "Post payment" });
const confirm = (user: User) =>
  user.click(within(screen.getByRole("dialog")).getByRole("button", { name: /^Take ₹/ }));

describe("CollectScreen", () => {
  beforeEach(() => {
    location.pathname = "/collect";
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts with the cursor in the student search", async () => {
    signedInAs("cashier");
    renderStaff(<CollectScreen />);

    const search = await screen.findByRole("combobox", { name: "Find a student" });

    await waitFor(() => expect(search).toHaveFocus());
  });

  it("shows who was chosen and what they owe, with nothing ticked", async () => {
    await open();

    expect(screen.getByText("SAMPLE-0005")).toBeInTheDocument();
    expect(screen.getByText("Overdue 242 days")).toBeInTheDocument();
    expect(tuition()).not.toBeChecked();
    expect(post()).toBeDisabled();
  });

  it("moves the keyboard to the oldest due once a student is chosen", async () => {
    await open();

    await waitFor(() => expect(tuition()).toHaveFocus());
  });

  it("previews the total of what is ticked, to the paisa", async () => {
    const user = await open();

    await user.click(screen.getByRole("button", { name: "Select all dues" }));

    expect(screen.getByRole("status", { name: "Total to take" })).toHaveTextContent("₹1,700.50");
  });

  it("refuses more than is owed on a line", async () => {
    const user = await open();
    await user.click(tuition());

    const amount = screen.getByLabelText("Amount for Sample Tuition, April 2026 (₹)");
    await user.clear(amount);
    await user.type(amount, "1200.01");

    expect(screen.getByText("At most ₹1,200.00.")).toBeInTheDocument();
    expect(post()).toBeDisabled();
  });

  it("confirms, posts once and shows the server's receipt", async () => {
    const user = await open();
    const { sent } = payments();
    await user.click(tuition());

    await user.click(post());
    expect(sent).toEqual([]);
    expect(screen.getByRole("dialog")).toHaveTextContent("₹1,200.00");
    expect(screen.getByRole("dialog")).toHaveTextContent("Cash");
    await confirm(user);

    expect(await screen.findByRole("heading", { name: "REC-2026-0042" })).toBeInTheDocument();
    expect(sent).toHaveLength(1);
    expect(sent[0].key).toMatch(/^[0-9a-f-]{36}$/);
    expect(sent[0].body).toEqual({
      student_id: 5,
      payment_mode: "cash",
      lines: [{ invoice_line_id: 1, amount: "1200.00" }],
    });
    await waitFor(() => expect(screen.getByRole("button", { name: "Print" })).toHaveFocus());
  });

  it("prints with the P key, and starts again at the search", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    const user = await open();
    payments();
    await user.click(tuition());
    await user.click(post());
    await confirm(user);
    await screen.findByRole("heading", { name: "REC-2026-0042" });

    await user.keyboard("p");
    expect(print).toHaveBeenCalledOnce();

    await user.click(screen.getByRole("button", { name: "New collection" }));
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Find a student" })).toHaveFocus(),
    );
  });

  it("asks for the reference of a UPI payment", async () => {
    const user = await open();
    const { sent } = payments();
    await user.click(tuition());
    await user.click(screen.getByRole("radio", { name: "UPI" }));

    await user.click(post());
    expect(screen.getByText("Enter the payment reference.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("UPI reference"), "UPI123");
    await user.click(post());
    await confirm(user);

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toMatchObject({ payment_mode: "upi", reference: "UPI123" });
  });

  it("asks for the cheque's number, bank and date", async () => {
    const user = await open();
    const { sent } = payments();
    await user.click(tuition());
    await user.click(screen.getByRole("radio", { name: "Cheque" }));

    await user.click(post());
    expect(screen.getByText("Enter the 6-digit number.")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Cheque number"), "004512");
    await user.type(screen.getByLabelText("Bank"), "Sample Bank");
    await user.type(screen.getByLabelText("Cheque date"), "2026-12-08");
    await user.click(post());
    await confirm(user);

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toMatchObject({
      payment_mode: "cheque",
      cheque: { number: "004512", bank: "Sample Bank", date: "2026-12-08" },
    });
  });

  it.each([
    ["the network drops", () => HttpResponse.error()],
    ["the server fails", () => failure(500, "INTERNAL_ERROR", "It broke.")],
  ])("freezes the checkout and retries with the same key when %s", async (_, answer) => {
    const user = await open();
    const { sent, posted } = payments(answer);
    await user.click(tuition());
    await user.click(post());
    await confirm(user);

    expect(await screen.findByRole("alert")).toHaveTextContent("may or may not have gone through");
    expect(tuition()).toBeDisabled();
    await waitFor(() => expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus());
    expect(screen.queryByRole("button", { name: "Post payment" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change student" })).not.toBeInTheDocument();

    server.use(
      http.post(api("/collections"), async ({ request }) => {
        sent.push({ key: request.headers.get("idempotency-key"), body: await request.json() });
        return posted();
      }),
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "REC-2026-0042" })).toBeInTheDocument();
    expect(sent).toHaveLength(2);
    expect(sent[1]).toEqual(sent[0]);
  });

  it("goes back to the search with the / key", async () => {
    const user = await open();

    await user.keyboard("/");

    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Find a student" })).toHaveFocus(),
    );
  });

  it("will not let / drop a payment whose outcome is unknown", async () => {
    const user = await open();
    payments(() => HttpResponse.error());
    await user.click(tuition());
    await user.click(post());
    await confirm(user);
    await screen.findByRole("button", { name: "Try again" });

    await user.keyboard("/");

    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Find a student" })).not.toBeInTheDocument();
  });

  it("uses a new key after starting over", async () => {
    const user = await open();
    const { sent } = payments(
      () => HttpResponse.error(),
      () => HttpResponse.error(),
    );
    await user.click(tuition());
    await user.click(post());
    await confirm(user);

    await user.click(await screen.findByRole("button", { name: "Start over" }));
    await waitFor(() => expect(tuition()).toBeEnabled());
    expect(tuition()).not.toBeChecked();
    await user.click(tuition());
    await user.click(post());
    await confirm(user);

    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1].key).not.toBe(sent[0].key);
  });

  it("shows why a payment was refused and lets it be corrected", async () => {
    const user = await open();
    payments(() => failure(422, "LINE_AMOUNT_EXCEEDS_OUTSTANDING", "Only 100.00 is outstanding."));
    await user.click(tuition());
    await user.click(post());
    await confirm(user);

    expect(await screen.findByRole("alert")).toHaveTextContent("Only 100.00 is outstanding.");
    expect(tuition()).toBeEnabled();
    expect(post()).toBeEnabled();
  });

  it("points to the receipt when the checkout was already used", async () => {
    const user = await open();
    payments(() =>
      HttpResponse.json(
        {
          error: {
            code: "IDEMPOTENCY_KEY_REUSED",
            message: "This checkout was already used for a payment.",
            details: { receipt_no: "REC-2026-0007" },
          },
        },
        { status: 409 },
      ),
    );
    await user.click(tuition());
    await user.click(post());
    await confirm(user);

    expect(await screen.findByRole("link", { name: "REC-2026-0007" })).toHaveAttribute(
      "href",
      "/receipts/REC-2026-0007",
    );
    expect(screen.queryByRole("button", { name: "Post payment" })).not.toBeInTheDocument();
  });

  it("opens straight on a student chosen elsewhere", async () => {
    signedInAs("cashier");
    counterBackend();
    renderStaff(<CollectScreen studentId={5} />);

    expect(await screen.findByText("SAMPLE-0005")).toBeInTheDocument();
  });
});
