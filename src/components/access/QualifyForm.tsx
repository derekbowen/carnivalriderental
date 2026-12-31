"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ProtectedForm } from "@/components/access/ProtectedForm";
import { EVENT_TYPES } from "@/lib/access/event-types";
import { BUDGETS, CROWDS, DURATIONS, PERMISSIONS, ROLES, SITES, STAGES, TIMINGS, type Option } from "@/lib/access/qualify";
import { costFor, costText, NO_PRICES, PRICES_CHECKED } from "@/lib/pricing/published-prices";
import { paths } from "@/lib/seo/routes";

export interface RideOption {
  value: string;
  label: string;
}

export interface QualifyFormProps {
  /** Set by the page (a listing or a ride type): the ride question is not asked. */
  locked: { listingId: string | null; rideType: string | null; rideClass: string | null; label: string } | null;
  classOptions: RideOption[];
  typeOptions: RideOption[];
  partyOptions: RideOption[];
  states: { abbr: string; name: string }[];
  prefill: { ride: string; city: string; state: string; locationGuess: boolean; eventType: string; sourcePath: string };
  today: string;
  error: string | null;
  errorField: string | null;
}

/** Which step holds a field, so a refused answer opens the right one. */
const STEP_OF: Record<string, number> = { budget: 1, duration: 1, site: 1, name: 2, phone: 2, email: 2, organization: 2, role: 2, timing: 2, ready: 2, details: 2 };
const FIELD_ERRORS: Record<string, string> = {
  email: "Check your email address and try again.",
  phone: "Check your phone number. It needs 10 digits, with the area code.",
  name: "Enter your name.",
  eventDate: "Choose a date from today on.",
  city: "Enter the event’s city.",
  state: "Choose the event’s state.",
  zip: "A ZIP code has five digits.",
};
const STEPS = ["Your event", "What it costs", "Who to call back"];
/** The answers stay in this browser tab, so looking for a second ride doesn't mean typing them again. */
const MEMORY = "crr-event";
const NOT_REMEMBERED = new Set(["ride", "listingId", "rideType", "rideClass", "sourcePath", "ready"]);

const checkedOn = new Date(`${PRICES_CHECKED}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

function Field({ id, label, hint, wide, children }: { id: string; label: ReactNode; hint?: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label className="label" htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function Pick({ id, label, options, hint, wide, value, onChange, defaultValue = "" }: { id: string; label: string; options: Option[]; hint?: string; wide?: boolean; value?: string; onChange?: (v: string) => void; defaultValue?: string }) {
  return (
    <Field id={id} label={label} hint={hint} wide={wide}>
      <select className="input" id={id} name={id} required {...(onChange ? { value: value ?? "", onChange: (e) => onChange(e.target.value) } : { defaultValue })}>
        <option value="" disabled>Choose</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </Field>
  );
}

const Optional = () => <span className="font-normal text-muted">(optional)</span>;

/**
 * The free search form (founder decision 2026-12-31): the event, what a ride costs, and who is asking. Three steps
 * with JavaScript, one long form without it. The server decides who sees phone numbers (lib/access/qualify.ts);
 * this only says early when an answer will stop them.
 */
export function QualifyForm({ locked, classOptions, typeOptions, partyOptions, states, prefill, today, error, errorField }: QualifyFormProps) {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(errorField ? STEP_OF[errorField] ?? 0 : 0);
  const [ride, setRide] = useState(prefill.ride);
  const [budget, setBudget] = useState("");
  const cost = locked ? costFor(locked.rideType, locked.rideClass) : ride.startsWith("class:") ? costFor(null, ride.slice(6)) : costFor(ride || null, null);
  const chosen = BUDGETS.find((b) => b.id === budget);
  const tooLow = !!chosen && typeof chosen.max === "number" && chosen.max < cost.lowUsd;

  // What they typed for an earlier ride, or before the server sent them back.
  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;
    let saved: Record<string, string> = {};
    try {
      saved = JSON.parse(sessionStorage.getItem(MEMORY) ?? "{}") as Record<string, string>;
    } catch {
      return;
    }
    for (const [name, value] of Object.entries(saved)) {
      if (name === "budget") {
        setBudget(value);
        continue;
      }
      const el = form.elements.namedItem(name);
      if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) || el.type === "hidden") continue;
      const guessed = prefill.locationGuess && (name === "city" || name === "state");
      if (!el.value || guessed || error) el.value = value;
    }
    // Once, on arrival: later changes are the visitor's own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const remember = (form: HTMLFormElement) => {
    const keep = Object.fromEntries([...new FormData(form).entries()].filter(([k, v]) => typeof v === "string" && v && !NOT_REMEMBERED.has(k)));
    try {
      sessionStorage.setItem(MEMORY, JSON.stringify(keep));
    } catch {
      // Private browsing without storage: they type it again.
    }
  };

  const go = (to: number) => {
    setStep(to);
    requestAnimationFrame(() => {
      const top = root.current;
      top?.scrollIntoView({ block: "start" });
      top?.querySelector<HTMLElement>(`[data-step="${to}"] legend`)?.focus();
    });
  };
  const next = () => {
    const fields = root.current?.querySelectorAll<HTMLInputElement>(`[data-step="${step}"] :is(input, select, textarea)`) ?? [];
    for (const el of fields) if (!el.reportValidity()) return;
    const form = root.current?.closest("form");
    if (form) remember(form);
    go(step + 1);
  };
  /** Return in a text field means "next" until the last step, not "send". */
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && step < STEPS.length - 1 && e.target instanceof HTMLInputElement) {
      e.preventDefault();
      next();
    }
  };
  const shown = (n: number) => (step === n ? "" : "js-step hidden");

  return (
    <ProtectedForm action="/api/access/start" testId="connect-form" onSend={remember}>
      {/* Without JavaScript every step is on the page and the last button sends it. */}
      <noscript><style>{`.js-step{display:block!important}.js-only{display:none!important}`}</style></noscript>
      <div ref={root} className="scroll-mt-24" onKeyDown={onKeyDown}>
        <ol className="js-only mb-6 flex gap-2 text-xs font-semibold" aria-label="Steps" data-testid="form-steps">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined} className={`flex-1 border-t-4 pt-2 ${i <= step ? "border-accent" : "border-line text-muted"}`}>{i + 1}. {s}</li>
          ))}
        </ol>
        {error && (
          <p role="alert" className="mb-5 rounded-lg border border-pop/40 bg-pop/10 px-4 py-3 text-sm">
            {error === "invalid" ? (errorField && Object.hasOwn(FIELD_ERRORS, errorField) ? FIELD_ERRORS[errorField] : "One answer is missing. Please check the form and send it again.") : error === "geocode" ? "We couldn’t place that city. Check the spelling and state." : "The search isn’t working right now. Please try again in a minute."}
          </p>
        )}
        {locked?.listingId && <input type="hidden" name="listingId" value={locked.listingId} />}
        {locked?.rideType && <input type="hidden" name="rideType" value={locked.rideType} />}
        {prefill.sourcePath && <input type="hidden" name="sourcePath" value={prefill.sourcePath} />}

        <fieldset data-step="0" className={shown(0)}>
          <legend tabIndex={-1} className="mb-4 text-xl font-bold outline-none">Your event</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {!locked && (
              <Field id="ride" label="What do you want to rent?" wide>
                <select className="input" id="ride" name="ride" value={ride} onChange={(e) => setRide(e.target.value)}>
                  <option value="">Any carnival ride</option>
                  <optgroup label="Kinds of rides">{classOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>
                  <optgroup label="Specific rides">{typeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>
                  <optgroup label="Party rentals">{partyOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>
                </select>
              </Field>
            )}
            <Field id="city" label="Event city"><input className="input" id="city" name="city" required maxLength={80} defaultValue={prefill.city} autoComplete="address-level2" autoCapitalize="words" enterKeyHint="next" /></Field>
            <Field id="state" label="State">
              <select className="input" id="state" name="state" required defaultValue={prefill.state} autoComplete="address-level1">
                <option value="" disabled>Choose</option>
                {states.map((s) => <option key={s.abbr} value={s.abbr}>{s.name}</option>)}
              </select>
            </Field>
            {prefill.locationGuess && <p className="-mt-2 text-xs text-muted sm:col-span-2" data-testid="location-guess">Filled in from your approximate location. Change it if your event is somewhere else.</p>}
            <Field id="eventDate" label="Event date" hint="Not fixed? Put your best guess."><input className="input" id="eventDate" name="eventDate" type="date" min={today} required /></Field>
            <Field id="zip" label={<>ZIP code <Optional /></>}><input className="input" id="zip" name="zip" inputMode="numeric" pattern="\d{5}" maxLength={5} title="Five digits" autoComplete="postal-code" /></Field>
            <Pick id="stage" label="Where are you with this event?" options={STAGES} wide />
            <Pick id="eventType" label="What kind of event?" options={EVENT_TYPES} defaultValue={prefill.eventType} />
            <Pick id="crowd" label="How many people?" options={CROWDS} />
            <Pick id="permission" label="Are you allowed to set up there?" options={PERMISSIONS} wide />
          </div>
          <button type="button" className="js-only btn-primary mt-6 w-full sm:w-auto" onClick={next} data-testid="form-next">Next: what it costs</button>
        </fieldset>

        <fieldset data-step="1" className={`${shown(1)} ${step === 1 ? "" : "mt-8"}`}>
          <legend tabIndex={-1} className="mb-4 text-xl font-bold outline-none">What it costs</legend>
          <div className="rounded-2xl border border-line bg-accent-wash p-5" data-testid="cost-guide">
            <p className="text-sm font-semibold">Renting {cost.noun}</p>
            {cost.companies > 0 && <p className="mt-1 text-3xl font-extrabold" data-testid="cost-range">{costText(cost)}</p>}
            <p className="mt-2 text-sm text-ink-soft">
              {cost.companies === 0 ? NO_PRICES : <>{cost.companies === 1 ? "That’s the price one U.S. rental company publishes" : `That’s what ${cost.companies} U.S. rental companies publish`} for one, for a few hours up to a day, checked {checkedOn}. The operators you call set their own prices.</>}
            </p>
            <p className="mt-3 text-sm font-semibold">Usually on top of that</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink-soft">
              <li>Delivery, by distance</li>
              <li>A generator if the site has no power</li>
              <li>Sales tax, plus permits or insurance papers if your city or venue asks</li>
              <li>A deposit to hold your date</li>
            </ul>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Pick id="budget" label={cost.companies ? "What can you spend on the ride?" : "What can you spend on it?"} options={BUDGETS} value={budget} onChange={setBudget} wide />
            {tooLow && (
              <p role="status" className="rounded-lg border border-pop/40 bg-pop/10 px-4 py-3 text-sm sm:col-span-2" data-testid="budget-low">
                That’s below any price we found for {cost.noun}. We only give out phone numbers when the budget fits the ride, so pick a smaller ride or a higher budget.
              </p>
            )}
            <Pick id="duration" label="How long should it run?" options={DURATIONS} />
            <Pick id="site" label="What will it stand on?" options={SITES} />
          </div>
          <div className="js-only mt-6 flex flex-wrap gap-3">
            <button type="button" className="btn-ghost" onClick={() => go(0)}>Back</button>
            <button type="button" className="btn-primary flex-1 sm:flex-none" onClick={next} data-testid="form-next">Next: about you</button>
          </div>
        </fieldset>

        <fieldset data-step="2" className={`${shown(2)} ${step === 2 ? "" : "mt-8"}`}>
          <legend tabIndex={-1} className="mb-4 text-xl font-bold outline-none">Who to call back</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="name" label="Your name"><input className="input" id="name" name="name" required maxLength={120} autoComplete="name" autoCapitalize="words" enterKeyHint="next" /></Field>
            <Field id="phone" label="Phone"><input className="input" id="phone" name="phone" type="tel" required maxLength={40} autoComplete="tel" inputMode="tel" enterKeyHint="next" /></Field>
            <Field id="email" label="Email" hint="We send you a copy of the contacts."><input className="input" id="email" name="email" type="email" required maxLength={200} autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" /></Field>
            <Field id="organization" label={<>School, church or company <Optional /></>}><input className="input" id="organization" name="organization" maxLength={160} autoComplete="organization" /></Field>
            <Pick id="role" label="Who decides?" options={ROLES} />
            <Pick id="timing" label="When do you want to book?" options={TIMINGS} />
            <Field id="details" label={<>Anything the operator should know? <Optional /></>} wide><textarea className="input min-h-24" id="details" name="details" maxLength={1500} /></Field>
          </div>
          <div role="radiogroup" aria-labelledby="ready-q" className="mt-6 rounded-2xl border border-line-strong p-5">
            <p id="ready-q" className="font-bold">This is a real rental with real money. Are you ready?</p>
            <p className="mt-1 text-sm text-ink-soft">{cost.companies > 0 ? `Expect ${costText(cost)} for ${cost.noun}, plus delivery and extras.` : `You pay the company for ${cost.noun}, plus delivery and extras.`} The numbers we give you belong to working ride companies.</p>
            <label className="mt-4 flex items-start gap-3"><input type="radio" name="ready" value="yes" required className="mt-1 h-5 w-5 shrink-0" /><span>Yes. I have a real event and I’m ready to talk to ride companies.</span></label>
            <label className="mt-3 flex items-start gap-3"><input type="radio" name="ready" value="no" required className="mt-1 h-5 w-5 shrink-0" /><span>Not yet. Tell me what to settle first.</span></label>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="js-only btn-ghost" onClick={() => go(1)}>Back</button>
            <button type="submit" className="btn-primary flex-1 sm:flex-none" data-testid="form-send">Show me who to call</button>
          </div>
          <p className="mt-4 text-xs text-muted" data-testid="form-notice">
            Free. We save your answers, may email you about your event and carnival rides (you can stop those any time), and may pass your request to ride companies that can help, who may call or email you. <Link className="underline" href={paths.privacy()}>Privacy</Link>
          </p>
        </fieldset>
      </div>
    </ProtectedForm>
  );
}
