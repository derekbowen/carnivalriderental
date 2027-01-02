import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { BRAND } from "@/lib/config";
import { sitePageRobots } from "@/lib/seo/pseo";
import { canonicalUrl, paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";

export const metadata: Metadata = { title: `Terms of Use | ${BRAND.name}`, alternates: { canonical: canonicalUrl(paths.terms()) }, robots: sitePageRobots(paths.terms()) };

/** Straightforward commercial terms. Not legal advice; counsel should review before launch (see LAUNCH_STATUS.md). */
export default function TermsPage() {
  const crumbs = [{ name: "Home", path: paths.home() }, { name: "Terms of Use", path: paths.terms() }];
  const S = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
    <section className="mt-8"><h2 className="text-2xl">{n}. {title}</h2><div className="mt-2 space-y-2 text-ink-soft">{children}</div></section>
  );
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: paths.terms(), name: "Terms of Use", description: `Terms of Use for ${BRAND.name}.`, type: "WebPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">Terms of Use</h1>
      <p className="mt-3 text-ink-soft">Last updated 2027-01-02. {BRAND.name} is owned and operated by {BRAND.legalEntity} (&ldquo;we&rdquo;). By using {BRAND.domain} you agree to these terms.</p>
      <S n={1} title="What this site is">
        <p>{BRAND.name} is a free directory of carnival rides and equipment in the U.S. One part lists rides from independent operators and shows you how to reach them. A separate part, <Link className="underline" href={paths.sale()}>rides for sale</Link>, points to equipment that others advertise for sale and carries ads people place here themselves. We do not own, rent, sell, deliver or operate rides, and we are not a party to any rental or sale.</p>
      </S>
      <S n={2} title="Operators are independent">
        <p>Every ride is listed by an independent business. Price, availability, delivery, setup, crew, insurance, permits, contract and payment for a rental are agreed directly between you and that operator. We make no promise about an operator&rsquo;s availability, pricing, response, safety record, licences or insurance. Check what matters to you with the operator before you agree anything.</p>
      </S>
      <S n={3} title="Information on the site">
        <p>Ride details, photos and service areas come from operators&rsquo; published information or from operators themselves. For-sale listings are facts from public ads (what it is, asking price, date) with a link to the original ad; the seller can change or withdraw it at any time. Ads placed on this site are written by their sellers: we look at each one before it goes up, but we don&rsquo;t check the equipment, the price or who owns it. If you place an ad, you confirm that you may sell the item and use the photos, and we may decline or remove it. We show specifications only when verified, and we mark unknowns as unknown, but we cannot guarantee that every detail is current or complete. Approximate locations are the operator&rsquo;s home base, not the ride&rsquo;s current position or your event location. <Link className="underline" href={paths.howWeCollect()}>How we collect our information</Link>.</p>
      </S>
      <S n={4} title="Operator contacts">
        <p>Tell us about your event and, if you are ready to rent, we show you the contact details we hold for matching operators, free. We decide who is ready from your answers, so please answer truthfully. The costs we show come from what we know of the trade and from prices rental companies publish; they are a guide and never a quote. Seeing contact details is not a booking, reservation, quote or guarantee. Use the details to arrange your own event; collecting them in bulk, reselling them or using them to send marketing is prohibited, and we limit how many searches one person can open in a day. <Link className="underline" href={paths.accessPolicy()}>How the free directory works</Link>.</p>
      </S>
      <S n={5} title="What it costs">
        <p>Nothing today: browsing, searching and operator contacts are free. We may add paid services later; they would be clearly priced and never charged without your agreement. If you bought Event Access before 2026-12-31, the terms on your receipt still apply.</p>
      </S>
      <S n={6} title="Operators listing with us">
        <p>Listing is free. We charge operators no commission or fee on rentals. Operators may claim, edit or remove their inventory and may ask us to remove their details at any time by emailing <a className="underline" href={`mailto:claims@${BRAND.domain}`}>claims@{BRAND.domain}</a>. Operators are responsible for the accuracy of what they publish.</p>
      </S>
      <S n={7} title="Acceptable use">
        <p>Don&rsquo;t misuse the site: no automated harvesting, no attempts to open another person&rsquo;s saved contacts, no false event requests, no interference with the service.</p>
      </S>
      <S n={8} title="Liability">
        <p>To the fullest extent the law allows, our liability to you for anything arising from the site is limited to what you paid us in the twelve months before the claim. We are not liable for any loss arising from a rental or a purchase of equipment, from an operator&rsquo;s act or omission, or from information that turns out to be inaccurate.</p>
      </S>
      <S n={9} title="Changes and contact">
        <p>We may update these terms; the date above changes when we do. Questions: <a className="underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a>, or see the <Link className="underline" href={paths.contact()}>contact page</Link>.</p>
      </S>
    </div>
  );
}
