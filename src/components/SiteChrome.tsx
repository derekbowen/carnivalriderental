import Link from "next/link";
import { EmailSignup } from "@/components/EmailSignup";
import { HeaderNav, OnSide, SideTabs, type SiteSide } from "./HeaderNav";
import { FacebookIcon, InstagramIcon, YoutubeIcon } from "lucide-react";
import { appEnv, BRAND, publicIndexingEnabled, SOCIAL_LINKS } from "@/lib/config";
import { CTA_LABEL } from "@/lib/access/free-copy";
import { FOOTER_CITIES, FOOTER_COUNTS, FOOTER_EVENTS, FOOTER_FAIRS, FOOTER_GUIDES, FOOTER_INDUSTRY, FOOTER_JOBS, FOOTER_PARTY, FOOTER_RIDE_TYPES, FOOTER_STATES, type FooterLink } from "@/lib/seo/footer-links";
import { LISTS } from "@/lib/industry";
import { SALE_SECTIONS } from "@/lib/sale/sections";
import { paths } from "@/lib/seo/routes";

export function EnvBanner() {
  if (appEnv() === "production" && publicIndexingEnabled()) return null;
  return (
    <div className="bg-ink px-4 py-1.5 text-center text-xs text-white/85">
      <strong className="font-semibold text-accent">Preview</strong> · not yet indexed by search engines · ride listings are drawn from operators&rsquo; public information and are unconfirmed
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
  { href: paths.rentals(), label: "Party rentals" },
  { href: paths.occasions(), label: "Events" },
  { href: paths.directory(), label: "Locations" },
  { href: paths.guide("how-to-rent-carnival-rides"), label: "How to rent" },
];

/** Renting and buying are two separate sides of the site (founder, 2026-12-31): own tab, own menu, own pages. So are the industry directory (2027-01-01) and the fairs and the jobs (2027-01-02). */
const SIDES: SiteSide[] = [
  { root: null, tab: { href: paths.home(), label: "Rent rides" }, links: NAV, cta: { href: paths.connect(), label: CTA_LABEL } },
  {
    root: paths.sale(),
    tab: { href: paths.sale(), label: "Rides for sale", short: "For sale" },
    links: [...["carnival-rides", "kiddie-rides", "games", "food-stands"].map((id) => SALE_SECTIONS.find((x) => x.id === id)!).map((x) => ({ href: paths.saleSection(x.id), label: x.menu })), { href: paths.sale(), label: "All sections" }, { href: paths.salePlaceAd(), label: "Place an ad" }],
    cta: { href: `${paths.sale()}#wanted`, label: "Tell us what you need" },
  },
  {
    root: paths.fairs(),
    tab: { href: paths.fairs(), label: "Fairs" },
    links: [{ href: `${paths.fairs()}#coming-up`, label: "Coming up" }, { href: `${paths.fairs()}#states`, label: "By state" }, { href: `${paths.fairs()}#running-one`, label: "Running a fair?" }],
    cta: { href: paths.contact(), label: "Add your fair" },
  },
  {
    root: paths.jobs(),
    tab: { href: paths.jobs(), label: "Jobs" },
    links: [{ href: paths.jobs(), label: "All jobs" }, { href: `${paths.jobs()}#by-state`, label: "By state" }],
    cta: { href: paths.postJob(), label: "Post a job" },
  },
  {
    root: paths.industry(),
    tab: { href: paths.industry(), label: "Industry" },
    links: [{ href: paths.industryList("amusement-parks"), label: "Amusement parks" }, ...LISTS.map((l) => ({ href: paths.industryList(l.id), label: l.label }))],
    cta: { href: paths.contact(), label: "Get listed" },
  },
];

export function SiteHeader() {
  return (
    <>
    {/* The tabs scroll away on purpose: on a phone the menu below is all that stays. */}
    <SideTabs sides={SIDES} />
    <header className="safe-top sticky top-0 z-40 border-b border-line bg-surface">
      <div className="awning h-1.5" aria-hidden="true" />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <Link href="/" aria-label={`${BRAND.name} home`}><Logo /></Link>
        <HeaderNav sides={SIDES} />
      </div>
    </header>
    </>
  );
}

const SUPPORT_EMAIL = `support@${BRAND.domain}`;
const SOCIAL_ICONS: Record<(typeof SOCIAL_LINKS)[number]["name"], typeof FacebookIcon> = { Facebook: FacebookIcon, Instagram: InstagramIcon, YouTube: YoutubeIcon };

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

const Rent = ({ children }: { children: React.ReactNode }) => <OnSide only="rent" saleRoot={paths.sale()}>{children}</OnSide>;
const Sale = ({ children }: { children: React.ReactNode }) => <OnSide only="sale" saleRoot={paths.sale()}>{children}</OnSide>;
/** The pages about us, the same on both sides. The small print stands in the last line. */
const COMPANY_LINKS: FooterLink[] = [{ href: paths.about(), label: "About us" }, { href: paths.contact(), label: "Contact" }];
const LEGAL_LINKS: FooterLink[] = [
  { href: paths.terms(), label: "Terms of Use" },
  { href: paths.privacy(), label: "Privacy" },
  { href: paths.howWeCollect(), label: "How we collect data" },
  { href: paths.accessibility(), label: "Accessibility" },
  { href: paths.photoCredits(), label: "Photo credits" },
];
const SALE_LINKS = SALE_SECTIONS.map((s) => ({ href: paths.saleSection(s.id), label: s.name }));

export function SiteFooter() {
  return (
    <footer className="safe-bottom mt-24 bg-ink text-white">
      <div className="awning h-3" aria-hidden="true" />
      <EmailSignup />
      {/* Operator side, on every page (mirrored by operatorProgramNode in every JSON-LD graph). */}
      <div data-testid="operator-strip" className="border-b border-white/10">
        <Sale><p className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-4 text-sm text-white/80 sm:px-6 lg:px-10">
          <strong className="text-white">Selling a ride or equipment?</strong>
          <span>The ad is free, and buyers tell you their budget before they get to you.</span>
          <Link href={paths.salePlaceAd()} className="font-semibold text-accent hover:underline">Place an ad →</Link>
        </p></Sale>
        <Rent><p className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-4 text-sm text-white/80 sm:px-6 lg:px-10">
          <strong className="text-white">Own or operate carnival rides?</strong>
          <span>Claim your free listing, keep your information accurate, and hear directly from customers looking for equipment like yours.</span>
          <Link href={paths.operators()} className="font-semibold text-accent hover:underline">Claim or list your rides →</Link>
        </p></Rent>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
        <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-start sm:gap-10">
          <div>
            <Logo dark />
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75">
              <Rent>A free directory of {FOOTER_COUNTS.rides.toLocaleString("en-US")} carnival rides and {FOOTER_COUNTS.party.toLocaleString("en-US")} party rentals, listed by independent companies across the U.S. Find what you want, then call the company that lists it.</Rent>
              <Sale>Used and new carnival equipment for sale, checked every day and explained in plain English.</Sale>
            </p>
            <p className="mt-3 text-sm text-white/75">
              Questions? <a className="font-semibold text-white hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-4 sm:flex-col sm:items-end">
            <Rent><Link href={paths.connect()} className="btn-primary inline-flex">{CTA_LABEL}</Link></Rent>
            <Sale><Link href={SIDES[1].cta.href} className="btn-primary inline-flex">{SIDES[1].cta.label}</Link></Sale>
            <ul className="flex gap-2" aria-label="Follow us" data-testid="social-links">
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
          </div>
        </div>
        <nav aria-label="Footer" className="mt-10 grid grid-cols-2 gap-x-6 gap-y-9 text-sm sm:grid-cols-3 lg:grid-cols-6">
          <Rent>
            <FooterColumn title="Carnival rides" links={FOOTER_RIDE_TYPES} />
            <FooterColumn title="Party rentals" links={FOOTER_PARTY} />
            <FooterColumn title="Events" links={FOOTER_EVENTS} />
            <FooterColumn title="Popular cities" links={FOOTER_CITIES} />
            <div className="space-y-9">
              <FooterColumn title="Guides" links={FOOTER_GUIDES} />
              <FooterColumn title="Jobs" links={FOOTER_JOBS} />
            </div>
            <div className="space-y-9">
              <FooterColumn title="Fairs" links={FOOTER_FAIRS} />
              <FooterColumn title="Industry" links={FOOTER_INDUSTRY} />
              <FooterColumn
                title={BRAND.name}
                links={[
                  { href: paths.search(), label: "Find a ride" },
                  { href: paths.accessPolicy(), label: "How our free directory works" },
                  { href: paths.operators(), label: "For ride operators" },
                  { href: paths.directory(), label: "Site directory" },
                  ...COMPANY_LINKS,
                ]}
              />
            </div>
          </Rent>
          <Sale>
            <FooterColumn title="Rides for sale" links={SALE_LINKS.slice(0, 5)} />
            <FooterColumn title="More equipment" links={SALE_LINKS.slice(5)} />
            <FooterColumn title="Buying and selling" links={[{ href: paths.salePlaceAd(), label: "Place an ad" }, { href: `${paths.sale()}#wanted`, label: "Tell us what you need" }, { href: paths.saleFinancing(), label: "Financing" }, { href: paths.saleHelp(), label: "Help" }]} />
            <FooterColumn title={BRAND.name} links={COMPANY_LINKS} />
          </Sale>
        </nav>
      </div>
      <Rent><nav aria-label="Browse locations" className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
          <p className="text-sm font-semibold text-accent">Carnival ride rentals by state</p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-white/65">
            {FOOTER_STATES.map((l) => (
              <li key={l.href}><Link className="hover:text-white" href={l.href}>{l.label}</Link></li>
            ))}
            <li><Link className="font-semibold text-accent hover:underline" href={paths.directory()}>All locations →</Link></li>
          </ul>
        </div>
      </nav></Rent>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-10">
          <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-white/75">
            <li>© {new Date().getFullYear()} {BRAND.name}</li>
            {LEGAL_LINKS.map((l) => <li key={l.href}><Link className="hover:text-white" href={l.href}>{l.label}</Link></li>)}
          </ul>
          <p className="text-xs text-white/60">
            {BRAND.name} is owned and operated by {BRAND.legalEntity}.{" "}
            <Rent>Ride operators listed here are independent businesses. This directory is free. The rental itself, including price, availability, contract and payment, is agreed directly with the operator.</Rent>
            <Sale>The equipment here is advertised by others, on the sites we link to or with an ad placed here. We don&rsquo;t sell it, inspect it or take a fee. The sale is between buyer and seller.</Sale>
          </p>
        </div>
      </div>
    </footer>
  );
}
