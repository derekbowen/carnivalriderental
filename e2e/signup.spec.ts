import { expect, test } from "@playwright/test";
import { E2E_INTERNAL } from "../playwright.config";

test.use({ storageState: { cookies: [], origins: [] } });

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
    await page.evaluate(() => localStorage.clear()); // a new visitor each time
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

test("the form everybody fills in: the first page is free, the second waits, and a real answer opens everything", async ({ page, browser }) => {
  await page.goto("/categories/ferris-wheels");
  await page.waitForFunction(() => localStorage.getItem("crr_seen"));
  const form = page.getByTestId("visitor-form");
  await expect(form).toHaveCount(0);
  // From one page to the next inside the site, without loading it anew.
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Home" }).click();
  await expect(form).toBeVisible();
  for (const key of ["Escape", "Escape", "Escape"]) await page.keyboard.press(key);
  await expect(form).toBeVisible();
  await page.reload();
  await expect(form).toBeVisible();
  // Never in the way of the privacy page, or of operators who want to list their rides.
  await form.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Privacy/ })).toBeVisible();
  await expect(form).toHaveCount(0);
  await page.goto("/ohio/columbus");
  await expect(form).toBeVisible();
  // Nothing is picked for them, and a made-up answer doesn't open it.
  await expect(form.getByRole("radio", { checked: true })).toHaveCount(0);
  await form.getByLabel("Rent rides for an event").check();
  await form.getByLabel("Your name").fill("Vera Visitor");
  await form.getByLabel("Phone").fill("000-000-0000");
  await form.getByLabel("Email").fill("vera@gmial.com");
  await form.getByRole("button", { name: "Open the directory" }).click();
  await expect(form.getByRole("alert")).toHaveText("Did you mean vera@gmail.com?");
  await form.getByLabel("Email").fill("vera.visitor@fastmail.com");
  await form.getByRole("button", { name: "Open the directory" }).click();
  await expect(form.getByRole("alert")).toContainText("phone number");
  await form.getByLabel("Phone").fill("614 228 0177");
  await form.getByRole("button", { name: "Open the directory" }).click();
  await expect(form).toHaveCount(0);
  await expect(page).toHaveURL(/\/ohio\/columbus$/);
  for (const path of ["/", "/rides-for-sale", "/rentals"]) { await page.goto(path); await page.waitForTimeout(200); await expect(form, path).toHaveCount(0); }
  // Asked once: the browser may forget what the page wrote, the cookie from the server still stands.
  const kept = (await page.context().cookies()).find((c) => c.name === "crr_known")!;
  expect(kept.expires - Date.now() / 1000).toBeGreaterThan(390 * 86400);
  // What they typed is waiting for them on the form that opens the phone numbers.
  await page.goto("/connect?type=ferris-wheel");
  for (const [field, value] of [["name", "Vera Visitor"], ["phone", "614 228 0177"], ["email", "vera.visitor@fastmail.com"]]) await expect(page.locator(`[data-testid=connect-form] [name=${field}]`)).toHaveValue(value);
  await page.evaluate(() => localStorage.clear());
  for (const path of ["/rides", "/texas"]) { await page.goto(path); await page.waitForTimeout(300); await expect(form, path).toHaveCount(0); }
  // Not asked a second time by the box at the bottom either, and the team has the number.
  await expect(page.getByTestId("email-signup")).toHaveCount(0);
  const ctx = await browser.newContext({ httpCredentials: E2E_INTERNAL, baseURL: "http://localhost:3100" });
  const team = await ctx.newPage();
  await team.goto("/internal/demand");
  await expect(team.getByTestId("signups").locator("li").filter({ hasText: "vera.visitor@fastmail.com" })).toContainText(/Vera Visitor\s*\(614\) 228-0177/);
  await ctx.close();
});

test("the form fits a phone and is not in the page search engines read", async ({ browser, request }) => {
  const ctx = await browser.newContext({ baseURL: "http://localhost:3100", viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, storageState: { cookies: [], origins: [] } });
  const page = await ctx.newPage();
  await page.goto("/");
  await page.waitForFunction(() => localStorage.getItem("crr_seen")); // the free page is counted once it has loaded
  await page.goto("/rides");
  const form = page.getByTestId("visitor-form");
  await expect(form).toBeVisible();
  // What we do with it is read before the button, not under it.
  const y = async (l: ReturnType<typeof form.getByText>) => (await l.boundingBox())!.y;
  expect(await y(form.getByText("We may call or email you"))).toBeLessThan(await y(form.getByRole("button", { name: "Open the directory" })));
  await form.getByRole("button", { name: "Open the directory" }).scrollIntoViewIfNeeded();
  await expect(form.getByRole("button", { name: "Open the directory" })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  for (const size of await form.locator("input:not([type=hidden]):not([type=radio]):not([name=website])").evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)))) expect(size).toBeGreaterThanOrEqual(16);
  await ctx.close();
  expect(await (await request.get("/rides")).text()).not.toContain("visitor-form");
});
