import { expect, test } from "@playwright/test";
import { E2E_INTERNAL } from "../playwright.config";

/** The sign-up box at the bottom of public pages: says what it is for, keeps the reasons apart, and the team sees who came for what. */
test("email sign-up: pick why you are here, land on the right next step, show up on the team's page", async ({ page, browser }) => {
  for (const [from, pick, email, next] of [
    ["/categories/ferris-wheels", "Rent rides for an event", "e2e-rent@fastmail.com", "/connect"],
    ["/rides-for-sale", "Buy or sell equipment", "e2e-equipment@fastmail.com", "/rides-for-sale"],
    ["/guides/how-to-rent-carnival-rides", "Just look around", "e2e-looking@fastmail.com", "/rides"],
  ]) {
    await page.goto(from);
    const box = page.getByTestId("email-signup");
    // Nothing is picked for them, or the lists would be wrong.
    await expect(box.getByRole("radio", { checked: true })).toHaveCount(0);
    await box.getByLabel(pick).check();
    await box.getByLabel("Your email").fill(email);
    await box.getByLabel("Your state (optional)").selectOption("OH");
    await box.getByRole("button", { name: "Sign me up" }).click();
    await expect(page.getByTestId("signed-up")).toBeVisible();
    await expect(page.getByRole("main").getByRole("link").first()).toHaveAttribute("href", next);
    await expect(page.getByTestId("email-signup")).toHaveCount(0);
  }
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");

  const ctx = await browser.newContext({ httpCredentials: E2E_INTERNAL, baseURL: "http://localhost:3100" });
  const team = await ctx.newPage();
  await team.goto("/internal/demand");
  const row = team.getByTestId("signups").locator("li").filter({ hasText: "e2e-rent@fastmail.com" });
  await expect(row).toContainText("Rent rides for an event, OH");
  await expect(row).toContainText("/categories/ferris-wheels");
  expect(await (await ctx.request.get("/internal/api/demand?what=signups&days=30")).text()).toContain("e2e-equipment@fastmail.com");
  await ctx.close();
});

test("email sign-up: a wrong address is refused in words, a robot is not saved, and it stays off pages with their own form", async ({ request, page }) => {
  const send = (form: Record<string, string>) => request.post("/api/signup", { headers: { Accept: "application/json" }, form });
  const bad = await send({ email: "nope", kind: "rent" });
  expect(bad.status()).toBe(422);
  expect((await bad.json()).error).toMatch(/email address/);
  expect((await send({ email: "x@fastmail.com", kind: "something" })).status()).toBe(422);
  expect((await send({ email: "robot@fastmail.com", kind: "rent", website: "http://spam.test" })).ok()).toBe(true);
  for (const path of ["/connect", "/rides-for-sale/place-an-ad"]) {
    await page.goto(path);
    await expect(page.getByTestId("email-signup"), path).toHaveCount(0);
  }
});
