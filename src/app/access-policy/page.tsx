import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { CTA_LABEL } from "@/lib/access/free-copy";
import { FREE_LIMITS } from "@/lib/access/service";
import { BRAND } from "@/lib/config";
import { sitePageRobots } from "@/lib/seo/pseo";
import { canonicalUrl, paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";

const TITLE = "How our free carnival ride directory works";
export const metadata: Metadata = { title: `${TITLE} | ${BRAND.name}`, description: "Search near your event, get the operators' phone, email and website free, and book with them directly. What we save and what we don't promise.", alternates: { canonical: canonicalUrl(paths.accessPolicy()) }, robots: sitePageRobots(paths.accessPolicy()) };

/** What a search gives, what it does not, and what we do with it. The address dates from the paid Event Access period and never changes. */
export default function AccessPolicyPage() {
  const crumbs = [{ name: "Home", path: paths.home() }, { name: TITLE, path: paths.accessPolicy() }];
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: paths.accessPolicy(), name: TITLE, description: "What a free search gives you, what it does not, and what we save.", type: "WebPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">{TITLE}</h1>
      <p className="mt-3 text-ink-soft">Last updated 2026-12-31. The <Link className="underline" href={paths.terms()}>Terms of Use</Link> govern if anything here conflicts with them.</p>

      <h2 className="mt-10 text-2xl">What you get</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
        <li>Tell us about your event: the ride, place, date, crowd, budget, and how to reach you. We show you what a ride like that costs.</li>
        <li>If you&rsquo;re ready to rent, you see the independent operators near your event that list that kind of ride and that we can reach.</li>
        <li>For each one: the company name and the phone, email and website we have. Each company counts once, however many rides it lists.</li>
        <li>We email you a copy, so you can open the list again on any device.</li>
        <li>Not ready yet? We say what to settle first and keep your answers, so you can come back and finish.</li>
        <li>Nobody near you? We show similar rides or a wider area, or look by hand.</li>
      </ul>
      <p className="mt-4"><Link href={paths.connect()} className="btn-primary">{CTA_LABEL}</Link></p>

      <h2 className="mt-8 text-2xl">What it costs</h2>
      <p className="mt-2 text-ink-soft" data-testid="policy-free">Nothing. No fee, no commission and no markup on the rental. Operators don&rsquo;t pay to be listed either.</p>

      <h2 className="mt-8 text-2xl">What we don&rsquo;t promise</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
        <li>That an operator is free on your date, will reply, or will quote what you hoped. Only the operator knows.</li>
        <li>That a company owns the ride it lists, or that its insurance and inspections are current. <Link className="underline" href={paths.guide("ride-owner-vs-rental-broker")}>Ask each one</Link>, and ask for the papers.</li>
        <li>That every detail is current. Operator details come from the operator&rsquo;s own published information or from the operator, and businesses change. If a contact doesn&rsquo;t work, press &ldquo;This contact didn&rsquo;t work&rdquo; next to it and we&rsquo;ll check it.</li>
        <li>The rental itself: price, delivery, crew, insurance, contract and payment are between you and the operator. {BRAND.name} is not a party to it.</li>
      </ul>

      <h2 className="mt-8 text-2xl">Why there is a form</h2>
      <p className="mt-2 text-ink-soft">Ride operators are small crews, and a call about an event with no date, place or budget costs them a working hour. So their numbers go to people who are ready. The form also keeps scrapers from collecting operators&rsquo; phone numbers, which is why one email address can open {FREE_LIMITS.perEmail} searches a day. We save your search and may pass it on to companies that can help with your event; the <Link className="underline" href={paths.privacy()}>privacy policy</Link> says how, and how to say no.</p>

      <h2 className="mt-8 text-2xl">Are you listed here and want a change?</h2>
      <p className="mt-2 text-ink-soft">Listing is free. To correct your details, add rides or be taken out, see <Link className="underline" href={paths.operators()}>for ride operators</Link> or email <a className="underline" href={`mailto:claims@${BRAND.domain}`}>claims@{BRAND.domain}</a>.</p>

      <h2 className="mt-8 text-2xl">Bought Event Access before?</h2>
      <p className="mt-2 text-ink-soft">Until 2026-12-31 we charged a fee for operator contacts. The terms on your receipt still apply, and your link still opens your contacts. Questions: <a className="underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a>.</p>
    </div>
  );
}
