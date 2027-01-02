"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ProtectedForm } from "@/components/access/ProtectedForm";
import { isKnown } from "@/lib/leads/gate";
import { SIGNUP_KINDS } from "@/lib/leads/signup-kinds";
import { paths } from "@/lib/seo/routes";
import { US_STATES } from "@/lib/taxonomy/states";

/** Not where somebody is filling in another form or looking at their own list of contacts, nor on the job lists, which ask job seekers themselves. */
const AWAY = /^\/(connect|pass|internal|concierge|signed-up)(\/|$)|^\/rides-for-sale\/(thanks|ad-sent|manage|place-an-ad|financing)$|^\/jobs(\/[a-z-]+)?$/;

/** Top of the footer, on every public page (founder, 2027-01-02): an email and what the person is here for. Nothing is chosen for them, or the lists would be wrong. */
export function EmailSignup() {
  const pathname = usePathname();
  // Filled in after the page is up: fifty state names in the HTML of every page would only repeat themselves to search engines.
  const [states, setStates] = useState<typeof US_STATES>([]);
  useEffect(() => setStates(US_STATES), []);
  // Gone for who already told us more in the form everybody fills in.
  const [known, setKnown] = useState(false);
  useEffect(() => setKnown(isKnown()), [pathname]);
  if (known || AWAY.test(pathname)) return null;
  return (
    <section aria-labelledby="signup-heading" className="border-b border-white/10" data-testid="email-signup" data-chat-clear="">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:py-12">
        <div className="lg:col-span-4">
          <p id="signup-heading" className="font-display text-[26px] font-bold leading-tight text-white sm:text-3xl">Carnival rides in your inbox</p>
          <p className="mt-2 max-w-sm text-white/75">Tell us what you&rsquo;re here for and that&rsquo;s all we send you. Free, and you can stop any time.</p>
        </div>
        <ProtectedForm action="/api/signup" testId="signup-form" className="lg:col-span-8">
          <input type="hidden" name="sourcePath" value={pathname} />
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          <fieldset>
            <legend className="text-[15px] font-semibold text-white">I&rsquo;m here to</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {SIGNUP_KINDS.map((k) => (
                <label key={k.id} className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-white/30 px-3.5 text-base font-semibold text-white hover:border-white has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
                  <input type="radio" name="kind" value={k.id} required className="h-4 w-4 accent-ink" />{k.id === "info" ? "Just look around" : k.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto]">
            <input className="input" name="email" type="email" required maxLength={200} aria-label="Your email" placeholder="Your email" autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
            <select className="input" name="state" defaultValue="" aria-label="Your state (optional)" autoComplete="address-level1">
              <option value="">State (optional)</option>
              {states.map((s) => <option key={s.abbr} value={s.abbr}>{s.name}</option>)}
            </select>
            <button type="submit" className="btn-primary whitespace-nowrap">Sign me up</button>
          </div>
          <p className="mt-3 text-sm text-white/65">We save your email and your answer to write to you about it. <Link href={paths.privacy()} className="underline hover:text-white">Privacy</Link></p>
        </ProtectedForm>
      </div>
    </section>
  );
}
