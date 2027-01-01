"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MobileMenu } from "./MobileMenu";

type NavLink = { href: string; label: string };
export interface SiteSide {
  /** First path segment of everything on this side; null: the rest of the site. */
  root: string | null;
  tab: NavLink;
  links: NavLink[];
  cta: NavLink;
}

const useSide = (sides: SiteSide[]) => {
  const path = usePathname();
  return sides.find((s) => s.root && (path === s.root || path.startsWith(`${s.root}/`))) ?? sides[0];
};

/** The sides of the site (renting, buying, the industry directory) as tabs above the header. Each has its own menu and pages. */
export function SideTabs({ sides }: { sides: SiteSide[] }) {
  const here = useSide(sides);
  return (
    <nav aria-label="Parts of the site" className="border-b border-line bg-canvas" data-testid="side-tabs">
      <ul className="mx-auto flex max-w-7xl gap-1 px-4 sm:px-6 lg:px-10">
        {sides.map((s) => (
          <li key={s.tab.href}>
            <Link href={s.tab.href} aria-current={s === here ? "true" : undefined} className={`flex h-10 items-center border-b-[3px] px-3 text-sm font-semibold transition-colors ${s === here ? "border-accent text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}>{s.tab.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The menu of the side the visitor is on, never both. */
export function HeaderNav({ sides }: { sides: SiteSide[] }) {
  const { links, cta } = useSide(sides);
  return (
    <>
      <nav aria-label="Main" className="hidden items-center gap-6 md:flex lg:gap-8">
        {links.map((n) => <Link key={n.href} href={n.href} className="whitespace-nowrap text-sm text-ink-soft transition-colors hover:text-ink">{n.label}</Link>)}
        <Link href={cta.href} className="btn-primary !px-4 !py-2 text-sm">{cta.label}</Link>
      </nav>
      <MobileMenu links={links} cta={cta} />
    </>
  );
}

/** Children for one side of the site only. For the footer, which is otherwise shared. */
export function OnSide({ only, saleRoot, children }: { only: "rent" | "sale"; saleRoot: string; children: React.ReactNode }) {
  const path = usePathname();
  const sale = path === saleRoot || path.startsWith(`${saleRoot}/`);
  return sale === (only === "sale") ? <>{children}</> : null;
}
