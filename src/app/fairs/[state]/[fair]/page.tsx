import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fairMeta, FairPage } from "@/components/fairs/FairPages";
import { fairBySlug, fairStates } from "@/lib/fairs";
import { fairGate } from "@/lib/fairs/gate";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

/** "On now" and "over" follow the calendar. */
export const revalidate = 86400;
type P = { state: string; fair: string };
/** None built ahead; each page is stored after its first visit (docs/CLOUDFLARE.md). */
export function generateStaticParams(): P[] {
  return [];
}

const find = async (params: Promise<P>) => {
  const { state, fair } = await params;
  const s = fairStates().find((x) => x.slug === state);
  return s ? fairBySlug(s.code, fair) : undefined;
};

export async function generateMetadata({ params }: { params: Promise<P> }): Promise<Metadata> {
  const f = await find(params);
  if (!f) return { robots: { index: false, follow: false } };
  return seoMetadata({ path: paths.fair((await params).state, f.slug), ...fairMeta(f), gate: fairGate() });
}
export default async function Page({ params }: { params: Promise<P> }) {
  const f = await find(params);
  if (!f) notFound();
  return <FairPage fair={f} today={new Date().toISOString().slice(0, 10)} />;
}
