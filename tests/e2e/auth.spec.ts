import { expect, test } from "@playwright/test";

// A freshly created admin: `python -m app.cli create-admin` prints the temporary password.
const email = process.env.E2E_EMAIL;
const temporaryPassword = process.env.E2E_TEMP_PASSWORD;
const newPassword = "playwright only passphrase";

// The `!` on these two below is safe: this guard skips the test when either is missing.
test.skip(!email || !temporaryPassword, "E2E_EMAIL and E2E_TEMP_PASSWORD are not set");

test("first sign-in, forced password change, reload and sign out", async ({ page, context }) => {
  await page.goto("/home");
  await expect(page).toHaveURL(/\/login\?next=%2Fhome$/);

  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill("definitely not it");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "incorrect" })).toBeVisible();

  await page.getByLabel("Password").fill(temporaryPassword!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/change-password$/);

  await page.getByLabel("Current password").fill(temporaryPassword!);
  await page.getByLabel("New password", { exact: true }).fill(newPassword);
  await page.getByLabel("Repeat new password").fill(newPassword);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByRole("heading", { name: "You are signed in" })).toBeVisible();

  const cookie = (await context.cookies()).find((item) => item.name === "el_refresh");
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/api/v1/auth" });
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);

  // The token lives in memory, so these only work if the cookie restores the session.
  await page.reload();
  await expect(page.getByRole("heading", { name: "You are signed in" })).toBeVisible();
  const secondTab = await context.newPage();
  await Promise.all([page.reload(), secondTab.goto("/home")]);
  await expect(secondTab.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await secondTab.close();
  await page.reload();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/home");
  await expect(page).toHaveURL(/\/login\?next=%2Fhome$/);
});
