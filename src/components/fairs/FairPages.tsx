import { ArrowRightIcon, CalendarDaysIcon, FerrisWheelIcon, MapPinIcon } from "lucide-react";
import Link from "next/link";
import { PhotoCredit } from "@/components/PhotoCredit";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { count, HOME, host, Out, Picture, Shell } from "@/components/industry/shared";
import { BRAND } from "@/lib/config";
import { byDay, CHECKED, comingUp, countyText, daysText, FAIR_YEAR, fairs, fairsIn, fairStates, monthName, monthOf, nearbyFairs, phaseOf, placeOf, shownDays, stateOfFair, tile, type Fair } from "@/lib/fairs";
import { photoAmong } from "@/lib/photos";
import { paths } from "@/lib/seo/routes";
import { eventNode, pageGraph } from "@/lib/seo/structured-data";
import type { US_STATES } from "@/lib/taxonomy/states";

type State = (typeof US_STATES)[number];
const HUB = { name: "Fairs", path: paths.fairs() };
const LAST = FAIR_YEAR - 1;
/** What a fair looks like, from the photo library; never claimed to be this one. */
const SCENES = ["midway", "ferris-wheel", "carousel", "swings", "tilt-a-whirl", "game-stand", "food-stand", "giant-slide"];

const KINDS: Record<Fair["kind"], string> = { state: "State fair", county: "County fair", regional: "Fair", festival: "Festival with a carnival" };

/** A day on a tear-off calendar. Last year's is grey and says so. */
function DayTile({ f }: { f: Fair }) {
  const d = shownDays(f);
  const old = !f.next;
  return (
    <span aria-hidden="true" className={`flex h-14 w-14 shrink-0 flex-col items-center overflow-hidden rounded-lg border text-center leading-none ${old ? "border-line-strong text-muted" : "border-ink text-ink"}`}>
      <span className={`w-full py-1 text-[11px] font-bold ${old ? "bg-line text-ink-soft" : "bg-pop text-white"}`}>{d ? tile(d).month : "Dates"}</span>
      <span className="flex flex-1 items-center font-display text-xl font-bold">{d ? tile(d).day : "?"}</span>
    </span>
  );
}
const when = (f: Fair): string => (f.next ? daysText(f.next) : f.last ? `No ${FAIR_YEAR} dates yet. ${LAST}: ${daysText(f.last, false)}` : "We found no dates yet");

function FairRow({ f, note }: { f: Fair; note?: string }) {
  return (
    <li className="relative flex gap-4 rounded-xl border border-line bg-surface p-3.5 hover:border-ink">
      <DayTile f={f} />
      <div className="min-w-0">
        <h3 className="font-sans text-base font-bold leading-snug"><Link href={paths.fair(stateOfFair(f).slug, f.slug)} className="after:absolute after:inset-0 hover:underline">{f.name}</Link></h3>
        <p className="text-sm text-ink-soft">{[f.city ?? countyText(f), note].filter(Boolean).join(" · ")}</p>
        <p className={`text-sm ${f.next ? "font-semibold" : "text-muted"}`}>{when(f)}</p>
      </div>
    </li>
  );
}
const Rows = ({ list, note, testId }: { list: readonly Fair[]; note?: (f: Fair) => string; testId?: string }) => (
  <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid={testId}>{list.map((f) => <FairRow key={f.slug + f.state} f={f} note={note?.(f)} />)}</ul>
);

/** For the people who put a fair on: how to be here, and where the rides come from. */
const RunningOne = ({ state }: { state?: State }) => (
  <section id="running-one" className="mt-14 scroll-mt-24 rounded-2xl bg-ink p-6 text-white sm:p-8" aria-labelledby="running-heading">
    <h2 id="running-heading" className="text-2xl text-white">Running a fair?</h2>
    <p className="mt-2 max-w-2xl text-white/80">A listing is free. Send us the name, the town, the dates and your website, and we add it or fix it. Still need rides? Companies that bring them are listed by place, with what each kind costs.</p>
    <p className="mt-5 flex flex-wrap gap-3">
      <a href={`mailto:support@${BRAND.domain}?subject=Our%20fair`} className="btn-primary inline-flex">Add or fix a fair</a>
      <Link href={state ? paths.state(state.slug) : paths.rides()} className="inline-flex items-center rounded-lg border border-white/40 px-4 py-2 font-semibold text-white hover:border-white">{state ? `Carnival rides for rent in ${state.name}` : "Carnival rides for rent"}</Link>
    </p>
  </section>
);
const Checked = () => <p className="mt-6 text-sm text-muted">Names, towns and dates come from each state&rsquo;s own list or the fair&rsquo;s own page, read in {CHECKED}. Dates change, so check the fair&rsquo;s website before you drive.</p>;

// ------------------------------------------------------------------------------ /fairs
/** Which of them have dates, in words; says so when some have none at all. */
function datesText(list: readonly Fair[]): string {
  const dated = list.filter((f) => f.next).length, bare = list.filter((f) => !f.next && !f.last).length, older = list.length - dated - bare;
  if (dated === list.length) return `All have ${FAIR_YEAR} dates.`;
  const now = dated === 0 ? `We found no ${FAIR_YEAR} dates yet` : `${dated.toLocaleString("en-US")} already ${dated === 1 ? "has" : "have"} ${FAIR_YEAR} dates`;
  if (bare === 0) return `${now}; for ${dated === 0 ? "each you see when it" : older === 1 ? "the other you see when it" : "the rest you see when they"} ran in ${LAST}.`;
  if (older === 0) return dated === 0 ? `${now}.` : `${now}; for the rest we found none yet.`;
  return `${now}, ${older.toLocaleString("en-US")} show when they ran in ${LAST}, and for ${bare.toLocaleString("en-US")} we found no dates yet.`;
}
const real = fairStates().filter((s) => s.code !== "dc").length;
const STATES_TEXT = real === 50 ? "all 50 states" : `${real} states`;
export const HUB_META = {
  title: `${FAIR_YEAR} Fairs and Carnivals by State, With Dates`,
  description: `State fairs, county fairs and carnivals in every state: ${fairs.length.toLocaleString("en-US")} of them, with the town, the ${FAIR_YEAR} dates where they are out, and the fair's own website.`,
};
export function FairsHub({ today }: { today: string }) {
  const next = comingUp(today, 12);
  const states = fairStates();
  const big = fairs.filter((f) => f.kind === "state").sort((a, b) => stateOfFair(a).name.localeCompare(stateOfFair(b).name));
  const photo = photoAmong(["midway"], "fairs-hub");
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path: HUB.path, name: "Fairs and carnivals by state", description: HUB_META.description, type: "CollectionPage", crumbs: [HOME, HUB] })} />
      <Breadcrumbs items={[HOME, HUB]} />
      <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1fr_26rem]">
        <div>
          <h1 className="text-4xl sm:text-5xl">Fairs and carnivals across the country</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">{count(fairs.length, "fair", "fairs")} in {STATES_TEXT}, from the big state fairs to small-town carnivals. {datesText(fairs)}</p>
          <p className="mt-5"><a href="#states" className="btn-primary inline-flex">Find fairs in your state</a></p>
        </div>
        <figure><Picture photo={photo} className="aspect-[3/2] w-full rounded-2xl object-cover" /><figcaption className="mt-2 text-xs text-muted"><PhotoCredit photo={photo} /></figcaption></figure>
      </div>
      {next.length > 0 && (
        <section id="coming-up" className="mt-12 scroll-mt-24" aria-labelledby="coming-heading">
          <h2 id="coming-heading" className="text-3xl">Coming up next</h2>
          <Rows list={next} note={(f) => stateOfFair(f).name} testId="coming-up" />
        </section>
      )}
      <section id="states" className="mt-12 scroll-mt-24" aria-labelledby="states-heading">
        <h2 id="states-heading" className="text-3xl">Fairs by state</h2>
        <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5" data-testid="fair-states">
          {states.map((s) => (
            <li key={s.code}><Link href={paths.fairsIn(s.slug)} className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3.5 py-2 font-semibold hover:border-ink">{s.name}<span className="text-sm font-normal text-muted">{fairsIn(s.code).length}</span></Link></li>
          ))}
        </ul>
      </section>
      {big.length > 0 && (
        <section className="mt-12" aria-labelledby="big-heading">
          <h2 id="big-heading" className="text-3xl">The state fairs</h2>
          <Rows list={big} note={(f) => stateOfFair(f).name} testId="state-fairs" />
        </section>
      )}
      <Checked />
      <RunningOne />
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /fairs/{state}
export const stateFairsMeta = (s: State) => {
  const list = fairsIn(s.code), dated = list.filter((f) => f.next).length;
  return {
    title: `${s.name} Fairs and Carnivals ${FAIR_YEAR}: Dates and Towns`,
    description: `${count(list.length, "fair", "fairs")} in ${s.name}, month by month, with the town and website of each. ${dated ? `${dated === list.length ? "All" : dated} with ${FAIR_YEAR} dates.` : `${FAIR_YEAR} dates are added as they come out.`}`,
  };
};
export function StateFairsPage({ state }: { state: State }) {
  const path = paths.fairsIn(state.slug), crumbs = [HOME, HUB, { name: state.name, path }];
  const list = byDay(fairsIn(state.code));
  const months = [...new Set(list.map(monthOf))].map((m) => ({ m, label: m === null ? "No dates yet" : monthName(m), list: list.filter((f) => monthOf(f) === m) }));
  const photo = photoAmong(SCENES, `fairs-${state.code}`);
  const others = fairStates().filter((s) => s.code !== state.code);
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path, name: `Fairs and carnivals in ${state.name}`, description: stateFairsMeta(state).description, type: "CollectionPage", crumbs })} />
      <Breadcrumbs items={crumbs} />
      <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1fr_22rem]">
        <div>
          <h1 className="text-4xl">Fairs and carnivals in {state.name}, {FAIR_YEAR}</h1>
          <p className="mt-3 max-w-2xl text-lg text-ink-soft">{count(list.length, "fair", "fairs")}{list.length > 2 ? ", month by month" : ""}. {datesText(list)}</p>
          {months.length > 1 && <ul className="mt-5 flex flex-wrap gap-2" aria-label="Months">{months.map((x) => <li key={x.label}><a href={`#${x.label.toLowerCase().replace(/\s/g, "-")}`} className="inline-flex min-h-10 items-center rounded-full border border-line-strong px-3.5 text-sm font-semibold hover:border-ink">{x.label} <span className="ml-1.5 font-normal text-muted">{x.list.length}</span></a></li>)}</ul>}
        </div>
        <figure className="max-lg:hidden"><Picture photo={photo} className="aspect-[3/2] w-full rounded-2xl object-cover" /><figcaption className="mt-2 text-xs text-muted">A fair like these. <PhotoCredit photo={photo} /></figcaption></figure>
      </div>
      {months.map((x) => (
        <section key={x.label} id={x.label.toLowerCase().replace(/\s/g, "-")} className="mt-10 scroll-mt-24" aria-label={x.label}>
          <h2 className="text-2xl">{x.label}</h2>
          <Rows list={x.list} testId="fairs" />
        </section>
      ))}
      <Checked />
      <RunningOne state={state} />
      <section className="mt-12" aria-labelledby="others">
        <h2 id="others" className="text-2xl">Fairs in other states</h2>
        <ul className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-5">{others.map((s) => <li key={s.code}><Link href={paths.fairsIn(s.slug)} className="text-accent-strong hover:underline">{s.name}</Link></li>)}</ul>
      </section>
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /fairs/{state}/{fair}
export function fairMeta(f: Fair) {
  const where = placeOf(f);
  return {
    title: `${f.name} ${FAIR_YEAR}${f.next ? `: ${daysText(f.next, false)}` : " Dates"}, ${f.city ?? stateOfFair(f).name}`,
    description: f.next ? `The ${f.name} runs ${daysText(f.next)} in ${where}. The place, the website, and other fairs close by.` : f.last ? `No ${FAIR_YEAR} dates yet for the ${f.name} in ${where}. In ${LAST} it ran ${daysText(f.last, false)}. The website and other fairs close by.` : `The ${f.name} in ${where}: the website, and other fairs close by.`,
  };
}
const Fact = ({ icon: Icon, label, children }: { icon: typeof MapPinIcon; label: string; children: React.ReactNode }) => (
  <div className="flex gap-3"><Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent-strong" aria-hidden="true" /><div><dt className="text-sm text-muted">{label}</dt><dd className="mt-0.5">{children}</dd></div></div>
);
export function FairPage({ fair: f, today }: { fair: Fair; today: string }) {
  const state = stateOfFair(f), path = paths.fair(state.slug, f.slug);
  const crumbs = [HOME, HUB, { name: state.name, path: paths.fairsIn(state.slug) }, { name: f.name, path }];
  const phase = phaseOf(f, today), near = nearbyFairs(f, 6), photo = photoAmong(SCENES, f.slug + f.state);
  const county = countyText(f);
  const site = f.website ?? null;
  return (
    <Shell>
      <JsonLd nodes={[...pageGraph({ path, name: f.name, description: fairMeta(f).description, crumbs }), ...(f.next && f.city ? [eventNode({ path, name: f.name, days: f.next, venue: f.venue ?? null, city: f.city, state: state.abbr, website: site })] : [])]} />
      <Breadcrumbs items={crumbs} />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_24rem] lg:gap-12">
        <div>
          <p className="font-semibold text-pop-strong">{KINDS[f.kind]}</p>
          <h1 className="mt-1 text-4xl sm:text-5xl">{f.name}</h1>
          <div className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6" data-testid="fair-dates">
            {f.next ? (
              <>
                <p className="text-sm text-muted">{phase === "on" ? "On now" : phase === "over" ? `${FAIR_YEAR}: over` : FAIR_YEAR}</p>
                <p className="mt-1 font-display text-3xl font-bold leading-tight">{daysText(f.next)}</p>
                {phase === "over" && <p className="mt-2 text-ink-soft">The dates for {FAIR_YEAR + 1} go here when they are out.</p>}
              </>
            ) : (
              <>
                <p className="font-display text-2xl font-bold leading-tight">No {FAIR_YEAR} dates yet</p>
                <p className="mt-2 text-ink-soft">{f.last ? <>In {LAST} it ran <strong className="text-ink">{daysText(f.last, false)}</strong>. Many fairs keep to about the same week every year.</> : <>We found no published dates. {site ? "The fair’s website has them first." : ""}</>}</p>
              </>
            )}
            {site && <p className="mt-5"><a href={site} target="_blank" rel="nofollow noopener" className="btn-primary inline-flex">Go to the fair&rsquo;s website</a></p>}
          </div>
          <dl className="mt-6 grid gap-5 sm:grid-cols-2">
            <Fact icon={MapPinIcon} label="Where">{f.venue && <span className="block font-semibold">{f.venue}</span>}{placeOf(f)}{f.city && county && <span className="block text-sm text-ink-soft">{county}</span>}</Fact>
            <Fact icon={FerrisWheelIcon} label="Carnival rides">{f.rides ? "Yes: its page mentions a carnival or rides" : "Not stated where we looked; ask the fair"}</Fact>
            {f.next && f.last && <Fact icon={CalendarDaysIcon} label={`In ${LAST}`}>{daysText(f.last, false)}</Fact>}
          </dl>
          <p className="mt-6 text-sm text-muted">Found on <Out href={f.source} label="Where this comes from">{host(f.source)}</Out> in {CHECKED}. Dates change, so check with the fair before you drive.</p>
        </div>
        <figure><Picture photo={photo} className="aspect-[3/2] w-full rounded-2xl object-cover" /><figcaption className="mt-2 text-xs text-muted">What a fair looks like, not this one. <PhotoCredit photo={photo} /></figcaption></figure>
      </div>
      {near.length > 0 && (
        <section className="mt-12" aria-labelledby="near">
          <h2 id="near" className="text-2xl">Other fairs close by</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="nearby-fairs">{near.map((n) => <FairRow key={n.fair.slug + n.fair.state} f={n.fair} note={`${n.fair.state === f.state ? "" : `${stateOfFair(n.fair).abbr}, `}${n.miles < 2 ? "same area" : `about ${n.miles} mi away`}`} />)}</ul>
        </section>
      )}
      <p className="mt-8"><Link href={paths.fairsIn(state.slug)} className="font-semibold text-accent-strong hover:underline">All fairs in {state.name} <ArrowRightIcon className="inline h-4 w-4" aria-hidden="true" /></Link></p>
      <RunningOne state={state} />
    </Shell>
  );
}
