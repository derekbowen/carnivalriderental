import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import robots from "@/app/robots";
import { BLOCKED_CRAWLERS, isBlockedCrawler } from "@/lib/seo/blocked-crawlers";
import { middleware } from "@/middleware";

afterEach(() => vi.unstubAllEnvs());

const BLOCKED = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36; compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.4; +https://openai.com/gptbot",
  "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ShapBot/0.1.0",
  "Mozilla/5.0 (compatible; Baiduspider/2.0; +http://www.baidu.com/search/spider.html)",
  "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)",
];
const WELCOME = [
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  "AdsBot-Google (+http://www.google.com/adsbot.html)",
  "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-AdsBot/1.0; +https://openai.com/adsbot",
  "Stripe/1.0 (+https://stripe.com/docs/webhooks)",
  "vercel-cron/1.0",
];
const visit = (path: string, ua?: string) => middleware(new NextRequest(`https://carnivalriderental.us${path}`, { headers: ua ? { "user-agent": ua } : {} }));

describe("blocked crawlers", () => {
  it.each(BLOCKED)("refuses %s everywhere except robots.txt", (ua) => {
    expect(isBlockedCrawler(ua)).toBe(true);
    for (const path of ["/", "/texas/dallas", "/sitemap.xml"]) expect(visit(path, ua).status, path).toBe(403);
    expect(visit("/robots.txt", ua).status).toBe(200);
  });

  it.each(WELCOME)("lets %s through", (ua) => {
    expect(isBlockedCrawler(ua)).toBe(false);
    expect(visit("/texas/dallas", ua).status).toBe(200);
  });

  it("lets a request without a user agent through", () => {
    expect(visit("/").status).toBe(200);
  });

  it("robots.txt names the same crawlers and stays open to everyone else", () => {
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("PUBLIC_INDEXING", "true");
    const rules = [robots().rules].flat();
    expect(rules.find((r) => r.userAgent === "*")).toMatchObject({ allow: "/" });
    expect(rules.find((r) => r.userAgent === "*")!.disallow).not.toContain("/");
    expect(rules.find((r) => Array.isArray(r.userAgent))).toEqual({ userAgent: [...BLOCKED_CRAWLERS], disallow: "/" });
  });
});
