import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Breadcrumbs, FaqSection, JsonLd } from "@/components/pseo";
import { categoryPageById } from "@/lib/content/category-pages";
import { partyLabel, PARTY_TYPES, partyType, statesOf, typesInCategory, typesInState, type PartyType } from "@/lib/party";
import { PARTY_CATEGORIES, partyCategory, type PartyCategory } from "@/lib/party/categories";
import { PhotoCredit } from "@/components/PhotoCredit";
import { PriceFacts } from "@/components/PriceBoard";
import { costFor, costText } from "@/lib/pricing/published-prices";
import { PARTY_NAMES } from "@/lib/party/names";
import type { PartyCard, PartyItem } from "@/lib/party/pack";
import { PARTY_CAPTION, PARTY_TAG, partyPhoto, typePhoto } from "@/lib/party/photos";
import { apart, type LibraryPhoto } from "@/lib/photos";
import { paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";
import { stateByCode, type Faq } from "@/lib/taxonomy";

/** Party rentals on the rental side: every kind, one kind, a kind in a state, one item, and the category pages. */
const fmt = (n: number) => n.toLocaleString("en-US");
const items = (n: number) => `${fmt(n)} item${n === 1 ? "" : "s"}`;
const HOME = { name: "Home", path: paths.home() };
const ALL = { name: "Party rentals", path: paths.rentals() };
const categoryName = (id: string) => partyCategory(id)?.name ?? categoryPageById(id)?.name ?? id;
const crumb = (id: string) => ({ name: categoryName(id), path: paths.category(id) });
const total = (types: PartyType[]) => types.reduce((n, t) => n + t.items, 0);

/** `beside`: the picture stands next to the words that name it, so a screen reader needn't read it out too. */
const Picture = ({ photo, className, beside }: { photo: LibraryPhoto; className: string; beside?: boolean }) => (
  // eslint-disable-next-line @next/next/no-img-element -- already the right size
  <img src={photo.src} alt={beside ? "" : photo.alt} width={960} height={640} loading="lazy" decoding="async" className={className} />
);

export function TypeCards({ types, state }: { types: { type: PartyType; items: number }[]; state?: string }) {
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="party-types">
      {types.map(({ type, items: n }) => (
        <li key={type.id}>
          <Link href={state ? paths.rental(`${type.id}/${state}`) : paths.rentalType(type.id)} className="card flex h-full items-center gap-4 overflow-hidden p-4 transition-colors hover:border-ink">
            <Picture beside photo={typePhoto(type.id)} className="h-16 w-24 shrink-0 rounded-lg object-cover" />
            <span className="min-w-0 flex-1"><span className="block font-bold leading-snug">{partyLabel(type.id)}</span><span className="text-sm text-muted">{items(n)}</span></span>
            <ArrowRightIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export const ItemCards = ({ cards }: { cards: PartyCard[] }) => (
  <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="party-items">
    {apart(cards.map((c) => ({ ...c, photo: partyPhoto(c.id.split("/")[0], c.id, c.name) }))).map(({ photo, ...c }) => {
      return (
        <li key={c.id}>
          <Link href={paths.rental(c.id)} className="card flex h-full flex-col overflow-hidden transition-colors hover:border-ink">
            <span className="relative block">
              {/* eslint-disable-next-line @next/next/no-img-element -- already the right size */}
              <img src={photo.src} alt="" width={960} height={640} loading="lazy" decoding="async" className="aspect-[3/2] w-full object-cover" />
              <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-xs font-semibold text-white" data-testid="photo-tag">{PARTY_TAG[photo.match]}</span>
            </span>
            <span className="flex flex-1 flex-col p-5">
              <span className="font-bold leading-snug">{c.name}</span>
              {c.line && <span className="mt-1 text-sm text-ink-soft">{c.line}</span>}
              <span className="mt-auto pt-3 text-xs text-muted">Operator based in {stateByCode(c.state)?.name}</span>
            </span>
          </Link>
        </li>
      );
    })}
  </ul>
);

/** The one thing to do on every page: find out who to call. */
function GetContacts({ href, what, className = "" }: { href: string; what: string; className?: string }) {
  return (
    <section className={`rounded-2xl bg-ink p-6 text-white sm:p-8 ${className}`} aria-label="Get the companies to call">
      <p className="font-display text-2xl font-bold">Find out who rents {what} near you</p>
      <p className="mt-2 max-w-xl text-white/80">Tell us about your event. If you&rsquo;re ready to rent, you get the name, phone and website of the companies near you that list {what}. It&rsquo;s free, and you book with them directly.</p>
      <Link href={href} className="btn-primary mt-5" data-testid="party-cta">Get the companies near me <ArrowRightIcon className="h-4 w-4" aria-hidden="true" /></Link>
    </section>
  );
}

/** How many are out there, and what they go for when we have a price for the kind (published-prices.ts). */
function OutThere({ type, where, state }: { type: PartyType; where?: string; state?: { code: string; name: string } }) {
  const { many } = PARTY_NAMES[type.id];
  const cost = costFor(type.id, null);
  const here = state ? type.states[state.code] ?? 0 : 0;
  return (
    <PriceFacts className="mt-5" testId="party-count" title={cost.known ? `What ${many} rent for` : `How many ${many} are out there`}
      facts={[...(cost.known ? [["Plan on", costText(cost)] as [string, string]] : []), ["Out there", fmt(type.items)], [`Companies${where ? ` ${where}` : ""}`, fmt(type.operators)], ...(state && here > 0 ? [[`In ${state.name}`, fmt(here)] as [string, string]] : [])]}
      note={cost.known ? "A guide, not a quote. Each company prices your date, distance and hours." : "Each company sets its own price, so ask two or three what’s included."} />
  );
}

const Shell = ({ children }: { children: React.ReactNode }) => <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">{children}</div>;

// ------------------------------------------------------------------------------ /rentals
export const RENTALS_META = {
  title: "Party Rentals: Bounce Houses, Games, Tents and More",
  description: "Thousands of party rentals from companies across the country: bounce houses, water slides, carnival games, tents, photo booths. Find who to call near you, free.",
};
export function RentalsPage() {
  const categories = [...PARTY_CATEGORIES.map((c) => c.id), ...new Set(PARTY_TYPES.map((t) => t.category))].filter((id, i, all) => all.indexOf(id) === i && typesInCategory(id).length > 0);
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path: paths.rentals(), name: "Party rentals", description: RENTALS_META.description, type: "CollectionPage", crumbs: [HOME, ALL], service: {} })} />
      <Breadcrumbs items={[HOME, ALL]} />
      <h1 className="mt-6 text-4xl">Party rentals</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">Bounce houses, water slides, games, tents and more: {items(total(PARTY_TYPES))} from rental companies in {new Set(PARTY_TYPES.flatMap((t) => Object.keys(t.states))).size} states. Every item has its own page with the size, power and space its operator publishes.</p>
      {categories.map((id) => (
        <section key={id} className="mt-12" aria-labelledby={`c-${id}`}>
          <h2 id={`c-${id}`} className="text-2xl"><Link href={paths.category(id)} className="hover:underline">{categoryName(id)}</Link></h2>
          <TypeCards types={typesInCategory(id).map((type) => ({ type, items: type.items }))} />
        </section>
      ))}
      <GetContacts href={paths.connect()} what="what you need" className="mt-14" />
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /categories/{party category}
export function PartyCategoryPage({ page }: { page: PartyCategory }) {
  const types = typesInCategory(page.id);
  const crumbs = [HOME, ALL, crumb(page.id)];
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path: paths.category(page.id), name: page.h1, description: page.description, type: "CollectionPage", crumbs, service: {} })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">{page.h1}</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">{page.intro}</p>
      <section className="mt-10" aria-labelledby="kinds">
        <h2 id="kinds" className="text-2xl">Pick a kind</h2>
        <TypeCards types={types.map((type) => ({ type, items: type.items }))} />
      </section>
      <section className="mt-12" aria-labelledby="ask">
        <h2 id="ask" className="text-2xl">Ask before you book</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-soft">{page.ask.map((q) => <li key={q}>{q}</li>)}</ul>
      </section>
      <GetContacts href={types.length ? paths.connect({ rideType: types[0].id }) : paths.connect()} what={types.length ? PARTY_NAMES[types[0].id].many : "these"} className="mt-12" />
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /rentals/{type}
/** Kinds with a single item have no wording in the sheet. */
export function typeWording(t: PartyType): { title: string; description: string; h1: string; intro: string } {
  const { many, label } = PARTY_NAMES[t.id];
  return {
    title: t.title ?? `${label} for Rent`,
    description: t.description ?? `See the ${many} rental operators list, then get the companies near your event, free.`,
    h1: t.h1 ?? `${label} for rent`,
    intro: t.intro ?? `These are the ${many} we have found on rental companies’ own websites so far. Ask the operator about size, power and who may ride.`,
  };
}
export function PartyTypePage({ type, cards }: { type: PartyType; cards: PartyCard[] }) {
  const w = typeWording(type);
  const path = paths.rentalType(type.id);
  const { many } = PARTY_NAMES[type.id];
  const states = statesOf(type);
  const crumbs = [HOME, crumb(type.category), { name: partyLabel(type.id), path }];
  const others = typesInCategory(type.category).filter((t) => t.id !== type.id);
  const face = typePhoto(type.id);
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path, name: w.h1, description: w.description, type: "CollectionPage", crumbs, service: {}, faq: type.faqs })} />
      <Breadcrumbs items={crumbs} />
      <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <h1 className="text-4xl">{w.h1}</h1>
          <p className="mt-3 max-w-2xl text-lg text-ink-soft">{w.intro}</p>
          <OutThere type={type} where={`in ${states.length} state${states.length === 1 ? "" : "s"}`} />
          <Link href={paths.connect({ rideType: type.id })} className="btn-primary mt-5">Get the companies near me <ArrowRightIcon className="h-4 w-4" aria-hidden="true" /></Link>
        </div>
        <figure>
          <Picture photo={face} className="aspect-[3/2] w-full rounded-2xl object-cover" />
          <figcaption className="mt-2 text-xs text-muted">{face.match === "scene" ? "From an event." : "An example."} <PhotoCredit photo={face} /></figcaption>
        </figure>
      </div>
      <section className="mt-12" aria-labelledby="by-state">
        <h2 id="by-state" className="text-2xl">Pick your state</h2>
        <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4" data-testid="party-states">
          {states.map((s) => <li key={s.code}><Link href={paths.rental(`${type.id}/${s.slug}`)} className="font-medium hover:underline">{s.name}</Link> <span className="text-sm text-muted">{fmt(s.items)}</span></li>)}
        </ul>
      </section>
      {cards.length > 0 && (
        <section className="mt-12" aria-labelledby="some">
          <h2 id="some" className="text-2xl">Some {many} from around the country</h2>
          <ItemCards cards={cards} />
        </section>
      )}
      {type.faqs.length > 0 && <FaqSection faq={type.faqs} />}
      <GetContacts href={paths.connect({ rideType: type.id })} what={many} className="mt-12" />
      {others.length > 0 && (
        <section className="mt-12" aria-labelledby="others">
          <h2 id="others" className="text-2xl">More in {categoryName(type.category).toLowerCase()}</h2>
          <TypeCards types={others.map((t) => ({ type: t, items: t.items }))} />
        </section>
      )}
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /rentals/{type}/{state}
type State = { code: string; slug: string; name: string };
export const typeStateWording = (type: PartyType, s: State, n: number) => {
  const { many, label } = PARTY_NAMES[type.id];
  return {
    title: `${label.replace(/\b(?!and\b|or\b)[a-z]/g, (x) => x.toUpperCase())} for Rent in ${s.name}`,
    h1: `${label} for rent in ${s.name}`,
    description: `${n === 1 ? "One item" : items(n)} from rental companies based in ${s.name}. See the sizes and power needs of ${many}, then get the companies near you, free.`,
  };
};
const CARDS = 30;
export function PartyTypeStatePage({ type, state, cards }: { type: PartyType; state: State; cards: PartyCard[] }) {
  const { many } = PARTY_NAMES[type.id];
  const w = typeStateWording(type, state, cards.length);
  const path = paths.rental(`${type.id}/${state.slug}`);
  const crumbs = [HOME, crumb(type.category), { name: partyLabel(type.id), path: paths.rentalType(type.id) }, { name: state.name, path }];
  const more = typesInState(state.code).filter((t) => t.type.id !== type.id).slice(0, 9);
  const rest = cards.slice(CARDS);
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path, name: w.h1, description: w.description, type: "CollectionPage", crumbs, service: { areaServed: { type: "State", name: state.name } } })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">{w.h1}</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">{items(cards.length)} from rental companies based in {state.name}. Companies near the state line may deliver across it, so searching by your city finds those too.</p>
      <Link href={paths.connect({ rideType: type.id, state: state.slug })} className="btn-primary mt-5">Get the companies near me <ArrowRightIcon className="h-4 w-4" aria-hidden="true" /></Link>
      <section className="mt-10" aria-label={w.h1}><ItemCards cards={cards.slice(0, CARDS)} /></section>
      {rest.length > 0 && (
        <section className="mt-12" aria-labelledby="rest">
          <h2 id="rest" className="text-2xl">The other {fmt(rest.length)}</h2>
          <ul className="mt-4 gap-8 text-sm sm:columns-2 lg:columns-3">{rest.map((c) => <li key={c.id} className="break-inside-avoid py-1"><Link href={paths.rental(c.id)} prefetch={false} className="underline decoration-line-strong underline-offset-2 hover:decoration-ink">{c.name}</Link></li>)}</ul>
        </section>
      )}
      <GetContacts href={paths.connect({ rideType: type.id, state: state.slug })} what={many} className="mt-12" />
      {more.length > 0 && (
        <section className="mt-12" aria-labelledby="more-here">
          <h2 id="more-here" className="text-2xl">More party rentals in {state.name}</h2>
          <TypeCards types={more} state={state.slug} />
        </section>
      )}
      <p className="mt-10 text-sm"><Link href={paths.state(state.slug)} className="font-semibold underline">Carnival rides in {state.name}</Link> · <Link href={paths.rentalType(type.id)} className="font-semibold underline">{partyLabel(type.id)} in other states</Link></p>
    </Shell>
  );
}

// ------------------------------------------------------------------------------ /rentals/{type}/{item}
export function PartyItemPage({ item }: { item: PartyItem }) {
  const type = partyType(item.type)!;
  const state = stateByCode(item.state)!;
  const path = paths.rental(item.id);
  const { one, many } = PARTY_NAMES[type.id];
  const crumbs = [HOME, crumb(type.category), { name: partyLabel(type.id), path: paths.rentalType(type.id) }, { name: item.name, path }];
  const cta = paths.connect({ item: item.id, state: state.slug });
  const photo = partyPhoto(item.type, item.id, item.name);
  const ask = type.faqs.filter((f): f is Faq => !!f.a).slice(0, 4);
  return (
    <Shell>
      <JsonLd nodes={pageGraph({ path, name: item.h1, description: item.description, type: "ItemPage", crumbs, service: { areaServed: { type: "State", name: state.name } } })} />
      <Breadcrumbs items={crumbs} />
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div>
          <h1 className="text-4xl">{item.h1}</h1>
          <p className="mt-4 text-lg text-ink-soft" data-testid="party-text">{item.text}</p>
          <OutThere type={type} state={state} />
          <Link href={cta} className="btn-primary mt-5 lg:hidden">See who rents it</Link>
          {item.facts.length > 0 && (
            <section className="mt-8" aria-labelledby="facts">
              <h2 id="facts" className="text-2xl">What the operator publishes</h2>
              <dl className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface" data-testid="party-facts">
                {item.facts.map(([label, value]) => <div key={label} className="grid gap-1 px-5 py-3 sm:grid-cols-[180px_1fr]"><dt className="text-sm text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>)}
              </dl>
              <p className="mt-2 text-sm text-muted">From the operator&rsquo;s own website. Ask them to confirm it before you book.</p>
            </section>
          )}
          {item.goodFor && <p className="mt-8"><strong>Good for</strong> {item.goodFor}.</p>}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card overflow-hidden">
            <Picture photo={photo} className="aspect-[3/2] w-full object-cover" />
            <div className="p-5">
              <p className="text-xs text-muted">{PARTY_CAPTION[photo.match]} <PhotoCredit photo={photo} /></p>
              <p className="mt-1 text-sm text-ink-soft">Operator based in {state.name}</p>
              <Link href={cta} className="btn-primary mt-4 w-full justify-center" data-testid="party-cta">See who rents it</Link>
              <p className="mt-3 text-xs text-muted">Free. A few questions about your event first, then the company&rsquo;s phone and website.</p>
            </div>
          </div>
        </aside>
      </div>
      {ask.length > 0 && (
        <section className="mt-12" aria-labelledby="about">
          <h2 id="about" className="text-2xl">Renting {/^[aeiou]/i.test(one) ? "an" : "a"} {one}: what to know</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">{ask.map((f) => <div key={f.q} className="card p-5"><dt className="font-semibold">{f.q}</dt><dd className="mt-1 text-sm text-ink-soft">{f.a}</dd></div>)}</dl>
        </section>
      )}
      {item.similar.length > 0 && (
        <section className="mt-12" aria-labelledby="similar">
          <h2 id="similar" className="text-2xl">Other {many}</h2>
          <ItemCards cards={item.similar} />
        </section>
      )}
      <p className="mt-10 text-sm"><Link href={paths.rental(`${type.id}/${state.slug}`)} className="font-semibold underline">All {many} in {state.name}</Link> · <Link href={paths.category(type.category)} className="font-semibold underline">{categoryName(type.category)}</Link> · <Link href={paths.state(state.slug)} className="font-semibold underline">{state.name}</Link></p>
    </Shell>
  );
}

// ------------------------------------------------------------------------------ blocks on existing pages
export function PartyInState({ code, slug, name }: { code: string; slug: string; name: string }) {
  const types = typesInState(code);
  if (!types.length) return null;
  return (
    <section className="mt-12" aria-labelledby="party-here" data-testid="party-in-state">
      <h2 id="party-here" className="text-2xl">Party rentals in {name}</h2>
      <p className="mt-1 text-sm text-muted">Bounce houses, games, tents and more from rental companies based in {name}.</p>
      <TypeCards types={types.slice(0, 12)} state={slug} />
      {types.length > 12 && <p className="mt-4 text-sm">Also: {types.slice(12).map(({ type }, i) => <span key={type.id}>{i > 0 && ", "}<Link href={paths.rental(`${type.id}/${slug}`)} className="underline">{partyLabel(type.id).toLowerCase()}</Link></span>)}.</p>}
    </section>
  );
}
/** On a ride category's own page: the same kinds from party rental companies. */
export function PartyInCategory({ id }: { id: string }) {
  const types = typesInCategory(id);
  if (!types.length) return null;
  return (
    <section className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-10" aria-labelledby="party-kinds">
      <h2 id="party-kinds" className="text-2xl">Also from party rental companies</h2>
      <TypeCards types={types.map((type) => ({ type, items: type.items }))} />
    </section>
  );
}
