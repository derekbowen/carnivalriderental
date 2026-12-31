"use client";

import Link from "next/link";
import { ProtectedForm } from "@/components/access/ProtectedForm";
import type { Option } from "@/lib/access/qualify";
import { paths } from "@/lib/seo/routes";
import { Pick } from "./BuyerForm";
import { PhotoField } from "./PhotoField";

const Text = ({ id, name, label, optional, ...rest }: { id: string; name: string; label: string; optional?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div>
    <label className="label" htmlFor={id}>{label}{optional && <span className="font-normal text-muted"> (optional)</span>}</label>
    <input className="input" id={id} name={name} required={!optional} {...rest} />
  </div>
);

/** "Place an ad": free, checked by a person before it goes up (api/sale/ads). */
export function SellerForm({ sections, states, conditions, maxPhotos }: { sections: Option[]; states: { abbr: string; name: string }[]; conditions: Option[]; maxPhotos: number }) {
  return (
    <ProtectedForm action="/api/sale/ads" testId="seller-form">
      <h2 className="text-xl">What you&rsquo;re selling</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Text id="s-title" name="title" label="Name of the ad" minLength={3} maxLength={110} placeholder="For example: 1998 Chance Zipper on trailer" /></div>
        <Pick id="s-section" name="section" label="Section" options={sections} />
        <Pick id="s-condition" name="condition" label="New or used?" options={conditions} />
        <Text id="s-price" name="price" label="Price in dollars" optional inputMode="decimal" maxLength={20} placeholder="Empty means “Ask the seller”" />
        <Text id="s-video" name="video" label="Link to a video" optional type="url" maxLength={320} placeholder="https://www.youtube.com/…" />
        <Text id="s-city" name="city" label="Town it’s in" maxLength={80} autoComplete="address-level2" />
        <div>
          <label className="label" htmlFor="s-state">State it&rsquo;s in</label>
          <select className="input" id="s-state" name="state" required defaultValue="" autoComplete="address-level1">
            <option value="" disabled>Choose</option>
            {states.map((s) => <option key={s.abbr} value={s.abbr}>{s.name}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="s-details">Tell buyers about it</label>
          <textarea className="input min-h-40" id="s-details" name="details" required minLength={20} maxLength={3000} placeholder="Maker, model, year and serial number. Condition, last inspection, what’s included, why you’re selling." />
          <p className="mt-1 text-xs text-muted">Leave out phone numbers, email addresses and websites. We take them out anyway.</p>
        </div>
        <PhotoField id="s-photos" max={maxPhotos} />
      </div>
      <h2 className="mt-8 text-xl">How buyers&rsquo; answers reach you</h2>
      <p className="mt-1 text-sm text-ink-soft">None of this is on the page. A buyer fills in a form with their budget and phone number first, and that goes straight to your email.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Text id="s-name" name="name" label="Your name" maxLength={120} autoComplete="name" autoCapitalize="words" />
        <Text id="s-phone" name="phone" label="Phone" type="tel" maxLength={40} autoComplete="tel" inputMode="tel" />
        <Text id="s-email" name="email" label="Email" type="email" maxLength={200} autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <Text id="s-organization" name="organization" label="Company" optional maxLength={160} autoComplete="organization" />
      </div>
      <label className="mt-6 flex items-start gap-3 text-sm"><input className="mt-1 h-4 w-4 shrink-0" type="checkbox" name="rights" value="yes" required /> <span>I own this or may sell it, what I wrote is true, and the photos are mine to use here.</span></label>
      <button type="submit" className="btn-primary mt-5 w-full sm:w-auto">Send my ad</button>
      <p className="mt-3 text-xs text-muted">Free. We save this and may email you about buyers and selling equipment (you can stop those any time). <Link className="underline" href={paths.privacy()}>Privacy</Link></p>
    </ProtectedForm>
  );
}
