import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, FaqSection, JsonLd } from "@/components/pseo";
import { BRAND } from "@/lib/config";
import { RIDES } from "@/lib/inventory";
import { sitePageRobots } from "@/lib/seo/pseo";
import { canonicalUrl, paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";

const TITLE = "About Us: How We List Carnival Rides";
const DESCRIPTION = `${BRAND.name} is a U.S. directory of carnival rides for rent. How we gather ride listings, how you reach operators, and what we don't do.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: canonicalUrl(paths.about()) },
  robots: sitePageRobots(paths.about()),
};

/** Who runs the site, where the listings come from and what we don't do (facts from docs/PROJECT_BRIEF.md). */
export default function AboutPage() {
  const crumbs = [{ name: "Home", path: paths.home() }, { name: "About", path: paths.about() }];
  const faq = [
    { q: `Does ${BRAND.name} own the rides?`, a: "No. We don't own, operate, deliver or insure any ride. Each ride is listed for an independent operator, and you rent from the operator directly." },
    { q: `How does ${BRAND.name} make money?`, a: "Right now it doesn't: the directory is free for event planners and for operators, and we take no commission. We save the searches people make and may pass them on to companies that can help, and we may offer paid services later." },
    { q: "Are the listings confirmed?", a: "Not all of them. Details come from what operators publish and may be out of date. Confirm the ride, the date, the price, insurance and inspections with the operator before you sign." },
  ];
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: paths.about(), name: TITLE, description: DESCRIPTION, type: "WebPage", crumbs, faq })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">About {BRAND.name}</h1>
      <p className="mt-4 text-lg leading-relaxed text-ink-soft">
        {BRAND.name} helps people planning fairs, festivals, school events, church carnivals, company picnics and weddings find carnival rides to rent. We list {RIDES.length.toLocaleString("en-US")} rides from independent operators across the U.S., from Ferris wheels and carousels to kiddie rides, and put you in touch with the operators who list them.
      </p>

      <h2 className="mt-10 text-2xl">How it works</h2>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-ink-soft">
        <li><Link className="underline" href={paths.search()}>Browse rides</Link> by location and type for free, with photos and the details operators publish.</li>
        <li>Tell us the ride you want, your place and your date.</li>
        <li>If you&rsquo;re ready to rent, you get the contact details of the operators near you, free. Agree the price, date and contract with them directly.</li>
      </ol>

      <h2 className="mt-10 text-2xl">Where the listings come from</h2>
      <p className="mt-4 text-ink-soft">
        Many carnival companies publish their rides only on a basic website, in a PDF or on a Facebook page, so finding a ride near you means a lot of searching. We gather that public information into one place, sort it by ride type and location, and leave a detail out when we don&rsquo;t know it. Operators can <Link className="underline" href={paths.operators()}>claim, correct or remove a listing</Link> for free. <Link className="underline" href={paths.howWeCollect()}>Where every part of the site comes from, and the law on public facts</Link>.
      </p>

      <h2 className="mt-10 text-2xl">What we don&rsquo;t do</h2>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-soft">
        <li>We don&rsquo;t collect rental payments or charge a commission.</li>
        <li>We don&rsquo;t promise that a ride is free on your date or that an operator will reply.</li>
        <li>We don&rsquo;t inspect rides or check insurance. Ask each operator for current papers.</li>
        <li>We don&rsquo;t publish reviews or ratings.</li>
      </ul>

      <FaqSection faq={faq} />

      <h2 className="mt-12 text-2xl">Who runs the site</h2>
      <p className="mt-4 text-ink-soft">
        {BRAND.name} is owned and operated by {BRAND.legalEntity}. Questions or corrections? See <Link className="underline" href={paths.contact()}>how to contact us</Link>.
      </p>
    </div>
  );
}
