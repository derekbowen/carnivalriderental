/**
 * Crawlers the site turns away (founder decision 2026-12-30, hosting cost): in December 2026 these six made
 * about 96% of all requests, OAI-SearchBot alone 83%, loading the same pages thousands of times.
 * robots.ts asks them to stay out; middleware.ts refuses the ones that come anyway.
 *
 * Names are the robots.txt tokens the crawlers publish; each also appears in the crawler's user-agent string.
 * Deliberately not listed: search engines that send customers (Googlebot, Bingbot, DuckDuckBot), link previews
 * (facebookexternalhit), ad review (AdsBot-Google, OAI-AdsBot) and fetches a person asked for (ChatGPT-User).
 */
export const BLOCKED_CRAWLERS = ["OAI-SearchBot", "GPTBot", "AhrefsBot", "ShapBot", "Baiduspider", "meta-externalagent"] as const;

const names = BLOCKED_CRAWLERS.map((n) => n.toLowerCase());

export function isBlockedCrawler(userAgent: string | null): boolean {
  if (!userAgent) return false;
  const ua = userAgent.toLowerCase();
  return names.some((n) => ua.includes(n));
}
