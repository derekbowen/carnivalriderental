/** Every address the running site's sitemap lists: /sitemap.xml names the files, each file the addresses (src/lib/seo/sitemap-files.ts). */
const read = async (url: string) => {
  const res = await fetch(url, { headers: { "User-Agent": "CarnivalRideRental-ReleaseCheck/1.0", Accept: "application/xml" }, signal: AbortSignal.timeout(60_000) });
  if (res.status !== 200) throw new Error(`${url} answers ${res.status}`);
  return res.text();
};
export const locsOf = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

/** `base`: the site to ask; its files name the canonical site. `texts` holds the index first, then each file. */
export async function liveSitemap(base: string, canonical: string): Promise<{ files: string[]; locs: string[]; texts: string[] }> {
  const index = await read(`${base}/sitemap.xml`);
  const files = locsOf(index);
  const texts = await Promise.all(files.map((f) => read(f.replace(canonical, base))));
  return { files, locs: texts.flatMap(locsOf), texts: [index, ...texts] };
}
