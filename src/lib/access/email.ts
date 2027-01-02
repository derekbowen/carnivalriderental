/**
 * Pass emails: sent immediately through the configured provider (not the SQLite outbox, which is
 * not durable on the server). EMAIL_MODE=test redirects to the test inbox exactly like the outbox does.
 * Failures are logged, never thrown: a paid pass must not depend on email delivery.
 */
import crypto from "node:crypto";
import { BRAND } from "../config";
import { emailConfig } from "../email/config";
import { senderFor } from "../email/outbox";

/** Deterministic UUID-shaped idempotency key (the providers reject free-form keys). */
export const idempotencyUuid = (logicalKey: string) => {
  const h = crypto.createHash("sha256").update(logicalKey).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function passEmail(p: { passUrl: string; productName: string; amountLabel?: string; unlockLimit: number; matched: number; expiresOn: string; eventSummary: string }): { subject: string; html: string; text: string } {
  const lines = [
    `Thanks for buying ${p.productName}${p.amountLabel ? ` (${p.amountLabel}, one-time)` : ""} from ${BRAND.name}. This fee is for operator contact access only; the rental itself is arranged and paid with the operator.`,
    `Your event: ${p.eventSummary}.`,
    `We matched ${p.matched} independent operator${p.matched === 1 ? "" : "s"} with relevant equipment near your event. ${p.matched > p.unlockLimit ? `You can unlock ${p.unlockLimit} of them, your choice,` : `Your pass covers ${p.matched === 1 ? "that operator" : `all ${p.matched} of them`}`} until ${p.expiresOn}.`,
    `Open your pass: ${p.passUrl}`,
    "Keep this email. The link opens your pass on any device and shows the operators you've already unlocked.",
    "Pricing, availability, contracts and payment for the rental are between you and each operator. We don't take part in the rental and can't guarantee that an operator is free on your date.",
  ];
  const html = `<!doctype html><html><body style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.5;color:#1a1a1a;max-width:560px;margin:0 auto;padding:24px">${lines
    .map((l) => (l.startsWith("Open your pass:") ? `<p><a href="${esc(p.passUrl)}" style="display:inline-block;background:#f5b400;color:#0b1b3f;font-weight:700;padding:12px 18px;border-radius:8px;text-decoration:none">Open your pass</a></p>` : `<p>${esc(l)}</p>`))
    .join("")}<hr style="border:none;border-top:1px solid #ddd;margin:24px 0"><p style="font-size:12px;color:#666">${esc(BRAND.name)} is owned and operated by ${esc(BRAND.legalEntity)}.</p></body></html>`;
  return { subject: `Your ${p.productName} pass`, html, text: [...lines, "--", `${BRAND.name} is owned and operated by ${BRAND.legalEntity}.`].join("\n\n") };
}

/** Free directory: the visitor's own copy of the contacts they opened, as a link (contact details stay out of email). */
export function contactsEmail(p: { url: string; ride: string; contacts: number; city: string; state: string; eventDate: string | null }): { subject: string; html: string; text: string } {
  const who = `${p.contacts} operator${p.contacts === 1 ? "" : "s"}`;
  const lines = [
    `Here are the ${p.ride} contacts you looked up for ${p.city}, ${p.state}${p.eventDate ? ` on ${p.eventDate}` : ""}: ${who}, with the phone, email or website we have for each.`,
    `See your contacts: ${p.url}`,
    "Call or email each one with your date, place, hours and setup area, and ask what the price includes: delivery, setup, crew, power and insurance.",
    "Rides are rented by independent companies. Price, availability and the contract are between you and them; we can't promise that one is free on your date.",
    "Need something else, or nobody can help? Reply to this email and tell us.",
  ];
  const html = `<!doctype html><html><body style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.5;color:#1a1a1a;max-width:560px;margin:0 auto;padding:24px">${lines
    .map((l) => (l.startsWith("See your contacts:") ? `<p><a href="${esc(p.url)}" style="display:inline-block;background:#f5b400;color:#0b1b3f;font-weight:700;padding:12px 18px;border-radius:8px;text-decoration:none">See your contacts</a></p>` : `<p>${esc(l)}</p>`))
    .join("")}<hr style="border:none;border-top:1px solid #ddd;margin:24px 0"><p style="font-size:12px;color:#666">${esc(BRAND.name)} is owned and operated by ${esc(BRAND.legalEntity)}.</p></body></html>`;
  return { subject: `Your ${p.ride} contacts near ${p.city}, ${p.state}`, html, text: [...lines, "--", `${BRAND.name} is owned and operated by ${BRAND.legalEntity}.`].join("\n\n") };
}

export function magicLinkEmail(p: { passUrl: string; productName: string }): { subject: string; html: string; text: string } {
  const text = `Here is the link to your saved ${p.productName.toLowerCase()} on ${BRAND.name}:\n\n${p.passUrl}\n\nIf you didn't ask for this, ignore this email.`;
  return { subject: `Your saved ${p.productName.toLowerCase()}`, html: `<p>Here is the link to your saved ${esc(p.productName.toLowerCase())} on ${esc(BRAND.name)}:</p><p><a href="${esc(p.passUrl)}">${esc(p.passUrl)}</a></p><p>If you didn't ask for this, ignore this email.</p>`, text };
}

/** Where the team's own notifications go: EMAIL_ADMIN_RECIPIENT when set, else support@. */
export const teamAddress = () => emailConfig().adminRecipient ?? `support@${BRAND.domain}`;

/** One-paragraph notice plus a label/value table, for the team's notifications. */
function teamNotice(subject: string, intro: string, rows: [string, string][], link?: { label: string; url: string }): { subject: string; html: string; text: string } {
  const text = [intro, ...rows.map(([k, v]) => `${k}: ${v}`), ...(link ? [`${link.label}: ${link.url}`] : [])].join("\n");
  const html = `<p>${esc(intro)}</p><table>${rows.map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;color:#666">${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>${link ? `<p><a href="${esc(link.url)}">${esc(link.label)}</a></p>` : ""}`;
  return { subject, html, text };
}

/** Team notification: someone searched (their own request details; no operator data). */
export function searchAlertEmail(p: { ride: string; city: string; state: string; eventDate: string | null; customerEmail: string; matched: number; offer: string | null; via: "chat" | "web"; leadsUrl: string; person?: { name: string; phone: string; organization: string | null } | null; answers?: [string, string][]; ready?: boolean | null }): { subject: string; html: string; text: string } {
  return teamNotice(
    `${p.ready === true ? "Ready to rent" : p.ready === false ? "Not ready yet" : "New search"}: ${p.ride} near ${p.city}, ${p.state} (${p.eventDate ?? "date not set"})`,
    p.person
      ? `${p.person.name} filled in the form on ${BRAND.name}. ${p.ready ? "They passed the questions." : "They were told what to settle first and saw no phone numbers."}`
      : `Someone searched for operators on ${BRAND.name}. Write to them at ${p.customerEmail} if you want to help them along.`,
    [
      ...(p.person ? ([["Name", p.person.name], ["Phone", p.person.phone], ...(p.person.organization ? [["For", p.person.organization]] : [])] as [string, string][]) : []),
      ["Ride", p.ride],
      ["Where", `${p.city}, ${p.state}`],
      ["Event date", p.eventDate ?? "Not set yet"],
      ["Customer email", p.customerEmail],
      ...(p.answers ?? []),
      ["Operators found", String(p.matched)],
      ["What they got", p.offer ?? "Nothing yet: no operator we can reach matched. Similar rides were offered."],
      ["Came from", p.via === "chat" ? "The chat" : "The search form"],
    ],
    { label: "All searches", url: p.leadsUrl },
  );
}

/** Team notification: a paid purchase (no operator data). */
export function saleAlertEmail(p: { productName: string; amountLabel: string; test: boolean; ride: string; city: string; state: string; eventDate: string | null; customerEmail: string; contacts: number; leadsUrl: string }): { subject: string; html: string; text: string } {
  return teamNotice(
    `${p.test ? "Test sale" : "Sale"}: ${p.amountLabel} ${p.productName}, ${p.ride} near ${p.city}, ${p.state}`,
    p.test ? "A test-mode payment went through. No real money moved." : `${p.customerEmail} bought ${p.productName}. Their pass was created and emailed to them; there is nothing you need to do.`,
    [
      ["Paid", p.amountLabel],
      ["Ride", p.ride],
      ["Where", `${p.city}, ${p.state}`],
      ["Event date", p.eventDate ?? "Not set yet"],
      ["Customer email", p.customerEmail],
      ["Operator contacts included", String(p.contacts)],
    ],
    { label: "All searches and sales", url: p.leadsUrl },
  );
}

/** Team notification: a customer asked for a manual search (their own request details; no operator data). */
export function manualSearchEmail(p: { ride: string; city: string; state: string; zip: string | null; eventDate: string | null; eventType: string | null; attendance: number | null; budgetCents: number | null; customerEmail: string; requestId: string; exactOperators: number; offersShown: number }): { subject: string; html: string; text: string } {
  const rows: [string, string][] = [
    ["Ride", p.ride],
    ["Where", `${p.city}, ${p.state}${p.zip ? ` ${p.zip}` : ""}`],
    ["Event date", p.eventDate ?? "Not set yet"],
    ["Event type", p.eventType ?? "not given"],
    ["Attendance", p.attendance === null ? "not given" : p.attendance.toLocaleString("en-US")],
    ["Budget", p.budgetCents === null ? "not given" : `$${(p.budgetCents / 100).toLocaleString("en-US")}`],
    ["Customer email", p.customerEmail],
    ["Exact contactable operators", String(p.exactOperators)],
    ["Alternatives shown", String(p.offersShown)],
    ["Request id", p.requestId],
  ];
  return teamNotice(`Manual search: ${p.ride} near ${p.city}, ${p.state} (${p.eventDate ?? "date not set"})`, `A customer asked us to search by hand (free). Reply to them at ${p.customerEmail}.`, rows);
}

/** Team notification: someone filled in the buyers' form on the for-sale pages. */
export function saleInquiryEmail(p: { name: string; phone: string; email: string; organization: string | null; wants: string; state: string | null; budget: string; timing: string; experience: string; paying: string; details: string | null; adUrl: string | null }): { subject: string; html: string; text: string } {
  return teamNotice(
    `Wants to buy: ${p.wants.slice(0, 80)} (${p.budget})`,
    `${p.name} filled in the buyers' form on ${BRAND.name}.`,
    [
      ["Name", p.name], ["Phone", p.phone], ["Email", p.email],
      ...(p.organization ? [["For", p.organization] as [string, string]] : []),
      ["Looking for", p.wants], ["State", p.state ?? "Not given"], ["Budget", p.budget], ["Wants to buy", p.timing], ["Paying", p.paying], ["Experience", p.experience],
      ...(p.details ? [["In their words", p.details] as [string, string]] : []),
    ],
    p.adUrl ? { label: "The ad they were looking at", url: p.adUrl } : undefined,
  );
}

interface AdFacts { title: string; price: string; section: string; place: string; photos: number }
const adRows = (p: AdFacts): [string, string][] => [["For sale", p.title], ["Price", p.price], ["Section", p.section], ["Where", p.place], ["Photos", String(p.photos)]];

/** Team notification: an ad waits for a yes or a no. The link opens it with both buttons, without a login. */
export const adTeamEmail = (p: AdFacts & { details: string; name: string; phone: string; email: string; organization: string | null; url: string }) =>
  teamNotice(`New ad to check: ${p.title.slice(0, 80)} (${p.price})`, `${p.name} placed an ad on ${BRAND.name}. Nobody can see it until you put it up.`, [...adRows(p), ["In their words", p.details], ["Name", p.name], ["Phone", p.phone], ["Email", p.email], ...(p.organization ? [["Company", p.organization] as [string, string]] : [])], { label: "Look at it and say yes or no", url: p.url });

/** Goes to an address nobody has proven is theirs, so it repeats no free text. */
export const adReceivedEmail = (p: AdFacts & { url: string }) =>
  teamNotice(`We have your ad: ${p.title.slice(0, 80)}`, `Thanks for placing an ad on ${BRAND.name}. A person looks at every ad before it goes up, and we'll email you when yours does. Keep this email: the link below is the way to take your ad down when you've sold. To change something, reply to this email.`, adRows(p), { label: "Your ad", url: p.url });

export const adUpEmail = (p: { title: string; url: string; manageUrl: string }) =>
  teamNotice(`Your ad is up: ${p.title.slice(0, 80)}`, "Buyers can see your ad now. When one fills in the form on it, their name, phone, budget and timing come to this email address. Your own details stay off the page. The ad stays up for six months, or until you take it down.", [["See it", p.url]], { label: "Sold? Take it down", url: p.manageUrl });

/** To the seller of an ad placed with us: a buyer's answers. The buyer was told they go to the seller. */
export const buyerForSellerEmail = (p: { title: string; name: string; phone: string; email: string; organization: string | null; state: string | null; budget: string; timing: string; experience: string; paying: string; details: string | null; manageUrl: string }) =>
  teamNotice(
    `A buyer for your ${p.title.slice(0, 80)}`,
    `${p.name} filled in the form on your ad on ${BRAND.name}. Call or email them yourself; replies to this email come to us. Take normal care: meet in person, and don't ship or hand anything over before the money has cleared.`,
    [["Name", p.name], ["Phone", p.phone], ["Email", p.email], ...(p.organization ? [["Company", p.organization] as [string, string]] : []), ["State", p.state ?? "Not given"], ["Can spend", p.budget], ["Wants to buy", p.timing], ["Paying", p.paying], ["Experience", p.experience], ...(p.details ? [["In their words", p.details] as [string, string]] : [])],
    { label: "Sold already? Take the ad down", url: p.manageUrl },
  );

interface JobFacts { title: string; pay: string; place: string; kind: string }
const jobRows = (p: JobFacts): [string, string][] => [["Job", p.title], ["Pay", p.pay], ["Kind of work", p.kind], ["Where", p.place]];
/** Team notification: a job ad waits for a yes or a no. */
export const jobTeamEmail = (p: JobFacts & { details: string; company: string | null; name: string; phone: string; email: string; url: string }) =>
  teamNotice(`New job to check: ${p.title.slice(0, 80)} (${p.pay})`, `${p.name} posted a job on ${BRAND.name}. Nobody can see it until you put it up. Say no to anything that asks people for money, or that picks people by race, sex, age, religion or where their family is from.`, [...jobRows(p), ["Company on the ad", p.company ?? "None: the ad says it stays private"], ["In their words", p.details], ["Name", p.name], ["Phone", p.phone], ["Email", p.email]], { label: "Look at it and say yes or no", url: p.url });
/** Goes to an address nobody has proven is theirs, so it repeats no free text but the title. */
export const jobReceivedEmail = (p: JobFacts & { url: string }) =>
  teamNotice(`We have your job ad: ${p.title.slice(0, 80)}`, `Thanks for posting a job on ${BRAND.name}. A person looks at every ad before it goes up, and we'll email you when yours does. Keep this email: the link below is the way to take the ad down when you've hired. To change something, reply to this email.`, jobRows(p), { label: "Your job ad", url: p.url });
export const jobUpEmail = (p: { title: string; url: string; manageUrl: string }) =>
  teamNotice(`Your job is up: ${p.title.slice(0, 80)}`, "People can see your job now. When someone applies, their name, phone and answers come to this email address. Your own details stay off the page. The ad stays up for 60 days, or until you take it down.", [["See it", p.url]], { label: "Hired? Take it down", url: p.manageUrl });
/** To the employer of a job placed with us: one person's answers. They were told the answers go to the employer. */
export const applicantEmail = (p: { title: string; name: string; phone: string; email: string; state: string | null; adult: string; experience: string; start: string; details: string | null; manageUrl: string }) =>
  teamNotice(
    `${p.name.slice(0, 60)} applied: ${p.title.slice(0, 80)}`,
    `${p.name} applied for your job on ${BRAND.name}. Call or email them yourself; replies to this email come to us.`,
    [["Name", p.name], ["Phone", p.phone], ["Email", p.email], ["State", p.state ?? "Not given"], ["18 or older", p.adult], ["Carnival experience", p.experience], ["Can start", p.start], ...(p.details ? [["In their words", p.details] as [string, string]] : [])],
    { label: "Hired already? Take the ad down", url: p.manageUrl },
  );

export async function sendNow(to: string, content: { subject: string; html: string; text: string }, idempotencyKey: string): Promise<{ sent: boolean; deliveredTo: string | null; error?: string }> {
  const cfg = emailConfig();
  // Every outcome is logged (recipient masked) so production shows whether pass emails actually go out.
  if (!cfg.apiKey) {
    console.warn("[access] email skipped: provider not configured", cfg.provider);
    return { sent: false, deliveredTo: null, error: "email provider not configured" };
  }
  const live = cfg.mode === "live";
  const deliveredTo = live ? to : cfg.testRecipient;
  try {
    await senderFor(cfg)({ from: cfg.fromTransactional, to: [deliveredTo], subject: live ? content.subject : `[TEST → ${to}] ${content.subject}`, html: content.html, text: content.text, reply_to: cfg.replyTo }, idempotencyUuid(idempotencyKey));
    console.info("[access] email sent:", cfg.provider, cfg.mode, "to", deliveredTo.replace(/^(.).*(@.*)$/, "$1***$2"));
    return { sent: true, deliveredTo };
  } catch (e) {
    console.error("[access] email send failed:", (e as Error).message);
    return { sent: false, deliveredTo, error: (e as Error).message };
  }
}
