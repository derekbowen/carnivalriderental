/**
 * The site has one address, `SITE_URL`. Visits to its `www` name or over plain http are sent there for good, keeping
 * path and query. Null: the visit is already at the right address (or at another one, such as the trial address).
 */
export function homeAddress(requested: string, siteUrl: string): string | null {
  const url = new URL(requested);
  const home = new URL(siteUrl);
  if (home.protocol !== "https:") return null;
  const www = url.hostname === `www.${home.hostname}`;
  if (!www && !(url.hostname === home.hostname && url.protocol === "http:")) return null;
  return home.origin + url.pathname + url.search;
}
