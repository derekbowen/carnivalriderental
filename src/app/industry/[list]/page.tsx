import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompanyListPage } from "@/components/industry/IndustryPages";
import { listById, LISTS } from "@/lib/industry";
import { industryGate } from "@/lib/industry/gate";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

export const dynamicParams = false;
export function generateStaticParams() {
  return LISTS.map((l) => ({ list: l.id }));
}

type Props = { params: Promise<{ list: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = listById((await params).list);
  return l ? seoMetadata({ path: paths.industryList(l.id), title: l.title, description: l.description, gate: industryGate(l.companies.length) }) : { robots: { index: false, follow: false } };
}
export default async function Page({ params }: Props) {
  const l = listById((await params).list);
  if (!l) notFound();
  return <CompanyListPage list={l} />;
}
