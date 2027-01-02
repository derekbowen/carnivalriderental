/**
 * Who gets an operator's phone number (founder decision 2026-12-31): the contacts are free, so the form asks for a
 * real event, shows what rides cost, and asks if they are ready. People who aren't are stopped before any contact is
 * shown and told what to settle first. Every answer is saved either way.
 *
 * Pure rules and wording, shared by the form (browser), the start route and the ledger (service.ts). The decision is
 * always made on the server, from the saved answers.
 */
import { costFor, costText, usdText, type CostRange } from "../pricing/published-prices";

export interface Option {
  id: string;
  label: string;
}

/** Budget for the ride, before delivery and extras. `max` null: no upper end; undefined: not set yet. */
export const BUDGETS: (Option & { min: number; max: number | null | undefined; old?: true })[] = [
  { id: "under-1000", label: "Under $1,000", min: 0, max: 999 },
  { id: "1000-2500", label: "$1,000 to $2,500", min: 1000, max: 2500 },
  { id: "2500-5000", label: "$2,500 to $5,000", min: 2500, max: 5000 },
  { id: "5000-10000", label: "$5,000 to $10,000", min: 5000, max: 10000 },
  { id: "10000-20000", label: "$10,000 to $20,000", min: 10000, max: 20000 },
  { id: "20000-30000", label: "$20,000 to $30,000", min: 20000, max: 30000 },
  { id: "over-30000", label: "More than $30,000", min: 30000, max: null },
  // Saved with searches before 2027-01-02 and still accepted; no longer offered.
  { id: "over-20000", label: "More than $20,000", min: 20000, max: null, old: true },
  { id: "none", label: "We haven’t set a budget yet", min: 0, max: undefined },
];

/** The ones the form offers. */
export const BUDGET_CHOICES = BUDGETS.filter((b) => !b.old);

export const STAGES: Option[] = [
  { id: "confirmed", label: "It’s happening: date and place are set" },
  { id: "planning", label: "It’s happening, but the date or place may change" },
  { id: "looking", label: "Just looking, there’s no event yet" },
];

export const CROWDS: (Option & { people: number })[] = [
  { id: "under-100", label: "Under 100 people", people: 50 },
  { id: "100-500", label: "100 to 500 people", people: 100 },
  { id: "500-2000", label: "500 to 2,000 people", people: 500 },
  { id: "2000-10000", label: "2,000 to 10,000 people", people: 2000 },
  { id: "over-10000", label: "More than 10,000 people", people: 10000 },
];

export const DURATIONS: Option[] = [
  { id: "4-hours", label: "Up to 4 hours" },
  { id: "day", label: "One full day" },
  { id: "days", label: "2 or 3 days" },
  { id: "longer", label: "Longer than 3 days" },
];

export const SITES: Option[] = [
  { id: "pavement", label: "Pavement or concrete" },
  { id: "grass", label: "Grass" },
  { id: "dirt", label: "Dirt or gravel" },
  { id: "indoors", label: "Indoors" },
  { id: "unsure", label: "Not sure yet" },
];

export const PERMISSIONS: Option[] = [
  { id: "yes", label: "Yes, it’s ours or the owner said yes" },
  { id: "asking", label: "We’re asking now" },
  { id: "no", label: "No, we don’t have a place yet" },
];

export const ROLES: Option[] = [
  { id: "decide", label: "I decide and sign" },
  { id: "committee", label: "A group decides, and I’m on it" },
  { id: "collect", label: "I collect quotes for someone else" },
];

export const TIMINGS: Option[] = [
  { id: "now", label: "As soon as I like a quote" },
  { id: "month", label: "Within a month" },
  { id: "later", label: "Later than that" },
];

export type Reason = "not_ready" | "no_event" | "no_date" | "no_budget" | "low_budget" | "no_place";

/** Answers as they are stored (access_event_requests.answers_json). Option ids, not labels. */
export interface Answers {
  stage: string;
  crowd: string;
  duration: string;
  site: string;
  permission: string;
  budget: string;
  role: string;
  timing: string;
  ready: boolean;
  details: string | null;
}

const CHOICES: Record<Exclude<keyof Answers, "ready" | "details">, Option[]> = {
  stage: STAGES, crowd: CROWDS, duration: DURATIONS, site: SITES, permission: PERMISSIONS, budget: BUDGETS, role: ROLES, timing: TIMINGS,
};

/** "How they answered", for the team: question and the words the person picked. */
export const ANSWER_LABELS: Record<keyof typeof CHOICES, string> = {
  stage: "Event", crowd: "Crowd", duration: "How long", site: "Surface", permission: "Allowed to use the place", budget: "Budget for the ride", role: "Role", timing: "Wants to book",
};
export const answerRows = (a: Answers): [string, string][] => [
  ...(Object.keys(CHOICES) as (keyof typeof CHOICES)[]).map((k): [string, string] => [ANSWER_LABELS[k], CHOICES[k].find((o) => o.id === a[k])?.label ?? a[k]]),
  ["Says they’re ready", a.ready ? "Yes" : "Not yet"],
  ...(a.details ? [["In their words", a.details] as [string, string]] : []),
];
export const budgetLabel = (id: string | null | undefined): string | null => BUDGETS.find((b) => b.id === id)?.label ?? null;

/** A US or Canadian number as "(512) 555-0142", or null when it can't be one. */
export function cleanPhone(raw: string): string | null {
  const digits = raw.replace(/(ext|x)\.?\s*\d+\s*$/i, "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(digits) || /^(\d)\1{9}$/.test(digits)) return null;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export interface Person {
  name: string;
  phone: string;
  organization: string | null;
}

/** The field that is wrong, so the form can say which one. */
export class AnswerError extends Error {
  constructor(public field: string) {
    super(`${field}: please answer this`);
  }
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Reads the qualifying part of the form. Null when the post has none of it (the chat, older pages). */
export function readAnswers(raw: Record<string, unknown>): { person: Person; answers: Answers } | null {
  if (raw.ready === undefined && raw.budget === undefined) return null;
  const name = text(raw.name, 120);
  if (!/\p{L}{2}/u.test(name)) throw new AnswerError("name");
  const phone = cleanPhone(text(raw.phone, 40));
  if (!phone) throw new AnswerError("phone");
  const pick = (k: keyof typeof CHOICES) => {
    const id = text(raw[k], 40);
    if (!CHOICES[k].some((o) => o.id === id)) throw new AnswerError(k);
    return id;
  };
  const ready = text(raw.ready, 5);
  if (ready !== "yes" && ready !== "no") throw new AnswerError("ready");
  return {
    person: { name, phone, organization: text(raw.organization, 160) || null },
    answers: { stage: pick("stage"), crowd: pick("crowd"), duration: pick("duration"), site: pick("site"), permission: pick("permission"), budget: pick("budget"), role: pick("role"), timing: pick("timing"), ready: ready === "yes", details: text(raw.details, 1500) || null },
  };
}

/** What still stands between this person and the phone numbers. Empty: they're ready. */
export function reasonsNotReady(a: Answers, event: { eventDate: string | null; rideType: string | null; rideClass: string | null }): Reason[] {
  const reasons: Reason[] = [];
  if (a.stage === "looking") reasons.push("no_event");
  if (!event.eventDate) reasons.push("no_date");
  if (a.permission === "no") reasons.push("no_place");
  const budget = BUDGETS.find((b) => b.id === a.budget);
  if (!budget || budget.max === undefined) reasons.push("no_budget");
  else if (budget.max !== null && budget.max < costFor(event.rideType, event.rideClass).lowUsd) reasons.push("low_budget");
  if (!a.ready) reasons.push("not_ready");
  return reasons;
}

/** What to settle first, one line per reason, for the page that stops them. */
export function whatToSettle(reason: Reason, cost: CostRange): { title: string; text: string } {
  switch (reason) {
    case "no_event":
      return { title: "Have a real event", text: "Ride companies quote for a date and a place. Come back when you know what you’re planning." };
    case "no_date":
      return { title: "Pick a date", text: "A best guess is fine. The date decides which rides are free and how far they travel." };
    case "no_place":
      return { title: "Find a place for it", text: "Rides come on trucks and need clear, level ground, and the owner has to say yes." };
    case "no_budget":
      return { title: "Set a budget", text: cost.known ? `Plan on ${costText(cost)} for ${cost.noun}, before delivery and extras.` : `Decide what you can spend on ${cost.noun}, with delivery on top. Companies ask, and it decides what they offer you.` };
    case "low_budget":
      return { title: "Raise the budget or pick a smaller ride", text: `Renting ${cost.noun} starts at about ${usdText(cost.lowUsd)}, before delivery and extras.` };
    case "not_ready":
      return { title: "Be ready to talk", text: "The operators are working companies. Call them when you can answer their questions and make a decision." };
  }
}
