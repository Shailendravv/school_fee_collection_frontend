import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse } from "msw";
import { http } from "msw/http";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { location } from "@/test/navigation";
import { api, failure, server } from "@/test/server";
import { records, renderStaff, serves, signedInAs } from "@/test/staff";

import { StudentProfile } from "./student-profile";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);

const student = {
  id: 5,
  admission_no: "SAMPLE-0005",
  name: "Sample Student 005",
  class_id: 11,
  class: "Sample Class 1",
  section: "A",
  parent_name: "Sample Parent",
  parent_phone: "+919800000005",
  category: "general",
  status: "active",
};
const dues = {
  student_id: 5,
  total_outstanding: "2400.00",
  lines: [
    {
      invoice_line_id: 1,
      invoice_id: 9,
      fee_head: "Sample Tuition",
      description: "Sample Tuition",
      period_key: "2026-04",
      due_date: "2026-04-10",
      amount: "1200.00",
      outstanding: "1200.00",
      line_type: "fee",
      overdue_days: 242,
    },
    {
      invoice_line_id: 2,
      invoice_id: 10,
      fee_head: "Sample Tuition",
      description: "Sample Tuition",
      period_key: "2026-12",
      due_date: "2026-12-10",
      amount: "1200.00",
      outstanding: "1200.00",
      line_type: "fee",
      overdue_days: 0,
    },
  ],
};

function backend() {
  server.use(
    http.get(api("/students/5"), () => HttpResponse.json({ data: student })),
    http.get(api("/students/5/dues"), () => HttpResponse.json({ data: dues })),
  );
  serves("/invoices", []);
  serves("/students/5/receipts", []);
}

describe("StudentProfile", () => {
  beforeEach(() => {
    location.pathname = "/students/5";
  });

  it("shows the student and what is owed, with overdue in words", async () => {
    signedInAs("cashier");
    backend();
    renderStaff(<StudentProfile id={5} />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Sample Student 005" }),
    ).toBeInTheDocument();
    expect(screen.getByText("+919800000005")).toBeInTheDocument();
    expect(await screen.findByText("₹2,400.00")).toBeInTheDocument();
    expect(screen.getByText("Overdue 242 days")).toBeInTheDocument();
    expect(screen.getByText("Due 10-12-2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
  });

  it("lists receipts and offers to take a payment", async () => {
    signedInAs("cashier");
    backend();
    serves("/students/5/receipts", [
      {
        receipt_no: "REC-2026-0042",
        issued_at: "2026-12-08T05:00:00Z",
        payment_mode: "upi",
        total: "1200.00",
      },
    ]);
    renderStaff(<StudentProfile id={5} />);

    const link = await screen.findByRole("link", { name: "REC-2026-0042" });
    expect(link).toHaveAttribute("href", "/receipts/REC-2026-0042");
    expect(link.closest("tr")).toHaveTextContent("UPI");
    expect(link.closest("tr")).toHaveTextContent("₹1,200.00");
    expect(await screen.findByRole("link", { name: "Collect payment" })).toHaveAttribute(
      "href",
      "/collect?student=5",
    );
  });

  it("sends only what changed, clearing an emptied detail", async () => {
    signedInAs("accountant");
    backend();
    serves("/classes", [{ id: 11, name: "Sample Class 1", sort: 1 }]);
    const sent = records("patch", "/students/5", student);
    renderStaff(<StudentProfile id={5} />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).queryByLabelText("Admission number")).not.toBeInTheDocument();
    await within(dialog).findByRole("option", { name: "Sample Class 1" });
    await user.clear(within(dialog).getByLabelText("Parent or guardian"));
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(sent).toEqual([{ parent_name: null }]));
  });

  it("deactivates after confirming", async () => {
    signedInAs("admin");
    backend();
    const sent = records("patch", "/students/5", { ...student, status: "inactive" });
    renderStaff(<StudentProfile id={5} />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Deactivate" }));
    await user.click(screen.getByRole("button", { name: "Deactivate student" }));

    await waitFor(() => expect(sent).toEqual([{ status: "inactive" }]));
  });

  it("explains a student that does not exist", async () => {
    signedInAs("cashier");
    server.use(
      http.get(api("/students/5"), () => failure(404, "NOT_FOUND", "Not found.")),
      http.get(api("/students/5/dues"), () => failure(404, "NOT_FOUND", "Not found.")),
    );
    serves("/invoices", []);
    serves("/students/5/receipts", []);
    renderStaff(<StudentProfile id={5} />);

    expect(await screen.findByText("Not found.")).toBeInTheDocument();
  });
});
