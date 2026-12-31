import fs from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { ON_CLOUDFLARE } from "./ledger";

/**
 * The Event Access offer as customers read it (founder brief 2026-10-17): $19.99 / $199 for up to five
 * matching operator contacts, the exact number per search, direct contact and quotes, an access fee
 * with no commission or markup, and no ownership claims. Desktop and phone widths.
 */
const A_LISTING = (JSON.parse(fs.readFileSync("src/lib/inventory/rides.json", "utf8")) as { rides: { id: string }[] }).rides[0].id;
const PHONE = { width: 390, height: 844 };

async function noSideScroll(page: Page, label: string) {
  const { scroll, client, wide } = await page.evaluate(() => {
    const client = document.documentElement.clientWidth;
    // The innermost elements that stick out, so a failure names the culprit.
    const wide = [...document.querySelectorAll("body *")]
      .filter((el) => el.getBoundingClientRect().right > client + 1 && ![...el.children].some((c) => c.getBoundingClientRect().right > client + 1))
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}${el.getAttribute("data-testid") ? `[data-testid=${el.getAttribute("data-testid")}]` : ""}.${String(el.getAttribute("class") ?? "").split(" ").slice(0, 3).join(".")} "${(el.textContent ?? "").trim().slice(0, 40)}"`);
    return { scroll: document.documentElement.scrollWidth, client, wide };
  });
  expect(scroll, `${label}: page wider than the phone screen; sticking out: ${wide.join(" | ")}`).toBeLessThanOrEqual(client);
}

test("connect page states both tiers, up to five contacts, direct quotes and no commission or markup", async ({ page }) => {
  await page.goto("/connect");
  const terms = page.getByTestId("connect-terms");
  await expect(terms).toContainText("$19.99 for up to 5 matching carnival ride operator contacts, for one event.");
  await expect(terms).toContainText("$199 for up to 5 matching Ferris wheel operator contacts (standard, giant or mini), for one event.");
  await expect(terms).toContainText("the offer states exactly how many contacts you get");
  await expect(terms).toContainText("You contact each operator directly, compare their quotes and arrange the rental with them");
  await expect(terms).toContainText("No commission or markup on the rental price.");
  await expect(terms.getByRole("link", { name: "how to tell a ride owner from a rental broker" })).toHaveAttribute("href", "/guides/ride-owner-vs-rental-broker");
  await expect(page.locator("main")).not.toContainText(/\b(own|owns) (and run )?(their|the) rides?\b/);
});

test("ride listing page: up to five contacts, direct quotes, no markup, guide link, no ownership claim", async ({ page }) => {
  await page.goto(`/s/${A_LISTING}`);
  const terms = page.getByTestId("access-terms");
  await expect(terms).toContainText(/direct contact details for up to 5 matching operators/);
  await expect(terms).toContainText("you see exactly how many match before you pay");
  await expect(terms).toContainText("no commission or markup on the rental price");
  await expect(page.getByRole("link", { name: "Ride owner vs. rental broker →" })).toHaveAttribute("href", "/guides/ride-owner-vs-rental-broker");
  await expect(page.locator("main")).not.toContainText(/operator (that|who) owns/);
});

test("phone layouts: connect, offer, ride page and guide fit the screen", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: PHONE, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  for (const [path, name] of [["/connect", "connect"], [`/s/${A_LISTING}`, "ride"], ["/guides/ride-owner-vs-rental-broker", "guide"], ["/", "home"]] as const) {
    await page.goto(path);
    await noSideScroll(page, path);
    await page.screenshot({ path: `test-results/mobile-${name}.png`, fullPage: false });
  }
  // A real offer for a search: the per-search box with the exact number of contacts.
  await page.goto("/ohio/columbus/ferris-wheel");
  await page.locator('[data-testid="ride-result"]').first().getByRole("link", { name: "Connect with operators" }).click();
  await page.fill("#eventDate", "2030-06-15");
  await page.fill("#city", "Columbus");
  await page.selectOption("#state", "OH");
  await page.fill("#email", "buyer@example.com");
  await page.getByRole("button", { name: "See matching operators" }).click();
  await expect(page).toHaveURL(/\/connect\/[0-9a-f-]{36}$/);
  const offer = page.getByTestId("offer");
  await expect(offer).toContainText(/Includes contact details for (5 of the \d+ matching operators, chosen by you|all \d+ matching operators)/);
  await expect(page.getByTestId("offer-contacts")).toHaveText(/^for [1-5] matching Ferris wheel operator contacts?$/);
  await expect(offer).toContainText("No commission or markup on the rental price.");
  // The price and the pay button come before the operator cards on a phone, and again after the last one.
  const y = async (id: string) => (await page.getByTestId(id).boundingBox())!.y;
  expect(await y("pay-button")).toBeLessThan(await y("match-list"));
  expect(await y("pay-button-end")).toBeGreaterThan(await y("match-list"));
  await expect(page.getByTestId("pay-button-end")).toContainText("$199");
  // Each locked operator says what kind of contact we hold, never the contact.
  expect(await page.getByTestId("contact-kinds").count()).toBe(await page.getByTestId("operator-match").count());
  await expect(page.getByTestId("contact-kinds").first()).toHaveText(/^We have their (phone|email|website)/);
  await expect(page.getByTestId("offer-assurances")).toContainText("Full refund within 14 days if you haven’t opened any contact");
  await noSideScroll(page, "/connect/[id]");
  await offer.screenshot({ path: "test-results/mobile-offer.png" });
  await ctx.close();
});

test("the Connect form asks only for the email, ride, city, state and date, email first", async ({ page }) => {
  await page.goto("/connect");
  const form = page.getByTestId("connect-form");
  const visible = await form.locator("input:not([type=hidden]), select").evaluateAll((els) => els.map((e) => e.id));
  expect(visible).toEqual(["email", "rideType", "city", "state", "eventDate"]);
  for (const gone of ["#eventType", "#zip", "#attendance", "#budgetUsd", "#rideClass"]) await expect(page.locator(gone)).toHaveCount(0);
  await expect(page.locator("#rideType option", { hasText: "Any kiddie ride" })).toHaveAttribute("value", "class:kiddie");
  // A page that already chose the ride doesn't ask again.
  await page.goto("/connect?type=carousel");
  expect(await page.getByTestId("connect-form").locator("input:not([type=hidden]), select").evaluateAll((els) => els.map((e) => e.id))).toEqual(["email", "city", "state", "eventDate"]);
});

test("a form mistake or an odd link never breaks the Connect page", async ({ page, request }) => {
  // The form's error redirect carries what the customer typed; the page says what to fix and keeps the place.
  const post = (form: Record<string, string>) => request.post("/api/access/start", { form: { email: "buyer@example.com", city: "St. Louis", state: "MO", ...form }, maxRedirects: 0 });
  const bad = (await post({ eventDate: "2020-01-01" })).headers()["location"];
  expect(bad).toContain("error=invalid&field=eventDate");
  expect((await post({ email: "nope" })).headers()["location"]).not.toContain("nope");
  await page.goto(bad);
  await expect(page.getByTestId("connect-form").getByRole("alert")).toHaveText("Choose a date from today on, or leave the date blank.");
  await expect(page.locator("#city")).toHaveValue("St. Louis");
  await expect(page.locator("#state")).toHaveValue("MO");
  for (const q of ["state=OH", "state=OH&city=Columbus", "state=ohio&city=New%20York", "state=zz&city=x", "state=%3Cb%3E", "state=ohio&state=texas", "error=invalid&field=constructor"]) expect((await request.get(`/connect?${q}`)).status(), q).toBe(200);
  // A link from a city page still says which page it came from.
  await page.goto("/connect?state=ohio&city=columbus");
  await expect(page.locator('input[name="sourcePath"]')).toHaveValue("/ohio/columbus");
  await expect(page.locator("#city")).toHaveValue("Columbus");
});

test("phone autofill: the email, city and state carry the hints phones use to fill them in", async ({ page }) => {
  test.skip(ON_CLOUDFLARE, "Cloudflare sets the location headers itself");
  await page.goto("/connect");
  const email = page.locator("#email");
  for (const [attr, value] of [["type", "email"], ["autocomplete", "email"], ["inputmode", "email"], ["autocapitalize", "none"], ["autocorrect", "off"], ["spellcheck", "false"]]) await expect(email).toHaveAttribute(attr, value);
  await expect(page.locator("#city")).toHaveAttribute("autocomplete", "address-level2");
  await expect(page.locator("#state")).toHaveAttribute("autocomplete", "address-level1");
  await expect(page.getByTestId("location-guess")).toHaveCount(0);
});

test("city and state are prefilled from the visitor's approximate location, and say so", async ({ browser }) => {
  test.skip(ON_CLOUDFLARE, "Cloudflare sets the location headers itself");
  const at = async (headers: Record<string, string>, path = "/connect?type=carousel") => {
    const ctx = await browser.newContext({ baseURL: "http://localhost:3100", extraHTTPHeaders: headers });
    const page = await ctx.newPage();
    await page.goto(path);
    return { page, ctx };
  };
  // A known city: both filled, with the note; the search goes through without typing either.
  const known = await at({ "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "OH", "x-vercel-ip-city": "Columbus" });
  await expect(known.page.locator("#city")).toHaveValue("Columbus");
  await expect(known.page.locator("#state")).toHaveValue("OH");
  await expect(known.page.getByTestId("location-guess")).toContainText("approximate location");
  await known.page.fill("#email", "ip-prefill@fastmail.com");
  await known.page.getByRole("button", { name: "See matching operators" }).click();
  await expect(known.page).toHaveURL(/\/connect\/[0-9a-f-]{36}$/);
  await expect(known.page.locator("main")).toContainText("Columbus, OH");
  await known.ctx.close();
  // A city we can't place: the state only.
  const unknown = await at({ "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "TX", "x-vercel-ip-city": "Nowhere%20Junction" });
  await expect(unknown.page.locator("#city")).toHaveValue("");
  await expect(unknown.page.locator("#state")).toHaveValue("TX");
  await unknown.ctx.close();
  // Outside the US: nothing.
  const abroad = await at({ "x-vercel-ip-country": "CA", "x-vercel-ip-country-region": "ON", "x-vercel-ip-city": "Toronto" });
  await expect(abroad.page.locator("#city")).toHaveValue("");
  await expect(abroad.page.locator("#state")).toHaveValue("");
  await abroad.ctx.close();
  // The page's own place wins over the visitor's location, without the note.
  const page = await at({ "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "OH", "x-vercel-ip-city": "Columbus" }, "/connect?state=texas&city=austin");
  await expect(page.page.locator("#city")).toHaveValue("Austin");
  await expect(page.page.locator("#state")).toHaveValue("TX");
  await expect(page.page.getByTestId("location-guess")).toHaveCount(0);
  await page.ctx.close();
});

test("the event date is optional: a search without one goes through and says so", async ({ page }) => {
  await page.goto("/connect?type=carousel");
  await expect(page.locator("#eventDate")).not.toHaveAttribute("required", /.*/);
  await page.fill("#city", "Columbus");
  await page.selectOption("#state", "OH");
  await page.fill("#email", "no-date@fastmail.com");
  await page.getByRole("button", { name: "See matching operators" }).click();
  await expect(page).toHaveURL(/\/connect\/[0-9a-f-]{36}$/);
  await expect(page.locator("main")).toContainText("Columbus, OH · date not set.");
  await expect(page.locator("main")).not.toContainText("null");
});
