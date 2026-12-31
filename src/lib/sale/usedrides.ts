/**
 * UsedRides.com: the first place the for-sale section reads (founder decision 2026-12-31). Its public list pages show
 * an ad's number, title, date and price; that is all we read and keep. The description, more photos and the seller's
 * contact are behind its login and stay there: every page of ours links to the ad.
 */
import { plain, priceCents } from "./read";
import type { SaleSource, SourceAd } from "./types";

const BASE = "https://usedrides.com";
/** Their type → our section. "Wanted" ads are people looking to buy: not for sale, so not read. */
const TYPES: Record<string, string> = {
  Ride: "carnival-rides", Kiddie: "kiddie-rides", Spectacular: "thrill-rides", Inflatables: "inflatables", Game: "games", Food: "food-stands",
  Generator: "generators", RV: "bunkhouses-and-rvs", Truck: "trucks-and-trailers", Other: "other-equipment",
};
const MAX_PAGES = 40;
/** Services and other things that aren't equipment. */
const NOT_FOR_SALE = /^\s*wanted\b|\bwanted\s*!|domain (name )?for sale|\b(show|sign) painter\b|airbrush artist|\brepair (work|service)|trailer hauling|hauling service|^tub paint/i;

/** One list page. `ads` is every ad on it, wanted ones too, so an empty page can be told from a page of wanted ads. */
export function parseList(html: string, section: string): { ads: SourceAd[]; blocks: number; next: boolean } {
  const blocks = html.split(/<div class="row ride-ticket[^"]*"/).slice(1);
  const ads = blocks.flatMap((b): SourceAd[] => {
    const link = /<a href="\/rides\/(\d+)">\s*([^<]+?)\s*<\/a>/.exec(b);
    if (!link) return [];
    const title = plain(link[2]);
    if (!title || NOT_FOR_SALE.test(title)) return [];
    const date = /Ad Placed<\/h4>\s*(\d{2})\/(\d{2})\/(\d{4})/.exec(b);
    return [{ ref: link[1], url: `${BASE}/rides/${link[1]}`, title, section, priceCents: priceCents(/<h3 class="price">([\s\S]*?)<\/h3>/.exec(b)?.[1] ?? ""), postedOn: date ? `${date[3]}-${date[1]}-${date[2]}` : null }];
  });
  return { ads, blocks: blocks.length, next: /rel="next"/.test(html) };
}

export const usedRides: SaleSource = {
  id: "usedrides",
  prefix: "u",
  name: "UsedRides.com",
  adNumbers: true,
  signIn: true,
  async read(get) {
    const found = new Map<string, SourceAd>();
    for (const [type, section] of Object.entries(TYPES)) {
      for (let page = 1; page <= MAX_PAGES; page++) {
        const { ads, blocks, next } = parseList(await get(`${BASE}/rides?type=${type}&page=${page}`), section);
        // Featured ads repeat on every page; the first section an ad is seen in is its own.
        for (const ad of ads) if (!found.has(ad.ref)) found.set(ad.ref, ad);
        if (!blocks || !next) break;
      }
    }
    return [...found.values()];
  },
};
