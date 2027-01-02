/**
 * Ads people place with us, free (founder, 2026-12-31). A person on the team puts each one up; until then, and after
 * it is taken down, nobody else can see it. The seller's name, phone and email are never on a page: buyers fill in the
 * form on the ad and their answers go to the seller.
 */
import crypto from "node:crypto";
import { nowIso, type AccessDb, type Row, type Sql } from "../access/db";
import { AnswerError, type Option } from "../access/qualify";
import { cleanPhone } from "../leads/phone";
import { sessionSecret } from "../access/session";
import { siteUrl } from "../config";
import { US_STATES } from "../taxonomy";
import { sectionById } from "./sections";
import { listingPath, saveListings } from "./store";
import { cleanTitle, withoutContacts } from "./titles";

export const OWN = "own";
export const CONDITIONS: Option[] = [
  { id: "used", label: "Used" },
  { id: "new", label: "New" },
];
/** An ad comes down by itself after this long. */
export const UP_DAYS = 180;

export type OwnStatus = "waiting" | "up" | "declined" | "down";
export interface OwnAd {
  id: string;
  status: OwnStatus;
  condition: string;
  title: string;
  section: string;
  details: string;
  priceCents: number | null;
  city: string;
  state: string;
  videoUrl: string | null;
  photos: number;
  name: string;
  phone: string;
  email: string;
  organization: string | null;
  createdAt: string;
}
export type NewAd = Omit<OwnAd, "id" | "status" | "photos" | "createdAt">;
/** What a page may show. */
export type PublicAd = Pick<OwnAd, "id" | "condition" | "details" | "city" | "state" | "videoUrl" | "photos">;

const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
/** The seller's words without ways to reach them, and without the "Call me at" that led there. */
export const describe = (raw: unknown) =>
  withoutContacts(typeof raw === "string" ? raw.replace(/\r/g, "") : "")
    .replace(/[ \t]+/g, " ")
    .replace(/(?:please )?\b(?:call|text|phone|email|e-mail|contact|reach|write)(?: or (?:call|text|email))?(?: (?:me|us)(?: (?:at|on|to))?| (?:at|on|to))(?: or(?: at)?)*(?=\s*(?:[.,;:!]|\n|$))[ .,;:!]*/gi, "")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 3000);
/** Only the places people put ride videos; anything else on a page would be an advert. */
const VIDEO = /^https:\/\/(?:(?:www\.|m\.)?youtube\.com\/|youtu\.be\/|(?:www\.)?vimeo\.com\/|(?:www\.|m\.)?facebook\.com\/|fb\.watch\/|(?:www\.)?instagram\.com\/|(?:www\.)?tiktok\.com\/)[^\s"'<>]{3,300}$/i;

export function readAd(raw: Record<string, unknown>): NewAd {
  const need = (field: string, value: string, min: number) => {
    if (value.length < min) throw new AnswerError(field);
    return value;
  };
  const email = line(raw.email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) throw new AnswerError("email");
  const phone = cleanPhone(line(raw.phone, 40));
  if (!phone) throw new AnswerError("phone");
  const name = line(raw.name, 120);
  if (!/\p{L}{2}/u.test(name)) throw new AnswerError("name");
  const state = line(raw.state, 2).toUpperCase();
  if (!US_STATES.some((s) => s.abbr.toUpperCase() === state)) throw new AnswerError("state");
  const section = sectionById(line(raw.section, 40));
  if (!section) throw new AnswerError("section");
  const condition = line(raw.condition, 10);
  if (!CONDITIONS.some((c) => c.id === condition)) throw new AnswerError("condition");
  const price = line(raw.price, 20).replace(/[$,\s]/g, "").replace(/\.\d{1,2}$/, "");
  if (price && (!/^\d+$/.test(price) || Number(price) < 50 || Number(price) > 20_000_000)) throw new AnswerError("price");
  const video = line(raw.video, 320);
  if (video && !VIDEO.test(video)) throw new AnswerError("video");
  if (raw.rights !== "yes") throw new AnswerError("rights");
  return {
    email, phone, name, state, condition,
    section: section.id,
    title: need("title", cleanTitle(line(raw.title, 140)), 3),
    details: need("details", describe(raw.details), 20),
    city: need("city", withoutContacts(line(raw.city, 80)).trim(), 2),
    priceCents: price ? Number(price) * 100 : null,
    videoUrl: video || null,
    organization: line(raw.organization, 160) || null,
  };
}

const PROBLEMS: Record<string, string> = {
  title: "Say what you’re selling.",
  details: "Tell buyers a bit more. Two or three sentences are enough.",
  price: "Type the price as a number, like 45000, or leave it empty.",
  video: "Use a link to YouTube, Vimeo, Facebook, Instagram or TikTok, or leave it empty.",
  city: "Enter the town the equipment is in.",
  state: "Choose the state the equipment is in.",
  rights: "Tick the box to say you may sell it and may use the photos.",
  email: "Check your email address and try again.",
  phone: "Check your phone number. We need a real one, with the area code.",
  name: "Enter your name.",
};
export const adProblem = (field: string) => PROBLEMS[field] ?? "One answer is missing. Please check the form and send it again.";

const toAd = (r: Row): OwnAd => ({
  id: String(r.id), status: String(r.status) as OwnStatus, condition: String(r.condition), title: String(r.title), section: String(r.section), details: String(r.details),
  priceCents: r.price_cents === null || r.price_cents === undefined ? null : Number(r.price_cents), city: String(r.city), state: String(r.state), videoUrl: r.video_url ? String(r.video_url) : null, photos: Number(r.photos) || 0,
  name: String(r.name), phone: String(r.phone), email: String(r.email), organization: r.organization ? String(r.organization) : null, createdAt: String(r.created_at),
});
export async function ownAd(db: Sql, id: string): Promise<OwnAd | null> {
  const r = (await db.query(`SELECT * FROM sale_own_ads WHERE id = ?`, [id]))[0];
  return r ? toAd(r) : null;
}
export async function publicAd(db: Sql, id: string): Promise<PublicAd | null> {
  const a = await ownAd(db, id);
  return a?.status === "up" ? { id: a.id, condition: a.condition, details: a.details, city: a.city, state: a.state, videoUrl: a.videoUrl, photos: a.photos } : null;
}
export const newAdId = () => `c${crypto.randomInt(100_000_000, 999_999_999)}`;
export const isAdId = (id: string) => /^c\d{9}$/.test(id);

export const saveAd = (db: Sql, id: string, a: NewAd, photos: number) =>
  db.query(
    `INSERT INTO sale_own_ads (id, status, condition, title, section, details, price_cents, city, state, video_url, photos, name, phone, email, organization, created_at) VALUES (?, 'waiting', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, a.condition, a.title, a.section, a.details, a.priceCents, a.city, a.state, a.videoUrl, photos, a.name, a.phone, a.email, a.organization, nowIso()],
  );

export type Who = "team" | "seller";
/** Opens one ad for one side. Sent by email only; made from the site's secret, so it can't be guessed. */
export const adKey = (id: string, who: Who) => crypto.createHmac("sha256", sessionSecret()).update(`sale-ad:${who}:${id}`).digest("base64url").slice(0, 32);
export function whoIs(id: string, key: string): Who | null {
  for (const who of ["team", "seller"] as const) {
    const right = Buffer.from(adKey(id, who)), got = Buffer.from(key);
    if (right.length === got.length && crypto.timingSafeEqual(right, got)) return who;
  }
  return null;
}

export type Decision = "up" | "declined" | "down";
/** The team decides anything; a seller can only take their own ad down. */
export const mayDecide = (who: Who, from: OwnStatus, to: Decision) => (who === "seller" ? to === "down" && (from === "waiting" || from === "up") : to !== from && !(to === "down" && from !== "up") && !(to === "declined" && from === "up"));

/** True when it changed something. */
export async function decide(db: AccessDb, ad: OwnAd, to: Decision, at = nowIso()): Promise<boolean> {
  const changed = await db.query(`UPDATE sale_own_ads SET status = ?, decided_at = ? WHERE id = ? AND status = ? RETURNING id`, [to, at, ad.id, ad.status]);
  if (!changed.length) return false;
  if (to === "up") {
    const title = ad.condition === "new" && !/\bnew\b/i.test(ad.title) ? `${ad.title} (new)` : ad.title;
    const listing = { id: ad.id, ref: ad.id.slice(1), source: OWN, title, section: ad.section, priceCents: ad.priceCents, postedOn: at.slice(0, 10) };
    await saveListings(db, [{ ...listing, url: `${siteUrl()}${listingPath(listing)}` }], at);
  } else await db.query(`UPDATE sale_listings SET ended_at = ? WHERE id = ? AND ended_at IS NULL`, [at, ad.id]);
  return true;
}

/** Ads that have been up for UP_DAYS come down. Runs with the daily scan. */
export async function expireAds(db: AccessDb, now = new Date()): Promise<number> {
  const old = await db.query(`SELECT id FROM sale_listings WHERE source = ? AND ended_at IS NULL AND posted_on < ?`, [OWN, new Date(now.getTime() - UP_DAYS * 864e5).toISOString().slice(0, 10)]);
  for (const { id } of old) {
    const ad = await ownAd(db, String(id));
    if (ad) await decide(db, ad, "down", now.toISOString());
  }
  return old.length;
}
