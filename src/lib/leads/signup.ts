/**
 * The sign-up box at the bottom of every public page (founder, 2027-01-02): an email address and why the person is
 * here, so renters, equipment people and lookers never end up on one pile. Pure; no database.
 */
import { AnswerError } from "../access/qualify";
import { US_STATES } from "../taxonomy";
import { SIGNUP_KINDS, type SignupKind } from "./signup-kinds";

export interface Signup {
  email: string;
  kind: SignupKind;
  state: string | null;
  sourcePath: string | null;
}

const PROBLEMS: Record<string, string> = { email: "That email address doesn’t look right. Please check it.", kind: "Please pick what you’re here for." };
export const signupProblem = (field: string) => PROBLEMS[field] ?? "Please check your answers.";

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function readSignup(raw: Record<string, unknown>): Signup {
  const email = text(raw.email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) throw new AnswerError("email");
  const kind = SIGNUP_KINDS.find((k) => k.id === text(raw.kind, 20));
  if (!kind) throw new AnswerError("kind");
  const state = text(raw.state, 2).toUpperCase();
  const from = text(raw.sourcePath, 200);
  return { email, kind: kind.id, state: US_STATES.some((s) => s.abbr.toUpperCase() === state) ? state : null, sourcePath: /^\/(?!\/)[^\s?#]*$/.test(from) ? from : null };
}
