/** Reading a list page of another website: plain text out of HTML, prices and stable ad numbers. */
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "\u2013", mdash: "\u2014", rsquo: "\u2019", lsquo: "\u2018", ldquo: "\u201c", rdquo: "\u201d", eacute: "\u00e9" };
const unescape = (s: string) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => (e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENTITIES[e.toLowerCase()] ?? m));
/** Text without tags. U+FFFD is what a page in an older encoding turns its dashes and foot marks into. */
export const plain = (s: string) => unescape(s.replace(/<[^>]*>/g, " ")).replace(/\uFFFD/g, " ").replace(/\s+/g, " ").trim();
/** The first capture of `re` as plain text, or "". */
export const pick = (re: RegExp, html: string) => plain(re.exec(html)?.[1] ?? "");

/** "$25,000" → 2500000. "Call For Price", $1 and joke prices → null. */
export function priceCents(text: string): number | null {
  const m = /\$\s*([\d,]+)/.exec(text);
  const usd = m ? Number(m[1].replace(/,/g, "")) : 0;
  return usd >= 50 && usd <= 3_000_000 ? usd * 100 : null;
}

/** A number that stays the same for the same text, for websites whose ads have an address but no number. */
export function numberFor(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return String(h);
}

/** "Orbiter", 1989 → "1989 Orbiter". Left alone when the title already has a year or the year makes no sense. */
export const withYear = (title: string, year: string) => (/\b(19|20)\d\d\b/.test(title) || !/^(19[2-9]\d|20[0-2]\d)$/.test(year) ? title : `${year} ${title}`);
export const asNew = (title: string) => (/\bnew\b/i.test(title) ? title : `${title} (new)`);
