import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw/http";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { location } from "@/test/navigation";
import { api, failure, server } from "@/test/server";
import { records, renderStaff, serves, signedInAs } from "@/test/staff";

import { FeeSetupScreen } from "./fee-setup-screen";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);

const year = {
  id: 1,
  label: "2026-27",
  starts_on: "2026-04-01",
  ends_on: "2027-03-31",
  is_current: true,
};
const nextYear = {
  id: 2,
  label: "2027-28",
  starts_on: "2027-04-01",
  ends_on: "2028-03-31",
  is_current: false,
};
const classOne = { id: 11, name: "Sample Class 1", sort: 1 };
const tuition = { id: 21, name: "Sample Tuition", frequency: "monthly", is_active: true };
const exam = { id: 22, name: "Sample Exam", frequency: "annual", is_active: true };
const structure = {
  id: 31,
  academic_year_id: 1,
  class_id: 11,
  category: "general",
  fee_head_id: 21,
  amount: "1200.00",
  due_day: 10,
  version: 2,
};

function school() {
  serves("/academic-years", [nextYear, year]);
  serves("/classes", [classOne]);
  serves("/fee-heads", [exam, tuition]);
  serves("/fee-structures", [
    structure,
    { ...structure, id: 30, version: 1, amount: "1000.00" },
    { ...structure, id: 32, category: "scholarship", version: 1, amount: "600.00" },
  ]);
}

async function open(tab: string) {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("tab", { name: tab }));
  return user;
}

describe("FeeSetupScreen", () => {
  beforeEach(() => {
    location.pathname = "/settings/fees";
  });

  it("is closed to cashiers and asks the server for nothing", async () => {
    signedInAs("cashier");
    renderStaff(<FeeSetupScreen />);

    expect(await screen.findByText(/don't have permission/)).toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
  });

  it("lists years and lets an accountant add one but not switch the current year", async () => {
    signedInAs("accountant");
    school();
    const sent = records("post", "/academic-years", nextYear, 201);
    renderStaff(<FeeSetupScreen />);

    const row = (await screen.findByRole("cell", { name: /2026-27/ })).closest("tr")!;
    expect(row).toHaveTextContent("01-04-2026");
    expect(row).toHaveTextContent("Current");
    expect(screen.queryByRole("button", { name: /Make .* current/ })).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Add year" }));
    await user.type(screen.getByLabelText("Label"), "2028-29");
    await user.type(screen.getByLabelText("Starts on"), "2028-04-01");
    await user.type(screen.getByLabelText("Ends on"), "2029-03-31");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(sent).toEqual([{ label: "2028-29", starts_on: "2028-04-01", ends_on: "2029-03-31" }]),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("lets an admin make another year current after confirming", async () => {
    signedInAs("admin");
    school();
    const sent = records("patch", "/academic-years/2", { ...nextYear, is_current: true });
    renderStaff(<FeeSetupScreen />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Make 2027-28 current" }));
    expect(sent).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Make current" }));

    await waitFor(() => expect(sent).toEqual([{ is_current: true }]));
  });

  it("shows the server's reason in the dialog when a class cannot be added", async () => {
    signedInAs("accountant");
    school();
    server.use(
      http.post(api("/classes"), () =>
        failure(409, "CLASS_EXISTS", "A class with that name already exists."),
      ),
    );
    renderStaff(<FeeSetupScreen />);
    const user = await open("Classes");

    await user.click(await screen.findByRole("button", { name: "Add class" }));
    await user.type(screen.getByLabelText("Name"), "Sample Class 1");
    await user.type(screen.getByLabelText("Order"), "1");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("already exists");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("does not offer term fees and retires a fee head instead of deleting it", async () => {
    signedInAs("accountant");
    school();
    const sent = records("patch", "/fee-heads/21", { ...tuition, is_active: false });
    renderStaff(<FeeSetupScreen />);
    const user = await open("Fee heads");

    await user.click(await screen.findByRole("button", { name: "Add fee head" }));
    const options = within(screen.getByLabelText("How often")).getAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      "Monthly",
      "Quarterly",
      "Annual",
      "One-time",
    ]);
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await user.click(screen.getByRole("button", { name: "Stop using Sample Tuition" }));
    await user.click(screen.getByRole("button", { name: "Stop using it" }));

    await waitFor(() => expect(sent).toEqual([{ is_active: false }]));
  });

  it("shows the latest amounts of the current year for the chosen category", async () => {
    signedInAs("accountant");
    school();
    renderStaff(<FeeSetupScreen />);
    const user = await open("Fee amounts");

    const cell = await screen.findByRole("button", {
      name: "Sample Tuition for Sample Class 1: ₹1,200.00",
    });
    expect(cell).toBeInTheDocument();
    expect(screen.getByLabelText("Academic year")).toHaveValue("1");

    await user.selectOptions(screen.getByLabelText("Category"), "scholarship");

    expect(
      await screen.findByRole("button", { name: "Sample Tuition for Sample Class 1: ₹600.00" }),
    ).toBeInTheDocument();
  });

  it("adds an amount where there is none, sending money as text", async () => {
    signedInAs("accountant");
    school();
    const sent = records("post", "/fee-structures", { ...structure, version: 1 }, 201);
    renderStaff(<FeeSetupScreen />);
    const user = await open("Fee amounts");

    await user.click(
      await screen.findByRole("button", { name: "Sample Exam for Sample Class 1: not set" }),
    );
    await user.type(screen.getByLabelText("Amount (₹)"), "500");
    await user.type(screen.getByLabelText("Due day of the month"), "15");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(sent).toEqual([
        {
          academic_year_id: 1,
          class_id: 11,
          category: "general",
          fee_head_id: 22,
          amount: "500.00",
          due_day: 15,
        },
      ]),
    );
  });

  it("says so when changing a billed amount starts a new version", async () => {
    signedInAs("accountant");
    school();
    const sent = records(
      "patch",
      "/fee-structures/31",
      { ...structure, id: 33, amount: "1300.00", version: 3 },
      201,
    );
    renderStaff(<FeeSetupScreen />);
    const user = await open("Fee amounts");

    await user.click(
      await screen.findByRole("button", {
        name: "Sample Tuition for Sample Class 1: ₹1,200.00",
      }),
    );
    await user.clear(screen.getByLabelText("Amount (₹)"));
    await user.type(screen.getByLabelText("Amount (₹)"), "1300");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText(/invoices already issued keep the old amount/i)).toBeVisible();
    expect(sent).toEqual([{ amount: "1300.00" }]);
  });

  it("refuses an amount or due day the server would reject", async () => {
    signedInAs("accountant");
    school();
    renderStaff(<FeeSetupScreen />);
    const user = await open("Fee amounts");

    await user.click(
      await screen.findByRole("button", { name: "Sample Exam for Sample Class 1: not set" }),
    );
    await user.type(screen.getByLabelText("Amount (₹)"), "10.555");
    await user.type(screen.getByLabelText("Due day of the month"), "29");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText(/Enter an amount/)).toBeInTheDocument();
    expect(screen.getByText("Enter a day from 1 to 28.")).toBeInTheDocument();
  });
});
