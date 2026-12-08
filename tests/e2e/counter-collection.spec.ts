import { expect, test } from "@playwright/test";

// The cashier that `python -m app.seed_sample` creates on a throwaway database (see README.md).
const email = process.env.E2E_EMAIL;
const temporaryPassword = process.env.E2E_TEMP_PASSWORD;
const password = "playwright only passphrase";

test.skip(!email || !temporaryPassword, "E2E_EMAIL and E2E_TEMP_PASSWORD are not set");

test("a cashier takes a payment and prints the receipt using only the keyboard", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.addInitScript(() => {
    window.print = () => {
      document.body.dataset.printed = "yes";
    };
  });

  await page.goto("/login?next=/collect");
  await page.getByLabel("Email").fill(email!);
  // The `!` is safe: the skip above covers a missing value.
  await page.getByLabel("Password").fill(temporaryPassword!);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/change-password/);
  await page.getByLabel("Current password").fill(temporaryPassword!);
  await page.getByLabel("New password", { exact: true }).fill(password);
  await page.getByLabel("Repeat new password").fill(password);
  await page.keyboard.press("Enter");
  await expect(page).not.toHaveURL(/change-password/);
  await page.getByRole("link", { name: "Collect" }).press("Enter");

  const search = page.getByRole("combobox", { name: "Find a student" });
  await expect(search).toBeFocused();
  await page.keyboard.type("SAMPLE-0007");
  await expect(page.getByRole("option", { name: /Sample Student 007/ })).toBeVisible();
  await page.keyboard.press("Enter");

  const dues = page.getByRole("checkbox");
  await expect(dues.first()).toBeFocused();
  await page.keyboard.press("Space");
  // Past the amount just revealed, to the next due.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(dues.nth(1)).toBeFocused();
  await page.keyboard.press("Space");

  const total = page.getByRole("status", { name: "Total to take" });
  const taking = await total.innerText();
  expect(taking).not.toBe("₹0.00");

  const cash = page.getByRole("radio", { name: "Cash" });
  for (let step = 0; step < 40; step += 1) {
    if (await cash.evaluate((radio) => radio === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(cash).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "UPI" })).toBeChecked();
  await page.keyboard.press("Tab");
  await page.keyboard.type("SAMPLE-UPI-1");
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(taking);
  await expect(dialog.getByRole("button", { name: /^Take/ })).toBeFocused();
  await page.keyboard.press("Enter");

  const number = page.getByRole("heading", { name: /^REC-\d{4}-\d{4}$/ });
  await expect(number).toBeVisible();
  await expect(page.getByRole("row", { name: /Total/ })).toContainText(taking);
  await expect(page.getByRole("button", { name: "Print" })).toBeFocused();
  await page.keyboard.press("p");
  await expect(page.locator("body")).toHaveAttribute("data-printed", "yes");

  // On paper the menu, the top bar and the buttons are gone.
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Sign out" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Print" })).toBeHidden();
  await expect(number).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  const receiptNo = await number.innerText();
  await page.getByRole("link", { name: "Students" }).press("Enter");
  await page.getByLabel("Search").fill("SAMPLE-0007");
  await page.getByRole("link", { name: "Sample Student 007" }).press("Enter");
  await page.getByRole("link", { name: receiptNo }).press("Enter");
  await expect(page.getByText("Duplicate copy")).toBeVisible();

  expect(problems).toEqual([]);
});
