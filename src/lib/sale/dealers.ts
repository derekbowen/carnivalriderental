/**
 * The other websites the for-sale side reads every day (founder, 2026-12-31: "pulling data from every single other
 * website to keep it fresh"). Mostly ride dealers. Each one's crawl rules allow its list pages (checked 2026-12-31),
 * and the rule is the same as for UsedRides: the title, price, year and link, never a description, photo or contact.
 * Ads marked sold are left out. "(new)" in a title means the dealer sells it new.
 */
import { asNew, numberFor, pick, plain, priceCents, withYear } from "./read";
import type { SaleSource, SourceAd } from "./types";

const SOLD = /\bsold\b/i;
/** What dealers add to a title that isn't the name of the thing. */
const NOTES = /\s*\((?:submit bids|call for pric|price cut)[^)]*\)|[\s-]*call for pric(?:e|ing)!*|\s*[\u2013-]\s*reduced\b|\s+for sale$/gi;
const tidy = (title: string) => title.replace(NOTES, "").trim();
/** The first list an ad is seen in decides its section. A model sold new is listed once, however many lists it is in. */
const collect = () => {
  const found = new Map<string, SourceAd>();
  const models = new Set<string>();
  const add = (a: SourceAd) => {
    const model = /\(new\)$/.test(a.title) ? a.title.toLowerCase() : null;
    if (found.has(a.ref) || (model && models.has(model))) return;
    if (model) models.add(model);
    found.set(a.ref, a);
  };
  return { add: (ads: SourceAd[]) => ads.forEach(add), all: () => [...found.values()] };
};
const ad = (ref: string, url: string, title: string, section: string, cents: number | null = null): SourceAd => ({ ref, url, title, section, priceCents: cents, postedOn: null });

/** Rides 4-U and Wisdom Rides run on the same website software. `blocks` counts sold items too. */
export function parseDealerCards(html: string, base: string, section: string, isNew = false): { ads: SourceAd[]; blocks: number } {
  const blocks = html.split('<div class="rs-item"').slice(1);
  const ads = blocks.flatMap((b): SourceAd[] => {
    const ref = /\/equipment\/view\/(\d+)/.exec(b)?.[1];
    const title = tidy(pick(/<h2[^>]*>([\s\S]*?)<\/h2>/, b));
    if (!ref || !title || SOLD.test(title)) return [];
    const year = /#\s*\d+[\s\S]{0,80}?\b((?:19|20)\d\d)\b/.exec(plain(b.split("</h2>")[1] ?? ""))?.[1] ?? "";
    return [ad(ref, `${base}/equipment/view/${ref}`, isNew ? asNew(title) : withYear(title, year), section, priceCents(plain(b)))];
  });
  return { ads, blocks: blocks.length };
}

const PER_PAGE = 100;
const MAX_PAGES = 12;
const dealer = (id: string, prefix: string, name: string, base: string, lists: [string, string][], paged: boolean): SaleSource => ({
  id,
  prefix,
  name,
  adNumbers: id === "rides4u",
  async read(get) {
    const c = collect();
    for (const [list, section] of lists) {
      for (let page = 1; page <= MAX_PAGES; page++) {
        const { ads, blocks } = parseDealerCards(await get(`${base}${list}${paged ? `/name/ASC/${PER_PAGE}/${page}` : ""}`), base, section, list.startsWith("/equipment/new/"));
        c.add(ads);
        if (!paged || blocks < PER_PAGE) break;
      }
    }
    return c.all();
  },
});

export const rides4u = dealer("rides4u", "r", "Rides 4-U", "https://rides4u.com", [
  ["/equipment/used/all/food-concessions", "food-stands"],
  ["/equipment/used/all/games", "games"],
  ["/equipment/used/all/inflatable", "inflatables"],
  ["/equipment/used/all/support", "other-equipment"],
  ["/equipment/used/all/kiddie-other", "kiddie-rides"],
  ["/equipment/used/all/mini-jet", "kiddie-rides"],
  ["/equipment/used/all/convoy", "kiddie-rides"],
  ["/equipment/used/all/all", "carnival-rides"],
  ["/equipment/new/kiddie/all", "kiddie-rides"],
  ["/equipment/new/spectacular/all", "thrill-rides"],
  ["/equipment/new/all/all", "carnival-rides"],
], true);

export const wisdomRides = dealer("wisdom", "w", "Wisdom Rides", "https://wisdomrides.com", [
  ["/equipment/used/all/all/name/ASC/45/1", "carnival-rides"],
  ["/equipment/new/all/portable", "carnival-rides"],
  ["/equipment/new/all/park", "carnival-rides"],
], false);

/** Rides USA. A sold item has no link of its own. */
const USA = "https://ridesusa.com";
const USA_CLASS: Record<string, string> = { "Kiddie Rides": "kiddie-rides", "Support Equipment": "other-equipment", Concessions: "food-stands", "Concession Equipment": "food-stands" };
export function parseRidesUsa(html: string, isNew = false, section = "carnival-rides"): { ads: SourceAd[]; blocks: number } {
  const blocks = html.split('<div class="ridelist-container"').slice(1);
  const ads = blocks.flatMap((b): SourceAd[] => {
    const ref = /\/equipment\/view\/(\d+)/.exec(b)?.[1];
    const title = tidy(pick(/class="ridelist-name">([\s\S]*?)<\/div>/, b));
    if (!ref || !title || SOLD.test(pick(/class="ridelist-status">([\s\S]*?)<\/div>/, b))) return [];
    return [ad(ref, `${USA}/equipment/view/${ref}`, isNew ? asNew(title) : title, USA_CLASS[pick(/class="ridelist-class">([\s\S]*?)<\/div>/, b)] ?? section, priceCents(pick(/class="ridelist-status">([\s\S]*?)<\/div>/, b)))];
  });
  return { ads, blocks: blocks.length };
}
export const ridesUsa: SaleSource = {
  id: "ridesusa",
  prefix: "s",
  name: "Rides USA",
  async read(get) {
    const c = collect();
    for (const [list, isNew, section] of [["used/all/all", false, "carnival-rides"], ["new/kiddie/all", true, "kiddie-rides"], ["new/major/all", true, "carnival-rides"]] as const)
      for (let page = 1; page <= MAX_PAGES; page++) {
        const { ads, blocks } = parseRidesUsa(await get(`${USA}/equipment/${list}/name/ASC/63/${page}`), isNew, section);
        c.add(ads);
        if (blocks < 63) break;
      }
    return c.all();
  },
};

/** International Ride Management: a WordPress shop. Its services and manuals aren't equipment. */
export function parseIrm(html: string): SourceAd[] {
  return [...html.matchAll(/<li class="product ([^"]*)">([\s\S]*?)<\/li>/g)].flatMap(([, tags, b]): SourceAd[] => {
    const ref = /\bpost-(\d+)/.exec(tags)?.[1];
    const url = /href="(https:\/\/irmrides\.com\/product\/[a-z0-9-]+\/)"/.exec(b)?.[1];
    const title = tidy(pick(/loop-product__title">([\s\S]*?)<\/h2>/, b));
    if (!ref || !url || !title || SOLD.test(title) || /vendor-services|tag-services|outofstock/.test(tags) || /\bmanuals?\b|\bservices?$|kayak/i.test(title)) return [];
    const section = /cat-games/.test(tags) ? "games" : /foodservice/.test(tags) ? "food-stands" : !/cat-(rides|family|new)/.test(tags) ? "other-equipment" : /tag-kiddie/.test(tags) && !/tag-(family|major)/.test(tags) ? "kiddie-rides" : "carnival-rides";
    return [ad(ref, url, /tag-new/.test(tags) && !/tag-used/.test(tags) ? asNew(title) : title, section, priceCents(plain(b)))];
  });
}
export const irmRides: SaleSource = {
  id: "irm",
  prefix: "i",
  name: "IRM Rides",
  async read(get) {
    const c = collect();
    let last = 1;
    for (let page = 1; page <= Math.min(last, MAX_PAGES); page++) {
      const html = await get(`https://irmrides.com/used-and-new-amusement-rides-for-sale/${page > 1 ? `page/${page}/` : ""}`);
      if (page === 1) last = Math.max(1, ...[...html.matchAll(/for-sale\/page\/(\d+)/g)].map((m) => Number(m[1])));
      c.add(parseIrm(html));
    }
    return c.all();
  },
};

/** Intermark: one page of names. Their stock code says what a thing is and is kept out of the title. */
const INTERMARK: Record<string, string> = { KD: "kiddie-rides", MS: "other-equipment", SP: "thrill-rides" };
export function parseIntermark(html: string): SourceAd[] {
  const c = collect();
  for (const [, slug, text] of html.matchAll(/<a[^>]*href="https?:\/+(?:intermarkridegroup\.com\/)?([a-z0-9-]+)\/"[^>]*>([^<]{3,90})<\/a>/g)) {
    const raw = plain(text);
    const code = /\b([A-Z]{1,2})\d{3,5}\b/.exec(raw);
    const title = tidy(raw.replace(code?.[0] ?? "", " ").replace(/\s+/g, " "));
    if (!code || !title || SOLD.test(raw)) continue;
    c.add([ad(numberFor(slug), `https://intermarkridegroup.com/${slug}/`, title, INTERMARK[code[1]] ?? "carnival-rides")]);
  }
  return c.all();
}
export const intermark: SaleSource = { id: "intermark", prefix: "m", name: "Intermark Ride Group", read: async (get) => parseIntermark(await get("https://intermarkridegroup.com/used-rides-list/")) };

const TRADER: Record<string, string> = { "kiddie-rides": "kiddie-rides", "thrill-rides": "thrill-rides" };
export function parseRideTrader(html: string): SourceAd[] {
  return [...html.matchAll(/<article class="rt-card ([^"]*)" data-status="([a-z-]+)">([\s\S]*?)<\/article>/g)].flatMap(([, tags, status, b]): SourceAd[] => {
    const ref = /\bpost-(\d+)/.exec(tags)?.[1];
    const link = /rt-card__title">\s*<a href="(https:\/\/ride-trader\.com\/listings\/[a-z0-9-]+\/)">([\s\S]*?)<\/a>/.exec(b);
    if (!ref || !link || status === "sold") return [];
    return [ad(ref, link[1], withYear(tidy(plain(link[2])), pick(/<dt>Year<\/dt><dd>(\d{4})<\/dd>/, b)), TRADER[/ride_type-([a-z-]+)/.exec(tags)?.[1] ?? ""] ?? "carnival-rides", priceCents(pick(/rt-card__price">([\s\S]*?)<\/p>/, b)))];
  });
}
export const rideTrader: SaleSource = {
  id: "ridetrader",
  prefix: "t",
  name: "Ride-Trader",
  async read(get) {
    const c = collect();
    let last = 1;
    for (let page = 1; page <= Math.min(last, MAX_PAGES); page++) {
      const html = await get(`https://ride-trader.com/used-rides/${page > 1 ? `page/${page}/` : ""}`);
      last = Math.max(last, ...[...html.matchAll(/used-rides\/page\/(\d+)/g)].map((m) => Number(m[1])));
      c.add(parseRideTrader(html));
    }
    return c.all();
  },
};

/** "SBF Rides - Baby Swing" keeps its maker; "Bumper Cars - Someone S.L." loses what is or may be the seller's name. */
const COMPANY = /(rides?|gmbh|s\.?l\.?|ltd\.?|inc\.?|llc|corporation|group)$/i;
const withoutSeller = (name: string) => {
  const [first, ...rest] = name.split(" - ");
  return rest.length === 1 && COMPANY.test(first) && !COMPANY.test(rest[0]) ? name : first;
};
/** Ride Expo's list as it gives it to search engines. */
export function parseRideExpo(html: string): SourceAd[] {
  const lists = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(([, json]) => {
    try {
      const d = JSON.parse(json) as { "@type"?: string; itemListElement?: { name?: string; url?: string }[] };
      return d["@type"] === "ItemList" ? d.itemListElement ?? [] : [];
    } catch {
      return [];
    }
  });
  return lists.flatMap(({ name, url }): SourceAd[] => {
    const slug = /^https:\/\/www\.ride-expo\.com\/marketplace\/([A-Za-z0-9-]+)$/.exec(url ?? "")?.[1];
    const title = tidy(withoutSeller(plain(name ?? "")));
    return slug && title && !/^wanted\b/i.test(title) && !SOLD.test(title) ? [ad(numberFor(slug), url!, title, "carnival-rides")] : [];
  });
}
export const rideExpo: SaleSource = { id: "rideexpo", prefix: "x", name: "Ride Expo", read: async (get) => parseRideExpo(await get("https://www.ride-expo.com/marketplace")) };

export function parseMeijer(html: string): SourceAd[] {
  const c = collect();
  for (const [, slug, text] of html.matchAll(/<a href="https:\/\/usedamusement-rides\.com\/ridesforsale\/([a-z0-9-]+)\/" title="Used ride for sale: ([^"]+)"/g)) {
    const title = tidy(plain(text));
    if (title && !SOLD.test(title)) c.add([ad(numberFor(slug), `https://usedamusement-rides.com/ridesforsale/${slug}/`, title, "carnival-rides")]);
  }
  return c.all();
}
export const meijer: SaleSource = { id: "meijer", prefix: "n", name: "Martin Meijer Used Amusement Rides", read: async (get) => parseMeijer(await get("https://usedamusement-rides.com/used-rides-for-sale/")) };

export function parseAmusementRides(html: string): SourceAd[] {
  return [...html.matchAll(/<a [^>]*href="\/product\/([A-Za-z0-9_-]+)"[^>]*>([\s\S]*?)<\/a>/g)].flatMap(([, slug, b]): SourceAd[] => {
    const title = tidy(pick(/<h2[^>]*>([\s\S]*?)<\/h2>/, b));
    if (!title || />\s*(Sold|Reserved|Wanted)\s*</i.test(b)) return [];
    return [ad(numberFor(slug), `https://www.amusement-rides.com/product/${slug}`, />\s*New\s*</.test(b) ? asNew(title) : title, "carnival-rides")];
  });
}
export const amusementRides: SaleSource = {
  id: "amusementrides",
  prefix: "a",
  name: "Amusement-Rides.com",
  async read(get) {
    const c = collect();
    let last = 1;
    for (let page = 1; page <= Math.min(last, 30); page++) {
      const html = await get(`https://www.amusement-rides.com/products/all-rides?page=${page}`);
      last = Math.max(last, ...[...html.matchAll(/all-rides\?page=(\d+)/g)].map((m) => Number(m[1])));
      c.add(parseAmusementRides(html));
    }
    return c.all();
  },
};

export const DEALERS: SaleSource[] = [rides4u, ridesUsa, wisdomRides, irmRides, intermark, rideTrader, amusementRides, rideExpo, meijer];
