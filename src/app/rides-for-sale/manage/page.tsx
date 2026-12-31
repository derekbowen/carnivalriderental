import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProtectedForm } from "@/components/access/ProtectedForm";
import { accessDb } from "@/lib/access/db";
import { BRAND } from "@/lib/config";
import { isAdId, mayDecide, ownAd, whoIs, type Decision, type OwnStatus } from "@/lib/sale/own";
import { sectionById } from "@/lib/sale/sections";
import { listingById, listingPath, priceText } from "@/lib/sale/store";
import { paths } from "@/lib/seo/routes";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: `Your ad | ${BRAND.name}`, robots: { index: false, follow: false }, referrer: "no-referrer" };

const STATUS: Record<OwnStatus, string> = { waiting: "Waiting for a look. Nobody can see it yet.", up: "It’s up. Everyone can see it.", declined: "Not put up.", down: "Taken down." };
const BUTTONS: { to: Decision; team: string; seller: string }[] = [
  { to: "up", team: "Put it up", seller: "" },
  { to: "declined", team: "Say no", seller: "" },
  { to: "down", team: "Take it down", seller: "Take my ad down" },
];

/** One ad placed with us, opened with the private link in the email: the team says yes or no, the seller can end it. */
export default async function ManageAd({ searchParams }: { searchParams: Promise<{ ad?: string; key?: string }> }) {
  const { ad: id = "", key = "" } = await searchParams;
  const who = isAdId(id) ? whoIs(id, key) : null;
  if (!who) notFound();
  const db = await accessDb();
  const ad = await ownAd(db, id);
  if (!ad) notFound();
  const listing = ad.status === "up" ? await listingById(db, id) : null;
  const rows: [string, string][] = [
    ["Price", priceText(ad)], ["Section", sectionById(ad.section)?.name ?? ad.section], ["New or used", ad.condition === "new" ? "New" : "Used"], ["Where", `${ad.city}, ${ad.state}`], ...(ad.videoUrl ? [["Video", ad.videoUrl] as [string, string]] : []),
    ...(who === "team" ? ([["Seller", ad.name], ["Phone", ad.phone], ["Email", ad.email], ...(ad.organization ? [["Company", ad.organization]] : [])] as [string, string][]) : []),
  ];
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="eyebrow">{who === "team" ? "Ad to check" : "Your ad"}</p>
      <h1 className="mt-2 text-3xl" data-testid="manage-title">{ad.title}</h1>
      <p className="mt-3 rounded-lg border border-line bg-accent-wash px-4 py-3" role="status" data-testid="manage-status">{STATUS[ad.status]}{listing && <> <a className="font-semibold underline" href={listingPath(listing)}>See its page</a></>}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {BUTTONS.filter((b) => mayDecide(who, ad.status, b.to) && b[who]).map((b) => (
          <ProtectedForm key={b.to} action="/api/sale/ads/decide" testId={`decide-${b.to}`}>
            <input type="hidden" name="ad" value={ad.id} />
            <input type="hidden" name="key" value={key} />
            <input type="hidden" name="to" value={b.to} />
            <button type="submit" className={b.to === "up" ? "btn-primary" : "btn-ghost"}>{b[who]}</button>
          </ProtectedForm>
        ))}
      </div>
      <dl className="mt-8 divide-y divide-line rounded-2xl border border-line bg-surface">
        {rows.map(([k, v]) => <div key={k} className="grid gap-1 px-5 py-3 text-sm sm:grid-cols-[160px_1fr]"><dt className="text-muted">{k}</dt><dd className="break-words font-medium">{v}</dd></div>)}
      </dl>
      <p className="mt-6 whitespace-pre-line leading-relaxed text-ink-soft">{ad.details}</p>
      {ad.photos > 0 && (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2" data-testid="manage-photos">
          {Array.from({ length: ad.photos }, (_, i) => i + 1).map((n) => (
            // eslint-disable-next-line @next/next/no-img-element -- private until the ad is up
            <li key={n}><img src={`${paths.salePhoto(ad.id, n)}?key=${encodeURIComponent(key)}`} alt={`Photo ${n} of ${ad.title}`} className="w-full rounded-xl border border-line" /></li>
          ))}
        </ul>
      )}
    </div>
  );
}
