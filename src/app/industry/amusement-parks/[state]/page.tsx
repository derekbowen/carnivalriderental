import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StateParksPage, stateParksMeta } from "@/components/industry/IndustryPages";
import { parksIn, parkStates } from "@/lib/industry";
import { industryGate } from "@/lib/industry/gate";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

export const dynamicParams = false;
export function generateStaticParams() {
  return parkStates().map((s) => ({ state: s.slug }));
}

type Props = { params: Promise<{ state: string }> };
const find = async ({ params }: Props) => {
  const { state } = await params;
  return parkStates().find((s) => s.slug === state);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const s = await find(props);
  return s ? seoMetadata({ path: paths.industryParks(s.slug), ...stateParksMeta(s), gate: industryGate(parksIn(s.code).length) }) : { robots: { index: false, follow: false } };
}
export default async function Page(props: Props) {
  const s = await find(props);
  if (!s) notFound();
  return <StateParksPage state={s} />;
}
