import { expect, test } from "@playwright/test";
import { E2E_INTERNAL } from "../playwright.config";
import { ledger } from "./ledger";
import { SALE_ADS } from "./sale-ads";

/**
 * Rides for sale, its own side of the site (founder decision 2026-12-31): own tab, menu and footer, a page for every
 * ad with a plain-English explanation, facts and a link only, and a form for buyers. The ads are made up (sale-ads.ts).
 */
const [WHEEL, SCOOTER, FRYER, GONE] = SALE_ADS;
const WHEEL_PATH = "/rides-for-sale/carnival-rides/";

test("two sides that don't mix: tabs, menu, footer and lists", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("side-tabs").getByRole("link", { name: "Rent rides" })).toHaveAttribute("aria-current", "true");
  await expect(page.locator("main")).not.toContainText(WHEEL.title);
  await page.getByTestId("side-tabs").getByRole("link", { name: "Rides for sale" }).click();
  await expect(page).toHaveURL(/\/rides-for-sale$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Carnival rides and equipment for sale");
  // The rental menu, search and footer columns are gone on this side.
  const chrome = `${await page.getByRole("banner").innerText()}\n${await page.getByRole("contentinfo").innerText()}`;
  expect(chrome).not.toMatch(/Connect with operators|Find a ride|Carnival ride rentals by state|Popular cities/);
  await expect(page.locator('main a[href^="/s/"], main a[href^="/connect"]')).toHaveCount(0);
  await expect(page.getByTestId("sale-card").first()).toBeVisible();
  await page.goto("/ohio/columbus");
  await expect(page.locator('main a[href^="/rides-for-sale/"]')).toHaveCount(0);
});

test("the industry directory is a third side: parks, insurers, ride makers, game suppliers", async ({ page }) => {
  await page.goto("/rides-for-sale");
  await page.getByTestId("side-tabs").getByRole("link", { name: "Industry" }).click();
  await expect(page).toHaveURL(/\/industry$/);
  await expect(page.getByTestId("side-tabs").getByRole("link", { name: "Industry" })).toHaveAttribute("aria-current", "true");
  for (const name of ["Amusement parks", "Insurance", "Ride makers", "Game suppliers"]) await expect(page.getByRole("contentinfo").or(page.getByRole("banner")).getByRole("link", { name }).first()).toBeAttached();
  await page.goto("/industry/amusement-parks/california");
  await expect(page.getByTestId("parks").getByRole("listitem").filter({ hasText: "Santa Cruz Beach Boardwalk" }).getByRole("link")).toHaveAttribute("rel", /nofollow/);
  await page.goto("/industry/ride-insurance");
  expect(await page.getByTestId("companies").getByRole("listitem").count()).toBeGreaterThan(20);
  await expect(page.locator('main a[href^="/s/"], main a[href^="/rides-for-sale"]')).toHaveCount(0);
  // Insurance by state, and the short address people can say out loud.
  await page.getByTestId("insurance-states").getByRole("link", { name: "California" }).click();
  await expect(page).toHaveURL(/\/industry\/ride-insurance\/california$/);
  await expect(page.getByTestId("ride-law")).toBeVisible();
  for (const short of ["/insurance/ca", "/insurance/california", "/industry/ride-insurance/ca"]) {
    await page.goto(short);
    await expect(page).toHaveURL(/\/industry\/ride-insurance\/california$/);
  }
  // "What do you need insured?" keeps only the companies that name it, and each one has a page.
  const shown = page.locator('[data-testid="insurer"]:visible');
  const everything = await shown.count();
  await page.getByTestId("insured-filter").getByText("Bounce houses", { exact: true }).click();
  expect(await shown.count()).toBeLessThan(everything);
  for (const covers of await shown.evaluateAll((cards) => cards.map((c) => c.getAttribute("data-covers")))) expect(covers).toContain("bounce-houses");
  const name = (await shown.first().getByRole("link").first().innerText()).trim();
  await shown.first().getByRole("link").first().click();
  await expect(page).toHaveURL(/\/industry\/insurance-companies\/[a-z0-9-]+$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expect(page.getByTestId("insurer-facts")).toBeVisible();
  await page.getByTestId("insures").getByRole("link", { name: "Bounce houses" }).click();
  await expect(page).toHaveURL(/\/industry\/insurance-for\/bounce-houses$/);
  await expect(page.getByTestId("insurer").filter({ hasText: name })).toHaveCount(1);
  for (const gone of ["/industry/nothing", "/industry/amusement-parks/nowhere", "/industry/ride-insurance/nowhere", "/industry/insurance-companies/nobody", "/industry/insurance-for/nothing"]) expect((await page.goto(gone))?.status()).toBe(404);
});

test("every ad has a page: price, date, what the thing is, what others ask, and a link to the seller's ad", async ({ page, request }) => {
  await page.goto("/rides-for-sale/carnival-rides");
  await expect(page.getByTestId("sale-card").filter({ hasText: FRYER.title })).toHaveCount(0);
  await expect(page.getByTestId("sale-rates")).toContainText(/Ferris wheels\s*6 out there\s*\$[\d,]+ to \$[\d,]+/);
  expect((await page.getByTestId("sale-rates").boundingBox())!.y).toBeLessThan((await page.getByTestId("sale-list").boundingBox())!.y);
  await expect(page.getByTestId("card-rate").first()).toContainText(/Going rate \$[\d,]+ to \$[\d,]+ from 5 others/);
  await page.getByTestId("sale-card").filter({ hasText: WHEEL.title }).click();
  await expect(page).toHaveURL(new RegExp(WHEEL_PATH));
  await expect(page.getByTestId("sale-title")).toHaveText(WHEEL.title);
  await expect(page.locator("main")).toContainText("$185,000");
  await expect(page.getByTestId("sale-facts")).toBeVisible();
  // What the others ask and how many there are, before the facts; on the cards and at the top of the section too.
  const value = page.getByTestId("sale-value");
  await expect(value).toContainText(/Half ask between\s*\$[\d,]+ to \$[\d,]+\s*Others out there\s*5/);
  await expect(value).toContainText("These are asking prices, not what they sold for");
  expect((await value.boundingBox())!.y).toBeLessThan((await page.getByTestId("sale-facts").boundingBox())!.y);
  expect((await page.getByTestId("sale-explained").innerText()).length).toBeGreaterThan(300);
  // The ad opens through our counter; only its own address is ever a destination.
  const see = page.getByTestId("sale-see-photos").first();
  await expect(see).toHaveText(/See this one.s photos/);
  expect(await see.getAttribute("href")).toContain("/api/sale/go?ad=");
  const go = page.getByTestId("sale-go");
  await expect(go).toHaveAttribute("rel", /nofollow/);
  const res = await request.get((await go.getAttribute("href"))!, { maxRedirects: 0 });
  expect(res.headers()["location"]).toBe(WHEEL.url);
  expect((await request.get("/api/sale/go?ad=u0000000", { maxRedirects: 0 })).headers()["location"]).toBe("/rides-for-sale");
  expect((await request.get("/api/sale/go?ad=https://evil.example", { maxRedirects: 0 })).headers()["location"]).toBe("/rides-for-sale");
  // One address per ad: another spelling goes there for good.
  const url = new URL(page.url()).pathname;
  const other = await request.get(url.replace(/[^/]+$/, `old-title-${WHEEL.id}`), { maxRedirects: 0 });
  expect(other.status()).toBe(308);
  expect(other.headers()["location"]).toContain(url);
  // An ad that is gone from its source says so and offers others instead of the link.
  await page.goto(`/rides-for-sale/kiddie-rides/x-${GONE.id}`);
  await expect(page.getByTestId("sale-ended")).toBeVisible();
  await expect(page.getByTestId("sale-go")).toHaveCount(0);
  expect((await request.get("/rides-for-sale/not-a-section")).status()).toBe(404);
  // No operator or seller contact, and no rental link, in an ad's page.
  await page.goto(url);
  expect(await page.content()).not.toMatch(/tel:|mailto:(?!support@|claims@|hello@)/);
  await expect(page.locator("main")).not.toContainText(SCOOTER.url);
});

test("buyers tell us what they want, and the team sees it with the renters, behind the login", async ({ page, browser }) => {
  expect((await page.request.get("/internal/demand")).status()).toBe(401);
  expect((await page.request.get("/internal/api/demand?what=buyers&days=30")).status()).toBe(401);

  await page.goto("/rides-for-sale");
  await page.fill("#b-wants", "A used wheel on a trailer");
  for (const [id, i] of [["b-budget", 3], ["b-timing", 1], ["b-experience", 1], ["b-paying", 2]] as const) await page.selectOption(`#${id}`, { index: i });
  await page.selectOption("#b-state", "OH");
  await page.fill("#b-name", "=Robin Buyer");
  await page.fill("#b-phone", "(614) 228-0177");
  await page.fill("#b-email", "robin@fastmail.com");
  await page.getByRole("button", { name: "Send what I need" }).click();
  await expect(page).toHaveURL(/\/rides-for-sale\/thanks/);
  await expect(page.getByTestId("buyer-thanks")).toBeVisible();
  expect(await ledger("SELECT wants, state FROM sale_inquiries WHERE email = ?", ["robin@fastmail.com"])).toEqual([{ wants: "A used wheel on a trailer", state: "OH" }]);

  const ctx = await browser.newContext({ httpCredentials: E2E_INTERNAL, baseURL: "http://localhost:3100" });
  const team = await ctx.newPage();
  const res = await team.goto("/internal/demand");
  expect(res!.headers()["cache-control"]).toContain("no-store");
  await expect(team.getByTestId("latest-buyers")).toContainText("A used wheel on a trailer");
  await expect(team.getByTestId("jobs")).toBeVisible();
  const csv = await ctx.request.get("/internal/api/demand?what=buyers&days=30");
  expect(csv.headers()["content-type"]).toContain("text/csv");
  const text = await csv.text();
  expect(text).toContain("robin@fastmail.com");
  // A name that starts like a formula must not run when the file is opened in Excel.
  expect(text).not.toMatch(/(^|,|")=Robin/m);
  await ctx.close();
});

test("a seller places an ad with a photo: hidden until the team says yes, no contact on its page, and the seller can end it", async ({ page, browser, request }) => {
  await page.goto("/rides-for-sale");
  await page.getByRole("contentinfo").getByRole("link", { name: "Place an ad →" }).click();
  await expect(page).toHaveURL(/\/place-an-ad$/);
  await page.fill("#s-title", "1998 CHANCE ZIPPER ON TRAILER");
  for (const [id, v] of [["s-section", "carnival-rides"], ["s-condition", "used"], ["s-state", "FL"]]) await page.selectOption(`#${id}`, v);
  await page.fill("#s-price", "185,000");
  await page.fill("#s-city", "Ocala");
  await page.fill("#s-details", "Runs every week of the season, last inspected in June. Call me at 352-228-0142.");
  await page.setInputFiles("#s-photos", "public/brand/logo-header.webp");
  await expect(page.getByText("1 photo ready.")).toBeVisible();
  await page.fill("#s-name", "Sam Seller");
  await page.fill("#s-phone", "(352) 228-0142");
  await page.fill("#s-email", "sam.seller@fastmail.com");
  await page.check('input[name="rights"]');
  await page.getByRole("button", { name: "Send my ad" }).click();
  await expect(page.getByTestId("ad-sent")).toBeVisible();
  const [{ id }] = (await ledger("SELECT id FROM sale_own_ads WHERE email = ? ORDER BY created_at DESC", ["sam.seller@fastmail.com"])) as { id: string }[];
  expect((await request.get(`/ad-photos/${id}/1`)).status()).toBe(404);
  expect((await request.get(`/rides-for-sale/manage?ad=${id}&key=nope`)).status()).toBe(404);

  const ctx = await browser.newContext({ httpCredentials: E2E_INTERNAL, baseURL: "http://localhost:3100" });
  const team = await ctx.newPage();
  await team.goto("/internal/demand");
  await team.locator(`[data-testid="own-ads"] a[href*="${id}"]`).click();
  await expect(team.getByTestId("manage-status")).toContainText("Nobody can see it yet");
  await team.getByRole("button", { name: "Put it up" }).click();
  await expect(team.getByTestId("manage-status")).toContainText("Everyone can see it");
  await team.getByRole("link", { name: "See its page" }).click();
  await expect(team.getByTestId("sale-title")).toHaveText("1998 Chance Zipper on Trailer");
  await expect(team.getByTestId("seller-says")).toContainText("last inspected in June.");
  expect(await team.content()).not.toMatch(/228-?0142|fastmail|Sam Seller/);
  const photo = await request.get(`/ad-photos/${id}/1`);
  expect([photo.status(), photo.headers()["content-type"]]).toEqual([200, "image/jpeg"]);
  await team.getByTestId("sale-ask").click();
  await expect(team.locator("#b-wants")).toHaveValue("1998 Chance Zipper on Trailer");
  await ctx.close();
});

test("phones: the for-sale pages fit the screen", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto("/rides-for-sale/carnival-rides");
  const ad = (await page.getByTestId("sale-card").first().getAttribute("href"))!;
  for (const path of ["/rides-for-sale", "/rides-for-sale/carnival-rides", "/rides-for-sale/place-an-ad", "/rides-for-sale/financing", "/rides-for-sale/help", ad]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
  await ctx.close();
});
