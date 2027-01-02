import Link from "next/link";
import { accessDb } from "@/lib/access/db";
import { demandReport, type Demand, type DemandRow } from "@/lib/leads/demand";
import { lastSync } from "@/lib/leads/emailit-sync";
import { jobKey } from "@/lib/jobs/own";
import { adKey } from "@/lib/sale/own";
import { scanState, SOURCES } from "@/lib/sale/scan";
import { paths } from "@/lib/seo/routes";

export const dynamic = "force-dynamic";

const RANGES = [30, 90, 365];
const when = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" });

function Table({ id, first, rows, where }: { id: string; first: string; rows: DemandRow[]; where: string }) {
  return (
    <div className="card mt-3 overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm" data-testid={id}>
        <thead className="border-b border-line bg-canvas text-xs uppercase tracking-wide text-muted">
          <tr>{[first, "Searches", "People", "Ready", "Nobody near", where].map((h) => <th key={h} className="px-4 py-2 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-muted">Nothing in this range yet.</td></tr>}
          {rows.map((r) => <tr key={r.label}><td className="px-4 py-2 font-medium">{r.label}</td>{[r.searches, r.people, r.ready, r.unmet].map((n, i) => <td key={i} className="px-4 py-2 tabular-nums">{n}</td>)}<td className="px-4 py-2 text-ink-soft">{r.places}</td></tr>)}
        </tbody>
      </table>
    </div>
  );
}

const STATUS: Record<string, string> = { waiting: "Waiting for your yes", up: "Up", declined: "Not put up" };

/** Who wants which ride, where, and are they ready: what the free directory collects (lib/leads/demand.ts). */
export default async function DemandPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const asked = Number((await searchParams).days);
  const days = RANGES.includes(asked) ? asked : 90;
  let d: Demand | null = null;
  let sync: Awaited<ReturnType<typeof lastSync>> = null;
  let scans: { name: string; state: Awaited<ReturnType<typeof scanState>> }[] = [];
  try {
    const db = await accessDb();
    [d, sync, scans] = await Promise.all([demandReport(db, days), lastSync(db), Promise.all(SOURCES.map(async (s) => ({ name: s.name, state: await scanState(db, s) })))]);
  } catch (e) {
    console.error("[internal] demand report failed:", (e as Error).message);
  }
  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl">What people want</h1>
        <nav aria-label="Range" className="flex flex-wrap gap-3 text-sm">{RANGES.map((r) => <Link key={r} href={`/internal/demand?days=${r}`} className={r === days ? "font-semibold" : "underline"}>Last {r} days</Link>)}</nav>
      </div>
      {!d ? <p className="card mt-4 p-4 text-sm">The database can&rsquo;t be read right now.</p> : (
        <>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {([["Rental searches", d.searches], ["People", d.people], ["Ready to rent", d.ready], ["Stopped, not ready", d.notReady], ["Got the contacts", d.gotContacts], ["Want to buy", d.buyers.total]] as [string, number][]).map(([k, v]) => <div key={k} className="card p-4"><dt className="text-xs text-muted">{k}</dt><dd className="mt-1 text-2xl font-bold tabular-nums">{v}</dd></div>)}
          </dl>
          <p className="mt-4 flex flex-wrap gap-3 text-sm">
            <a className="btn-primary" href={`/internal/api/demand?what=renters&days=${days}`} data-testid="download-renters">Download renters</a>
            <a className="btn-ghost" href={`/internal/api/demand?what=buyers&days=${days}`}>Download buyers</a>
            <a className="btn-ghost" href={`/internal/api/demand?what=signups&days=${days}`}>Download visitors</a>
          </p>
          <ul className="mt-4 space-y-1 text-sm" data-testid="jobs">
            <li><strong>Emailit:</strong> {!sync ? "nothing sent to it yet." : sync.refused ? `not taking our contacts: ${sync.refused}. ${sync.waiting} waiting. It needs a key with full access; they are added by themselves once it works.` : `working, last run ${when(sync.at)}, ${sync.added} added${sync.failed ? `, ${sync.failed} failed and will be tried again` : ""}.`}</li>
            {scans.map(({ name, state }) => <li key={name}><strong>{name} scan:</strong> {!state?.lastGoodAt ? `not done yet${state?.error ? ` (${state.error})` : ""}.` : `${state.ads} ads on ${when(state.lastGoodAt)}, ${state.added} new and ${state.ended} ended.${state.error ? ` The latest try failed: ${state.error}.` : ""}`}</li>)}
          </ul>
          <h2 className="mt-8 text-xl">Visitors who told us who they are</h2>
          <p className="mt-2 text-sm text-ink-soft" data-testid="signup-kinds">{d.signups.byKind.map((k) => `${k.label}: ${k.n}`).join(" · ")}. Each goes on its own list in Emailit.</p>
          {d.signups.latest.length > 0 && (
            <ul className="card mt-3 divide-y divide-line text-sm" data-testid="signups">
              {d.signups.latest.map((s) => <li key={s.id} className="flex flex-wrap gap-x-3 gap-y-1 px-4 py-2">{s.name && <strong>{s.name}</strong>}{s.phone && <a className="underline" href={`tel:${s.phone.replace(/\D/g, "")}`}>{s.phone}</a>}<a className="font-semibold underline" href={`mailto:${s.email}`}>{s.email}</a><span>{s.kind}{s.state ? `, ${s.state}` : ""}</span><span className="break-all text-muted">{s.page}</span><span className="text-muted">{when(s.at)}</span></li>)}
            </ul>
          )}
          <h2 className="mt-8 text-xl">Jobs</h2>
          <p className="mt-2 text-sm text-ink-soft">{d.jobs.open} open on <Link className="underline" href={paths.jobs()}>the job board</Link>. Ads employers placed with us:{d.jobs.own.length === 0 && " none yet."}</p>
          {d.jobs.own.length > 0 && (
            <ul className="card mt-3 divide-y divide-line text-sm" data-testid="own-jobs">
              {d.jobs.own.map((a) => (
                <li key={a.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3">
                  <strong>{STATUS[a.status] ?? "Taken down"}</strong>
                  <a className="font-semibold underline" href={paths.jobManage(a.id, jobKey(a.id, "team"))}>{a.title}</a>
                  <span>{a.applied} applied</span>
                  <span className="text-ink-soft">{a.place}, {a.name}, {a.phone}, {a.email}</span>
                  <span className="text-muted">{when(a.at)}</span>
                </li>
              ))}
            </ul>
          )}
          <h2 className="mt-8 text-xl">By ride</h2>
          <Table id="by-ride" first="Ride" rows={d.byRide} where="Where" />
          <h2 className="mt-8 text-xl">By state</h2>
          <Table id="by-state" first="State" rows={d.byState} where="What they want" />
          <h2 className="mt-8 text-xl">For sale</h2>
          <p className="mt-2 text-sm text-ink-soft">{d.clicks.total} click{d.clicks.total === 1 ? "" : "s"} through to ads. {d.buyers.bySection.map((s) => `${s.label}: ${s.n}`).join(" · ")}</p>
          {d.buyers.latest.length > 0 && (
            <div className="card mt-3 overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm" data-testid="latest-buyers">
                <thead className="border-b border-line bg-canvas text-xs uppercase tracking-wide text-muted">
                  <tr>{["When", "Wants", "Who", "State", "Can spend", "Wants to buy", "Paying"].map((h) => <th key={h} className="px-4 py-2 font-semibold">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {d.buyers.latest.map((b) => (
                    <tr key={b.id} className="align-top">
                      <td className="whitespace-nowrap px-4 py-2 text-muted">{when(b.at)}</td>
                      <td className="px-4 py-2 font-medium">{b.wants}</td>
                      <td className="px-4 py-2">{b.name}<br /><a className="underline" href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}>{b.phone}</a><br /><a className="underline" href={`mailto:${b.email}`}>{b.email}</a></td>
                      <td className="px-4 py-2">{b.state}</td><td className="px-4 py-2">{b.budget}</td><td className="px-4 py-2">{b.timing}</td><td className="px-4 py-2">{b.paying}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <h3 className="mt-6 text-lg">Ads placed with us</h3>
          {d.sellers.length === 0 ? <p className="mt-2 text-sm text-ink-soft">None yet.</p> : (
            <ul className="card mt-3 divide-y divide-line text-sm" data-testid="own-ads">
              {d.sellers.map((a) => (
                <li key={a.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3">
                  <strong>{STATUS[a.status] ?? "Taken down"}</strong>
                  <a className="font-semibold underline" href={paths.saleManage(a.id, adKey(a.id, "team"))}>{a.title}</a>
                  <span className="text-ink-soft">{a.place}, {a.name}, {a.phone}, {a.email}</span>
                  <span className="text-muted">{when(a.at)}</span>
                </li>
              ))}
            </ul>
          )}
          {d.clicks.top.length > 0 && <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">{d.clicks.top.map((c) => <li key={c.id}>{c.title} <span className="text-muted">({c.n})</span></li>)}</ol>}
        </>
      )}
    </section>
  );
}
