import { expect, test } from "@playwright/test";
import { E2E_INTERNAL } from "../playwright.config";

/** The console's Operator contacts page: typing in a missing contact makes that operator sellable, and nothing typed is shown back. */
test("contacts console: login required; a contact typed in by hand counts at once", async ({ browser, page }) => {
  expect((await page.request.get("/internal/contacts")).status()).toBe(401);
  expect((await page.request.put("/internal/api/contacts", { data: {} })).status()).toBe(401);

  const ctx = await browser.newContext({ httpCredentials: E2E_INTERNAL, baseURL: "http://localhost:3100" });
  const team = await ctx.newPage();
  await team.goto("/internal/contacts");
  const summary = team.getByTestId("contacts-summary");
  const before = Number(/^(\d+) of/.exec((await summary.innerText()).trim())![1]);
  const row = team.getByTestId("missing-operator").first();
  const key = (await row.getAttribute("data-key"))!;
  await expect(row.getByRole("link")).toHaveAttribute("href", /^\/s\/[0-9a-f-]{36}$/);
  await row.getByRole("button", { name: "Add contact" }).click();
  const form = team.getByTestId("contact-form");
  await form.getByLabel("Company name").fill("E2E Typed Rides");
  await form.getByLabel("Phone").fill("555-0133");
  await form.getByRole("button", { name: "Save contact" }).click();
  await expect(form.getByTestId("contact-result")).toContainText("Include the area code");
  await form.getByLabel("Phone").fill("(614) 555-0133");
  await form.getByRole("button", { name: "Save contact" }).click();
  await expect(team.getByTestId("contact-result")).toContainText("can be sold now");
  await expect(summary).toContainText(`${before + 1} of`);
  await expect(team.locator(`[data-testid="missing-operator"][data-key="${key}"]`)).toHaveCount(0);
  await team.reload();
  expect(await team.content()).not.toMatch(/555-0133|E2E Typed Rides/);
  await ctx.close();
});
