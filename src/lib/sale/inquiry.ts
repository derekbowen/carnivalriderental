/** The buyers' form: who wants to buy what, saved for the founder (founder decision 2026-12-31). Pure; no database. */
import { AnswerError, type Option } from "../access/qualify";
import { cleanPhone } from "../leads/phone";
import { US_STATES } from "../taxonomy";
import { sectionById } from "./sections";

export const BUY_BUDGETS: Option[] = [
  { id: "under-5000", label: "Under $5,000" },
  { id: "5000-25000", label: "$5,000 to $25,000" },
  { id: "25000-100000", label: "$25,000 to $100,000" },
  { id: "100000-500000", label: "$100,000 to $500,000" },
  { id: "over-500000", label: "More than $500,000" },
];
export const BUY_TIMINGS: Option[] = [
  { id: "now", label: "Now, if it’s the right one" },
  { id: "season", label: "Before next season" },
  { id: "year", label: "Within a year" },
  { id: "looking", label: "Just looking" },
];
export const BUY_EXPERIENCE: Option[] = [
  { id: "own", label: "I already run rides, games or food" },
  { id: "events", label: "I run events, a park or a venue" },
  { id: "new", label: "I’m new to this" },
];

export const BUY_PAYING: Option[] = [
  { id: "cash", label: "I have the money" },
  { id: "finance", label: "I need financing" },
  { id: "part", label: "Some of each" },
  { id: "unsure", label: "Not sure yet" },
];

export interface Inquiry {
  email: string;
  name: string;
  phone: string;
  organization: string | null;
  wants: string;
  listingId: string | null;
  section: string | null;
  state: string | null;
  budget: string;
  timing: string;
  experience: string;
  paying: string;
  details: string | null;
  sourcePath: string | null;
}

export const labelOf = (options: Option[], id: string) => options.find((o) => o.id === id)?.label ?? id;

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const oneOf = (field: string, v: unknown, options: Option[]) => {
  const id = text(v, 40);
  if (!options.some((o) => o.id === id)) throw new AnswerError(field);
  return id;
};

export function readInquiry(raw: Record<string, unknown>): Inquiry {
  const email = text(raw.email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) throw new AnswerError("email");
  const name = text(raw.name, 120);
  if (!/\p{L}{2}/u.test(name)) throw new AnswerError("name");
  const phone = cleanPhone(text(raw.phone, 40));
  if (!phone) throw new AnswerError("phone");
  const wants = text(raw.wants, 300);
  if (wants.length < 3) throw new AnswerError("wants");
  const state = text(raw.state, 2).toUpperCase();
  const listing = text(raw.listing, 20);
  const from = text(raw.sourcePath, 300);
  return {
    email, name, phone, wants,
    organization: text(raw.organization, 160) || null,
    listingId: /^[a-z]\d{1,12}$/.test(listing) ? listing : null,
    section: sectionById(text(raw.section, 40))?.id ?? null,
    state: US_STATES.some((s) => s.abbr.toUpperCase() === state) ? state : null,
    budget: oneOf("budget", raw.budget, BUY_BUDGETS),
    timing: oneOf("timing", raw.timing, BUY_TIMINGS),
    experience: oneOf("experience", raw.experience, BUY_EXPERIENCE),
    paying: oneOf("paying", raw.paying, BUY_PAYING),
    details: text(raw.details, 1500) || null,
    sourcePath: from.startsWith("/rides-for-sale") ? from : null,
  };
}

const PROBLEMS: Record<string, string> = {
  email: "Check your email address and try again.",
  phone: "Check your phone number. We need a real one, with the area code.",
  name: "Enter your name.",
  wants: "Tell us what you’re looking for.",
};
export const problemText = (field: string) => PROBLEMS[field] ?? "One answer is missing. Please check the form and send it again.";
