import { expect, test } from "@playwright/test";
import { E2E_INTERNAL } from "../playwright.config";
import { sendForm } from "./connect-form";

/**
 * The internal Leads list: behind the console login, never cached or indexed, shows a real search
 * with the customer's own details and a reply link, and never operator identity or contact data.
 */
const FIXTURE_CONTACT = /Fixture Amusements|555 010 00|example\.test|Pat Fixture/;

test("leads: login required; a search shows with its event, outcome and reply link; no operator data", async ({ page, browser }) => {
  const anon = await page.request.get("/internal/leads");
  expect(anon.status()).toBe(401);

  // A customer search from the ride-type city page, tagged as a Google ad click.
  await page.goto("/ohio/columbus/ferris-wheel?utm_source=google&utm_medium=cpc&utm_campaign=crr-search");
  await page.locator('[data-testid="ride-result"]').first().getByRole("link", { name: "Connect with operators" }).click();
  await sendForm(page, { email: "e2e-lead@fastmail.com" });
  await expect(page).toHaveURL(/\/pass\//);
  // And one who isn't ready.
  await page.goto("/connect?type=carousel");
  await sendForm(page, { email: "e2e-notready@fastmail.com", name: "Sam Notready", budget: "none", permission: "no" });

  const ctx = await browser.newContext({ httpCredentials: E2E_INTERNAL, baseURL: "http://localhost:3100" });
  const team = await ctx.newPage();
  const res = await team.goto("/internal/leads");
  expect(res!.headers()["cache-control"]).toContain("no-store");
  expect(res!.headers()["x-robots-tag"]).toContain("noindex");
  const row = team.getByTestId("lead").filter({ hasText: "e2e-lead@fastmail.com" }).first();
  await expect(row).toBeVisible();
  await expect(row).toContainText("Columbus, OH");
  await expect(row).toContainText("Ferris wheel");
  await expect(row).toContainText("google / cpc / crr-search");
  await expect(row).toContainText("Got the contacts");
  await expect(row).toContainText("Pat Planner");
  await expect(row).toContainText("$10,000 to $20,000");
  await expect(team.getByTestId("lead").filter({ hasText: "e2e-notready@fastmail.com" }).first()).toContainText(/not ready/i);
  await expect(row.getByTestId("event-ahead")).toBeVisible();
  await expect(row.getByRole("link", { name: "e2e-lead@fastmail.com" })).toHaveAttribute("href", /^mailto:e2e-lead@fastmail\.com\?subject=/);
  expect(await team.content()).not.toMatch(FIXTURE_CONTACT);
  // The console's status pills describe the real Event Access setup (here the local fake), and tap open.
  const pills = team.getByTestId("integration-status");
  await expect(pills.filter({ hasText: "Payments:" })).toContainText("not used, contacts are free");
  await expect(pills.filter({ hasText: "Email:" })).toBeVisible();
  await expect(team.locator("body")).not.toContainText("demo adapter (not connected)");
  // The console nav reaches it.
  await team.goto("/internal/funnel");
  await team.getByRole("navigation", { name: "Console" }).getByRole("link", { name: "Leads" }).click();
  await expect(team).toHaveURL(/\/internal\/leads$/);
  // What people look for, by ride and state, and the same rows as a file.
  await team.goto("/internal/demand");
  await expect(team.getByTestId("by-ride")).toContainText("Ferris wheel");
  await expect(team.getByTestId("by-state")).toContainText("OH");
  const csv = await (await ctx.request.get("/internal/api/demand?what=renters&days=30")).text();
  expect(csv).toContain("e2e-lead@fastmail.com");
  expect(csv).toContain("e2e-notready@fastmail.com");
  expect(csv).not.toMatch(FIXTURE_CONTACT);
  await ctx.close();
});
