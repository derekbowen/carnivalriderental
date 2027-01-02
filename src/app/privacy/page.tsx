import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { BRAND } from "@/lib/config";
import { sitePageRobots } from "@/lib/seo/pseo";
import { canonicalUrl, paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";

export const metadata: Metadata = { title: `Privacy policy | ${BRAND.name}`, alternates: { canonical: canonicalUrl(paths.privacy()) }, robots: sitePageRobots(paths.privacy()) };

/** Plain disclosure of what we collect and why. Not legal advice; counsel should review before launch. */
export default function PrivacyPage() {
  const crumbs = [{ name: "Home", path: paths.home() }, { name: "Privacy policy", path: paths.privacy() }];
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: paths.privacy(), name: "Privacy policy", description: `How ${BRAND.name} handles personal data.`, type: "WebPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">Privacy policy</h1>
      <p className="mt-3 text-ink-soft">Last updated 2027-01-02. Controller: {BRAND.legalEntity}, operating {BRAND.domain}. Contact: <a className="underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a>.</p>

      <h2 className="mt-10 text-2xl">What we collect, and why</h2>
      <ul className="mt-2 list-disc space-y-2 pl-5 text-ink-soft">
        <li><strong>People looking for a ride:</strong> what you put in the search form: the ride, city, state, event date and your answers about the event (type, crowd size, budget, place, permission and timing), your name, phone and email and, if you give them, ZIP, organization and notes. Also whether you were ready to rent, which operators&rsquo; contacts we showed you and when, with a hashed IP address and browser type. Used to decide if we show you the contacts, to email you a copy, to call or email you about your event, to prevent abuse, and to understand which rides people want and where. If you aren&rsquo;t ready yet, we keep your answers so you can come back to them. Kept while we run the directory, or until you ask us to delete it.</li>
        <li><strong>People looking to buy equipment:</strong> what you put in the buyer form in <Link className="underline" href={paths.sale()}>rides for sale</Link>: what you want, your budget, timing, experience and how you&rsquo;ll pay, your name, phone and email and, if you give them, state, company and notes. If you send it from an ad that was placed on this site, we email it to that seller. We also count clicks from our pages to each ad, without anything that identifies you. Used and kept the same way.</li>
        <li><strong>People who <Link className="underline" href={paths.salePlaceAd()}>place an ad</Link>:</strong> the ad, its photos and your name, phone, email and company. The ad, the town and the photos are public once we put it up; your name, phone, email and company are not. We cut hidden notes out of the photos, such as where they were taken. Used to check your ad, to send you the answers of buyers, and to email you about selling equipment (you can stop that any time). Kept while we run the directory, or until you ask us to delete it.</li>
        <li><strong>People who <Link className="underline" href={paths.postJob()}>post a job</Link>:</strong> the ad and your name, phone and email. The ad, its town and the company name, if you give one, are public once we put it up; your name, phone and email are not. Used to check the ad, to send you the answers of people who apply, and to write to you about the ad. Kept while we run the directory, or until you ask us to delete it.</li>
        <li><strong>People who apply for a job placed on this site:</strong> your name, phone, email, state, whether you are 18 or older, your carnival experience, when you can start and what you add. We email it to the employer who placed that ad, who uses it to hire, and keep a copy to settle questions. Nobody else gets it. Kept until you ask us to delete it. For official job orders you apply with the employer, not with us.</li>
        <li><strong>People who sign up for emails:</strong> your email, what you said you&rsquo;re here for, your state if you give it, and the page you signed up on. Used to email you about that and nothing else. Kept until you ask us to delete it; unsubscribing stops the emails.</li>
        <li><strong>Everyone who looks at more than one page:</strong> the form that opens asks for your name, phone, email and what you&rsquo;re here for, and keeps the page you were on. Used to call or email you about that; we don&rsquo;t send texts. Your browser remembers that you filled it in, for up to 400 days, so you&rsquo;re asked once; it also keeps your name, phone and email to fill them in for you on our other forms. Clearing this site&rsquo;s data in your browser removes both. Kept until you ask us to delete it; tell us to stop and we stop.</li>
        <li><strong>People who bought Event Access before 2026-12-31:</strong> your purchase (amount, Stripe identifiers, status). Kept for seven years for accounting.</li>
        <li><strong>Concierge visitors:</strong> event details, ride quantities, setup constraints and contact information you provide are saved in our private ledger, like a search on the form. Nothing is sent to operators automatically. When you use automatic interpretation, your message and prior event details are processed through Vercel AI Gateway and the configured model provider. Operator contact records and credentials are never sent to the model. You can use the structured form without AI. If you ask us to email your options, we send them once. We send reminders about a chat search only if you also tick “remind me”: at most two over the following two days, through the same email system as the rest of the site. They stop when you unsubscribe, and unticking the box on a later request withdraws it. Emailed links never grant operator contact access.</li>
        <li><strong>Operators:</strong> company and contact details you publish or give us, and details collected from your public website when we indexed your rides (with the source recorded). Used to list your inventory and to put customers in touch with you. You can correct or remove them at any time: <a className="underline" href={`mailto:claims@${BRAND.domain}`}>claims@{BRAND.domain}</a>.</li>
        <li><strong>Visitors:</strong> standard server logs (IP address, user agent, pages requested) kept briefly for security and to run the site. To save typing, the search form fills in your approximate city and state from your IP address (as our host reports it); you can change them, and nothing is stored unless you submit the form. No advertising trackers.</li>
        <li><strong>Site analytics:</strong> Cloudflare, which hosts the site, counts requests by page, country and device type. No analytics script runs in your browser and no cookies are used for it.</li>
      </ul>

      <p className="mt-3 text-ink-soft">On every form we check that the phone number can exist and, to catch typing mistakes and throwaway mailboxes, we look up whether the part of your email after the @ takes mail. The address itself isn&rsquo;t sent anywhere for that.</p>

      <h2 className="mt-8 text-2xl">Who sees what</h2>
      <ul className="mt-2 list-disc space-y-2 pl-5 text-ink-soft">
        <li><strong>Your request.</strong> We may pass on what you are looking for (the ride or equipment, place, date and event type) and how to reach you to ride operators, equipment sellers and other companies that can help with it, and they may pay us for that. This covers requests made from 2026-12-31. Don&rsquo;t want that? Email <a className="underline" href={`mailto:support@${BRAND.domain}?subject=Do%20not%20share%20my%20request`}>support@{BRAND.domain}</a> with &ldquo;do not share&rdquo; and we stop, whichever state you live in. The site works the same either way.</li>
        <li><strong>Totals.</strong> We may publish or sell counts, such as how many people looked for a Ferris wheel in a state. They never identify anyone.</li>
        <li><strong>Operator contact details</strong> are shown to people who fill in the search form and are ready to rent. They are not printed on public pages or given to search engines.</li>
        <li>Processors we use: Stripe (past payments), Supabase (our database), Cloudflare (hosting and visit counts), Emailit (the emails you get from us, and a contact list with what you put in our forms) and our chat service (what you write in the chat window). Each receives only what its job needs.</li>
        <li><strong>Emails from us.</strong> We may email you about your request and about rides and equipment like it. Every such email has an unsubscribe link, and we stop when you use it.</li>
        <li>We don&rsquo;t share your data with advertising networks.</li>
      </ul>

      <h2 className="mt-8 text-2xl">Cookies</h2>
      <p className="mt-2 text-ink-soft">When you look up operator contacts, a cookie proves to our server that your browser may see that list. It holds only the list&rsquo;s identifier and expires after 30 days. Once you have told us who you are on one of our forms, a cookie that says only that keeps us from asking again; it expires after 400 days. The concierge also uses a 30-day opaque session cookie to resume your saved event. Funnel and lifecycle events record actions, record identifiers and your reminder choice, not message text or contact fields. Chat messages are kept in browser-tab session storage to continue your conversation and are sent to the model when you ask a follow-up question. Site analytics set no cookies. If you arrive from an ad or a tagged link, a 30-day cookie keeps that link's campaign tags (for example "google / cpc"), so we can see which campaigns lead to searches; it holds no personal data and no ad click identifiers. There are no advertising cookies.</p>

      <h2 className="mt-8 text-2xl">Your rights</h2>
      <p className="mt-2 text-ink-soft">Ask us to access, correct or delete your data, or not to sell or share it, at <a className="underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a>. We keep purchase records we must keep by law. Residents of states with privacy statutes (California and others) have the rights those laws give them; we honour them regardless of where you live.</p>

      <p className="mt-8 text-sm text-muted">See also the <Link className="underline" href={paths.terms()}>Terms of Use</Link> and the <Link className="underline" href={paths.accessPolicy()}>guide to how the directory works</Link>.</p>
    </div>
  );
}
