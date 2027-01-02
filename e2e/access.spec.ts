import fs from "node:fs";
import { expect, test } from "@playwright/test";
import { hashToken, newToken } from "../src/lib/access/session";
import { READY, sendForm } from "./connect-form";
import { ledger } from "./ledger";

/**
 * The free directory end to end, offline (founder decision 2026-12-31): fictional operators
 * (ACCESS_OPERATOR_SOURCE=fixture) and a throwaway ledger. Ride → form → the contacts for people who are ready, and
 * "you're not ready for this yet" for the rest; every answer is saved either way, and no public page shows an operator.
 */
const FIXTURE_CONTACT = /Fixture Amusements|555 010 00|example\.test|Pat Fixture/;
/** Any real listing from the inventory snapshot. */
const A_LISTING = (JSON.parse(fs.readFileSync("src/lib/inventory/rides.json", "utf8")) as { rides: { id: string }[] }).rides[0].id;

const saved = async (id: string) => (await ledger<Record<string, unknown>>("SELECT * FROM access_event_requests WHERE id = ?", [id]))[0];

test("ride → form → contacts: a ready visitor sees every matching operator, free, and only they do", async ({ page, request, browser }) => {
  await page.goto("/ohio/columbus/ferris-wheel");
  // The card's own link (the header has a general one without a ride).
  await page.locator('[data-testid="ride-result"]').first().getByRole("link", { name: "Connect with operators" }).click();
  await expect(page).toHaveURL(/\/connect\?listing=/);
  await sendForm(page, { email: "ready@example.com" });
  await expect(page).toHaveURL(/\/pass\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^\d+ Ferris wheel operators near Columbus, OH$/);
  const n = Number(/^\d+/.exec(await page.getByRole("heading", { level: 1 }).innerText())![0]);
  expect(n).toBeGreaterThanOrEqual(3);
  await expect(page.getByTestId("operator-match")).toHaveCount(n);
  await expect(page.locator('[data-testid="operator-match"][data-unlocked="1"]')).toHaveCount(n);
  await expect(page.getByTestId("revealed-contact").first()).toContainText(/555|example\.test/);
  await expect(page.locator("main")).not.toContainText("$");

  // Private: never cached or indexed, and another browser gets the locked page, whether or not the list exists.
  const passUrl = page.url();
  const passId = passUrl.split("/").pop()!;
  const anon = await request.get(passUrl);
  expect(anon.headers()["cache-control"]).toContain("no-store");
  expect(anon.headers()["x-robots-tag"]).toContain("noindex");
  for (const url of [passUrl, "/pass/00000000-0000-4000-8000-000000000000"]) {
    const html = await (await request.get(url)).text();
    expect(html).toContain("Open your contacts from your email");
    expect(html).not.toMatch(FIXTURE_CONTACT);
  }
  expect((await request.post(`/api/pass/${passId}/unlock`, { form: { operator: "op-fixture-oh-0" }, maxRedirects: 0 })).status()).toBe(403);

  // The emailed link opens it on another device. The ledger keeps only the token's hash; issue one as the service does.
  const token = newToken();
  await ledger("INSERT INTO access_magic_links (token_hash, pass_id, expires_at, created_at) VALUES (?, ?, ?, ?)", [hashToken(token), passId, new Date(Date.now() + 864e5).toISOString(), new Date().toISOString()]);
  const phone = await (await browser.newContext()).newPage();
  await phone.goto(`/pass/open?t=${token}`);
  await expect(phone).toHaveURL(new RegExp(`/pass/${passId}$`));
  await expect(phone.getByTestId("revealed-contact")).toHaveCount(n);
  await phone.context().close();
  expect((await request.get(`/pass/open?t=${newToken()}`, { maxRedirects: 0 })).headers()["location"]).toContain("/pass/recover?invalid=1");
});

test("a budget below any price, or 'not yet', stops the visitor: no contacts, what to settle, and the answers are saved", async ({ page, request, context }) => {
  await page.goto("/connect?type=ferris-wheel");
  const id = await sendForm(page, { email: "low@example.com", budget: "under-1000", ready: "no" });
  await expect(page).toHaveURL(new RegExp(`/connect/${id}$`));
  await expect(page.getByTestId("not-ready-heading")).toHaveText("You’re not ready for this yet");
  expect(await page.getByTestId("to-settle").getByRole("listitem").count()).toBeGreaterThanOrEqual(2);
  await expect(page.locator("main")).toContainText(/\$[\d,]+ to \$[\d,]+/);
  await expect(page.getByTestId("operator-match")).toHaveCount(0);
  // Not in the page's source either, and asking the server directly changes nothing.
  const cookie = (await context.cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
  const html = await (await request.get(page.url(), { headers: { cookie } })).text();
  expect(html).not.toMatch(FIXTURE_CONTACT);
  expect(html).not.toMatch(/tel:|mailto:(?!support@|claims@|hello@)/);
  const forced = await request.post("/api/access/contacts", { form: { event: id }, maxRedirects: 0 });
  expect(forced.headers()["location"]).toBe(`/connect/${id}`);
  expect(await ledger("SELECT id FROM access_passes WHERE event_request_id = ?", [id])).toHaveLength(0);

  const row = await saved(id);
  expect(row).toMatchObject({ email: "low@example.com", contact_name: "Pat Planner", city: "Columbus", state: "OH" });
  expect(Boolean(row.ready)).toBe(false);
  expect(String(row.phone).replace(/\D/g, "")).toContain("6145550142");
  expect(JSON.parse(String(row.answers_json))).toMatchObject({ budget: "under-1000", stage: "confirmed", ready: false });

  // "I've sorted it": back to the form with the ride and the other answers still filled in, and then through.
  await page.getByTestId("update-answers").click();
  await expect(page).toHaveURL(/\/connect\?type=ferris-wheel/);
  await expect(page.locator("#crowd")).toHaveValue(READY.crowd);
  await expect(page.locator("#eventDate")).toHaveValue(READY.eventDate);
  await sendForm(page, { email: "low@example.com" });
  await expect(page).toHaveURL(/\/pass\/[0-9a-f-]{36}$/);
});

test("a client can't talk its way past the questions: claims in the request are ignored, missing answers are refused", async ({ request }) => {
  const post = (form: Record<string, string>) => request.post("/api/access/start", { form, maxRedirects: 0 });
  // Says it is ready, with a budget that isn't: the server decides.
  const claimed = await post({ ...READY, email: "sly@example.com", rideType: "ferris-wheel", budget: "under-1000", qualified: "1", reasons: "[]" });
  expect(claimed.headers()["location"]).toMatch(/^\/connect\/[0-9a-f-]{36}$/);
  expect(await ledger("SELECT ready FROM access_event_requests WHERE email = ?", ["sly@example.com"])).toHaveLength(1);
  // The old short form's fields alone no longer open anything.
  const short = await post({ email: "short@example.com", city: "Columbus", state: "OH", rideType: "ferris-wheel" });
  expect(short.headers()["location"]).not.toMatch(/\/pass\//);
  // Paid checkout is off.
  const id = claimed.headers()["location"]!.split("/").pop()!;
  expect((await request.post("/api/access/checkout", { form: { event: id }, maxRedirects: 0 })).headers()["location"] ?? "").not.toMatch(/checkout/);
});

test("nobody nearby: similar rides first, labelled as similar, then a free search by hand", async ({ page, request }) => {
  // No swinging pirate ship within 200 miles of Wichita; a kiddie pirate ship is close. New supply can change that.
  await page.goto("/connect?type=swinging-pirate-ship");
  await sendForm(page, { city: "Wichita", state: "KS", email: "wichita@example.com" });
  await expect(page).toHaveURL(/\/connect\//);
  const original = page.url();
  await expect(page.getByTestId("match-heading")).toHaveText(/^We didn’t find a .*pirate ship.* operator within 200 miles of Wichita$/);
  expect(await (await request.get(original)).text()).not.toMatch(FIXTURE_CONTACT);
  await page.getByTestId("alternative-related").click();
  await expect(page).toHaveURL(/\/pass\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("near Wichita, KS");
  expect(await page.getByTestId("revealed-contact").count()).toBeGreaterThan(0);

  // Far from everything: still saved, and we can look by hand.
  await page.goto("/connect?type=giant-ferris-wheel");
  await sendForm(page, { city: "Anchorage", state: "AK", email: "anchorage@example.com", budget: "over-30000" });
  await expect(page.getByTestId("match-heading")).toContainText("We didn’t find a");
  await expect(page.getByTestId("operator-match")).toHaveCount(0);
});

test("public pages never carry operator contacts, old checkout copy or a price for them", async ({ request }) => {
  for (const path of ["/", "/s", "/ohio/columbus", "/ohio/columbus/ferris-wheel", `/s/${A_LISTING}`, "/directory/ohio", "/rides", "/operators", "/connect", "/access-policy", "/concierge", "/categories/ferris-wheels", "/texas", "/rentals", "/rentals/bounce-houses", "/rentals/bounce-houses/texas", "/rentals/bounce-houses/sample-castle-bouncer-texas", "/categories/inflatables"]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    const html = await res.text();
    expect(html, path).not.toMatch(FIXTURE_CONTACT);
    expect(html, path).not.toMatch(/mailto:(?!support@|claims@|hello@|notifications@)/);
    expect(html, path).not.toMatch(/Book this ride|Stripe Connect|connect payouts|Request this ride|request desk|marketplace inbox|Start an event request/i);
    expect(html, path).not.toMatch(/\$19\.99|\$199\b/);
  }
  const robots = await (await request.get("/robots.txt")).text();
  // Indexing is off, so robots.txt is the blanket Disallow; when it opens, /pass and /connect stay disallowed.
  expect(robots).toMatch(/Disallow: \/(\s|$)|Disallow: \/pass/);
  expect((await request.get("/request?listing=6ac25d13-69ba-4a14-9d1d-6c5ef96615c4", { maxRedirects: 0 })).headers()["location"]).toBe("/connect?listing=6ac25d13-69ba-4a14-9d1d-6c5ef96615c4");
});
