import fs from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { READY, sendForm } from "./connect-form";
import { ON_CLOUDFLARE } from "./ledger";

/** The form as visitors use it: three steps, the cost before the questions about them, on phones, and without JavaScript. */
const A_LISTING = (JSON.parse(fs.readFileSync("src/lib/inventory/rides.json", "utf8")) as { rides: { id: string }[] }).rides[0].id;
const PHONE = { width: 390, height: 844 };

async function noSideScroll(page: Page, label: string) {
  const { scroll, client, wide } = await page.evaluate(() => {
    const client = document.documentElement.clientWidth;
    // The innermost elements that stick out, so a failure names the culprit.
    const wide = [...document.querySelectorAll("body *")]
      .filter((el) => el.getBoundingClientRect().right > client + 1 && ![...el.children].some((c) => c.getBoundingClientRect().right > client + 1))
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.getAttribute("class") ?? "").split(" ").slice(0, 3).join(".")} "${(el.textContent ?? "").trim().slice(0, 40)}"`);
    return { scroll: document.documentElement.scrollWidth, client, wide };
  });
  expect(scroll, `${label}: page wider than the phone screen; sticking out: ${wide.join(" | ")}`).toBeLessThanOrEqual(client);
}
const next = (page: Page) => page.getByTestId("form-next").filter({ visible: true });

test("three steps: nothing is skipped, the cost comes before the contact details, and a low budget is called out at once", async ({ page }) => {
  await page.goto("/connect");
  // A step with gaps doesn't advance.
  await next(page).click();
  await expect(page.locator("#city")).toBeVisible();
  await expect(page.locator("#budget")).toBeHidden();
  await page.selectOption("#ride", "ferris-wheel");
  for (const [id, v] of [["city", READY.city], ["eventDate", READY.eventDate]] as const) await page.fill(`#${id}`, v);
  for (const id of ["state", "stage", "eventType", "crowd", "permission"] as const) await page.selectOption(`#${id}`, READY[id]);
  // Return in a text field goes on, it doesn't send.
  await page.locator("#city").press("Enter");
  await expect(page.getByTestId("cost-range")).toHaveText(/^\$[\d,]+ to \$[\d,]+$/);
  const wheel = await page.getByTestId("cost-range").innerText();
  await expect(page.getByTestId("cost-guide")).toContainText("The operators you call set their own prices.");
  await expect(page.locator("#phone")).toBeHidden();
  await page.selectOption("#budget", "under-1000");
  await expect(page.getByTestId("budget-low")).toBeVisible();
  await page.selectOption("#budget", READY.budget);
  await expect(page.getByTestId("budget-low")).toHaveCount(0);
  for (const id of ["duration", "site"] as const) await page.selectOption(`#${id}`, READY[id]);
  await next(page).click();
  await expect(page.getByText("This is a real rental with real money. Are you ready?")).toBeVisible();
  await expect(page.getByRole("radiogroup")).toContainText(wheel);
  await expect(page.getByTestId("form-notice")).toContainText("may pass your request to ride companies");
  // The phone's own autofill can do most of the last step.
  for (const [id, attr, value] of [["email", "type", "email"], ["email", "autocomplete", "email"], ["phone", "autocomplete", "tel"], ["name", "autocomplete", "name"], ["city", "autocomplete", "address-level2"], ["state", "autocomplete", "address-level1"]]) await expect(page.locator(`#${id}`)).toHaveAttribute(attr, value);
});

test("a page that already chose the ride doesn't ask again, and prices that ride", async ({ page }) => {
  await page.goto("/connect?type=carousel");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find carousel operators near your event");
  await expect(page.locator("#ride")).toHaveCount(0);
  await expect(page.locator('input[name="rideType"]')).toHaveValue("carousel");
  await page.goto("/connect?type=ferris-wheel");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find Ferris wheel operators near your event");
});

test("without JavaScript the whole form is one page and still works", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/connect?type=carousel");
  for (const id of ["city", "budget", "phone"]) await expect(page.locator(`#${id}`)).toBeVisible();
  await expect(next(page)).toHaveCount(0);
  await sendForm(page, { email: "nojs@example.com" }, { steps: false });
  await expect(page).toHaveURL(/\/pass\//);
  expect(await page.getByTestId("revealed-contact").count()).toBeGreaterThan(0);
  await ctx.close();
});

test("phones: every step, the stop page, the contacts and a ride page fit the screen", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: PHONE, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  for (const path of [`/s/${A_LISTING}`, "/guides/ride-owner-vs-rental-broker", "/", "/connect"]) {
    await page.goto(path);
    await noSideScroll(page, path);
  }
  await sendForm(page, { email: "phone-low@example.com", budget: "none", stage: "looking" });
  await expect(page.getByTestId("to-settle")).toBeVisible();
  await noSideScroll(page, "stop page");
  await page.goto("/connect?type=ferris-wheel");
  await sendForm(page, { email: "phone@example.com" });
  await expect(page.getByTestId("revealed-contact").first()).toBeVisible();
  await noSideScroll(page, "contacts");
  await ctx.close();
});

test("a mistake or an odd link never breaks the form: it says what to fix and opens the right step", async ({ page, request }) => {
  const post = (form: Record<string, string>) => request.post("/api/access/start", { form: { ...READY, city: "St. Louis", state: "MO", ...form }, maxRedirects: 0 });
  const past = (await post({ eventDate: "2020-01-01" })).headers()["location"];
  expect(past).toContain("error=invalid&field=eventDate");
  // What was typed in a refused field is never put in the address.
  const nope = (await post({ email: "nope" })).headers()["location"];
  expect(nope).toContain("field=email");
  expect(nope).not.toContain("nope");
  await page.goto(past);
  await expect(page.getByTestId("connect-form").getByRole("alert")).toHaveText("Choose a date from today on.");
  await expect(page.locator("#city")).toHaveValue("St. Louis");
  await expect(page.locator("#state")).toHaveValue("MO");
  await page.goto((await post({ phone: "12" })).headers()["location"]);
  await expect(page.locator("#phone")).toBeVisible();
  await expect(page.getByTestId("connect-form").getByRole("alert")).toContainText("We need a real one, with the area code");
  for (const q of ["state=OH", "state=OH&city=Columbus", "state=ohio&city=New%20York", "state=zz&city=x", "state=%3Cb%3E", "state=ohio&state=texas", "error=invalid&field=constructor"]) expect((await request.get(`/connect?${q}`)).status(), q).toBe(200);
  // A link from a city page still says which page it came from.
  await page.goto("/connect?state=ohio&city=columbus");
  await expect(page.locator('input[name="sourcePath"]')).toHaveValue("/ohio/columbus");
  await expect(page.locator("#city")).toHaveValue("Columbus");
});

test("city and state are prefilled from the visitor's approximate location, and say so", async ({ browser }) => {
  test.skip(ON_CLOUDFLARE, "Cloudflare sets the location headers itself");
  const at = async (region: string, city: string, country = "US", path = "/connect?type=carousel") => {
    const ctx = await browser.newContext({ baseURL: "http://localhost:3100", extraHTTPHeaders: { "x-vercel-ip-country": country, "x-vercel-ip-country-region": region, "x-vercel-ip-city": city } });
    const page = await ctx.newPage();
    await page.goto(path);
    return page;
  };
  const place = async (page: Page, city: string, state: string, guessed: boolean) => {
    await expect(page.locator("#city")).toHaveValue(city);
    await expect(page.locator("#state")).toHaveValue(state);
    await expect(page.getByTestId("location-guess")).toHaveCount(guessed ? 1 : 0);
    await page.context().close();
  };
  await place(await at("OH", "Columbus"), "Columbus", "OH", true);
  // A city we can't place: the state only. Outside the US: nothing. The page's own place wins, without the note.
  await place(await at("TX", "Nowhere%20Junction"), "", "TX", true);
  await place(await at("ON", "Toronto", "CA"), "", "", false);
  await place(await at("OH", "Columbus", "US", "/connect?state=texas&city=austin"), "Austin", "TX", false);
});
