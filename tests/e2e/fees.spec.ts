import { expect, test, type Page } from "@playwright/test";

// A freshly created admin on an empty throwaway database (see README.md).
const email = process.env.E2E_EMAIL;
const temporaryPassword = process.env.E2E_TEMP_PASSWORD;
const password = "playwright only passphrase";

test.skip(!email || !temporaryPassword, "E2E_EMAIL and E2E_TEMP_PASSWORD are not set");

async function save(page: Page, button = "Save") {
  await page.getByRole("dialog").getByRole("button", { name: button, exact: true }).click();
}

async function closed(page: Page) {
  await expect(page.getByRole("dialog")).toBeHidden();
}

test("fee setup, a student and their first invoice", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));

  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  // The `!` is safe: the skip above covers a missing value.
  await page.getByLabel("Password").fill(temporaryPassword!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/change-password$/);
  await page.getByLabel("Current password").fill(temporaryPassword!);
  await page.getByLabel("New password", { exact: true }).fill(password);
  await page.getByLabel("Repeat new password").fill(password);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page).toHaveURL(/\/home$/);

  await page.getByRole("link", { name: "Fee setup" }).click();
  await page.getByRole("button", { name: "Add year" }).click();
  await page.getByLabel("Label").fill("2026-27");
  await page.getByLabel("Starts on").fill("2026-04-01");
  await page.getByLabel("Ends on").fill("2027-03-31");
  await save(page);
  await closed(page);
  await page.getByRole("button", { name: "Make 2026-27 current" }).click();
  await save(page, "Make current");
  await closed(page);

  await page.getByRole("tab", { name: "Classes" }).click();
  await page.getByRole("button", { name: "Add class" }).click();
  await page.getByLabel("Name").fill("Sample Class 1");
  await page.getByLabel("Order").fill("1");
  await save(page);
  await closed(page);

  await page.getByRole("tab", { name: "Fee heads" }).click();
  await page.getByRole("button", { name: "Add fee head" }).click();
  await page.getByLabel("Name").fill("Sample Tuition");
  await save(page);
  await closed(page);

  await page.getByRole("tab", { name: "Fee amounts" }).click();
  const empty = page.getByRole("button", { name: "Sample Tuition for Sample Class 1: not set" });
  await empty.click();
  await page.getByLabel("Amount (₹)").fill("125000");
  await page.getByLabel("Due day of the month").fill("10");
  await save(page);
  await closed(page);
  const cell = page.getByRole("button", { name: /Sample Tuition for Sample Class 1: ₹1,25,000/ });
  await expect(cell).toBeVisible();

  await page.getByRole("link", { name: "Students" }).click();
  await page.getByRole("button", { name: "Add student" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Admission number").fill("SAMPLE-0001");
  await dialog.getByLabel("Student name").fill("Sample Student 001");
  await dialog.getByLabel("Class").selectOption({ label: "Sample Class 1" });
  await dialog.getByLabel("Parent phone").fill("98000 00001");
  await save(page);
  await closed(page);
  await expect(page.getByRole("button", { name: "Add student" })).toBeFocused();

  await page.getByRole("link", { name: "Invoices" }).click();
  await page.getByRole("button", { name: "Generate invoices" }).click();
  await dialog.getByLabel("Month").selectOption("2026-04");
  await save(page, "Generate");
  await expect(dialog.getByText("1 invoice created")).toBeVisible();
  await save(page, "Done");
  await closed(page);
  await expect(page.getByRole("button", { name: "Generate invoices" })).toBeFocused();
  await expect(page.getByRole("row", { name: /Sample Student 001/ })).toContainText("₹1,25,000.00");

  await page.getByRole("button", { name: "Generate invoices" }).click();
  await dialog.getByLabel("Month").selectOption("2026-04");
  await save(page, "Generate");
  await expect(dialog.getByText("0 invoices created")).toBeVisible();
  await save(page, "Done");

  // A billed amount is not overwritten: it gets a new version.
  await page.getByRole("link", { name: "Fee setup" }).click();
  await page.getByRole("tab", { name: "Fee amounts" }).click();
  await cell.click();
  await page.getByLabel("Amount (₹)").fill("130000");
  await save(page);
  await expect(page.getByText(/Saved as version 2/)).toBeVisible();

  await page.getByRole("link", { name: "Students" }).click();
  await page.getByLabel("Search").fill("sample stud");
  await page.getByRole("link", { name: "Sample Student 001" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Sample Student 001" })).toBeVisible();
  await expect(page.getByText("+919800000001")).toBeVisible();
  await expect(page.getByText(/^Overdue \d+ days$/)).toBeVisible();
  await page.getByRole("button", { name: "View invoice for April 2026" }).click();
  await expect(dialog).toContainText("₹1,25,000.00");

  expect(problems).toEqual([]);
});
