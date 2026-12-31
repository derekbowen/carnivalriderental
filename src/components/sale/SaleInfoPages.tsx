import Link from "next/link";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { BuyerForm } from "@/components/sale/BuyerForm";
import { SellerForm } from "@/components/sale/SellerForm";
import { BRAND } from "@/lib/config";
import { BUY_BUDGETS, BUY_EXPERIENCE, BUY_PAYING, BUY_TIMINGS } from "@/lib/sale/inquiry";
import { CONDITIONS } from "@/lib/sale/own";
import { FINANCE_WAYS, FINANCING, HELP, HELP_QUESTIONS, LENDERS_ASK, PLACE_AD } from "@/lib/sale/pages";
import { MAX_PHOTOS } from "@/lib/sale/photos";
import { SALE_SECTIONS } from "@/lib/sale/sections";
import { paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";
import { US_STATES } from "@/lib/taxonomy";

/** The fixed pages of the for-sale side: place an ad, financing, help. */
export const SALE_STATES = US_STATES.map((s) => ({ abbr: s.abbr.toUpperCase(), name: s.name }));
const crumbs = (name: string, path: string) => [{ name: "Home", path: paths.home() }, { name: "Rides for sale", path: paths.sale() }, { name, path }];

export function PlaceAdPage() {
  const trail = crumbs("Place an ad", paths.salePlaceAd());
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: paths.salePlaceAd(), name: PLACE_AD.title, description: PLACE_AD.description, type: "WebPage", crumbs: trail })} />
      <Breadcrumbs items={trail} />
      <h1 className="mt-6 text-4xl">Selling a ride? Place a free ad.</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">Rides, games, food trailers, generators, bunkhouses: anything a carnival runs on. Buyers answer our questions first, so you hear from people with a budget.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
          <SellerForm sections={SALE_SECTIONS.map((s) => ({ id: s.id, label: s.name }))} states={SALE_STATES} conditions={CONDITIONS} maxPhotos={MAX_PHOTOS} />
        </div>
        <aside>
          <h2 className="text-xl">What happens next</h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-ink-soft">
            <li>A person looks at your ad. We email you when it&rsquo;s up.</li>
            <li>It gets its own page, with your photos and a plain-English explanation of that kind of equipment.</li>
            <li>A buyer fills in what they can spend, when and how. You get it by email and call who you like.</li>
            <li>Sold? One click in that email takes it down.</li>
          </ol>
          <p className="mt-6 text-sm text-ink-soft">Looking to buy instead? <Link className="font-semibold underline" href={`${paths.sale()}#wanted`}>Tell us what you need</Link>.</p>
        </aside>
      </div>
    </div>
  );
}

export function FinancingPage() {
  const trail = crumbs("Financing", paths.saleFinancing());
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: paths.saleFinancing(), name: FINANCING.title, description: FINANCING.description, type: "WebPage", crumbs: trail })} />
      <Breadcrumbs items={trail} />
      <h1 className="mt-6 text-4xl">Paying for a ride when you don&rsquo;t have all the cash</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">Most people don&rsquo;t pay for a ride in one go. These are the usual ways, and what each one is like.</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {FINANCE_WAYS.map((w) => (
          <li key={w.name} className="card p-6">
            <h2 className="text-xl">{w.name}</h2>
            <p className="mt-2 text-ink-soft">{w.what}</p>
            <p className="mt-3 text-sm"><strong>Good:</strong> {w.good}</p>
            <p className="mt-1 text-sm"><strong>Watch out:</strong> {w.watch}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted">SBA loans and local lenders are listed at <a className="underline" href="https://www.sba.gov/funding-programs/loans" rel="noopener">sba.gov</a>.</p>
      <section className="mt-12" aria-labelledby="ask">
        <h2 id="ask" className="text-2xl">What a lender will ask you for</h2>
        <ul className="mt-4 max-w-3xl list-disc space-y-2.5 pl-5 leading-relaxed text-ink-soft">{LENDERS_ASK.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="mt-4 max-w-3xl text-ink-soft">Get the inspection and the insurance quote before you sign. If either comes back bad, you want to find out while you can still walk away.</p>
      </section>
      <section id="wanted" className="mt-12 scroll-mt-28 rounded-2xl border border-line bg-surface p-6 sm:p-8" aria-labelledby="finance-form">
        <h2 id="finance-form" className="text-2xl">Tell us what you want to finance</h2>
        <p className="mb-6 mt-2 max-w-2xl text-ink-soft">We&rsquo;re not a lender or a loan broker, and we can&rsquo;t promise anyone a loan. We read what you send and get in touch when we know of a seller or a lender that fits. We ask you before we pass your details to a lender.</p>
        <BuyerForm sourcePath={paths.saleFinancing()} states={SALE_STATES} budgets={BUY_BUDGETS} timings={BUY_TIMINGS} experience={BUY_EXPERIENCE} paying={BUY_PAYING} payingDefault="finance" />
      </section>
    </div>
  );
}

export function HelpPage() {
  const trail = crumbs("Help", paths.saleHelp());
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: paths.saleHelp(), name: HELP.title, description: HELP.description, type: "WebPage", crumbs: trail, faq: HELP_QUESTIONS })} />
      <Breadcrumbs items={trail} />
      <h1 className="mt-6 text-4xl">Buying and selling, answered</h1>
      <dl className="mt-8 divide-y divide-line border-y border-line">
        {HELP_QUESTIONS.map((x) => (
          <div key={x.q} className="py-5"><dt className="text-lg font-bold">{x.q}</dt><dd className="mt-2 leading-relaxed text-ink-soft">{x.a}</dd></div>
        ))}
      </dl>
      <p className="mt-6 text-ink-soft">Something else? Email <a className="font-semibold underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a>.</p>
      <p className="mt-6 flex flex-wrap gap-3"><Link href={paths.sale()} className="btn-primary">See what&rsquo;s for sale</Link><Link href={paths.salePlaceAd()} className="btn-ghost">Place an ad</Link></p>
    </div>
  );
}
