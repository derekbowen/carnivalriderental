/**
 * The sign-up box at the bottom of every public page and the form everybody fills in (founder, 2027-01-02): an email
 * address and why the person is here, so renters, equipment people and lookers never end up on one pile; the second
 * also takes a name and a phone number. Pure; no database.
 */
import { AnswerError } from "../access/qualify";
import { US_STATES } from "../taxonomy";
import { cleanPhone } from "./phone";
import { emailProblem } from "./real-contact";
import { SIGNUP_KINDS, type SignupKind } from "./signup-kinds";

export interface Signup {
  email: string;
  kind: SignupKind;
  state: string | null;
  sourcePath: string | null;
  /** Only from the form everybody fills in (gate.ts). */
  name: string | null;
  phone: string | null;
}

const PROBLEMS: Record<string, string> = { email: "That email address doesn’t look right. Please check it.", kind: "Please pick what you’re here for.", name: "Please tell us your name.", phone: "That phone number doesn’t look right. Please use a real one, with the area code." };
export const signupProblem = (field: string) => PROBLEMS[field] ?? "Please check your answers.";

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Carries its own words for the person: what is wrong differs from one address to the next. */
export class SignupProblem extends AnswerError {
  constructor(field: string, public words: string) { super(field); }
}

export function readSignup(raw: Record<string, unknown>): Signup {
  const email = text(raw.email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) throw new AnswerError("email");
  const wrong = emailProblem(email);
  if (wrong) throw new SignupProblem("email", wrong);
  const everybody = raw.form === "everybody";
  const name = text(raw.name, 80).replace(/\s+/g, " "), phone = everybody ? cleanPhone(text(raw.phone, 40)) : null;
  if (everybody && !/\p{L}{2}/u.test(name)) throw new AnswerError("name");
  if (everybody && !phone) throw new AnswerError("phone");
  const kind = SIGNUP_KINDS.find((k) => k.id === text(raw.kind, 20));
  if (!kind) throw new AnswerError("kind");
  const state = text(raw.state, 2).toUpperCase();
  const from = text(raw.sourcePath, 200);
  return { email, kind: kind.id, state: US_STATES.some((s) => s.abbr.toUpperCase() === state) ? state : null, sourcePath: /^\/(?!\/)[^\s?#]*$/.test(from) ? from : null, name: everybody ? name : null, phone };
}
