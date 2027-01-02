import type { Metadata } from "next";
import Link from "next/link";
import { CTA_LABEL } from "@/lib/access/free-copy";
import { BRAND } from "@/lib/config";
import { paths } from "@/lib/seo/routes";

export const metadata: Metadata = { title: `You’re on the list | ${BRAND.name}`, robots: { index: false, follow: false } };

const NEXT = {
  rent: { text: "We’ll email you carnival rides you can rent. Have a date in mind already? Tell us about your event and get the operators’ phone numbers now.", cta: { href: paths.connect(), label: CTA_LABEL }, more: { href: paths.search(), label: "Look at rides" } },
  equipment: { text: "We’ll email you about carnival equipment to buy and sell, and nothing else.", cta: { href: paths.sale(), label: "See what’s for sale" }, more: { href: paths.salePlaceAd(), label: "Place an ad" } },
  work: { text: "We’ll email you when carnivals are hiring. The jobs that are open today are one tap away.", cta: { href: paths.jobs(), label: "See the open jobs" }, more: { href: paths.fairs(), label: "Find a fair near you" } },
  info: { text: "We’ll only write when there is something worth knowing.", cta: { href: paths.rides(), label: "Look at rides" }, more: { href: paths.guide("how-to-rent-carnival-rides"), label: "How renting a ride works" } },
};

export default async function SignedUp({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const kind = (await searchParams).for;
  const next = NEXT[kind === "rent" || kind === "equipment" || kind === "work" ? kind : "info"];
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl" data-testid="signed-up">You&rsquo;re on the list</h1>
      <p className="mt-4 text-lg text-ink-soft">{next.text}</p>
      <p className="mt-3 text-ink-soft">Every email has a link to stop them.</p>
      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link href={next.cta.href} className="btn-primary">{next.cta.label}</Link>
        <Link href={next.more.href} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{next.more.label}</Link>
      </div>
    </div>
  );
}
