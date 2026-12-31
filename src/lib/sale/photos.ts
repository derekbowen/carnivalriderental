/**
 * Photos sellers send with their own ad. Kept in Cloudflare KV (binding AD_PHOTOS), apart from the page cache, and
 * served by /ad-photos only while the ad is up. Only JPEG: the form turns every photo into one (AdPhotos.tsx).
 * Everything a camera writes into the file besides the picture, the place it was taken above all, is cut out here.
 */
import { cloudflare } from "../cloudflare";
import { appEnv } from "../config";

export const MAX_PHOTOS = 6;
export const MAX_PHOTO_BYTES = 4_000_000;

interface Store {
  get(key: string): Promise<Uint8Array | null>;
  put(key: string, value: Uint8Array): Promise<void>;
}
const memory = globalThis as { __adPhotos?: Map<string, Uint8Array> };

/** Null on a site without the binding: ads can still be placed, without photos. */
function store(): Store | null {
  const kv = cloudflare()?.env.AD_PHOTOS;
  if (kv) return { get: async (k) => { const b = await kv.get(k, "arrayBuffer"); return b ? new Uint8Array(b) : null; }, put: (k, v) => kv.put(k, v) };
  if (appEnv() !== "development") return null;
  const m = (memory.__adPhotos ??= new Map());
  return { get: async (k) => m.get(k) ?? null, put: async (k, v) => void m.set(k, v) };
}

/** The picture without its notes (EXIF, GPS, comments), or null when it isn't a JPEG. */
export function cleanJpeg(b: Uint8Array): Uint8Array | null {
  if (b.length < 200 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  const keep: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xff) { i++; continue; }
    // The picture itself: everything from here on.
    if (marker === 0xda) {
      keep.push(b.subarray(i));
      const out = new Uint8Array(keep.reduce((n, k) => n + k.length, 0));
      let at = 0;
      for (const k of keep) { out.set(k, at); at += k.length; }
      return out;
    }
    const size = (b[i + 2] << 8) | b[i + 3];
    if (size < 2 || i + 2 + size > b.length) return null;
    // 0xE0 JFIF, 0xE2 colour profile and 0xEE Adobe describe the colours; the other notes go.
    const note = (marker >= 0xe0 && marker <= 0xef && ![0xe0, 0xe2, 0xee].includes(marker)) || marker === 0xfe;
    if (!note) keep.push(b.subarray(i, i + 2 + size));
    i += 2 + size;
  }
  return null;
}

const key = (id: string, n: number) => `${id}/${n}`;
/** Saves what it can and says how many. */
export async function savePhotos(id: string, files: File[]): Promise<number> {
  const s = store();
  if (!s) return 0;
  let n = 0;
  for (const f of files.slice(0, MAX_PHOTOS)) {
    if (!f.size || f.size > MAX_PHOTO_BYTES) continue;
    const jpeg = cleanJpeg(new Uint8Array(await f.arrayBuffer()));
    if (!jpeg) continue;
    await s.put(key(id, n + 1), jpeg);
    n++;
  }
  return n;
}
export const readPhoto = async (id: string, n: number): Promise<Uint8Array | null> => (await store()?.get(key(id, n))) ?? null;
