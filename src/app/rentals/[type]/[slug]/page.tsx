import { notFound } from "next/navigation";
import { PartyItemPage, PartyTypeStatePage, typeStateWording } from "@/components/party/PartyPages";
import { partyType } from "@/lib/party";
import { partyGate, typeStateGate } from "@/lib/party/routes";
import { partyItem, stateCards } from "@/lib/party/store";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";
import { stateBySlug } from "@/lib/taxonomy";

/** /rentals/{type}/{state} or /rentals/{type}/{item}: no item address is a state's name (tests/party.test.ts). */
export const dynamicParams = true;
export const revalidate = 604800;
export function generateStaticParams(): P[] {
  return [];
}
type P = { type: string; slug: string };

async function load(params: Promise<P>) {
  const { type: id, slug } = await params;
  const type = partyType(id);
  if (!type) return null;
  const state = stateBySlug(slug);
  if (state) return type.states[state.code] ? { type, state, item: null } : null;
  const item = await partyItem(`${type.id}/${slug}`);
  return item ? { type, state: null, item } : null;
}

export async function generateMetadata({ params }: { params: Promise<P> }) {
  const p = await load(params);
  if (!p) return {};
  if (p.item) return seoMetadata({ path: paths.rental(p.item.id), title: p.item.title, description: p.item.description, gate: partyGate(paths.rental(p.item.id)) });
  const n = p.type.states[p.state!.code];
  const path = paths.rental(`${p.type.id}/${p.state!.slug}`);
  const { title, description } = typeStateWording(p.type, p.state!, n);
  return seoMetadata({ path, title, description, gate: typeStateGate(path, n) });
}

export default async function Page({ params }: { params: Promise<P> }) {
  const p = await load(params);
  if (!p) notFound();
  if (p.item) return <PartyItemPage item={p.item} />;
  return <PartyTypeStatePage type={p.type} state={p.state!} cards={await stateCards(p.type.id, p.state!.code)} />;
}
