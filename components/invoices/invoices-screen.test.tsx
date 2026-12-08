import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse } from "msw";
import { http } from "msw/http";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { location } from "@/test/navigation";
import { api, failure, server } from "@/test/server";
import { records, renderStaff, serves, signedInAs } from "@/test/staff";

import { InvoicesScreen } from "./invoices-screen";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);

const invoice = {
  id: 9,
  student_id: 5,
  student_name: "Sample Student 005",
  admission_no: "SAMPLE-0005",
  academic_year_id: 1,
  period_key: "2026-04",
  due_date: "2026-04-10",
  subtotal: "125000.00",
  discount_amount: "0.00",
  late_fee: "0.00",
  total_amount: "125000.00",
  status: "open",
};

function setup() {
  serves("/invoices", [invoice]);
  serves("/academic-years", [
    {
      id: 1,
      label: "2026-27",
      starts_on: "2026-04-01",
      ends_on: "2027-03-31",
      is_current: true,
    },
  ]);
  serves("/classes", [{ id: 11, name: "Sample Class 1", sort: 1 }]);
}

describe("InvoicesScreen", () => {
  beforeEach(() => {
    location.pathname = "/invoices";
  });

  it("shows a cashier the invoices but no generating", async () => {
    signedInAs("cashier");
    serves("/invoices", [invoice]);
    serves("/academic-years", []);
    renderStaff(<InvoicesScreen />);

    const row = (await screen.findByText("Sample Student 005")).closest("tr")!;
    expect(row).toHaveTextContent("April 2026");
    expect(row).toHaveTextContent("10-04-2026");
    expect(row).toHaveTextContent("₹1,25,000.00");
    expect(row).toHaveTextContent("Unpaid");
    expect(screen.queryByRole("button", { name: "Generate invoices" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Class")).not.toBeInTheDocument();
  });

  it("opens an invoice with its lines", async () => {
    signedInAs("cashier");
    serves("/invoices", [invoice]);
    serves("/academic-years", []);
    server.use(
      http.get(api("/invoices/9"), () =>
        HttpResponse.json({
          data: {
            ...invoice,
            lines: [
              {
                id: 1,
                fee_head_id: 21,
                description: "Sample Tuition",
                amount: "125000.00",
                line_type: "fee",
              },
            ],
          },
        }),
      ),
    );
    renderStaff(<InvoicesScreen />);

    await userEvent
      .setup()
      .click(await screen.findByRole("button", { name: "View invoice for Sample Student 005" }));

    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("Sample Tuition")).toBeInTheDocument();
  });

  it("generates a month inside the current year and reports every count", async () => {
    signedInAs("accountant");
    setup();
    const sent = records("post", "/invoices/generate", {
      created: 48,
      skipped_existing: 1,
      skipped_no_structure: 2,
      skipped_nothing_due: 3,
    });
    renderStaff(<InvoicesScreen />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Generate invoices" }));
    const dialog = screen.getByRole("dialog");
    await within(dialog).findByRole("option", { name: "January 2027" });
    await user.selectOptions(within(dialog).getByLabelText("Month"), "2027-01");
    expect(dialog).toHaveTextContent("can't be deleted");
    await user.click(within(dialog).getByRole("button", { name: "Generate" }));

    await waitFor(() =>
      expect(sent).toEqual([{ academic_year_id: 1, period_key: "2027-01", class_id: null }]),
    );
    expect(await within(dialog).findByText("48 invoices created")).toBeInTheDocument();
    expect(dialog).toHaveTextContent("1 already had one");
    expect(dialog).toHaveTextContent("3 had nothing due");
    expect(dialog).toHaveTextContent("2 students have no fee amounts set");
  });

  it("keeps the dialog open with the reason when generating fails", async () => {
    signedInAs("accountant");
    setup();
    server.use(
      http.post(api("/invoices/generate"), () =>
        failure(422, "INVALID_PERIOD", "Choose a month inside the academic year."),
      ),
    );
    renderStaff(<InvoicesScreen />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Generate invoices" }));
    const dialog = screen.getByRole("dialog");
    await within(dialog).findByRole("option", { name: "January 2027" });
    await user.selectOptions(within(dialog).getByLabelText("Month"), "2027-01");
    await user.click(within(dialog).getByRole("button", { name: "Generate" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("inside the academic year");
  });
});
