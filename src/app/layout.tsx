import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { EnvBanner, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { BRAND, publicIndexingEnabled, SITE_DESCRIPTION, siteUrl } from "@/lib/config";
import "./globals.css";
import { ChatWidget } from "@/components/concierge/ChatWidget";
import { SupportChat } from "@/components/SupportChat";
import { VisitorForm } from "@/components/VisitorForm";
import { conciergeEnabled } from "@/lib/concierge/flags";
import { supportChatUrl } from "@/lib/concierge/support-chat";

// Our own copies of the two fonts (Latin, SIL Open Font License in ./fonts): no request to another host
// before the first text can be drawn.
const inter = localFont({ src: "./fonts/inter-latin.woff2", weight: "400 700", variable: "--font-inter", display: "swap" });
const bricolage = localFont({ src: "./fonts/bricolage-latin.woff2", weight: "600 800", variable: "--font-bricolage", display: "swap" });

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `Carnival Ride & Ferris Wheel Rentals | ${BRAND.name}`, template: `%s` },
    description: SITE_DESCRIPTION,
    applicationName: BRAND.name,
    openGraph: { type: "website", siteName: BRAND.name, locale: "en_US", url: siteUrl(), title: `Carnival Ride & Ferris Wheel Rentals | ${BRAND.name}`, description: SITE_DESCRIPTION, images: [{ url: "/brand/carnival-ride-rental-logo.png", alt: BRAND.name }] },
    twitter: { card: "summary", title: `Carnival Ride & Ferris Wheel Rentals | ${BRAND.name}`, description: SITE_DESCRIPTION, images: ["/brand/carnival-ride-rental-logo.png"] },
    // Default for every page: noindex. Only a page whose own publication gate passes (seoMetadata,
    // inventoryMetadata, coreHubGate) sets index; with indexing on, everything else stays crawlable
    // (follow) so crawlers can read its noindex.
    robots: publicIndexingEnabled() ? { index: false, follow: true } : { index: false, follow: false },
  };
}

/**
 * Mobile + app-shell ready (iOS/Android via Capacitor, see docs/MOBILE_APP.md):
 * viewport-fit=cover lets the page draw under the notch; safe-area padding lives in globals.css.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b1b3f",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const chatUrl = supportChatUrl();
  return (
    <html lang="en" className={`${inter.variable} ${bricolage.variable}`}>
      <body className="min-h-dvh bg-canvas">
        <EnvBanner />
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
        <VisitorForm />
        {chatUrl ? <SupportChat url={chatUrl} /> : conciergeEnabled() && <ChatWidget />}
      </body>
    </html>
  );
}
