/**
 * Request-side glue for Event Access: which engines this process may use, cookie session helpers
 * and a small in-memory rate limiter. Server only (imports the ledger and the operator directory).
 */
import { emailConfig } from "../email/config";
import { after } from "next/server";
import { appEnv, siteUrl } from "../config";
import { activeProduct, activeProducts, DEFAULT_PRODUCT, FERRIS_PRODUCT, type AccessProduct, type AccessProducts } from "./config";
import { operatorSource, type OperatorSource } from "./contacts";
import { accessDb, accessStorageMode, type AccessDb } from "./db";
import { freeDirectory } from "./mode";
import { cookieHeader, decodeSession, encodeSession, PASS_COOKIE, sessionSecret } from "./session";
import { stripeGateway, stripeMode, type StripeGateway } from "./stripe";

export interface Availability {
  enabled: boolean;
  reasons: string[];
  stripe: ReturnType<typeof stripeMode>["kind"];
  storage: ReturnType<typeof accessStorageMode>["kind"];
}

/** Whether this environment can open operator contacts at all (never silently unsafe). Stripe only matters when they are sold. */
export function accessAvailability(env: Record<string, string | undefined> = process.env): Availability {
  const s = stripeMode(env);
  const d = accessStorageMode(env);
  const reasons: string[] = [];
  const sold = !freeDirectory(env);
  if (sold && s.kind === "disabled") reasons.push(s.reason);
  if (d.kind === "disabled") reasons.push(d.reason);
  if (sold && s.kind === "real" && s.live) {
    // Real money is taken only when the buyer is sure to get the pass: from Stripe's notice if the page is closed
    // early, and by email on any other device.
    if (!s.webhookSecret) reasons.push("live Stripe key without STRIPE_WEBHOOK_SECRET: checkout stays closed");
    const mail = emailConfig(env);
    if (!mail.apiKey || mail.mode !== "live") reasons.push("live Stripe key while pass emails don't reach customers (email key and EMAIL_MODE=live): checkout stays closed");
  }
  if (env.ACCESS_OPERATOR_SOURCE === "fixture" && (env.APP_ENV || "development") !== "development") reasons.push("fixture operator source outside development");
  try {
    sessionSecret(env);
  } catch (e) {
    reasons.push((e as Error).message);
  }
  return { enabled: reasons.length === 0, reasons, stripe: s.kind, storage: d.kind };
}

/**
 * The active product when the ledger is reachable, else null. Public pages must never 500 because
 * the ledger is down or misconfigured: they fall back to "opening soon" and log the cause.
 */
export async function activeProductOrNull(): Promise<AccessProduct | null> {
  if (!accessAvailability().enabled) return null;
  try {
    return await activeProduct(await accessDb());
  } catch (e) {
    console.error("[access] ledger unavailable:", (e as Error).message);
    return null;
  }
}

/** Both tiers from the ledger, or null when Event Access can't be sold on this environment at all. */
export async function activeProductsOrNull(): Promise<AccessProducts | null> {
  if (!accessAvailability().enabled) return null;
  try {
    return await activeProducts(await accessDb());
  } catch (e) {
    console.error("[access] ledger unavailable:", (e as Error).message);
    return null;
  }
}

const SEEDED: AccessProducts = { standard: { ...DEFAULT_PRODUCT, active: true }, ferris: { ...FERRIS_PRODUCT, active: true } };
let displayCache: { at: number; value: AccessProducts } | null = null;
/**
 * Prices for public copy (FAQs, category hubs, listing pages): the live product rows when the
 * ledger is reachable (also while checkout is closed), else the seeded defaults so static pages still read correctly. A tier that
 * is deliberately inactive in the database comes back null and the copy says it is unavailable.
 * Memoised briefly: pSEO pages render in bulk and must not query the ledger per page.
 */
export async function accessProductsForDisplay(): Promise<AccessProducts> {
  if (displayCache && Date.now() - displayCache.at < 60_000) return displayCache.value;
  let value = SEEDED;
  if (accessStorageMode().kind !== "disabled") {
    try {
      value = await activeProducts(await accessDb());
    } catch (e) {
      console.error("[access] ledger unavailable:", (e as Error).message);
    }
  }
  displayCache = { at: Date.now(), value };
  return value;
}

export interface AccessRuntime {
  db: AccessDb;
  /** Built when used: a free directory runs without any Stripe key. */
  readonly gateway: StripeGateway;
  source: OperatorSource;
  siteUrl: string;
}

export async function accessRuntime(): Promise<AccessRuntime> {
  const a = accessAvailability();
  if (!a.enabled) throw new Error(`Event Access unavailable: ${a.reasons.join("; ")}`);
  const site = siteUrl();
  return { db: await accessDb(), get gateway() { return stripeGateway(site); }, source: operatorSource(), siteUrl: site };
}

/** Run something after the response is sent (the host keeps the request alive for it). Outside a request, run it now. */
export function inBackground(task: () => Promise<unknown>): void {
  const safe = () => task().catch((e) => console.error("[access] background task failed:", (e as Error).message));
  try {
    after(safe);
  } catch {
    void safe();
  }
}

// ------------------------------------------------------------------------------ cookies
export function parseCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

export const passIdsFromCookie = (cookieValue: string | undefined) => decodeSession(cookieValue, sessionSecret());

/** Set-Cookie value that adds one pass to whatever the browser already holds. */
export function grantPassCookie(existing: string | undefined, passId: string): string {
  const secret = sessionSecret();
  const ids = decodeSession(existing, secret);
  return cookieHeader(encodeSession([...ids, passId], secret), appEnv() !== "development");
}

export const passCookieName = PASS_COOKIE;

// ------------------------------------------------------------------------------ rate limit
const buckets = new Map<string, { n: number; reset: number }>();
/** `ACCESS_RATE_LIMIT=off` switches the limits off for local/e2e runs only (never outside APP_ENV=development). */
export const rateLimitsOff = () => process.env.ACCESS_RATE_LIMIT === "off" && appEnv() === "development";
/** Fixed-window limiter per key, counted inside one running copy of the site (flood.ts counts across copies). */
export function rateLimited(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  if (rateLimitsOff()) return false;
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return false;
  }
  b.n++;
  return b.n > max;
}

/**
 * Public origin of the request (for Stripe success/cancel URLs). Prefers the forwarded host so the
 * live site, a trial address or the e2e server all return to themselves.
 */
export function requestOrigin(req: Request): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || (host?.startsWith("localhost") || host?.startsWith("127.") ? "http" : "https");
  return host ? `${proto}://${host}` : siteUrl();
}

/** Cloudflare's own header first: a visitor can put anything at the front of x-forwarded-for. */
export function clientIp(req: Request): string | null {
  const h = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip");
  return h ? h.split(",")[0].trim() : null;
}

export const redirect = (location: string, headers: Record<string, string> = {}) => new Response(null, { status: 303, headers: { Location: location, "Cache-Control": "private, no-store", ...headers } });

/** The form posts (ProtectedForm) ask for JSON: they get `{ location }` and navigate themselves. */
export const wantsJson = (req: Request) => (req.headers.get("accept") ?? "").includes("application/json");
/** 303 redirect for native form posts, `{ location }` for fetch submissions. */
export const respond = (req: Request, location: string, headers: Record<string, string> = {}) =>
  wantsJson(req) ? Response.json({ location }, { headers: { "Cache-Control": "private, no-store", ...headers } }) : redirect(location, headers);
/** A refused request (bot, rate limit): JSON for fetch submissions, plain text otherwise. */
export const refuse = (req: Request, status: number, message: string) => (wantsJson(req) ? Response.json({ error: message }, { status }) : new Response(message, { status }));
