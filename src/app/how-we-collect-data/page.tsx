import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { BRAND } from "@/lib/config";
import { sitePageRobots } from "@/lib/seo/pseo";
import { canonicalUrl, paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";

const TITLE = "How we collect our information";
const DESCRIPTION = "Where the rides, prices, fairs, jobs and companies on this site come from, what we leave out, the law on public facts, and how to get something changed or taken down.";
export const metadata: Metadata = { title: `${TITLE} | ${BRAND.name}`, description: DESCRIPTION, alternates: { canonical: canonicalUrl(paths.howWeCollect()) }, robots: sitePageRobots(paths.howWeCollect()) };

const A = ({ href, children }: { href: string; children: ReactNode }) => <a className="underline" href={href} target="_blank" rel="noopener">{children}</a>;
const Mail = ({ box }: { box: "claims" | "support" }) => <a className="underline" href={`mailto:${box}@${BRAND.domain}`}>{box}@{BRAND.domain}</a>;
const In = ({ href, children }: { href: string; children: ReactNode }) => <Link className="underline" href={href}>{children}</Link>;

/** Where each part of the site comes from. Keep it true: a new source, or a change in what we keep, changes this page too. */
const SOURCES: { what: string; from: ReactNode }[] = [
  { what: "Carnival rides for rent", from: <>Ride companies&rsquo; own public pages, and what companies send us. A listing shows the ride, its kind and its home state. The company&rsquo;s name and phone number stay off public pages; people who tell us about a real event get them.</> },
  { what: "Party rentals", from: <>Rental companies&rsquo; public pages. We show the item, its facts and the state. We don&rsquo;t show the company&rsquo;s photos, prices or name there.</> },
  { what: "Price guides", from: <>What we know of the trade, and prices rental companies publish. They are ranges for a kind of ride, never a company&rsquo;s quote.</> },
  { what: "Rides for sale", from: <>Public ads on other websites, read once a day. We keep the title, the asking price, the date and a link to the ad. We don&rsquo;t keep the seller&rsquo;s photos, description or phone number. Other ads are placed here by the sellers themselves.</> },
  { what: "Carnival jobs", from: <>Official job orders in the U.S. Department of Labor&rsquo;s public file, each with a link to the government&rsquo;s page. Other jobs are placed here by the employers.</> },
  { what: "Fairs", from: <>Each state&rsquo;s own list, or the fair&rsquo;s own page: name, town, dates and website. Every fair&rsquo;s page says where we found it.</> },
  { what: "Parks, ride makers, suppliers and insurers", from: <>What each business says on its own website, with a link to it. A few come from a trade directory or the press, and link there instead.</> },
  { what: "Photos", from: <>Photos aren&rsquo;t facts; they belong to whoever took them. Pictures of the same kind of ride are ones their makers let businesses use, and the <In href={paths.photoCredits()}>photo credits</In> name everyone. Photos of rides for rent come from the ride company&rsquo;s public pages or from the company, and we take one down when its owner asks.</> },
];

/** The law, word for word from the official texts (read 2027-01-02). Don't add a case or a quote nobody has looked up. */
const LAW: { title: string; text: ReactNode }[] = [
  { title: "Nobody owns a fact", text: <>Copyright covers how something is written or drawn, not the facts in it. The statute says it never extends to any &ldquo;idea, procedure, process, system, method of operation, concept, principle, or discovery&rdquo; (<A href="https://www.law.cornell.edu/uscode/text/17/102">17 U.S.C. § 102(b)</A>). In <A href="https://www.law.cornell.edu/supremecourt/text/499/340"><em>Feist Publications v. Rural Telephone Service</em>, 499 U.S. 340 (1991)</A>, one company had taken names, towns and phone numbers from another company&rsquo;s phone book. The Supreme Court said that &ldquo;facts are not copyrightable.&rdquo; The way a list is chosen and arranged can be protected, but &ldquo;the raw facts may be copied at will.&rdquo; We do our own choosing, sorting and writing.</> },
  { title: "Federal government information is free to use", text: <>Copyright &ldquo;is not available for any work of the United States Government&rdquo; (<A href="https://www.law.cornell.edu/uscode/text/17/105">17 U.S.C. § 105(a)</A>). The Labor Department publishes its job orders for everyone.</> },
  { title: "A public web page is public", text: <>Federal computer law (<A href="https://www.law.cornell.edu/uscode/text/18/1030">18 U.S.C. § 1030</A>) forbids getting into a computer &ldquo;without authorization.&rdquo; In <A href="https://cdn.ca9.uscourts.gov/datastore/opinions/2022/04/18/17-16783.pdf"><em>hiQ Labs v. LinkedIn</em>, No. 17-16783 (9th Cir. April 18, 2022)</A>, an early ruling in that case, a federal appeals court wrote that this idea &ldquo;does not apply to public websites.&rdquo; A website&rsquo;s own terms can still matter.</> },
  { title: "You may call a business by its name", text: <>Trademark law allows &ldquo;truthful use of a mark&rdquo; to say who you mean, as long as people won&rsquo;t think the owner is behind it (<A href="https://cdn.ca9.uscourts.gov/datastore/opinions/2010/07/08/07-55344.pdf"><em>Toyota Motor Sales v. Tabari</em>, No. 07-55344 (9th Cir. July 8, 2010)</A>). We name fairs, parks, makers and insurers only to say who they are. Being listed doesn&rsquo;t mean they work with us or that we recommend them.</> },
];

export default function HowWeCollectPage() {
  const crumbs = [{ name: "Home", path: paths.home() }, { name: TITLE, path: paths.howWeCollect() }];
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: paths.howWeCollect(), name: TITLE, description: DESCRIPTION, type: "WebPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">{TITLE}</h1>
      <p className="mt-4 text-lg text-ink-soft">{BRAND.name} is a free directory of public information. Companies, fairs and government offices put it out for anyone to read. We gather it, sort it and put it in one place.</p>
      <p className="mt-3 text-ink-soft">Last updated 2027-01-02. This page is about what you read here. What we keep about you is in the <In href={paths.privacy()}>privacy policy</In>.</p>

      <h2 className="mt-10 text-2xl">Where it comes from</h2>
      <dl className="mt-4 divide-y divide-line border-y border-line">
        {SOURCES.map((s) => <div key={s.what} className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr] sm:gap-6"><dt className="font-semibold">{s.what}</dt><dd className="text-ink-soft">{s.from}</dd></div>)}
      </dl>

      <h2 className="mt-10 text-2xl">Our limits</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-ink-soft">
        <li>Our daily scans read only pages anyone can open. They don&rsquo;t log in, and they don&rsquo;t get around a block.</li>
        <li>They leave a website alone when it tells automated readers to stay out.</li>
        <li>Our public pages don&rsquo;t show the phone numbers or emails of ride companies, sellers or employers.</li>
        <li>When we don&rsquo;t know something, we say so or leave it out.</li>
      </ul>

      <h2 className="mt-10 text-2xl" id="law">The law on public facts</h2>
      <div className="mt-4 space-y-6">
        {LAW.map((l) => <section key={l.title}><h3 className="text-xl">{l.title}</h3><p className="mt-1.5 text-ink-soft">{l.text}</p></section>)}
      </div>
      <p className="mt-6 text-sm text-muted">This is a plain summary with links to the full texts. It isn&rsquo;t legal advice.</p>

      <h2 className="mt-10 text-2xl" id="fix">Want something fixed or taken down?</h2>
      <p className="mt-3 text-ink-soft">Email us the address of the page and what to change. It&rsquo;s free.</p>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-ink-soft">
        <li><strong>Ride and rental companies:</strong> <Mail box="claims" />. You can claim, correct or remove your listing at any time.</li>
        <li><strong>Everyone else</strong> (fairs, parks, sellers, employers, photographers): <Mail box="support" />. If a photo is yours, tell us and we take it down.</li>
      </ul>
      <p className="mt-8 text-sm text-muted">{BRAND.name} is run by {BRAND.legalEntity}. See also the <In href={paths.terms()}>Terms of Use</In>.</p>
    </div>
  );
}
