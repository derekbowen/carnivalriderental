"use client";

import Link from "next/link";
import { ProtectedForm } from "@/components/access/ProtectedForm";
import type { Option } from "@/lib/access/qualify";
import { paths } from "@/lib/seo/routes";

export interface BuyerFormProps {
  listingId?: string;
  section?: string;
  wants?: string;
  sourcePath: string;
  states: { abbr: string; name: string }[];
  budgets: Option[];
  timings: Option[];
  experience: Option[];
  paying: Option[];
  /** Already chosen on the financing page. */
  payingDefault?: string;
}

export const Pick = ({ id, name, label, options, chosen = "" }: { id: string; name: string; label: string; options: Option[]; chosen?: string }) => (
  <div>
    <label className="label" htmlFor={id}>{label}</label>
    <select className="input" id={id} name={name} required defaultValue={chosen}>
      <option value="" disabled>Choose</option>
      {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
    </select>
  </div>
);

/** "Tell us what you want to buy": saved for the founder, who follows up by hand (api/sale/inquiry). */
export function BuyerForm({ listingId, section, wants, sourcePath, states, budgets, timings, experience, paying, payingDefault }: BuyerFormProps) {
  return (
    <ProtectedForm action="/api/sale/inquiry" testId="buyer-form">
      <input type="hidden" name="sourcePath" value={sourcePath} />
      {listingId && <input type="hidden" name="listing" value={listingId} />}
      {section && <input type="hidden" name="section" value={section} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label" htmlFor="b-wants">What are you looking for?</label><input className="input" id="b-wants" name="wants" required minLength={3} maxLength={300} defaultValue={wants} placeholder="For example: a used carousel on a trailer" /></div>
        <Pick id="b-budget" name="budget" label="What can you spend?" options={budgets} />
        <Pick id="b-timing" name="timing" label="When do you want to buy?" options={timings} />
        <Pick id="b-experience" name="experience" label="Which one are you?" options={experience} />
        <Pick id="b-paying" name="paying" label="How will you pay?" options={paying} chosen={payingDefault} />
        <div>
          <label className="label" htmlFor="b-state">Your state <span className="font-normal text-muted">(optional)</span></label>
          <select className="input" id="b-state" name="state" defaultValue="" autoComplete="address-level1">
            <option value="">Choose</option>
            {states.map((s) => <option key={s.abbr} value={s.abbr}>{s.name}</option>)}
          </select>
        </div>
        <div><label className="label" htmlFor="b-name">Your name</label><input className="input" id="b-name" name="name" required maxLength={120} autoComplete="name" autoCapitalize="words" /></div>
        <div><label className="label" htmlFor="b-phone">Phone</label><input className="input" id="b-phone" name="phone" type="tel" required maxLength={40} autoComplete="tel" inputMode="tel" /></div>
        <div><label className="label" htmlFor="b-email">Email</label><input className="input" id="b-email" name="email" type="email" required maxLength={200} autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} /></div>
        <div><label className="label" htmlFor="b-organization">Company <span className="font-normal text-muted">(optional)</span></label><input className="input" id="b-organization" name="organization" maxLength={160} autoComplete="organization" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="b-details">Anything else? <span className="font-normal text-muted">(optional)</span></label><textarea className="input min-h-24" id="b-details" name="details" maxLength={1500} /></div>
      </div>
      <button type="submit" className="btn-primary mt-5 w-full sm:w-auto">Send what I need</button>
      <p className="mt-3 text-xs text-muted">
        Free. We save this, may email you about equipment for sale (you can stop those any time), and may pass it to sellers who have what you want, who may call or email you. <Link className="underline" href={paths.privacy()}>Privacy</Link>
      </p>
    </ProtectedForm>
  );
}
