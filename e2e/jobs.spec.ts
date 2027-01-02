import { expect, test } from "@playwright/test";
import { E2E_INTERNAL } from "../playwright.config";
import { JOB_ORDERS } from "./job-orders";
import { ledger } from "./ledger";

/** The job board (founder, 2027-01-02): official orders with a link to the government's page, and free ads checked by the team. */
test("carnivals are hiring: the list, a state, a job, and no employer on any page", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("booths").getByRole("link", { name: "Carnivals are hiring" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Carnivals are hiring");
  await expect(page.getByRole("navigation", { name: "Parts of the site" }).getByRole("link", { name: "Jobs" })).toHaveAttribute("aria-current", /.+/);
  await page.getByTestId("job-states").getByRole("link", { name: /Ohio/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Carnival jobs in Ohio");
  await page.getByTestId("jobs").getByRole("link").first().click();
  await expect(page.getByTestId("job-pay")).toHaveText("$13 to $17.50 an hour");
  const out = page.getByTestId("job-apply").getByRole("link", { name: "Get the phone number and apply" });
  await expect(out).toHaveAttribute("href", JOB_ORDERS[0].url);
  await expect(out).toHaveAttribute("rel", /nofollow/);
  expect(await page.content()).not.toContain("JobPosting");
  await page.goto(`/jobs/texas/food-stand-worker-wichita-falls-${JOB_ORDERS[2].id}`);
  await expect(page.getByTestId("job-closed")).toBeVisible();
  expect((await page.request.get("/jobs/ohio/nothing-j123456789")).status()).toBe(404);
  expect((await page.request.get("/jobs/nowhere")).status()).toBe(404);
});

test("somebody who wants to work puts their name down, on their own list", async ({ page }) => {
  await page.goto("/jobs");
  const form = page.getByTestId("work-signup");
  await form.getByLabel("Your name").fill("Wanda Worker");
  await form.getByLabel("Phone").fill("614 228 0177");
  await form.getByLabel("Email").fill("wanda.worker@fastmail.com");
  await form.getByRole("button", { name: "Put my name down" }).click();
  await expect(page).toHaveURL(/\/signed-up\?for=work$/);
  await expect(page.getByRole("main").getByRole("link", { name: "See the open jobs" })).toHaveAttribute("href", "/jobs");
  expect(await ledger("SELECT kind, name, source_path FROM email_signups WHERE email = ?", ["wanda.worker@fastmail.com"])).toEqual([{ kind: "work", name: "Wanda Worker", source_path: "/jobs" }]);
  // They told us who they are: no form over the next pages.
  for (const p of ["/fairs", "/rides"]) { await page.goto(p); await expect(page.getByTestId("visitor-form")).toHaveCount(0); }
});

test("an employer posts a job: hidden until the team says yes, people apply, and the employer can end it", async ({ page, browser }) => {
  await page.goto("/jobs/post");
  await page.fill("#j-title", "RIDE OPERATOR FOR THE SEASON");
  for (const [id, v] of [["j-kind", "rides"], ["j-per", "hour"], ["j-state", "FL"], ["j-travels", "yes"], ["j-housing", "yes"]]) await page.selectOption(`#${id}`, v);
  for (const [id, v] of [["j-pay-from", "1400"], ["j-pay-to", "18"], ["j-city", "Ocala"], ["j-details", "Run a ride six days a week. We teach you. Call me at 352-228-0142."], ["j-name", "Sam Boss"], ["j-phone", "352 228 0142"], ["j-email", "sam.boss@fastmail.com"]]) await page.fill(`#${id}`, v);
  await page.check('input[name="fair"]');
  await page.getByRole("button", { name: "Send my job" }).click();
  await expect(page.getByTestId("post-job-form").getByRole("alert")).toContainText("Type the pay as a number that fits");
  await page.fill("#j-pay-from", "14");
  await page.getByRole("button", { name: "Send my job" }).click();
  await expect(page.getByTestId("job-posted")).toBeVisible();
  const [{ job_id: id }] = (await ledger("SELECT job_id FROM job_posters WHERE email = ? ORDER BY created_at DESC", ["sam.boss@fastmail.com"])) as { job_id: string }[];
  // Under another name: a page is kept for half an hour, a "not found" too.
  expect((await page.request.get(`/jobs/florida/early-look-${id}`)).status()).toBe(404);
  expect((await page.request.get(`/jobs/manage?job=${id}&key=nope`)).status()).toBe(404);

  const ctx = await browser.newContext({ httpCredentials: E2E_INTERNAL, baseURL: "http://localhost:3100" });
  const team = await ctx.newPage();
  await team.goto("/internal/demand");
  await team.locator(`[data-testid="own-jobs"] a[href*="${id}"]`).click();
  await expect(team.getByTestId("manage-status")).toContainText("Nobody can see it yet");
  await team.getByRole("button", { name: "Put it up" }).click();
  await expect(team.getByTestId("manage-status")).toContainText("Everyone can see it");
  const manage = team.url();
  const where = (await team.getByRole("link", { name: "See its page" }).getAttribute("href"))!;

  await page.goto(where);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ride Operator for the Season");
  expect(await page.content()).not.toMatch(/228-?0142|fastmail|Sam Boss/);
  for (const [i, v] of [["a-name", "Alex Worker"], ["a-phone", "614 228 0177"], ["a-email", "alex.worker@fastmail.com"]]) await page.fill(`#${i}`, v);
  for (const [i, v] of [["a-adult", "yes"], ["a-experience", "none"], ["a-start", "now"]]) await page.selectOption(`#${i}`, v);
  await page.getByRole("button", { name: "Apply for this job" }).click();
  await expect(page.getByTestId("job-sent")).toBeVisible();
  expect(await ledger("SELECT name, job_id FROM job_applications WHERE email = ?", ["alex.worker@fastmail.com"])).toEqual([{ name: "Alex Worker", job_id: id }]);
  await team.goto(manage);
  await team.getByRole("button", { name: "Take it down" }).click();
  await expect(team.getByTestId("manage-status")).toContainText("Taken down");
  await ctx.close();
});

test("phones: the job pages fit the screen", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  for (const path of ["/jobs", "/jobs/ohio", "/jobs/post", `/jobs/ohio/ride-and-game-worker-lancaster-${JOB_ORDERS[0].id}`, "/fairs", "/fairs/ohio"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
    // All five tabs are on the screen.
    const last = (await page.getByRole("navigation", { name: "Parts of the site" }).getByRole("link").last().boundingBox())!;
    expect(last.x + last.width, path).toBeLessThanOrEqual(360);
  }
  await ctx.close();
});
