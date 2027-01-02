/**
 * Party rental items at run time: Cloudflare KV, binding PARTY_ITEMS, filled by scripts/party-items.ts (pack.ts says
 * what is in it). Too much text for the site's own code, and nothing in it is private except the opaque operator key,
 * which only itemOperator() reads. Local runs and tests use the made-up items in content/demo/party-items.ts.
 */
import { cache } from "react";
import { cloudflare } from "../cloudflare";
import { appEnv } from "../config";
import { demoStore } from "../content/demo/party-items";
import type { PartyCard, PartyItem, StoredItem } from "./pack";

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Cloudflare may answer from its own copy for this long; the data changes when the sheet is loaded again. */
const CACHE_SECONDS = 3600;

const demoAllowed = () => appEnv() === "development";
/** False while the site is being built: there is no storage yet, and nothing may be concluded from that. */
export const storeReady = (): boolean => !!cloudflare()?.env.PARTY_ITEMS || demoAllowed();

async function read<T>(key: string): Promise<T | null> {
  const kv = cloudflare()?.env.PARTY_ITEMS;
  const found = kv ? ((await kv.get(`v2/${key}`, { type: "json", cacheTtl: CACHE_SECONDS })) as T | null) : null;
  if (found) return found;
  if (demoAllowed()) return demoStore<T>(`v2/${key}`);
  // Not "no such item": a page made now would be kept as missing.
  if (!kv) throw new Error("PARTY_ITEMS is not connected");
  return null;
}

/** One item, without the operator key. Null: no such item. */
export const partyItem = cache(async (id: string): Promise<PartyItem | null> => {
  if (!ID.test(id)) return null;
  const stored = await read<StoredItem>(`item/${id}`);
  if (!stored) return null;
  const { op: _, ...item } = stored;
  return item;
});
/** Who lists an item: the opaque key, for matching on the server (access/matching.ts). */
export const itemOperator = async (id: string): Promise<{ key: string; name: string } | null> => {
  const stored = ID.test(id) ? await read<StoredItem>(`item/${id}`) : null;
  return stored ? { key: stored.op, name: stored.name } : null;
};
/** A mix of items of one kind, from as many states as possible. */
export const typeCards = cache(async (type: string): Promise<PartyCard[]> => (await read<PartyCard[]>(`type/${type}`)) ?? []);
/** Every item of one kind from operators based in one state. */
export const stateCards = cache(async (type: string, state: string): Promise<PartyCard[]> => (await read<PartyCard[]>(`list/${type}/${state}`)) ?? []);
/** The items with enough facts, and the "short" ones (pack.ts): together every item page there is. */
export const allItemIds = async (): Promise<string[]> => (await read<string[]>("ids")) ?? [];
export const shortItemIds = async (): Promise<string[]> => (await read<string[]>("ids-short")) ?? [];
