import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { insurerMeta, InsurerPage } from "@/components/industry/InsurancePages";
import { insurerBySlug, insurers } from "@/lib/industry";
import { insurerGate } from "@/lib/industry/gate";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

export const dynamicParams = false;
export function generateStaticParams() {
  return insurers.map((i) => ({ company: i.slug }));
}

type Props = { params: Promise<{ company: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = insurerBySlug((await params).company);
  return i ? seoMetadata({ path: paths.insurer(i.slug), ...insurerMeta(i), gate: insurerGate(i) }) : { robots: { index: false, follow: false } };
}
export default async function Page({ params }: Props) {
  const i = insurerBySlug((await params).company);
  if (!i) notFound();
  return <InsurerPage insurer={i} />;
}
