import { NextResponse, type NextRequest } from "next/server";
import { ATTRIBUTION_COOKIE, ATTRIBUTION_MAX_AGE, attributionFromUrl, encodeAttribution } from "./lib/attribution";
import { checkInternalAuth, checkSiteAccess } from "./lib/auth";
import { isBlockedCrawler } from "./lib/seo/blocked-crawlers";

const isInternal = (p: string) => p === "/internal" || p.startsWith("/internal/") || p.startsWith("/api/internal/");
/** Event Access funnel and passes: never cached by anyone, never indexed. */
const isPaid = (p: string) => p === "/concierge" || p.startsWith("/concierge/") || p.startsWith("/api/concierge") || p === "/connect" || p.startsWith("/connect/") || p === "/pass" || p.startsWith("/pass/") || p.startsWith("/api/access/") || p.startsWith("/api/pass/") || p.startsWith("/api/sale/") || p === "/api/signup" || p === "/signed-up" || ["/rides-for-sale/thanks", "/rides-for-sale/ad-sent", "/rides-for-sale/manage"].includes(p);

function indexingAllowed(): boolean {
  return process.env.APP_ENV === "production" && process.env.PUBLIC_INDEXING === "true";
}

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const auth = req.headers.get("authorization");

  // Turned away before any page is rendered; robots.txt stays readable so they can learn to stop asking.
  if (path !== "/robots.txt" && isBlockedCrawler(req.headers.get("user-agent"))) {
    return new NextResponse("This crawler is not allowed here. See /robots.txt.", { status: 403 });
  }

  if (isInternal(path)) {
    const r = checkInternalAuth(auth);
    if (r === "disabled") {
      return new NextResponse("Internal console disabled: set INTERNAL_USER and INTERNAL_PASSWORD (npm run setup).", { status: 503 });
    }
    if (r === "unauthorized") {
      return new NextResponse("Authentication required", {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="internal", charset="UTF-8"', "X-Robots-Tag": "noindex, nofollow" },
      });
    }
  } else if (!checkSiteAccess(auth)) {
    return new NextResponse("Preview access required", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="preview", charset="UTF-8"', "X-Robots-Tag": "noindex, nofollow" },
    });
  }

  const res = NextResponse.next();
  // Belt and braces: every non-production response is noindex, whatever the page metadata says.
  if (!indexingAllowed() || isInternal(path)) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (isInternal(path)) res.headers.set("Cache-Control", "no-store");
  if (isPaid(path)) {
    res.headers.set("Cache-Control", "private, no-store");
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  // A visitor arriving from a tagged ad or link: remember the campaign tags (never personal data).
  const campaign = path.startsWith("/api/") || isInternal(path) ? null : attributionFromUrl(req.nextUrl.searchParams);
  if (campaign) {
    res.cookies.set(ATTRIBUTION_COOKIE, encodeAttribution(campaign), { path: "/", maxAge: ATTRIBUTION_MAX_AGE, sameSite: "lax", httpOnly: true, secure: process.env.APP_ENV !== "development" });
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|placeholders/|illustrations/|photos/|video/).*)"],
};
