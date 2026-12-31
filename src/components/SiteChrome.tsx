import Link from "next/link";
import { MobileMenu } from "./MobileMenu";
import { FacebookIcon, InstagramIcon, YoutubeIcon } from "lucide-react";
import { appEnv, BRAND, publicIndexingEnabled, SOCIAL_LINKS } from "@/lib/config";
import { FOOTER_CITIES, FOOTER_EVENTS, FOOTER_RIDE_TYPES, FOOTER_STATES, type FooterLink } from "@/lib/seo/footer-links";
import { paths } from "@/lib/seo/routes";

export function EnvBanner() {
  if (appEnv() === "production" && publicIndexingEnabled()) return null;
  return (
    <div className="bg-ink px-4 py-1.5 text-center text-xs text-white/85">
      <strong className="font-semibold text-accent">Preview</strong> · not yet indexed by search engines · ride listings are drawn from operators&rsquo; public information and are unconfirmed · payments are in test mode (no real charges)
    </div>
  );
}

function Logo({ dark = false }: { dark?: boolean }) {
  // Founder's logo (public/brand); the .webp files are the .png originals at twice the size shown. The dark variant has white lettering for the navy footer.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={dark ? "/brand/logo-on-dark.webp" : "/brand/logo-header.webp"} alt={BRAND.name} width={127} height={48} loading={dark ? "lazy" : undefined} className="h-12 w-auto" />
  );
}

const NAV = [
  { href: paths.search(), label: "Find a ride" },
  { href: paths.rides(), label: "Ride types" },
  { href: paths.occasions(), label: "Events" },
  { href: paths.directory(), label: "Locations" },
  { href: paths.guide("how-to-rent-carnival-rides"), label: "How to rent" },
];

export function SiteHeader() {
  return (
    <header className="safe-top sticky top-0 z-40 border-b border-line bg-surface">
      <div className="awning h-1.5" aria-hidden="true" />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <Link href="/" aria-label={`${BRAND.name} home`}><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="whitespace-nowrap text-sm text-ink-soft transition-colors hover:text-ink">{n.label}</Link>)}
          <Link href={paths.connect()} className="btn-primary !px-4 !py-2 text-sm">Connect with operators</Link>
        </nav>
        <MobileMenu links={NAV} cta={{ href: paths.connect(), label: "Connect with operators" }} />
      </div>
    </header>
  );
}

const SUPPORT_EMAIL = `support@${BRAND.domain}`;
const SOCIAL_ICONS: Record<(typeof SOCIAL_LINKS)[number]["name"], typeof FacebookIcon> = { Facebook: FacebookIcon, Instagram: InstagramIcon, YouTube: YoutubeIcon };

/**
 * Independent security scan of the public site (docs/SECURITY_SCAN_2026-10-15.md). The badge image and
 * the verification page are served by the scanner, so each page view makes one request to that host.
 */
const VAS_SCAN = "0ea8a509a017260c07e6eb10dba2ffc24e3951eaf8508d930bef2ca3b2b8e13e";
const VAS_VERIFY_URL = `https://vibeappscanner.com/verify/${VAS_SCAN}`;
const VAS_BADGE_URL = `https://api.vibeappscanner.com/badge/${VAS_SCAN}.svg`;

function FooterColumn({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <div>
      <p className="font-semibold text-accent">{title}</p>
      <ul className="mt-3 space-y-2 text-white/75">
        {links.map((l) => (
          <li key={l.href}><Link className="hover:text-white" href={l.href}>{l.label}</Link></li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="safe-bottom mt-24 bg-ink text-white">
      <div className="awning h-3" aria-hidden="true" />
      {/* Operator side, on every page (mirrored by operatorProgramNode in every JSON-LD graph). */}
      <div data-testid="operator-strip" className="border-b border-white/10">
        <p className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-4 text-sm text-white/80 sm:px-6 lg:px-10">
          <strong className="text-white">Own or operate carnival rides?</strong>
          <span>Claim your free listing, keep your information accurate, and hear directly from customers looking for equipment like yours.</span>
          <Link href={paths.operators()} className="font-semibold text-accent hover:underline">Claim or list your rides →</Link>
        </p>
      </div>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-10">
        <div className="lg:col-span-4">
          <Logo dark />
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70">
            Carnival ride rentals from independent operators across the U.S. Find the ride, compare nearby options, then connect directly with the operator who lists it.
          </p>
          <p className="mt-5 text-sm text-white/70">
            Questions? <a className="font-semibold text-white hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </p>
          <ul className="mt-5 flex gap-2" aria-label="Follow us" data-testid="social-links">
            {SOCIAL_LINKS.map((s) => {
              const Icon = SOCIAL_ICONS[s.name];
              return (
                <li key={s.name}>
                  <a href={s.href} target="_blank" rel="me noopener noreferrer" aria-label={`${BRAND.name} on ${s.name}`} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:border-white hover:text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </a>
                </li>
              );
            })}
          </ul>
          <Link href={paths.connect()} className="btn-primary mt-5 inline-flex">Connect with operators</Link>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-4 lg:col-span-8">
          <FooterColumn title="Ride types" links={FOOTER_RIDE_TYPES} />
          <FooterColumn title="Popular cities" links={FOOTER_CITIES} />
          <FooterColumn title="Events" links={FOOTER_EVENTS} />
          <FooterColumn
            title="Carnival Ride Rental"
            links={[
              { href: paths.search(), label: "Find a ride" },
              { href: paths.guide("how-to-rent-carnival-rides"), label: "How to rent carnival rides" },
              { href: paths.guide("ride-owner-vs-rental-broker"), label: "Ride owner vs. rental broker" },
              { href: paths.guide("carnival-ride-space-requirements"), label: "Ride space requirements" },
              { href: paths.guide("carnival-ride-height-requirements"), label: "Ride height requirements" },
              { href: "/#how-it-works", label: "How it works" },
              { href: paths.about(), label: "About us" },
              { href: paths.operators(), label: "For ride operators" },
              { href: paths.directory(), label: "Site directory" },
              { href: paths.contact(), label: "Contact" },
              { href: paths.accessPolicy(), label: "Event Access policy" },
              { href: paths.terms(), label: "Terms of Use" },
              { href: paths.privacy(), label: "Privacy" },
              { href: paths.accessibility(), label: "Accessibility" },
            ]}
          />
        </nav>
      </div>
      <nav aria-label="Browse locations" className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
          <p className="text-sm font-semibold text-accent">Carnival ride rentals by state</p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-white/65">
            {FOOTER_STATES.map((l) => (
              <li key={l.href}><Link className="hover:text-white" href={l.href}>{l.label}</Link></li>
            ))}
            <li><Link className="font-semibold text-accent hover:underline" href={paths.directory()}>All locations →</Link></li>
          </ul>
        </div>
      </nav>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <p className="text-xs text-white/60">
            {BRAND.name} is owned and operated by {BRAND.legalEntity}. Ride operators listed here are independent businesses. Event Access is a one-time fee for direct operator contact details; the rental itself, including price, availability, contract and payment, is agreed directly with the operator.
          </p>
          <a href={VAS_VERIFY_URL} target="_blank" rel="noopener noreferrer" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={VAS_BADGE_URL} alt="Audited by VAS" width={150} height={36} loading="lazy" />
          </a>
        </div>
      </div>
    </footer>
  );
}
