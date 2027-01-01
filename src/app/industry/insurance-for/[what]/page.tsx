import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { coverMeta, InsuranceForPage } from "@/components/industry/InsurancePages";
import { insurersFor } from "@/lib/industry";
import { coverById, COVERS } from "@/lib/industry/covers";
import { industryGate } from "@/lib/industry/gate";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

export const dynamicParams = false;
export function generateStaticParams() {
  return COVERS.filter((c) => insurersFor(c.id).length > 0).map((c) => ({ what: c.id }));
}

type Props = { params: Promise<{ what: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = coverById((await params).what);
  return c ? seoMetadata({ path: paths.insuranceFor(c.id), ...coverMeta(c), gate: industryGate(insurersFor(c.id).length) }) : { robots: { index: false, follow: false } };
}
export default async function Page({ params }: Props) {
  const c = coverById((await params).what);
  if (!c || !insurersFor(c.id).length) notFound();
  return <InsuranceForPage cover={c} />;
}
