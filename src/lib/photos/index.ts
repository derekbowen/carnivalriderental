/**
 * Real photos of the same kind of thing, for items we have no photo of: ads of other websites (their photos belong to
 * the sellers) and party rentals (the companies' photos belong to them). Every photo is free to use, was looked at by a
 * person or a second reviewer, is shown with a caption that says it is not the item itself, and names its photographer.
 * Files: public/photos, made from scripts/photo-picks.json by scripts/photo-library.py. Never an operator's or a
 * seller's own photo.
 */
import LIBRARY from "./library.json";

export interface LibraryPhoto {
  /** /photos/{topic}-{id}.webp, 960 x 640. */
  src: string;
  /** What is in it, for people who can't see it. */
  alt: string;
  by: string;
  source: string;
  /** The photo's own page. */
  page: string;
  /** Short name, and the licence text where there is one. */
  license: string;
  licenseUrl: string | null;
}

const TOPICS = LIBRARY as Record<string, LibraryPhoto[]>;
export const photoTopics = (): string[] => Object.keys(TOPICS);
export const photosOf = (topic: string): readonly LibraryPhoto[] => TOPICS[topic] ?? [];

const NAMED = new Map(Object.values(TOPICS).flat().map((p) => [p.src.slice("/photos/".length, -".webp".length), p]));
/** One photo by its file name without ".webp", or null when it was taken out. */
export const photoNamed = (name: string): LibraryPhoto | null => NAMED.get(name) ?? null;

/** The same item always gets the same photo; items of one kind next to each other get different ones. */
const spread = (key: string) => [...key].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/** The first topic we have photos of, or null. A topic can also be one photo's name. */
export function photoFor(topics: readonly string[], key: string): (LibraryPhoto & { topic: string }) | null {
  for (const topic of topics) {
    const one = photoNamed(topic);
    const of = one ? [one] : photosOf(topic);
    if (of.length) return { ...of[spread(key) % of.length], topic };
  }
  return null;
}

/** Any photo out of several topics, for a general picture of an event. */
export function photoAmong(topics: readonly string[], key: string): LibraryPhoto {
  const of = topics.flatMap((t) => photosOf(t));
  return (of.length ? of : photosOf("midway"))[spread(key) % (of.length || photosOf("midway").length)];
}

/** The same cards, moved a little so that two with the same photo don't end up side by side or above each other (rows are up to three wide). */
export function apart<T extends { photo: { src: string } }>(cards: readonly T[]): T[] {
  const left = [...cards];
  const out: T[] = [];
  while (left.length) {
    // A photo that makes up half of what is left has to go now, or its cards end up together at the end.
    const count = (c: T) => left.filter((o) => o.photo.src === c.photo.src).length;
    let next = left.findIndex((c) => c.photo.src !== out.at(-1)?.photo.src && count(c) * 2 >= left.length && count(c) > 1);
    for (let gap = 5; gap > 0 && next < 0; gap--) {
      const near = new Set(out.slice(-gap).map((c) => c.photo.src));
      next = left.findIndex((c) => !near.has(c.photo.src));
    }
    out.push(...left.splice(Math.max(next, 0), 1));
  }
  return out;
}
