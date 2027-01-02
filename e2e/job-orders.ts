import { ledger } from "./ledger";

const on = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
const order = (n: number, kind: string, title: string, city: string, state: string, cents: [number, number], applyBy: string) =>
  ({ id: `g2634200000${n}`, ref: `H-400-26342-00000${n}`, url: `https://seasonaljobs.dol.gov/jobs/H-400-26342-00000${n}`, kind, title, city, state, cents, applyBy });
/** Made-up official orders in the shape the daily file is saved (src/lib/jobs/store.ts). The last one is closed. */
export const JOB_ORDERS = [
  order(1, "rides", "Ride and game worker", "Lancaster", "OH", [1300, 1750], on(40)),
  order(2, "rides", "Ride and game worker", "Ocala", "FL", [1250, 1500], on(50)),
  order(3, "food", "Food stand worker", "Wichita Falls", "TX", [1100, 1400], on(-5)),
  order(4, "food", "Food stand worker", "Tucson", "AZ", [1500, 1600], on(30)),
] as const;

export async function seedJobOrders() {
  const seen = new Date().toISOString();
  for (const j of JOB_ORDERS)
    await ledger(
      `INSERT INTO jobs (id, source, source_ref, status, kind, title, city, state, travels, housing, pay_from_cents, pay_to_cents, pay_per, openings, hours, experience_months, starts_on, ends_on, apply_by, url, posted_on, first_seen_at, last_seen_at) VALUES (?, 'dol', ?, 'up', ?, ?, ?, ?, 1, 1, ?, ?, 'hour', 20, 40, 0, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET apply_by = excluded.apply_by`,
      [j.id, j.ref, j.kind, j.title, j.city, j.state, String(j.cents[0]), String(j.cents[1]), on(61), on(300), j.applyBy, j.url, on(-3), seen, seen],
    );
}
