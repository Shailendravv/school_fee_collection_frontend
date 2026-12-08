const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const monthName = new Intl.DateTimeFormat("en-IN", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Money arrives as a decimal string and stays one: Intl reads it without going through a float. */
export function formatMoney(amount: string): string {
  return rupees.format(amount as Intl.StringNumericLiteral);
}

/** What someone typed, as the two-decimal string the API wants. Null if it is not an amount. */
export function toMoney(typed: string): string | null {
  const match = /^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(typed.replaceAll(",", "").trim());
  if (!match) return null;
  const whole = match[1].replace(/^0+(?=\d)/, "");
  return `${whole}.${(match[2] ?? "").padEnd(2, "0")}`;
}

/** "2026-04-01" to "01-04-2026". Done on the text, so no time zone can move the day. */
export function formatDate(isoDate: string): string {
  return isoDate.split("-").reverse().join("-");
}

/** "2026-04" to "April 2026". */
export function formatMonth(periodKey: string): string {
  return monthName.format(new Date(`${periodKey}-01T00:00:00Z`));
}

/** Every "YYYY-MM" from the first date's month to the last date's month. */
export function monthsBetween(startsOn: string, endsOn: string): string[] {
  const end = endsOn.slice(0, 7);
  const months: string[] = [];
  let [year, month] = startsOn.split("-").map(Number);
  for (;;) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    if (key > end) return months;
    months.push(key);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
}

/** A two-decimal money string as whole paise, so amounts can be added without rounding. */
export function toPaise(amount: string): number {
  const [whole, paise = ""] = amount.split(".");
  return Number(whole) * 100 + Number(paise.padEnd(2, "0"));
}

export function fromPaise(paise: number): string {
  return `${Math.floor(paise / 100)}.${String(paise % 100).padStart(2, "0")}`;
}

const indianTime = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h12",
});

/** A server timestamp as "08-12-2026, 10:30 am" in India. */
export function formatDateTime(isoTime: string): string {
  const parts = Object.fromEntries(
    indianTime.formatToParts(new Date(isoTime)).map((part) => [part.type, part.value]),
  );
  const half = parts.dayPeriod.toLowerCase();
  return `${parts.day}-${parts.month}-${parts.year}, ${parts.hour}:${parts.minute} ${half}`;
}
