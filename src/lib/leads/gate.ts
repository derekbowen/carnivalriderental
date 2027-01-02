/**
 * The form everybody has to fill in (founder, 2027-01-02: "a form that pops up that they're required to fill out [...] you
 * got to give us something"). The page somebody lands on is free; the next one asks. Search engines keep nothing
 * between pages, so to them every page is the first: nobody is treated by what they are. Browser only.
 */
export const GATE = { enabled: true, freePages: 1 };

const KNOWN = "crr_known", SEEN = "crr_seen";

/** Never asked here: what people must be able to read first, ride operators, and pages with a form of their own. */
const OPEN = /^\/(privacy|terms|accessibility|access-policy|contact|photo-credits|operators|connect|pass|internal|concierge|signed-up|preview)(\/|$)|^\/rides-for-sale\/(thanks|ad-sent|manage|place-an-ad|financing)$/;
export const isOpenPage = (pathname: string) => OPEN.test(pathname);

/** A browser that refuses storage is never asked: it could not remember the answer either. */
const store = (): Storage | null => { try { return window.localStorage; } catch { return null; } };

export const isKnown = (s: Pick<Storage, "getItem"> | null = store()): boolean => { try { return s?.getItem(KNOWN) === "1"; } catch { return false; } };
/** After this form, or a longer one that asks the same and more (find operators, want to buy, place an ad). */
export function remember(s: Pick<Storage, "setItem"> | null = store()): void { try { s?.setItem(KNOWN, "1"); } catch { /* asked again next time */ } }

/** Does this page have to wait for the form? Counts the page when it is still a free one. */
export function mustAnswer(pathname: string, s: Pick<Storage, "getItem" | "setItem"> | null = store()): boolean {
  if (!GATE.enabled || !s || isOpenPage(pathname) || isKnown(s)) return false;
  try {
    const seen = (s.getItem(SEEN) ?? "").split(" ").filter(Boolean);
    if (seen.includes(pathname)) return false;
    if (seen.length >= GATE.freePages) return true;
    s.setItem(SEEN, [...seen, pathname].join(" "));
  } catch { /* storage refused: not asked */ }
  return false;
}
