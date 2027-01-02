import { expect, test } from "@playwright/test";

/** The home page (founder, 2027-01-01, "Redo the home page"): everything one tap away, rides first, short on a phone. */
test("home: five doors, rides by name, prices, rides near you, and every link works", async ({ page, request }) => {
  await page.goto("/");
  const booths = page.getByTestId("booths").locator("> li");
  await expect(booths.getByRole("heading")).toHaveText(["Rent rides", "Rides for sale", "Carnivals are hiring", "Fairs near you", "Industry"]);
  for (const [name, href] of [["Party rentals", "/rentals"], ["Place an ad", "/rides-for-sale/place-an-ad"], ["Post a job", "/jobs/post"], ["Insurance", "/industry/ride-insurance"], ["Amusement parks", "/industry/amusement-parks"]]) await expect(booths.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  await expect(page.getByTestId("named-rides").getByRole("link").first()).toContainText("Ferris wheels");
  await expect(page.getByTestId("price-board")).toContainText(/Ferris wheels.*\$[\d,]+ to \$[\d,]+/);
  await expect(page.getByTestId("nearby-rides").getByRole("listitem")).toHaveCount(8);
  // The doors are the only place the sides meet: no ads and no for-sale links anywhere else on the page.
  expect(await page.locator('main a[href^="/rides-for-sale"]').count()).toBe(await booths.nth(1).getByRole("link").count());
  const hrefs = [...new Set(await page.locator("main a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!)))];
  expect(hrefs.length).toBeGreaterThan(50);
  const bad = (await Promise.all(hrefs.map(async (h) => [h, (await request.get(h)).status()] as const))).filter(([, s]) => s !== 200);
  expect(bad).toEqual([]);
  // The questions open on a tap.
  const faq = page.getByTestId("home-faq");
  await expect(faq.getByText(/for one ride, depending on the kind/)).toBeHidden();
  await faq.getByText("How much does it cost to rent a carnival ride?").click();
  await expect(faq.getByText(/for one ride, depending on the kind/)).toBeVisible();
});

test("the search box finds a ride, a class of rides and a party rental", async ({ page }) => {
  const search = async (what: string, where: string) => {
    await page.goto("/");
    await page.getByLabel("What are you looking for?").selectOption({ label: what });
    await page.getByLabel("Where is your event?").selectOption({ label: where });
    await page.getByRole("button", { name: "Find carnival rides" }).click();
  };
  await search("Giant slides", "Ohio");
  await expect(page.getByTestId("search-heading")).toHaveText("Giant slide rentals near Ohio");
  await search("Kiddie rides", "Ohio");
  await expect(page).toHaveURL(/\/s\?type=kiddie&state=ohio$/);
  await expect(page.getByTestId("ride-result").first()).toContainText("Kiddie ride");
  await search("Bounce houses", "Texas");
  await expect(page).toHaveURL(/\/rentals\/bounce-houses\/texas$/);
});

test("on a phone the home page is short, fits, and nothing is cut off", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto("/");
  const m = await page.evaluate(() => ({ main: document.querySelector("main")!.scrollHeight, over: document.documentElement.scrollWidth - innerWidth, cut: [...document.querySelectorAll("main *")].filter((e) => e.scrollWidth > e.clientWidth + 1 && ["auto", "scroll"].includes(getComputedStyle(e).overflowX)).length }));
  expect(m.over).toBeLessThanOrEqual(0);
  expect(m.cut).toBe(0);
  expect(m.main).toBeLessThan(9500); // it was about 18,700 before 2027-01-01
  await ctx.close();
});
