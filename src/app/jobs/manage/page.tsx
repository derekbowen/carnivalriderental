import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProtectedForm } from "@/components/access/ProtectedForm";
import { accessDb } from "@/lib/access/db";
import { BRAND } from "@/lib/config";
import { kindById } from "@/lib/jobs/kinds";
import { isJobId, mayDecide, ownJob, whoseKey, type Decision, type JobStatus } from "@/lib/jobs/own";
import { dayText, isOpen, jobPath, payText } from "@/lib/jobs/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: `Your job ad | ${BRAND.name}`, robots: { index: false, follow: false }, referrer: "no-referrer" };

const STATUS: Record<JobStatus, string> = { waiting: "Waiting for a look. Nobody can see it yet.", up: "It’s up. Everyone can see it. The lists show it within half an hour.", declined: "Not put up.", down: "Taken down. Nobody can apply any more; the lists drop it within half an hour." };
const BUTTONS: { to: Decision; team: string; seller: string }[] = [{ to: "up", team: "Put it up", seller: "" }, { to: "declined", team: "Say no", seller: "" }, { to: "down", team: "Take it down", seller: "Take my ad down" }];

/** One job ad, opened with the private link in the email: the team says yes or no, the employer can end it. */
export default async function ManageJob({ searchParams }: { searchParams: Promise<{ job?: string; key?: string }> }) {
  const { job: id = "", key = "" } = await searchParams;
  const who = isJobId(id) ? whoseKey(id, key) : null;
  const j = who ? await ownJob(await accessDb(), id) : null;
  if (!who || !j) notFound();
  const rows: [string, string][] = [
    ["Pay", payText(j)], ["Kind of work", kindById(j.kind).label], ["Where", `${j.city}, ${j.state}`], ["Travels", j.travels ? "Yes" : "No"], ["A place to sleep", j.housing ? "Yes" : "No"],
    ...(j.openings ? [["Openings", String(j.openings)] as [string, string]] : []), ...(j.startsOn ? [["First day", dayText(j.startsOn)] as [string, string]] : []), ["Company on the ad", j.company ?? "None"],
    ...(who === "team" ? ([["Posted by", j.name], ["Phone", j.phone], ["Email", j.email]] as [string, string][]) : []),
  ];
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="font-semibold text-pop-strong">{who === "team" ? "Job to check" : "Your job ad"}</p>
      <h1 className="mt-2 text-3xl" data-testid="manage-title">{j.title}</h1>
      <p className="mt-3 rounded-lg border border-line bg-accent-wash px-4 py-3" role="status" data-testid="manage-status">{j.status === "up" && !isOpen(j) ? "Its 60 days are over. Nobody can apply any more." : STATUS[j.status]}{j.status === "up" && <> <a className="font-semibold underline" href={jobPath(j)}>See its page</a></>}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {BUTTONS.filter((b) => mayDecide(who, j.status, b.to) && b[who]).map((b) => (
          <ProtectedForm key={b.to} action="/api/jobs/decide" testId={`decide-${b.to}`}>
            <input type="hidden" name="job" value={j.id} />
            <input type="hidden" name="key" value={key} />
            <input type="hidden" name="to" value={b.to} />
            <button type="submit" className={b.to === "up" ? "btn-primary" : "btn-ghost"}>{b[who]}</button>
          </ProtectedForm>
        ))}
      </div>
      <dl className="mt-8 divide-y divide-line rounded-2xl border border-line bg-surface">{rows.map(([k, v]) => <div key={k} className="grid gap-1 px-5 py-3 text-sm sm:grid-cols-[160px_1fr]"><dt className="text-muted">{k}</dt><dd className="break-words font-medium">{v}</dd></div>)}</dl>
      <p className="mt-6 whitespace-pre-line leading-relaxed text-ink-soft">{j.details}</p>
    </div>
  );
}
