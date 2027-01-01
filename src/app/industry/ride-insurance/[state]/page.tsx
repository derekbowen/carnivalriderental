import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StateInsurancePage, stateInsuranceMeta } from "@/components/industry/InsurancePages";
import { insuranceStates } from "@/lib/industry";
import { insuranceGate } from "@/lib/industry/gate";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

export const dynamicParams = false;
export function generateStaticParams() {
  return insuranceStates().map((s) => ({ state: s.slug }));
}

type Props = { params: Promise<{ state: string }> };
const find = async ({ params }: Props) => {
  const { state } = await params;
  return insuranceStates().find((s) => s.slug === state);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const s = await find(props);
  return s ? seoMetadata({ path: paths.industryInsurance(s.slug), ...stateInsuranceMeta(s), gate: insuranceGate(s.code) }) : { robots: { index: false, follow: false } };
}
export default async function Page(props: Props) {
  const s = await find(props);
  if (!s) notFound();
  return <StateInsurancePage state={s} />;
}
