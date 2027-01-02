/**
 * The form everybody has to fill in (founder, 2027-01-02: "a form that pops up that they're required to fill out [...] you
 * got to give us something"). The page somebody lands on is free; the next one asks. Search engines keep nothing
 * between pages, so to them every page is the first: nobody is treated by what they are. Browser only.
 */
export const GATE = { enabled: true, freePages: 1 };

const KNOWN = "crr_known", SEEN = "crr_seen", ME = "crr_me";
/**
 * Sent by every route that saves a person. Safari wipes what a page writes itself after seven days without a visit; a
 * cookie from the server stays (browsers allow 400 days). It says only "has filled it in": no name, no number.
 */
export const knownCookie = (secure = process.env.APP_ENV !== "development"): string => `${KNOWN}=1; Path=/; Max-Age=34560000; SameSite=Lax${secure ? "; Secure" : ""}`;

/** Never asked here: what people must be able to read first, ride operators, and pages with a form of their own. */
const OPEN = /^\/(privacy|terms|accessibility|access-policy|how-we-collect-data|contact|photo-credits|operators|connect|pass|internal|concierge|signed-up|preview)(\/|$)|^\/rides-for-sale\/(thanks|ad-sent|manage|place-an-ad|financing)$|^\/jobs\/(post|posted|sent|manage)$/;
export const isOpenPage = (pathname: string) => OPEN.test(pathname);

/** A browser that refuses storage is never asked: it could not remember the answer either. */
const store = (): Storage | null => { try { return window.localStorage; } catch { return null; } };

const cookies = (): string => { try { return document.cookie; } catch { return ""; } };
export const isKnown = (s: Pick<Storage, "getItem"> | null = store(), jar: string = cookies()): boolean => {
  if (jar.split("; ").includes(`${KNOWN}=1`)) return true;
  try { return s?.getItem(KNOWN) === "1"; } catch { return false; }
};
/** After this form, or a longer one that asks the same and more (find operators, want to buy, place an ad, jobs). */
export function remember(said?: FormData, s: Pick<Storage, "setItem"> | null = store()): void {
  try {
    s?.setItem(KNOWN, "1");
    const me = Object.fromEntries(CONTACT.map((k) => [k, said?.get(k)]).filter(([, v]) => typeof v === "string" && v));
    if (Object.keys(me).length) s?.setItem(ME, JSON.stringify(me));
  } catch { /* asked again next time */ }
}

/** Typed once: name, phone and email stay in this browser and are filled in on the longer forms. */
const CONTACT = ["name", "phone", "email"] as const;
export function fillIn(form: HTMLFormElement, s: Pick<Storage, "getItem"> | null = store()): void {
  try {
    const me = JSON.parse(s?.getItem(ME) ?? "{}") as Record<string, unknown>;
    for (const k of CONTACT) {
      const el = form.elements.namedItem(k);
      if (el instanceof HTMLInputElement && el.type !== "hidden" && !el.value && typeof me[k] === "string") el.value = me[k];
    }
  } catch { /* they type it */ }
}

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
