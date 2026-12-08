import { screen } from "@testing-library/react";
import { HttpResponse } from "msw";
import { http } from "msw/http";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { receipt } from "@/test/collect";
import { location } from "@/test/navigation";
import { api, failure, server } from "@/test/server";
import { renderStaff, signedInAs } from "@/test/staff";

import { ReceiptView } from "./receipt-view";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);

const answers = (data: object) =>
  server.use(http.get(api("/receipts/REC-2026-0042"), () => HttpResponse.json({ data })));

describe("ReceiptView", () => {
  beforeEach(() => {
    location.pathname = "/receipts/REC-2026-0042";
  });

  it("shows a reprint as a duplicate, with no invented school name", async () => {
    signedInAs("cashier");
    answers({
      ...receipt,
      payment_mode: "cheque",
      cheque: { number: "004512", bank: "Sample Bank", date: "2026-12-08", status: "pending" },
    });
    renderStaff(<ReceiptView receiptNo="REC-2026-0042" duplicate />);

    expect(await screen.findByRole("heading", { name: "REC-2026-0042" })).toBeInTheDocument();
    expect(screen.getByText("Duplicate copy")).toBeInTheDocument();
    expect(screen.getByText("School name not set")).toBeInTheDocument();
    expect(screen.getByText("08-12-2026, 10:30 am")).toBeInTheDocument();
    expect(screen.getByText("Sample Tuition, April 2026")).toBeInTheDocument();
    expect(screen.getByText("004512, Sample Bank, 08-12-2026")).toBeInTheDocument();
    expect(screen.getByText("Awaiting clearance")).toBeInTheDocument();
    expect(screen.getByText("Sample Cashier", { selector: "dd" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Print" })).toBeInTheDocument();
  });

  it("explains a receipt that does not exist", async () => {
    signedInAs("cashier");
    server.use(
      http.get(api("/receipts/REC-2026-0042"), () => failure(404, "NOT_FOUND", "Not found.")),
    );
    renderStaff(<ReceiptView receiptNo="REC-2026-0042" duplicate />);

    expect(await screen.findByText("Not found.")).toBeInTheDocument();
  });
});
