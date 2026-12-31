import { notFound } from "next/navigation";
import { PartyTypePage, typeWording } from "@/components/party/PartyPages";
import { partyType } from "@/lib/party";
import { typeGate } from "@/lib/party/routes";
import { typeCards } from "@/lib/party/store";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

/** Made on the first visit (the items are in storage, not in the build), then kept for a week. */
export const dynamicParams = true;
export const revalidate = 604800;
export function generateStaticParams(): P[] {
  return [];
}
type P = { type: string };

export async function generateMetadata({ params }: { params: Promise<P> }) {
  const t = partyType((await params).type);
  if (!t) return {};
  const { title, description } = typeWording(t);
  return seoMetadata({ path: paths.rentalType(t.id), title, description, gate: typeGate(paths.rentalType(t.id), t.items) });
}

export default async function Page({ params }: { params: Promise<P> }) {
  const t = partyType((await params).type);
  if (!t) notFound();
  return <PartyTypePage type={t} cards={await typeCards(t.id)} />;
}
