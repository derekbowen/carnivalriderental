/** How the free directory is described in public (founder decision 2026-12-31, mode.ts). One place, so every page says the same. */
export const CTA_LABEL = "Get operator contacts";
/** One line under calls to action. */
export const FREE_LINE = "Free. Tell us about your event, and if you’re ready to rent you get the operators’ phone, email and website.";
/** The FAQ entry every page family carries about cost (mirrored into FAQPage JSON-LD by the page). */
export const FREE_FAQ = {
  q: "How much does it cost to use Carnival Ride Rental?",
  a: "Nothing. Browsing the rides is free, and so are the operators' phone numbers, emails and websites. We ask about your event first and only give the numbers to people who are ready to rent. We take no commission: the rental is priced by the operator and paid to them.",
} as const;
