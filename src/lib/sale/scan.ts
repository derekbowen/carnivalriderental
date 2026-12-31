/**
 * The daily scan of the websites we list ads from (founder decision 2026-12-31). The site's ten-minute schedule asks
 * every time (cloudflare/worker.ts → /api/sale/scan); a source is read when its last good scan is old enough.
 *
 * A scan counts only when the whole list was read and looks like the last one: otherwise the last good list stays up,
 * nothing is marked as ended, and the team gets one email a day.
 */
import { nowIso, type AccessDb } from "../access/db";
import { sendNow, teamAddress } from "../access/email";
import { explainSaleItem } from "../explain";
import { DEALERS } from "./dealers";
import { endUnseen, saveListings } from "./store";
import { cleanTitle } from "./titles";
import type { SaleSource } from "./types";
import { usedRides } from "./usedrides";

export const SOURCES: SaleSource[] = [usedRides, ...DEALERS];
export const sourceById = (id: string): SaleSource | undefined => SOURCES.find((s) => s.id === id);

const EVERY_MS = 22 * 3600e3;
const RETRY_MS = 3600e3;
/** Fewer than this share of the ads we had means the list was cut short or the page changed. */
const LOOKS_CUT = 0.5;
const PAUSE_MS = 600;
const MAX_REQUESTS = 80;

export interface ScanState {
  lastGoodAt: string | null;
  ads: number;
  added: number;
  ended: number;
  error: string | null;
}

/** Reads one page at a time, slowly, and gives up on the scan when a page can't be read. */
function reader(f: typeof fetch, pauseMs: number) {
  let n = 0;
  return async (url: string): Promise<string> => {
    if (++n > MAX_REQUESTS) throw new Error(`more than ${MAX_REQUESTS} pages`);
    let last = "";
    for (let attempt = 0; attempt < 3; attempt++) {
      if (n > 1 || attempt) await new Promise((r) => setTimeout(r, pauseMs * (attempt * 4 + 1)));
      try {
        const res = await f(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; RideListingsBot/1.0)", Accept: "text/html" }, signal: AbortSignal.timeout(30000) });
        if (res.ok) return await res.text();
        last = `HTTP ${res.status}`;
        // They said no: ask again tomorrow, not now.
        if (res.status === 401 || res.status === 403) break;
      } catch (e) {
        last = (e as Error).message;
      }
    }
    throw new Error(`${new URL(url).pathname}${new URL(url).search}: ${last}`);
  };
}

const job = (s: SaleSource) => `sale-scan-${s.id}`;
export async function scanState(db: AccessDb, source: SaleSource): Promise<(ScanState & { startedAt: string }) | null> {
  const r = (await db.query(`SELECT started_at, result FROM access_job_runs WHERE name = ?`, [job(source)]))[0];
  if (!r) return null;
  return { lastGoodAt: null, ads: 0, added: 0, ended: 0, error: null, ...(r.result ? (JSON.parse(String(r.result)) as Partial<ScanState>) : {}), startedAt: String(r.started_at) };
}

export async function scanSource(db: AccessDb, source: SaleSource, opts: { fetch?: typeof fetch; now?: Date; pauseMs?: number; send?: typeof sendNow; force?: boolean } = {}): Promise<{ ran: boolean } & Partial<ScanState>> {
  const now = opts.now ?? new Date();
  const started = now.toISOString();
  const before = await scanState(db, source);
  if (before && !opts.force) {
    // A site that has never once answered is asked once a day, not every hour.
    if (now.getTime() - Date.parse(before.startedAt) < (before.error && !before.lastGoodAt ? EVERY_MS : RETRY_MS)) return { ran: false };
    if (before.lastGoodAt && now.getTime() - Date.parse(before.lastGoodAt) < EVERY_MS) return { ran: false };
  }
  // Two copies of the site may be asked at once: only the one that changes the row reads the source.
  const mine = before
    ? await db.query(`UPDATE access_job_runs SET started_at = ?, finished_at = NULL WHERE name = ? AND started_at = ? RETURNING name`, [started, job(source), before.startedAt])
    : await db.query(`INSERT INTO access_job_runs (name, started_at) VALUES (?, ?) ON CONFLICT (name) DO NOTHING RETURNING name`, [job(source), started]);
  if (!mine.length) return { ran: false };

  let state: ScanState;
  try {
    const ads = await source.read(reader(opts.fetch ?? fetch, opts.pauseMs ?? PAUSE_MS));
    const had = Number((await db.query(`SELECT COUNT(*) AS n FROM sale_listings WHERE source = ? AND ended_at IS NULL`, [source.id]))[0]?.n) || 0;
    if (!ads.length || ads.length < had * LOOKS_CUT) throw new Error(`only ${ads.length} ads found, ${had} before`);
    const rows = ads.flatMap((a) => {
      const title = cleanTitle(a.title);
      if (!title) return [];
      const { kind, sure } = explainSaleItem(title, a.section);
      return [{ id: `${source.prefix}${a.ref}`, ref: a.ref, source: source.id, url: a.url, title, section: sure && kind.section ? kind.section : a.section, priceCents: a.priceCents, postedOn: a.postedOn }];
    });
    const added = await saveListings(db, rows, started);
    const ended = await endUnseen(db, source.id, started, started);
    state = { lastGoodAt: started, ads: rows.length, added, ended, error: null };
  } catch (e) {
    const error = (e as Error).message.slice(0, 300);
    console.error(`[sale] scan of ${source.id} failed:`, error);
    state = { lastGoodAt: before?.lastGoodAt ?? null, ads: before?.ads ?? 0, added: 0, ended: 0, error };
    const text = `Today's scan of ${source.name} didn't work (${error}). ${before?.lastGoodAt ? "The ads from the last good scan stay on the site, and it tries again every hour." : "It has never worked, so its ads aren't on the site. It tries again every day."} You get this email once, not at every try.`;
    if (!before?.error) await (opts.send ?? sendNow)(teamAddress(), { subject: `Rides for sale: the scan of ${source.name} failed`, text, html: `<p>${text.replace(/[&<>]/g, " ")}</p>` }, `sale-scan-failed:${source.id}:${started.slice(0, 10)}`).catch(() => undefined);
  }
  await db.query(`UPDATE access_job_runs SET finished_at = ?, result = ? WHERE name = ?`, [nowIso(), JSON.stringify(state), job(source)]);
  return { ran: true, ...state };
}
