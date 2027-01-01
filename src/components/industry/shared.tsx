import { BRAND } from "@/lib/config";
import type { LibraryPhoto } from "@/lib/photos";
import { paths } from "@/lib/seo/routes";

/** Pieces every page of the industry directory uses. */
export const HOME = { name: "Home", path: paths.home() };
export const HUB = { name: "Industry directory", path: paths.industry() };
export const count = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
export const Shell = ({ children }: { children: React.ReactNode }) => <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">{children}</div>;

export const Picture = ({ photo, className }: { photo: LibraryPhoto; className: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- already the right size
  <img src={photo.src} alt={photo.alt} width={960} height={640} loading="lazy" decoding="async" className={className} />
);
/** Links to businesses we haven't checked ourselves: no vote for search engines. */
export const Out = ({ href, children, label }: { href: string; children: React.ReactNode; label?: string }) => (
  <a href={href} target="_blank" rel="nofollow noopener" aria-label={label} className="text-accent-strong hover:underline">{children}</a>
);
export const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** The same invitation on every page: how to get on the list, or off it. */
export const Missing = () => (
  <section className="mt-14 rounded-2xl bg-ink p-6 text-white sm:p-8" aria-label="Get listed">
    <p className="font-display text-2xl font-bold">Missing from the list, or something wrong?</p>
    <p className="mt-2 max-w-2xl text-white/80">A listing is free. Send us the name, the website and what you do, and we add it, fix it or take it down.</p>
    <a href={`mailto:support@${BRAND.domain}`} className="btn-primary mt-5 inline-flex">Email support@{BRAND.domain}</a>
  </section>
);
