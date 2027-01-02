"use client";

import Link from "next/link";
import { ProtectedForm } from "@/components/access/ProtectedForm";
import { Pick } from "@/components/sale/BuyerForm";
import type { Option } from "@/lib/access/qualify";
import { paths } from "@/lib/seo/routes";

interface State { abbr: string; name: string }
const Text = ({ id, name, label, optional, hint, ...rest }: { id: string; name: string; label: string; optional?: boolean; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div>
    <label className="label" htmlFor={id}>{label}{optional && <span className="font-normal text-muted"> (optional)</span>}</label>
    <input className="input" id={id} name={name} required={!optional} {...rest} />
    {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
  </div>
);
const StatePick = ({ id, label, states, optional }: { id: string; label: string; states: State[]; optional?: boolean }) => (
  <div>
    <label className="label" htmlFor={id}>{label}{optional && <span className="font-normal text-muted"> (optional)</span>}</label>
    <select className="input" id={id} name="state" required={!optional} defaultValue="" autoComplete="address-level1">
      <option value="" disabled={!optional}>Choose</option>
      {states.map((s) => <option key={s.abbr} value={s.abbr}>{s.name}</option>)}
    </select>
  </div>
);
const Person = ({ prefix }: { prefix: string }) => (
  <>
    <Text id={`${prefix}-name`} name="name" label="Your name" maxLength={120} autoComplete="name" autoCapitalize="words" />
    <Text id={`${prefix}-phone`} name="phone" label="Phone" type="tel" maxLength={40} autoComplete="tel" inputMode="tel" />
    <Text id={`${prefix}-email`} name="email" label="Email" type="email" maxLength={200} autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
  </>
);

/** "Post a job": free, checked by a person before it goes up (api/jobs/post). */
export function PostJobForm({ kinds, per, yesNo, states }: { kinds: Option[]; per: Option[]; yesNo: Option[]; states: State[] }) {
  return (
    <ProtectedForm action="/api/jobs/post" testId="post-job-form">
      <h2 className="text-xl">The job</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Text id="j-title" name="title" label="Name of the job" minLength={3} maxLength={100} placeholder="For example: Ride operator for the 2027 season" /></div>
        <Pick id="j-kind" name="kind" label="Kind of work" options={kinds} />
        <Text id="j-openings" name="openings" label="How many people do you need?" optional inputMode="numeric" maxLength={6} placeholder="5" />
        <fieldset className="grid grid-cols-2 gap-4 sm:col-span-2 sm:grid-cols-3">
          <Text id="j-pay-from" name="payFrom" label="Pay from ($)" inputMode="decimal" maxLength={20} placeholder="14" />
          <Text id="j-pay-to" name="payTo" label="to ($)" optional inputMode="decimal" maxLength={20} placeholder="18" />
          <div className="max-sm:col-span-2"><Pick id="j-per" name="per" label="Per" options={per} /></div>
        </fieldset>
        <Text id="j-city" name="city" label="Town" maxLength={80} autoComplete="address-level2" hint="Where the job is, or where the show is based." />
        <StatePick id="j-state" label="State" states={states} />
        <Pick id="j-travels" name="travels" label="Does the job travel with the show?" options={yesNo} />
        <Pick id="j-housing" name="housing" label="Do you provide a place to sleep?" options={yesNo} />
        <Text id="j-starts" name="starts" label="First day" optional type="date" />
        <Text id="j-company" name="company" label="Company name" optional maxLength={120} autoComplete="organization" hint="Shown on the ad. Leave it empty to keep it off." />
        <div className="sm:col-span-2">
          <label className="label" htmlFor="j-details">Tell people about the work</label>
          <textarea className="input min-h-40" id="j-details" name="details" required minLength={20} maxLength={3000} placeholder="What they do all day, hours and days off, what you teach them, what they need to bring, where the season goes." />
          <p className="mt-1 text-xs text-muted">Leave out phone numbers, email addresses and websites. We take them out anyway.</p>
        </div>
      </div>
      <h2 className="mt-8 text-xl">Where the answers go</h2>
      <p className="mt-1 text-sm text-ink-soft">This stays off the page. People apply on the ad, and their name, phone and answers come to your email.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2"><Person prefix="j" /></div>
      <label className="mt-6 flex items-start gap-3 text-sm"><input className="mt-1 h-4 w-4 shrink-0" type="checkbox" name="fair" value="yes" required /> <span>This is a real, paid job, what I wrote is true, nobody pays to apply or to work here, and I don&rsquo;t pick people by race, sex, age, religion or where their family is from.</span></label>
      <button type="submit" className="btn-primary mt-5 w-full sm:w-auto">Send my job</button>
      <p className="mt-3 text-xs text-muted">Free. We save this to run your ad and email you about it. <Link className="underline" href={paths.privacy()}>Privacy</Link></p>
    </ProtectedForm>
  );
}

/** "Put your name down": somebody who wants to work at a carnival, on their own email list (api/signup, signup-kinds.ts). */
export function WorkSignup({ page, states }: { page: string; states: State[] }) {
  return (
    <ProtectedForm action="/api/signup" testId="work-signup">
      <input type="hidden" name="form" value="everybody" />
      <input type="hidden" name="kind" value="work" />
      <input type="hidden" name="sourcePath" value={page} />
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="grid gap-4 sm:grid-cols-2"><Person prefix="w" /><StatePick id="w-state" label="Your state" states={states} optional /></div>
      <button type="submit" className="btn-primary mt-5 w-full sm:w-auto">Put my name down</button>
      <p className="mt-3 text-xs text-muted">We may email or call you about carnival jobs, nothing else. No texts, and you can stop it any time. We don&rsquo;t pass your name on. <Link className="underline" href={paths.privacy()}>Privacy</Link></p>
    </ProtectedForm>
  );
}

/** "Apply": the answers go to the employer's email (api/jobs/apply). */
export function ApplyForm({ jobId, states, yesNo, experience, startWhen }: { jobId: string; states: State[]; yesNo: Option[]; experience: Option[]; startWhen: Option[] }) {
  return (
    <ProtectedForm action="/api/jobs/apply" testId="apply-form">
      <input type="hidden" name="job" value={jobId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Person prefix="a" />
        <StatePick id="a-state" label="Your state" states={states} optional />
        <Pick id="a-adult" name="adult" label="Are you 18 or older?" options={yesNo} />
        <Pick id="a-experience" name="experience" label="Worked at a carnival before?" options={experience} />
        <Pick id="a-start" name="startWhen" label="When can you start?" options={startWhen} />
        <div className="sm:col-span-2"><label className="label" htmlFor="a-details">Anything they should know? <span className="font-normal text-muted">(optional)</span></label><textarea className="input min-h-24" id="a-details" name="details" maxLength={1500} /></div>
      </div>
      <button type="submit" className="btn-primary mt-5 w-full sm:w-auto">Apply for this job</button>
      <p className="mt-3 text-xs text-muted">Your answers go to the employer, who may call or email you, and we keep a copy. Never give a Social Security number or bank details before you are hired, and never pay for a job. <Link className="underline" href={paths.privacy()}>Privacy</Link></p>
    </ProtectedForm>
  );
}
