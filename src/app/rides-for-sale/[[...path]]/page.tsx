import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { adMeta, SALE_HOME, SaleAdPage, SaleHome, sectionMeta, SaleSectionPage } from "@/components/sale/SalePages";
import { accessDb } from "@/lib/access/db";
import { saleGate } from "@/lib/sale/gate";
import { OWN, publicAd } from "@/lib/sale/own";
import { sectionById } from "@/lib/sale/sections";
import { listingById, listingPath, openListings } from "@/lib/sale/store";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

/**
 * Rides for sale: /rides-for-sale, /rides-for-sale/{section} and /rides-for-sale/{section}/{title}-{ad id}.
 * One catch-all on purpose: none of these can be made at build time, when there is no database, so all of them are
 * made at the first visit and kept for half an hour (the ads change once a day). An unreachable database fails the page (the kept copy stays)
 * instead of storing an empty one.
 */
export const revalidate = 1800;
export const dynamicParams = true;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ path?: string[] }> };

const load = cache(async (key: string) => {
  const path = key ? key.split("/") : [];
  if (path.length > 2) return null;
  const db = await accessDb();
  const ads = await openListings(db);
  if (!path.length) return { view: "home" as const, ads };
  const section = sectionById(path[0]);
  if (!section) return null;
  if (path.length === 1) return { view: "section" as const, ads, section };
  const id = /-([a-z]\d{1,12})$/.exec(path[1])?.[1];
  const ad = id ? ads.find((l) => l.id === id) ?? (await listingById(db, id)) : null;
  return ad && sectionById(ad.section) ? { view: "ad" as const, ads, ad, own: ad.source === OWN ? await publicAd(db, ad.id) : null } : null;
});
const find = async (props: Props) => load(((await props.params).path ?? []).join("/"));

export async function generateMetadata(props: Props): Promise<Metadata> {
  const p = await find(props);
  if (!p) return { robots: { index: false, follow: false } };
  if (p.view === "home") return seoMetadata({ path: paths.sale(), ...SALE_HOME, gate: saleGate({ empty: !p.ads.length }) });
  if (p.view === "section") {
    const n = p.ads.filter((l) => l.section === p.section.id).length;
    return seoMetadata({ path: paths.saleSection(p.section.id), ...sectionMeta(p.section, n), gate: saleGate({ empty: !n }) });
  }
  return seoMetadata({ path: listingPath(p.ad), ...adMeta(p.ad), gate: saleGate({ ended: !!p.ad.endedAt }) });
}

export default async function Page(props: Props) {
  const p = await find(props);
  if (!p) notFound();
  if (p.view === "home") return <SaleHome ads={p.ads} />;
  if (p.view === "section") return <SaleSectionPage section={p.section} ads={p.ads} />;
  // The seller changed the title, or it moved to another section: one address per ad.
  const here = `${paths.sale()}/${((await props.params).path ?? []).join("/")}`;
  if (here !== listingPath(p.ad)) permanentRedirect(listingPath(p.ad));
  return <SaleAdPage l={p.ad} ads={p.ads} own={p.own} />;
}
