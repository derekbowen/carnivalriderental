/** Sellers' own titles, tidied for a page: no shouting, no phone numbers or links, the same words. */
const KEEP = new Set(["SBF", "KMG", "ARM", "BSR", "VR", "RBD", "FEC", "RCI", "RV", "KW", "ATM", "CDN", "HP", "CP", "BBQ", "ADM", "RHGC", "GMC", "BB", "LED", "KVA", "KW", "TV", "DJ", "USA", "UTV", "ATV", "II", "III", "IV", "AMP", "A/H", "HY"].filter((w) => w !== "ARM"));
const SMALL = new Set(["and", "or", "of", "for", "with", "to", "on", "in", "a", "an", "the", "by", "at"]);

const word = (w: string, first: boolean): string => {
  const bare = w.replace(/^[^A-Z0-9]+|[^A-Z0-9]+$/g, "");
  if (KEEP.has(bare) || /\d/.test(bare)) return /^\d+(FT|TH|ST|ND|RD|IN)$/.test(bare) ? w.toLowerCase() : w;
  if (!first && SMALL.has(bare.toLowerCase())) return w.toLowerCase();
  return w.toLowerCase().replace(/(^|[^a-z'\u2019])([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase());
};

/** Web addresses, email addresses and phone numbers taken out: on a page they only feed spammers. */
export const withoutContacts = (s: string) =>
  s
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, " ")
    .replace(/\S+@\S+\.\S+/g, " ")
    .replace(/(?:\+?1[-. ]?)?\(?\b\d{3}\)?[-. ]?\d{3}[-. ]?\d{4}\b/g, " ");

export function cleanTitle(raw: string): string {
  let t = withoutContacts(raw)
    .replace(/[*_~|<>]+/g, " ")
    .replace(/([!?.,])\1+/g, "$1")
    .replace(/\s+([,.!?;:])/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[\s,.;:!-]+|[\s,;:-]+$/g, "")
    .replace(/(?<!\b[A-Za-z])\.$/, "");
  const letters = t.replace(/[^A-Za-z]/g, "");
  if (letters.length > 2 && letters === letters.toUpperCase()) t = t.split(" ").map((w, i) => word(w, i === 0)).join(" ");
  return t.length > 110 ? `${t.slice(0, 107).replace(/\s+\S*$/, "")}…` : t;
}

/** "High Lite Gondola Wheel" → "high-lite-gondola-wheel"; "item" when nothing is left. */
export function titleSlug(title: string): string {
  const s = title.toLowerCase().normalize("NFKD").replace(/['\u2019`]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return s.length > 60 ? s.slice(0, 60).replace(/-[^-]*$/, "") : s || "item";
}
