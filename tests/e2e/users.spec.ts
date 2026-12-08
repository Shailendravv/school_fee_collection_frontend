import { expect, test, type Page } from "@playwright/test";

// A freshly created admin on a throwaway database (see README.md).
const email = process.env.E2E_EMAIL;
const temporaryPassword = process.env.E2E_TEMP_PASSWORD;
const password = "playwright only passphrase";

// The `!` on these two below is safe: this guard skips the test when either is missing.
test.skip(!email || !temporaryPassword, "E2E_EMAIL and E2E_TEMP_PASSWORD are not set");

async function signIn(page: Page, address: string, secret: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(address);
  await page.getByLabel("Password").fill(secret);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function replacePassword(page: Page, temporary: string) {
  await expect(page).toHaveURL(/\/change-password$/);
  await page.getByLabel("Current password").fill(temporary);
  await page.getByLabel("New password", { exact: true }).fill(password);
  await page.getByLabel("Repeat new password").fill(password);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page).toHaveURL(/\/home$/);
}

async function chooseFor(page: Page, name: string, action: string) {
  await page.getByRole("button", { name: `Actions for ${name}` }).click();
  await page.getByRole("menuitem", { name: action }).click();
}

async function takePassword(page: Page): Promise<string> {
  const secret = await page.getByRole("dialog").locator("code").innerText();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  return secret;
}

test("an admin creates, resets and deactivates a staff account", async ({ page, browser }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  const run = Date.now();
  const name = `Sample Cashier ${run}`;
  const cashierEmail = `sample.cashier.${run}@example.test`;

  await signIn(page, email!, temporaryPassword!);
  await replacePassword(page, temporaryPassword!);
  await page.getByRole("link", { name: "Users" }).click();
  await expect(page.getByRole("heading", { name: "Users", level: 1 })).toBeVisible();

  await page.getByRole("button", { name: "Add user" }).click();
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email").fill(cashierEmail);
  await page.getByRole("button", { name: "Create user" }).click();
  const first = await takePassword(page);
  await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText("Temporary");
  // The keyboard goes back to where it was.
  await expect(page.getByRole("button", { name: "Add user" })).toBeFocused();

  const cashierContext = await browser.newContext();
  const cashier = await cashierContext.newPage();
  await signIn(cashier, cashierEmail, first);
  await replacePassword(cashier, first);
  await expect(cashier.getByRole("link", { name: "Users" })).toHaveCount(0);
  await cashier.goto("/settings/users");
  await expect(cashier.getByText("You don't have permission")).toBeVisible();

  await page.reload();
  await chooseFor(page, name, "Reset password");
  await page.getByRole("button", { name: "Reset password" }).click();
  const second = await takePassword(page);
  expect(second).not.toBe(first);
  await expect(page.getByRole("button", { name: `Actions for ${name}` })).toBeFocused();

  await chooseFor(page, name, "Deactivate");
  await page.getByRole("button", { name: "Deactivate account" }).click();
  await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText("Deactivated");

  // The signed-in cashier is put out at their next visit, and cannot get back in.
  await cashier.reload();
  await expect(cashier).toHaveURL(/\/login/);
  await signIn(cashier, cashierEmail, second);
  await expect(cashier.getByText("This account is deactivated.")).toBeVisible();

  await chooseFor(page, name, "Reactivate");
  await page.getByRole("button", { name: "Reactivate account" }).click();
  await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText("Active");

  await cashierContext.close();
  expect(problems).toEqual([]);
});
