import { CheckIcon, PhoneIcon } from "lucide-react";
import Link from "next/link";
import { PhotoCredit } from "@/components/PhotoCredit";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { BRAND } from "@/lib/config";
import { insurers, insurersFor, insurersIn, insuranceStates, listById, rideLaw, similarInsurers, specialty, type Insurer } from "@/lib/industry";
import { coverById, COVERS, type Cover } from "@/lib/industry/covers";
import { photoFor } from "@/lib/photos";
import { canonicalUrl, paths } from "@/lib/seo/routes";
import { pageGraph, type Json } from "@/lib/seo/structured-data";
import { count, HOME, host, HUB, Missing, Out, Picture, Shell } from "./shared";

/**
 * Insurance (founder, 2027-01-01): every company we could find has its own page with all it says about itself, and is on
 * the page of each state it works in and of each thing it insures. Nobody pays for it and we don't sell insurance.
 */
type State = ReturnType<typeof insuranceStates>[number];
const LIST = listById("ride-insurance")!;
const INSURANCE = { name: LIST.label, path: paths.industryList(LIST.id) };
const CHECKED = "January 1, 2027";
const KIND = { carrier: "Insurance company", program: "Insurance program", agency: "Insurance agency" } as const;
const tel = (phone: string) => `tel:${phone.replace(/ ext\. /, ",").replace(/[^\d+,]/g, "")}`;
const lower = (c: Cover) => c.name.toLowerCase();
const join = (list: string[]) => (list.length < 2 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const stateName = (code: string) => insuranceStates().find((s) => s.code === code)?.name ?? code.toUpperCase();
const coversOf = (i: Insurer) => i.covers.map((id) => coverById(id)!);

/** Where it says it works, short. */
export function worksIn(i: Insurer): string {
  if (i.states === "all") return "Nationwide";
  if (!i.states?.length) return "Ask which states";
  if (i.states.length <= 3) return join(i.states.map(stateName));
  const missing = insuranceStates().filter((s) => !i.states!.includes(s.code));
  return missing.length < 6 ? `${i.states.length} states, all but ${missing.map((s) => s.abbr).join(", ")}` : `${i.states.length} states: ${i.states.map((c) => c.toUpperCase()).join(", ")}`;
}

// ------------------------------------------------------------------------------ pieces
const CHIP = "inline-flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-4 text-sm font-medium hover:border-ink";
export const CoverLinks = ({ except }: { except?: string }) => (
  <ul className="mt-4 flex flex-wrap gap-2" data-testid="cover-links">
    {COVERS.filter((c) => c.id !== except && insurersFor(c.id).length > 0).map((c) => (
      <li key={c.id}><Link href={paths.insuranceFor(c.id)} className={CHIP}>{c.name}&nbsp;<span className="text-muted">({insurersFor(c.id).length})</span></Link></li>
    ))}
  </ul>
);
export const InsuranceStates = ({ except }: { except?: string }) => (
  <ul className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-5" data-testid="insurance-states">
    {insuranceStates().filter((s) => s.code !== except).map((s) => <li key={s.code}><Link href={paths.industryInsurance(s.slug)} className="inline-block py-1 text-accent-strong hover:underline">{s.name}</Link></li>)}
  </ul>
);

export const InsurerCard = ({ i }: { i: Insurer }) => (
  <li className="card flex h-full flex-col p-5" data-covers={i.covers.join(" ")} data-testid="insurer">
    <p className="text-xs font-semibold text-pop-strong">{specialty(i)}</p>
    <p className="mt-1 font-bold leading-snug"><Link href={paths.insurer(i.slug)} className="hover:underline">{i.name}</Link></p>
    {i.place && <p className="text-sm text-ink-soft">{i.place}</p>}
    <p className="mt-2 text-sm">{coversOf(i).map((c) => c.name).join(" · ")}</p>
    <p className="mt-2 text-sm text-ink-soft">{worksIn(i)}{i.agentsOnly ? ". Through an insurance agent only" : ""}</p>
    <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-3 text-sm">
      {i.phone && <a className="font-semibold hover:underline" href={tel(i.phone)}>{i.phone}</a>}
      <Link href={paths.insurer(i.slug)} className="text-accent-strong hover:underline" aria-label={`${i.name}: full profile`}>Full profile</Link>
    </p>
  </li>
);
const Cards = ({ list, testid }: { list: Insurer[]; testid: string }) => <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid={testid}>{list.map((i) => <InsurerCard key={i.slug} i={i} />)}</ul>;

/** One line per company. */
const Lines = ({ list, town = true }: { list: Insurer[]; town?: boolean }) => (
  <ul className="mt-1">
    {list.map((i) => (
      <li key={i.slug} className="border-t border-line py-2 text-sm" data-covers={i.covers.join(" ")} data-testid="insurer">
        <Link href={paths.insurer(i.slug)} className="font-semibold hover:underline">{i.name}</Link>
        {i.place && <span className="text-ink-soft"> · {town ? i.place.split(", ")[0] : i.place}</span>}
        {i.phone && <> · <a className="whitespace-nowrap hover:underline" href={tel(i.phone)}>{i.phone}</a></>}
      </li>
    ))}
  </ul>
);
/** A long list, short: every company under the state its office is in. */
export function ByState({ list }: { list: Insurer[] }) {
  const none = list.filter((i) => !i.base);
  return (
    <div className="mt-4 gap-x-10 sm:columns-2" data-testid="by-state">
      {insuranceStates().map((s) => ({ s, of: list.filter((i) => i.base === s.code) })).filter((g) => g.of.length).map(({ s, of }) => (
        <div key={s.code} className="mb-6 break-inside-avoid-column">
          <h3 className="text-lg"><Link href={paths.industryInsurance(s.slug)} className="hover:underline">{s.name}</Link></h3>
          <Lines list={of} />
        </div>
      ))}
      {none.length > 0 && <div className="mb-6 break-inside-avoid-column"><h3 className="text-lg">Office not named</h3><Lines list={none} /></div>}
    </div>
  );
}
/** More cards than this on one page is too much to read: the rest go by state. */
export const MANY = 40;

/**
 * "What do you need insured?" on a state's page: shows only the companies that name it. Plain CSS, so it works before
 * (and without) any script, and every company stays in the page for search engines.
 */
const FILTERS = ["bounce-houses", "carnival-rides", "party-rentals", "food-stands", "amusement-parks", "events"];
const FilterRules = () => (
  <style>{FILTERS.map((id) => `.insured:has(#f-${id}:checked) [data-covers]:not([data-covers~="${id}"]),.insured:has(#f-${id}:checked) [data-group]:not(:has([data-covers~="${id}"])){display:none}`).join("")}</style>
);
const Filter = ({ of }: { of: Insurer[] }) => (
  <fieldset className="mt-10" data-testid="insured-filter">
    <legend className="text-2xl font-bold">What do you need insured?</legend>
    <div className="mt-3 flex flex-wrap gap-2">
      {["all", ...FILTERS.filter((id) => of.some((i) => i.covers.includes(id)))].map((id) => (
        <label key={id} className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line-strong bg-surface px-4 text-sm font-medium hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-accent">
          <input type="radio" name="insured" id={`f-${id}`} value={id} defaultChecked={id === "all"} className="sr-only" />
          {id === "all" ? "Everything" : coverById(id)!.name}
        </label>
      ))}
    </div>
  </fieldset>
);

// ------------------------------------------------------------------------------ /industry/insurance-companies/{company}
/** One or two sentences that only fit this company, from its own facts. */
export function about(i: Insurer): string {
  const covers = coversOf(i).map(lower);
  const kind = { carrier: "an insurance company in", program: "an insurance program run from", agency: "an insurance agency in" }[i.kind];
  const where = i.states === "all" ? " It says it works in the whole country." : i.states?.length ? ` It says it works in ${i.states.length > 3 ? `${i.states.length} states` : join(i.states.map(stateName))}.` : "";
  return `${i.name} is ${i.place ? `${kind} ${i.place}` : kind.replace(/ (run from|in)$/, "")}. Its website says it insures ${join(covers.length > 5 ? [...covers.slice(0, 4), "more"] : covers)}.${where}`;
}
export const insurerMeta = (i: Insurer) => {
  const what = specialty(i);
  const tail = ` | ${what} Insurance`;
  return { title: `${i.name}${i.name.length + tail.length <= 60 ? tail : ""}`, description: `${about(i)} Phone, what it covers and how to get a quote.`.slice(0, 300) };
};

const Fact = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div className="border-t border-line py-3 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-4">
    <dt className="font-semibold">{name}</dt>
    <dd className="text-ink-soft">{children}</dd>
  </div>
);
const Bullets = ({ list }: { list: string[] }) => <ul className="mt-3 grid gap-x-8 gap-y-1.5 sm:grid-cols-2">{list.map((t) => <li key={t} className="flex gap-2"><CheckIcon className="mt-1 h-4 w-4 flex-none text-pop-strong" aria-hidden="true" />{t}</li>)}</ul>;

function companyNode(i: Insurer, path: string): Json {
  const [city, region] = (i.place ?? "").split(", ");
  return {
    "@type": i.kind === "agency" ? "InsuranceAgency" : "Organization",
    "@id": `${canonicalUrl(path)}#company`,
    name: i.name,
    url: i.website,
    mainEntityOfPage: { "@id": `${canonicalUrl(path)}#webpage` },
    ...(i.phone ? { telephone: i.phone } : {}),
    ...(region ? { address: { "@type": "PostalAddress", addressLocality: city, addressRegion: region, addressCountry: "US" } } : {}),
    ...(i.states === "all" ? { areaServed: { "@type": "Country", name: "United States" } } : i.states?.length ? { areaServed: i.states.map((c) => ({ "@type": "State", name: stateName(c) })) } : {}),
    ...(i.profile.founded ? { foundingDate: String(i.profile.founded) } : {}),
    knowsAbout: coversOf(i).map((c) => c.h1),
  };
}

export function InsurerPage({ insurer: i }: { insurer: Insurer }) {
  const path = paths.insurer(i.slug);
  const crumbs = [HOME, HUB, INSURANCE, { name: i.name, path }];
  const covers = coversOf(i);
  const p = i.profile;
  const photo = photoFor(covers.flatMap((c) => c.photo), i.slug);
  const states = Array.isArray(i.states) ? insuranceStates().filter((s) => i.states!.includes(s.code)) : [];
  const money = [p.limits, p.priceFrom, p.deductible].some(Boolean);
  const quote = p.quoteUrl ?? i.page ?? i.website;
  const ask = covers.slice(0, 3).flatMap((c, n) => c.ask.slice(0, n === 0 ? 3 : 1));
  const like = similarInsurers(i);
  return (
    <Shell>
      <JsonLd nodes={[...pageGraph({ path, name: i.name, description: insurerMeta(i).description, type: "ItemPage", crumbs }), companyNode(i, path)]} />
      <Breadcrumbs items={crumbs} />
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
        <div>
          <p className="text-sm font-semibold text-pop-strong" data-testid="specialty">{specialty(i)}</p>
          <h1 className="mt-1 text-4xl">{i.name}</h1>
          <p className="mt-3 max-w-2xl text-lg text-ink-soft">{about(i)}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {i.phone && <a href={tel(i.phone)} className="btn-primary"><PhoneIcon className="h-4 w-4" aria-hidden="true" />Call {i.phone}</a>}
            {quote && <a href={quote} target="_blank" rel="nofollow noopener" className={i.phone ? "btn-ghost" : "btn-primary"}>{p.quoteUrl ? "Get a quote on their site" : "Visit their website"}</a>}
          </div>
          {i.agentsOnly && <p className="mt-4 max-w-2xl"><strong>They sell through insurance agents, not to you directly.</strong> Give your own agent the name and ask for it.</p>}
        </div>
        {photo && <figure><Picture photo={photo} className="w-full rounded-2xl" /><figcaption className="mt-2 text-xs text-muted">The kind of thing they insure. <PhotoCredit photo={photo} /></figcaption></figure>}
      </div>

      <section className="mt-12" aria-labelledby="covers">
        <h2 id="covers" className="text-2xl">What they insure</h2>
        <ul className="mt-4 flex flex-wrap gap-2" data-testid="insures">{covers.map((c) => <li key={c.id}><Link href={paths.insuranceFor(c.id)} className={CHIP}><CheckIcon className="mr-1.5 h-4 w-4 text-pop-strong" aria-hidden="true" />{c.name}</Link></li>)}</ul>
        {p.equipment.length > 0 && <><h3 className="mt-6 text-lg">They name these</h3><Bullets list={p.equipment.map(cap)} /></>}
        {p.notCovered.length > 0 && <><h3 className="mt-6 text-lg">They say they don&rsquo;t take</h3><ul className="mt-3 list-disc space-y-1 pl-5" data-testid="not-covered">{p.notCovered.map((t) => <li key={t}>{cap(t)}</li>)}</ul></>}
        {p.customers.length > 0 && <><h3 className="mt-6 text-lg">Who it is for</h3><p className="mt-2 max-w-3xl text-ink-soft">{cap(join(p.customers))}.</p></>}
      </section>

      <section className="mt-12" aria-labelledby="where" data-testid="insurer-states">
        <h2 id="where" className="text-2xl">Where they work</h2>
        {i.states === "all" && <p className="mt-2 max-w-3xl text-ink-soft">Their website says they work nationwide. Ask if that includes your state for your kind of equipment.</p>}
        {states.length > 0 && (
          <>
            <p className="mt-2 max-w-3xl text-ink-soft">{states.length === 1 ? "Their website names one state." : `Their website says they work in ${states.length} states.`}</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-8 gap-y-1 text-sm sm:grid-cols-3 lg:grid-cols-5">{states.map((s) => <li key={s.code}><Link href={paths.industryInsurance(s.slug)} className="inline-block py-1 text-accent-strong hover:underline">{s.name}</Link></li>)}</ul>
          </>
        )}
        {!i.states?.length && <p className="mt-2 max-w-3xl text-ink-soft">Their website doesn&rsquo;t say which states they work in, so ask that first.{i.base && <> Their office is in <Link href={paths.industryInsurance(insuranceStates().find((s) => s.code === i.base)!.slug)} className="text-accent-strong hover:underline">{stateName(i.base)}</Link>.</>}</p>}
      </section>

      <section className="mt-12" aria-labelledby="facts">
        <h2 id="facts" className="text-2xl">The details</h2>
        <dl className="mt-4 max-w-4xl" data-testid="insurer-facts">
          <Fact name="Kind">{KIND[i.kind]}</Fact>
          {i.place && <Fact name="Office">{p.offices.length > 1 ? p.offices.join(" · ") : i.place}</Fact>}
          {i.phone && <Fact name="Phone"><a href={tel(i.phone)} className="font-semibold text-ink hover:underline">{i.phone}</a></Fact>}
          {i.website && <Fact name="Website"><Out href={i.website}>{host(i.website)}</Out></Fact>}
          {p.policies.length > 0 && <Fact name="Policies">{cap(join(p.policies))}</Fact>}
          {p.limits && <Fact name="Limits">{p.limits}</Fact>}
          {p.priceFrom && <Fact name="Price on their site">{p.priceFrom}</Fact>}
          {p.deductible && <Fact name="Deductible">{p.deductible}</Fact>}
          {p.start.length > 0 && <Fact name="How to buy">{cap(join(p.start))}</Fact>}
          {p.turnaround && <Fact name="How fast">{cap(p.turnaround)}</Fact>}
          {p.certificates && <Fact name="Certificates">{p.certificates}</Fact>}
          {p.carriers.length > 0 && <Fact name="Insurers they work with">{p.carriers.join(", ")}</Fact>}
          {p.members.length > 0 && <Fact name="Member of">{p.members.join(", ")}</Fact>}
          {p.languages.length > 0 && <Fact name="Languages">{join(p.languages)}</Fact>}
          {p.founded && <Fact name="In business since">{p.founded}</Fact>}
          {p.goodToKnow.length > 0 && <Fact name="Good to know">{p.goodToKnow.map((t) => <p key={t}>{t}.</p>)}</Fact>}
          {i.note && <Fact name="Also">{i.note}</Fact>}
        </dl>
        <p className="mt-4 max-w-3xl text-sm text-muted">All of this comes from {i.page ? <Out href={i.page} label={`${i.name}: where it says so`}>their own website</Out> : "their own website"}, read on {CHECKED}. {money ? "Prices and limits change, and yours depend on what you own. " : ""}We don&rsquo;t sell insurance and nobody pays to be here.</p>
      </section>

      <section className="mt-12" aria-labelledby="ask">
        <h2 id="ask" className="text-2xl">Ask them this</h2>
        <ul className="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-ink-soft">{ask.map((q) => <li key={q}>{q}</li>)}</ul>
      </section>

      <section className="mt-12" aria-labelledby="like">
        <h2 id="like" className="text-2xl">Call a few and compare</h2>
        <p className="mt-1 text-ink-soft">These cover much of the same.</p>
        <Cards list={like} testid="similar" />
      </section>

      <section className="mt-14 rounded-2xl bg-ink p-6 text-white sm:p-8" aria-label="Your company">
        <p className="font-display text-2xl font-bold">Is this your company?</p>
        <p className="mt-2 max-w-2xl text-white/80">This page is free. Tell us which states you&rsquo;re licensed in, what you cover and what you don&rsquo;t, and we add it. We also fix mistakes, or take the page down if you ask.</p>
        <a href={`mailto:support@${BRAND.domain}?subject=${encodeURIComponent(i.name)}`} className="btn-primary mt-5 inline-flex">Email support@{BRAND.domain}</a>
      </section>
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /industry/insurance-for/{what}
export const coverMeta = (c: Cover) => {
  const n = insurersFor(c.id).length;
  return { title: c.title, description: `${count(n, "company", "companies")} that ${n === 1 ? "says it insures" : "say they insure"} ${c.noun}, with phone numbers, the states they work in and what to ask before you buy.` };
};
export function InsuranceForPage({ cover }: { cover: Cover }) {
  const path = paths.insuranceFor(cover.id);
  const crumbs = [HOME, HUB, INSURANCE, { name: cover.name, path }];
  const all = insurersFor(cover.id);
  // First the ones that do this and little else of what we list, then the ones with a long list.
  const focused = all.filter((i) => i.covers.length <= 3);
  const wide = all.filter((i) => i.covers.length > 3);
  const nationwide = all.filter((i) => i.states === "all");
  const local = all.length > 2 * MANY ? all.filter((i) => i.states !== "all") : [];
  const photo = photoFor(cover.photo, cover.id);
  const no = insurers.filter((i) => !i.covers.includes(cover.id)).length;
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path, name: cover.h1, description: coverMeta(cover).description, type: "CollectionPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
        <div>
          <h1 className="text-4xl">{cover.h1}</h1>
          <p className="mt-3 max-w-2xl text-lg text-ink-soft">{count(all.length, "company", "companies")} {all.length === 1 ? "says" : "say"} on their own website that they insure {cover.noun}. The other {no} in our list don&rsquo;t name it, so start with these.</p>
          <p className="mt-3 max-w-2xl text-ink-soft">{cover.text}</p>
        </div>
        {photo && <figure><Picture photo={photo} className="w-full rounded-2xl" /><figcaption className="mt-2 text-xs text-muted"><PhotoCredit photo={photo} /></figcaption></figure>}
      </div>
      {local.length > 0 ? (
        <>
          <section className="mt-12" aria-labelledby="nationwide">
            <h2 id="nationwide" className="text-2xl">They work nationwide</h2>
            <p className="mt-1 max-w-3xl text-ink-soft">Wherever you are, you can call these.</p>
            <Cards list={nationwide} testid="nationwide" />
          </section>
          <section className="mt-12" aria-labelledby="local">
            <h2 id="local" className="text-2xl">Closer to home, by state</h2>
            <p className="mt-1 max-w-3xl text-ink-soft">Listed under the state their office is in. Many work in more states than that: it says so on their page.</p>
            <ByState list={local} />
          </section>
        </>
      ) : (
        <>
          {focused.length > 0 && (
            <section className="mt-12" aria-labelledby="focus">
              <h2 id="focus" className="text-2xl">They stick to this and little else</h2>
              <p className="mt-1 max-w-3xl text-ink-soft">Of the rides, parties and fairs on this site, their website names only one to three kinds.</p>
              <Cards list={focused} testid="focused" />
            </section>
          )}
          {wide.length > 0 && (
            <section className="mt-12" aria-labelledby="wide">
              <h2 id="wide" className="text-2xl">They cover this and a lot more</h2>
              <p className="mt-1 max-w-3xl text-ink-soft">Good if you own different kinds of equipment and want one policy.</p>
              <Cards list={wide} testid="wide" />
            </section>
          )}
        </>
      )}
      <section className="mt-12" aria-labelledby="ask">
        <h2 id="ask" className="text-2xl">What to ask before you buy</h2>
        <ul className="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-ink-soft">{[...cover.ask, ...LIST.ask.points.slice(1, 3)].map((q) => <li key={q}>{q}</li>)}</ul>
      </section>
      <section className="mt-12" aria-labelledby="by-state">
        <h2 id="by-state" className="text-2xl">By state</h2>
        <p className="mt-1 text-ink-soft">Who works there, and what the state&rsquo;s own law asks of a ride.</p>
        <InsuranceStates />
      </section>
      <section className="mt-12" aria-labelledby="others">
        <h2 id="others" className="text-2xl">Insurance for something else</h2>
        <CoverLinks except={cover.id} />
      </section>
      <Missing />
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /industry/ride-insurance/{state}
export const stateInsuranceMeta = (s: State) => ({
  title: `Carnival Ride & Bounce House Insurance in ${s.name}`,
  description: `Who insures carnival rides, bounce houses, party rentals and fairs in ${s.name}, with phone numbers and links, and what ${s.name} law asks of a ride.`,
});

function StateLaw({ state }: { state: State }) {
  const law = rideLaw(state.code);
  const office = law?.agency && (law.agencyUrl ? <Out href={law.agencyUrl}>{law.agency}</Out> : law.agency);
  return (
    <section className="mt-10 rounded-2xl border border-line-strong bg-surface p-6" aria-labelledby="law" data-testid="ride-law">
      <h2 id="law" className="text-2xl">What {state.name} law asks for</h2>
      <div className="mt-3 max-w-3xl space-y-2">
        {law?.insurance === "required" && <p><strong>{law.lead ?? "Ride operators must carry insurance."}</strong> {law.minimum && <>The minimum: {law.minimum.replace(/\.$/, "")}.</>}</p>}
        {law?.insurance === "not-in-law" && <p><strong>{law.lead}</strong> The fair, school or venue can still ask for it, so get their amount in writing first.</p>}
        {!law?.insurance && <p>{law?.lead ? <><strong>{law.lead}</strong> A city, county or</> : <>We couldn&rsquo;t confirm the insurance rule for this state. {office && <>Ask the state office: {office}. </>}The fair, school or</>} venue can still ask for insurance, so get their amount in writing first.</p>}
        {law?.permit && <p>{law.permit}</p>}
        {law?.inflatables === "yes" && <p>The ride law covers bounce houses and other inflatables too.</p>}
        {law?.inflatables === "no" && <p>The ride law leaves out bounce houses and other inflatables.</p>}
        {law?.inflatablesNote && <p>{law.inflatablesNote}</p>}
        {law?.insurance && office && <p>State office: {office}.</p>}
      </div>
      <p className="mt-4 text-sm text-ink-soft">{law?.source && <>Read it yourself: <Out href={law.source}>{law.cite ?? "the law"}</Out>. </>}Checked {CHECKED}. Laws change and this isn&rsquo;t legal advice: the state office has the last word.</p>
    </section>
  );
}

const Section = ({ id, title, text, list }: { id: string; title: string; text: string; list: Insurer[] }) => {
  // General agencies with one ready-made page on this: worth a call, not worth a card each.
  const own = list.filter((i) => !i.readyMade);
  const general = list.filter((i) => i.readyMade);
  return list.length === 0 ? null : (
    <section className="mt-12" aria-labelledby={id} data-group>
      <h2 id={id} className="text-2xl">{title}</h2>
      <p className="mt-1 max-w-3xl text-ink-soft">{text}</p>
      {own.length > 0 && <Cards list={own} testid={id} />}
      {general.length > 0 && (
        <div className="mt-6" data-group>
          <h3 className="text-lg">{own.length ? "More general agencies" : "General agencies"}</h3>
          <p className="text-sm text-ink-soft">They sell all kinds of insurance and have a page on events, food stands, parks or haunted houses.</p>
          <div className="mt-2 gap-x-10 sm:columns-2"><Lines list={general} town={id === "based"} /></div>
        </div>
      )}
    </section>
  );
};

export function StateInsurancePage({ state }: { state: State }) {
  const path = paths.industryInsurance(state.slug);
  const crumbs = [HOME, HUB, INSURANCE, { name: state.name, path }];
  const { based, named, nationwide } = insurersIn(state.code);
  const all = [...based, ...named, ...nationwide];
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path, name: `Ride and bounce house insurance in ${state.name}`, description: stateInsuranceMeta(state).description, type: "CollectionPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">Ride and bounce house insurance in {state.name}</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">{count(all.length, "company", "companies")} to call for rides, inflatables, party rentals, food stands and events. {based.length + named.length > 0 ? `${based.length + named.length} ${based.length + named.length === 1 ? "is" : "are"} based here or ${based.length + named.length === 1 ? "names" : "name"} ${state.name}; the others say they work nationwide. ` : "They say they work nationwide. "}We don&rsquo;t sell insurance and nobody pays to be on this page. Companies that name rides or jumpers come first.</p>
      <StateLaw state={state} />
      <FilterRules />
      <div className="insured">
        <Filter of={all} />
        <Section id="based" title={`Based in ${state.name}`} text="Their office is here. Ask if they write your kind of equipment." list={based} />
        <Section id="named" title={`They name ${state.name}`} text="Based elsewhere, but their website says they work in this state." list={named} />
        <Section id="nationwide" title="They work nationwide" text={`Their website says they work in the whole country. Ask if that includes ${state.name} for your kind of equipment.`} list={nationwide} />
      </div>
      <section className="mt-12" aria-labelledby="ask">
        <h2 id="ask" className="text-2xl">{LIST.ask.title}</h2>
        <ul className="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-ink-soft">{LIST.ask.points.map((q) => <li key={q}>{q}</li>)}</ul>
      </section>
      <section className="mt-12" aria-labelledby="by-thing">
        <h2 id="by-thing" className="text-2xl">Look by what you insure</h2>
        <CoverLinks />
      </section>
      <section className="mt-12" aria-labelledby="others">
        <h2 id="others" className="text-2xl">Other states</h2>
        <InsuranceStates except={state.code} />
      </section>
      <Missing />
    </Shell>
  );
}
