import { expect, test } from "@playwright/test";
import { sendForm } from "./connect-form";

/** Party rentals (docs/PARTY_RENTALS.md) with the made-up items of content/demo/party-items.ts. */
const ITEM = "/rentals/bounce-houses/sample-castle-bouncer-texas";
const CONTACT = /Fixture Party Rentals|555 010 0007|fixture-party\.example/;

test("from the front page down to one item, and back up", async ({ page }) => {
  await page.goto("/rentals");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Party rentals");
  await page.getByTestId("party-types").first().getByRole("link", { name: /^Bounce houses/ }).click();
  await expect(page).toHaveURL(/\/rentals\/bounce-houses$/);
  await page.getByTestId("party-states").getByRole("link", { name: "Texas" }).click();
  await expect(page).toHaveURL(/\/rentals\/bounce-houses\/texas$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bounce houses for rent in Texas");
  await page.getByTestId("party-items").getByRole("link", { name: /Sample Castle Bouncer/ }).click();
  await expect(page).toHaveURL(new RegExp(`${ITEM}$`));
  await expect(page.getByTestId("party-text")).toContainText("Sample Castle Bouncer");
  await expect(page.getByTestId("party-facts")).toContainText("1 outlet");
  // Six others of its kind, and the way up: its kind in this state, its category, the state.
  await expect(page.getByTestId("party-items").getByRole("link")).toHaveCount(6);
  for (const href of ["/rentals/bounce-houses/texas", "/categories/inflatables", "/texas", "/rentals/bounce-houses"]) expect(await page.locator(`main a[href="${href}"], nav a[href="${href}"]`).count(), href).toBeGreaterThan(0);
});

test("the item's own company comes first, and only after the form", async ({ page, request }) => {
  const html = await (await request.get(ITEM)).text();
  expect(html).not.toMatch(CONTACT);
  expect(html).not.toMatch(/"op"|\\"op\\"/);
  await page.goto(ITEM);
  await page.getByTestId("party-cta").filter({ visible: true }).first().click();
  await expect(page).toHaveURL(/\/connect\?.*item=bounce-houses/);
  await expect(page.getByTestId("connect-context")).toContainText("Sample Castle Bouncer");
  await expect(page.locator("#state")).toHaveValue("TX");
  // No checked price for bounce houses: the form says so and shows no figure.
  await sendForm(page, { city: "San Antonio", state: "TX", email: "bounce@example.com" });
  await expect(page).toHaveURL(/\/pass\//);
  await expect(page.getByTestId("asked-item")).toHaveText("Lists the one you picked: Sample Castle Bouncer");
  await expect(page.getByTestId("revealed-contact").first()).toContainText("555 010 0007");
  await expect(page.getByText(/^Fixture Party Rentals/).first()).toBeVisible();
});

test("someone who isn't ready gets advice and no phone number", async ({ page }) => {
  await page.goto("/connect?type=bounce-houses");
  await sendForm(page, { city: "Dallas", state: "TX", email: "not-ready@example.com", ready: "no" });
  await expect(page).toHaveURL(/\/connect\//);
  await expect(page.getByText("We haven’t checked prices for this yet.", { exact: false })).toBeVisible();
  expect(await page.content()).not.toMatch(CONTACT);
  expect(await page.locator("body").innerText()).not.toContain("$0");
});

test("addresses that lead nowhere say so, and pages fit a phone", async ({ page, request }) => {
  for (const path of ["/rentals/nope", "/rentals/bounce-houses/nope", "/rentals/bounce-houses/alaska", "/categories/nope"]) expect((await request.get(path)).status(), path).toBe(404);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/rentals", "/rentals/bounce-houses", "/rentals/bounce-houses/texas", ITEM, "/categories/inflatables", "/categories/kiddie-rides", "/connect?type=bounce-houses"]) {
    expect((await page.goto(path))!.status(), path).toBe(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(390);
  }
});
