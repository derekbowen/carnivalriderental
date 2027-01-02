import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StateFairsPage, stateFairsMeta } from "@/components/fairs/FairPages";
import { fairStates } from "@/lib/fairs";
import { fairGate } from "@/lib/fairs/gate";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

export const dynamicParams = false;
export const generateStaticParams = () => fairStates().map((s) => ({ state: s.slug }));

type Props = { params: Promise<{ state: string }> };
const find = async ({ params }: Props) => { const { state } = await params; return fairStates().find((s) => s.slug === state); };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const s = await find(props);
  return s ? seoMetadata({ path: paths.fairsIn(s.slug), ...stateFairsMeta(s), gate: fairGate() }) : { robots: { index: false, follow: false } };
}
export default async function Page(props: Props) {
  const s = await find(props);
  if (!s) notFound();
  return <StateFairsPage state={s} />;
}
