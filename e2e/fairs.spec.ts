import { expect, test } from "@playwright/test";

/** Fairs across the country (founder, 2027-01-02): front page, a page per state, a page per fair. */
test("from the front page to a state to a fair, with dates, the fair's website and its neighbours", async ({ page, request }) => {
  await page.goto("/");
  await page.getByTestId("booths").getByRole("link", { name: "Fairs near you" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fairs and carnivals across the country");
  expect(await page.getByTestId("fair-states").getByRole("link").count()).toBeGreaterThan(30);
  await page.getByTestId("fair-states").getByRole("link", { name: /^Ohio/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Fairs and carnivals in Ohio");
  await page.getByTestId("fairs").getByRole("link", { name: "Ohio State Fair" }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ohio State Fair");
  await expect(page.getByTestId("fair-dates")).toContainText(/(July|August) \d/);
  await expect(page.getByTestId("fair-dates").getByRole("link", { name: /website/ })).toHaveAttribute("rel", /nofollow/);
  const near = await page.getByTestId("nearby-fairs").getByRole("link").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  expect(near.length).toBeGreaterThan(2);
  for (const h of near) expect((await request.get(h)).status(), h).toBe(200);
  expect((await request.get("/fairs/ohio/no-such-fair")).status()).toBe(404);
  expect((await request.get("/fairs/nowhere")).status()).toBe(404);
});
