import { describe, expect, it } from "vitest";

import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatMonth,
  fromPaise,
  monthsBetween,
  toMoney,
  toPaise,
} from "./format";

describe("formatMoney", () => {
  it("groups in the Indian way with two decimals", () => {
    expect(formatMoney("1234567.89")).toBe("₹12,34,567.89");
    expect(formatMoney("1000")).toBe("₹1,000.00");
    expect(formatMoney("0.00")).toBe("₹0.00");
  });

  it("keeps every paisa of an amount a float would round", () => {
    expect(formatMoney("9007199254.93")).toBe("₹9,00,71,99,254.93");
  });
});

describe("toMoney", () => {
  it("writes a typed amount as a two-decimal string", () => {
    expect(toMoney("1500")).toBe("1500.00");
    expect(toMoney(" 1,500.5 ")).toBe("1500.50");
    expect(toMoney("0")).toBe("0.00");
    expect(toMoney("007")).toBe("7.00");
  });

  it("refuses anything that is not a plain amount", () => {
    for (const typed of ["", "-1", "1.234", "1e3", "abc", "12345678901"]) {
      expect(toMoney(typed), typed).toBeNull();
    }
  });
});

describe("dates", () => {
  it("shows a date as day-month-year without shifting it", () => {
    expect(formatDate("2026-04-01")).toBe("01-04-2026");
  });

  it("names a billing month", () => {
    expect(formatMonth("2026-04")).toBe("April 2026");
    expect(formatMonth("2027-01")).toBe("January 2027");
  });

  it("lists every month of an academic year", () => {
    const months = monthsBetween("2026-04-01", "2027-03-31");

    expect(months).toHaveLength(12);
    expect(months[0]).toBe("2026-04");
    expect(months[9]).toBe("2027-01");
    expect(months[11]).toBe("2027-03");
  });
});

describe("paise", () => {
  it("adds money exactly, in whole paise", () => {
    expect(toPaise("1200.50")).toBe(120050);
    expect(toPaise("0.07")).toBe(7);
    expect(toPaise("0.10") + toPaise("0.20")).toBe(toPaise("0.30"));
  });

  it("turns paise back into a money string", () => {
    expect(fromPaise(120050)).toBe("1200.50");
    expect(fromPaise(7)).toBe("0.07");
  });
});

describe("formatDateTime", () => {
  it("shows a server time in India", () => {
    expect(formatDateTime("2026-12-07T20:00:00Z")).toBe("08-12-2026, 01:30 am");
  });
});
