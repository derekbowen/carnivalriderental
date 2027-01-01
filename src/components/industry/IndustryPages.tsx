import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { PhotoCredit } from "@/components/PhotoCredit";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { BRAND } from "@/lib/config";
import { insuranceStates, insurersIn, listById, LISTS, parks, parksIn, parkStates, rideLaw, type Company, type CompanyList, type Insurer, type Park } from "@/lib/industry";
import { photoFor, type LibraryPhoto } from "@/lib/photos";
import { paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";

const HOME = { name: "Home", path: paths.home() };
const HUB = { name: "Industry directory", path: paths.industry() };
const PARKS = { name: "Amusement parks", path: paths.industryList("amusement-parks") };
const count = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
const Shell = ({ children }: { children: React.ReactNode }) => <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">{children}</div>;

const Picture = ({ photo, className }: { photo: LibraryPhoto; className: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- already the right size
  <img src={photo.src} alt={photo.alt} width={960} height={640} loading="lazy" decoding="async" className={className} />
);
/** Links to businesses we haven't checked ourselves: no vote for search engines. */
const Out = ({ href, children, label }: { href: string; children: React.ReactNode; label?: string }) => (
  <a href={href} target="_blank" rel="nofollow noopener" aria-label={label} className="text-accent-strong hover:underline">{children}</a>
);
const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** The same invitation on every page: how to get on the list, or off it. */
const Missing = () => (
  <section className="mt-14 rounded-2xl bg-ink p-6 text-white sm:p-8" aria-label="Get listed">
    <p className="font-display text-2xl font-bold">Missing from the list, or something wrong?</p>
    <p className="mt-2 max-w-2xl text-white/80">A listing is free. Send us the name, the website and what you do, and we add it, fix it or take it down.</p>
    <a href={`mailto:support@${BRAND.domain}`} className="btn-primary mt-5 inline-flex">Email support@{BRAND.domain}</a>
  </section>
);

// ------------------------------------------------------------------------------ /industry
export const HUB_META = {
  title: "Carnival Industry Directory: Parks, Insurance, Makers",
  description: "Amusement parks by state, companies that insure portable rides, ride manufacturers, and carnival game and prize suppliers. Free, with a link to each one.",
};
export function IndustryHub() {
  const cards = [
    { href: paths.industryList("amusement-parks"), name: "Amusement parks", n: count(parks.length, "park", "parks"), text: "Parks to visit, state by state.", photo: photoFor(["wooden-coaster", "coaster"], "hub") },
    ...LISTS.map((l) => ({ href: paths.industryList(l.id), name: l.h1, n: count(l.companies.length, "company", "companies"), text: l.intro.split(". ")[0].replace(/\.?$/, "."), photo: photoFor(l.photo, l.id) })),
  ];
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path: paths.industry(), name: "Industry directory", description: HUB_META.description, type: "CollectionPage", crumbs: [HOME, HUB] })} />
      <Breadcrumbs items={[HOME, HUB]} />
      <h1 className="mt-6 text-4xl">Carnival industry directory</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">The businesses around the rides: the parks that run them, the companies that insure them, the ones that build them, and the ones that supply the games.</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2" data-testid="industry-lists">
        {cards.map((c) => (
          <li key={c.href} className="card flex h-full flex-col overflow-hidden">
            {c.photo && <Picture photo={c.photo} className="aspect-[3/2] w-full object-cover" />}
            <div className="flex flex-1 flex-col p-5">
              <h2 className="text-xl"><Link href={c.href} className="hover:underline">{c.name} <ArrowRightIcon className="inline h-4 w-4" aria-hidden="true" /></Link></h2>
              <p className="mt-1 text-ink-soft">{c.text}</p>
              <p className="mt-2 font-semibold">{c.n}</p>
              {c.photo && <p className="mt-auto pt-3 text-xs text-muted"><PhotoCredit photo={c.photo} /></p>}
            </div>
          </li>
        ))}
      </ul>
      <Missing />
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /industry/amusement-parks
export const PARKS_META = {
  title: "Amusement Parks in the U.S. by State",
  description: "A list of amusement parks, theme parks and water parks across the United States, state by state, with the town and a link to each park's own website.",
};
const ParkList = ({ list }: { list: Park[] }) => (
  <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="parks">
    {list.map((p) => (
      <li key={`${p.name}|${p.city}`} className="card p-4">
        <p className="font-bold leading-snug">{p.name}</p>
        <p className="text-sm text-ink-soft">{p.city}{p.kind === "water" ? " · Water park" : ""}</p>
        {p.website && <p className="mt-1 text-sm"><Out href={p.website} label={`${p.name}: website`}>{host(p.website)}</Out></p>}
      </li>
    ))}
  </ul>
);
export function ParksPage() {
  const states = parkStates();
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path: PARKS.path, name: "Amusement parks by state", description: PARKS_META.description, type: "CollectionPage", crumbs: [HOME, HUB, PARKS] })} />
      <Breadcrumbs items={[HOME, HUB, PARKS]} />
      <h1 className="mt-6 text-4xl">Amusement parks by state</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">{count(parks.length, "park", "parks")} in {states.length} states, from the big theme parks to small-town kiddie parks. Check opening days on the park&rsquo;s own website before you drive: many are open only in summer.</p>
      <ul className="mt-6 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-4" aria-label="States">
        {states.map((s) => <li key={s.code}><Link href={paths.industryParks(s.slug)} className="text-accent-strong hover:underline">{s.name}</Link> <span className="text-muted">({parksIn(s.code).length})</span></li>)}
      </ul>
      {states.map((s) => (
        <section key={s.code} className="mt-12" aria-labelledby={`s-${s.code}`}>
          <h2 id={`s-${s.code}`} className="text-2xl"><Link href={paths.industryParks(s.slug)} className="hover:underline">{s.name}</Link></h2>
          <ParkList list={parksIn(s.code)} />
        </section>
      ))}
      <Missing />
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /industry/amusement-parks/{state}
type State = ReturnType<typeof parkStates>[number];
export const stateParksMeta = (s: State) => {
  const n = parksIn(s.code).length;
  return { title: `Amusement Parks in ${s.name}`, description: `${count(n, "amusement park", "amusement parks")} in ${s.name}, with the town and a link to each park's own website.` };
};
export function StateParksPage({ state }: { state: State }) {
  const list = parksIn(state.code);
  const path = paths.industryParks(state.slug);
  const crumbs = [HOME, HUB, PARKS, { name: state.name, path }];
  const states = parkStates();
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path, name: `Amusement parks in ${state.name}`, description: stateParksMeta(state).description, type: "CollectionPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">Amusement parks in {state.name}</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">{count(list.length, "park", "parks")} in {state.name}. Check opening days on the park&rsquo;s own website before you drive: many are open only in summer.</p>
      <ParkList list={list} />
      <section className="mt-12" aria-labelledby="more">
        <h2 id="more" className="text-2xl">Want the rides to come to you?</h2>
        <p className="mt-2 max-w-2xl text-ink-soft">Ride operators bring carnival rides to schools, fairs and company events. <Link className="text-accent-strong hover:underline" href={paths.state(state.slug)}>See carnival rides for rent in {state.name}</Link>.</p>
      </section>
      <section className="mt-12" aria-labelledby="others">
        <h2 id="others" className="text-2xl">Parks in other states</h2>
        <ul className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-4">
          {states.filter((s) => s !== state).map((s) => <li key={s.code}><Link href={paths.industryParks(s.slug)} className="text-accent-strong hover:underline">{s.name}</Link></li>)}
        </ul>
      </section>
      <Missing />
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /industry/{list}
const ABBR = (codes: string[]) => codes.map((c) => c.toUpperCase()).join(", ");
/** Where an insurer says it works, in its own terms. Nothing when it doesn't say. */
function worksIn(i: Insurer): string | null {
  if (i.states === "all") return "Says it works nationwide.";
  if (!i.states?.length) return null;
  const all = insuranceStates();
  if (i.states.length === 1) return `Says it works in ${all.find((s) => s.code === i.states![0])?.name}.`;
  const missing = all.filter((s) => !i.states!.includes(s.code));
  return missing.length < 6 && missing.length > 0 ? `Says it works in ${i.states.length} states, all but ${ABBR(missing.map((s) => s.code))}.` : `Says it works in ${i.states.length} states: ${ABBR(i.states)}.`;
}
const isInsurer = (c: Company): c is Insurer => "states" in c;
const AGENTS = "Sells through insurance agents, not to you directly: ask your agent for it.";
const CompanyCard = ({ c }: { c: Company }) => (
  <li className="card flex h-full flex-col p-5">
    <p className="font-bold leading-snug">{c.name}</p>
    {c.place && <p className="text-sm text-ink-soft">{c.place}</p>}
    {c.does.length > 0 && <p className="mt-2 text-sm">{c.does.join(" · ")}</p>}
    {[isInsurer(c) ? worksIn(c) : null, isInsurer(c) && c.agentsOnly ? AGENTS : null, c.note].filter(Boolean).map((t) => <p key={t} className="mt-2 text-sm text-ink-soft">{t}</p>)}
    <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-3 text-sm">
      {c.phone && <a className="font-semibold hover:underline" href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}>{c.phone}</a>}
      {c.website && <Out href={c.website} label={`${c.name}: website`}>{host(c.website)}</Out>}
      {c.page && <Out href={c.page} label={`${c.name}: ${c.group === "gone" ? "more about it" : "where it says so"}`}>{c.group === "gone" ? "More about it" : "Where it says so"}</Out>}
    </p>
  </li>
);
export function CompanyListPage({ list }: { list: CompanyList }) {
  const path = paths.industryList(list.id);
  const crumbs = [HOME, HUB, { name: list.label, path }];
  const photo = photoFor(list.photo, list.id);
  const groups = list.groups.map((g) => ({ ...g, companies: list.companies.filter((c) => c.group === g.id) })).filter((g) => g.companies.length);
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path, name: list.h1, description: list.description, type: "CollectionPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
        <div>
          <h1 className="text-4xl">{list.h1}</h1>
          <p className="mt-3 max-w-2xl text-lg text-ink-soft">{list.intro}</p>
          <ul className="mt-5 flex flex-wrap gap-2 text-sm" aria-label="On this page">
            {groups.map((g) => <li key={g.id}><a href={`#${g.id}`} className="inline-flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-4 font-medium hover:border-ink">{g.name} ({g.companies.length})</a></li>)}
          </ul>
        </div>
        {photo && <figure><Picture photo={photo} className="w-full rounded-2xl" /><figcaption className="mt-2 text-xs text-muted"><PhotoCredit photo={photo} /></figcaption></figure>}
      </div>
      {list.id === "ride-insurance" && (
        <section className="mt-12" aria-labelledby="by-state">
          <h2 id="by-state" className="text-2xl">Pick your state</h2>
          <p className="mt-1 text-ink-soft">Who works there, and what the state&rsquo;s own law asks of a ride.</p>
          <InsuranceStates />
        </section>
      )}
      {groups.map((g) => (
        <section key={g.id} id={g.id} className="mt-12 scroll-mt-24" aria-labelledby={`${g.id}-h`}>
          <h2 id={`${g.id}-h`} className="text-2xl">{g.name}</h2>
          <p className="mt-1 text-ink-soft">{g.text}</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="companies">{g.companies.map((c) => <CompanyCard key={`${c.name}|${c.website}`} c={c} />)}</ul>
        </section>
      ))}
      <section className="mt-12" aria-labelledby="ask">
        <h2 id="ask" className="text-2xl">{list.ask.title}</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-soft">{list.ask.points.map((q) => <li key={q}>{q}</li>)}</ul>
      </section>
      <Missing />
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /industry/ride-insurance/{state}
type AnyState = ReturnType<typeof insuranceStates>[number];
const InsuranceStates = ({ except }: { except?: string }) => (
  <ul className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-5" data-testid="insurance-states">
    {insuranceStates().filter((s) => s.code !== except).map((s) => <li key={s.code}><Link href={paths.industryInsurance(s.slug)} className="inline-block py-1 text-accent-strong hover:underline">{s.name}</Link></li>)}
  </ul>
);
export const stateInsuranceMeta = (s: AnyState) => ({
  title: `Carnival Ride & Bounce House Insurance in ${s.name}`,
  description: `Who insures carnival rides, bounce houses, party rentals and fairs in ${s.name}, with phone numbers and links, and what ${s.name} law asks of a ride.`,
});

function StateLaw({ state }: { state: AnyState }) {
  const law = rideLaw(state.code);
  const office = law?.agency && (law.agencyUrl ? <Out href={law.agencyUrl}>{law.agency}</Out> : law.agency);
  return (
    <section className="mt-10 rounded-2xl border border-line-strong bg-surface p-6" aria-labelledby="law" data-testid="ride-law">
      <h2 id="law" className="text-2xl">What {state.name} law asks for</h2>
      <div className="mt-3 max-w-3xl space-y-2">
        {law?.insurance === "required" && <p><strong>Ride operators must carry insurance.</strong> {law.minimum && <>The lowest amount the law names: {law.minimum.replace(/\.$/, "")}.</>}</p>}
        {law?.insurance === "not-in-law" && <p><strong>We found no duty to carry insurance in the state&rsquo;s ride law.</strong> The fair, school or venue can still ask for it, so get their amount in writing first.</p>}
        {!law?.insurance && <p>We couldn&rsquo;t confirm the insurance rule for this state. {office ? <>Ask the state office: {office}.</> : "Ask the fair, school or venue what they need to see, and the state insurance department."}</p>}
        {law?.permit && <p>{law.permit}</p>}
        {law?.inflatables === "yes" && <p>The ride law covers bounce houses and other inflatables too.</p>}
        {law?.inflatables === "no" && <p>The ride law leaves out bounce houses and other inflatables.</p>}
        {law?.inflatablesNote && <p>{law.inflatablesNote}</p>}
        {law?.insurance && office && <p>State office: {office}.</p>}
      </div>
      <p className="mt-4 text-sm text-ink-soft">{law?.source && <>Read it yourself: <Out href={law.source}>{law.cite ?? "the law"}</Out>. </>}Checked January 1, 2027. Laws change and this isn&rsquo;t legal advice: the state office has the last word.</p>
    </section>
  );
}

const Insurers = ({ id, title, text, list }: { id: string; title: string; text: string; list: Insurer[] }) =>
  list.length === 0 ? null : (
    <section className="mt-12" aria-labelledby={id}>
      <h2 id={id} className="text-2xl">{title} ({list.length})</h2>
      <p className="mt-1 max-w-3xl text-ink-soft">{text}</p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid={id}>{list.map((c) => <CompanyCard key={c.name} c={c} />)}</ul>
    </section>
  );

export function StateInsurancePage({ state }: { state: AnyState }) {
  const list = listById("ride-insurance")!;
  const path = paths.industryInsurance(state.slug);
  const crumbs = [HOME, HUB, { name: list.label, path: paths.industryList(list.id) }, { name: state.name, path }];
  const { based, named, nationwide } = insurersIn(state.code);
  const groups = list.groups.map((g) => ({ ...g, companies: nationwide.filter((c) => c.group === g.id) })).filter((g) => g.companies.length);
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path, name: `Ride and bounce house insurance in ${state.name}`, description: stateInsuranceMeta(state).description, type: "CollectionPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">Ride and bounce house insurance in {state.name}</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">{count(based.length + named.length + nationwide.length, "company", "companies")} that {based.length + named.length + nationwide.length === 1 ? "says it covers" : "say they cover"} rides, inflatables, party rentals, food stands or events here. We don&rsquo;t sell insurance and nobody pays to be on this page.</p>
      <StateLaw state={state} />
      <Insurers id="based" title={`Based in ${state.name}`} text="Their office is here. Ask if they write your kind of equipment." list={based} />
      <Insurers id="named" title={`They name ${state.name}`} text="Based elsewhere, but their website says they work in this state." list={named} />
      <section className="mt-12" aria-labelledby="nationwide">
        <h2 id="nationwide" className="text-2xl">They work nationwide ({nationwide.length})</h2>
        <p className="mt-1 max-w-3xl text-ink-soft">Their website says they work in the whole country. Ask if that includes {state.name} for your kind of equipment.</p>
        {groups.map((g) => (
          <div key={g.id} className="mt-6">
            <h3 className="text-lg">{g.name}</h3>
            <ul className="mt-2 grid gap-x-8 sm:grid-cols-2" data-testid="nationwide">
              {g.companies.map((c) => (
                <li key={c.name} className="border-t border-line py-3 text-sm">
                  <p className="font-bold">{c.name}</p>
                  <p className="text-ink-soft">{c.does.join(" · ")}{c.agentsOnly ? ". Through an insurance agent only." : ""}</p>
                  <p className="mt-1 flex flex-wrap gap-x-4">{c.phone && <a className="font-semibold hover:underline" href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}>{c.phone}</a>}{c.website && <Out href={c.page ?? c.website} label={`${c.name}: website`}>{host(c.website)}</Out>}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <section className="mt-12" aria-labelledby="ask">
        <h2 id="ask" className="text-2xl">{list.ask.title}</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-soft">{list.ask.points.map((q) => <li key={q}>{q}</li>)}</ul>
      </section>
      <section className="mt-12" aria-labelledby="others">
        <h2 id="others" className="text-2xl">Other states</h2>
        <InsuranceStates except={state.code} />
      </section>
      <Missing />
    </Shell>
  );
}
