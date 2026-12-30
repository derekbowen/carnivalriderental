/**
 * Customer-service answers that need no AI: the common pass and policy questions, answered from the
 * product rows and the published Event Access policy (/access-policy). The chat uses them when the
 * AI step is unavailable, so a customer is never left without an answer.
 */
import { formatPrice, type AccessProducts } from "../access/config";
import { bothTiersSentence } from "../access/copy";
import { BRAND } from "../config";
import { paths } from "../seo/routes";
import { HOW_IT_WORKS } from "./site-guide";
import { listOf } from "./state";

const SUPPORT = `support@${BRAND.domain}`;
const site = (path: string) => `${BRAND.domain}${path}`;
/** Said with every price: the fee buys operator contacts, never the rental. */
const FEE_NOTE = "That's a one-time fee for direct contact details of matching independent operators, not the ride rental: each operator quotes and charges for the rental itself.";

/** Shown when no answer applies and the AI step is unavailable. */
export const NO_AI_REPLY = `I can't answer that automatically right now. To find rides for your event, use the event form at ${site(paths.concierge())}. For anything else, email ${SUPPORT}.`;

const DEAD_CONTACT = /\b(disconnected|wrong number|not in service|out of service|bounced?|bouncing|undeliverable|(number|email|phone|contact|website|site|link) (is )?(dead|down|gone|(does ?n'?t|doesnt|did ?n'?t|didnt|is ?n'?t|is not) work(ing)?))\b/;
const NO_REPLY = /\b((did ?n'?t|didnt|did not|does ?n'?t|doesnt|won'?t|wont|not|never|nobody|no one)\b[^.?!]{0,30}\b(answer(ing)?|respond(ing)?|repl(y|ying|ied)|pick(ing|ed)? up|call(ed)? (me )?back|get back to me)|no (answer|reply|response)|voice ?mail|unanswered)\b/;
const normalise = (message: string) => message.toLowerCase().replace(/[\u2019\u2018]/g, "'");

/** A report that an unlocked operator didn't reply or a contact didn't work: support, not a request to reveal contacts. */
export const isContactProblem = (message: string) => DEAD_CONTACT.test(normalise(message)) || NO_REPLY.test(normalise(message));

const DIDNT_WORK = `open your full pass and press "This contact didn't work" next to that operator. We check it and give the unlock back when we confirm the contact was dead, and where most of your unlocks were dead we refund.`;

/** Questions in the order they are checked: the first match answers. */
const FAQ: { test: RegExp; answer: (p: AccessProducts) => string }[] = [
  {
    // A contact that doesn't work at all (before "no answer": "doesn't work" is not a missed call).
    test: DEAD_CONTACT,
    answer: () => `Sorry about that. If a contact doesn't work (number disconnected, email bounces, website gone), ${DIDNT_WORK}`,
  },
  {
    test: NO_REPLY,
    answer: () =>
      `Operators are independent businesses and don't always pick up right away. Leave a voicemail with your event date and location, then try their email or website from your pass. If the contact itself doesn't work (number disconnected, email bounces, website gone), ${DIDNT_WORK} We can't refund because an operator is busy or doesn't reply, since that's their decision.`,
  },
  {
    test: /\b(expire[sd]?|expiry|expiration|run out|how long (do|does|is|will|can)|valid (for|until))\b/,
    answer: (p) => {
      const std = p.standard ?? p.ferris;
      if (!std) return `Each pass is valid for a set number of days from purchase, shown on your receipt. Contacts you've already unlocked stay on your pass after that.`;
      return `Each Event Access pass is valid for ${std.validityDays} days from purchase and covers up to ${std.unlockLimit} operator unlocks. After that you can't unlock new operators, but the contacts you've already unlocked stay on your pass.`;
    },
  },
  {
    test: /\b(refund|money back|charge ?back|dispute)\b/,
    answer: (p) =>
      `If you haven't unlocked any operator yet, email ${SUPPORT} within 14 days of purchase for a full refund of what you paid${p.standard ? ` (${formatPrice(p.standard.priceCents, p.standard.currency)}${p.ferris ? ` or ${formatPrice(p.ferris.priceCents, p.ferris.currency)}` : ""}, as on your receipt)` : ""}. If an unlocked contact doesn't work, ${DIDNT_WORK} We don't refund because an operator was busy, quoted more than you hoped, or didn't reply.`,
  },
  {
    test: /\b(lost (my )?(pass|link|access)|can'?t find (my )?(pass|link)|cannot find (my )?(pass|link)|recover|new link|log ?in|sign ?in)\b/,
    answer: () => `Go to ${site(paths.passRecover())} and enter the email you paid with. We'll send you a fresh link to your pass.`,
  },
  {
    // "How does this work?", "I'm confused", "where do I start": the three steps and where to go.
    test: /\b(how (does|do|will) ((this|the|your) (web)?site|this|it|event access|you( guys)?) work|how (do|can|should) i (use|start|begin)|where (do|should|can) i (start|begin)|how to use|confus(ed|ing)|navigate|new here|what do i do)\b/,
    answer: (p) =>
      `${HOW_IT_WORKS} ${bothTiersSentence(p)} ${FEE_NOTE} To browse first, see ${site(paths.search())} or the buyer's guide at ${site(paths.guide("how-to-rent-carnival-rides"))}.`,
  },
  {
    // "Why does it cost money?", "why pay you?", "what am I paying for?" (before price: "why is it $99").
    test: /\b(why (does|do|is|would|should|must) (it|this|event access|you|i)\b[^.?!]{0,25}\b(cost|charge|pay|fee|money)|why (is|isn'?t) (it|this|event access) free|why (should|would|do) i (pay|use) you|why pay|what am i paying for|is it worth|what'?s the catch)\b/,
    answer: (p) => {
      const std = p.standard ?? p.ferris;
      return `Browsing rides and seeing how many operators match your event is free. Event Access is what we charge for: ${bothTiersSentence(p)}${std ? ` It gives you direct contact details for up to ${std.unlockLimit} matching independent operators for ${std.validityDays} days, and the offer shows the exact number before you pay (all of them when fewer match).` : ""} That access fee is how we're paid instead of taking a cut: we take no commission or markup on the rental, and you agree price, dates and the contract directly with each operator.`;
    },
  },
  {
    // "How does contacting operators work?", "what happens after I pay?"
    test: /\b(how (does|do|will) (the )?(direct )?contact(ing)?( operators?)? work|how do i (contact|reach|call|get in touch with) (the )?operators?|what happens (after|once|when) i (pay|buy|purchase)|after (i pay|paying|purchase|i buy))\b/,
    answer: (p) => {
      const std = p.standard ?? p.ferris;
      return `After you pay, your pass opens with your matching operators and the link is emailed to you. You unlock them one at a time to see each operator's company name and the phone, email or website they list${std ? `, up to ${std.unlockLimit} operators (all of them when fewer match)` : ""}. Then you contact them yourself: share your date, location and ride, ask for a quote, and agree price, delivery, crew and the contract with them. We aren't part of the call or the rental. Lost the link? Get a fresh one at ${site(paths.passRecover())}.`;
    },
  },
  {
    // "Are you a broker?", "do you own the rides?": who the customer deals with. We don't verify ownership.
    test: /\b(brokers?|middle ?m[ae]n|mark ?-?ups?|re-?sell(er|ers|ing)?|do you (guys )?own|are you the owners?|who owns)\b/,
    answer: () =>
      `No, we're not a broker, and we don't rent rides ourselves. We list rides from independent ride operators, and Event Access gives you the contact details of operators that match your event, so you contact them yourself, compare quotes and book directly. We take no commission or markup on the rental. We don't verify who owns each ride, so ask each operator; ${site(paths.guide("ride-owner-vs-rental-broker"))} lists the questions to ask about ownership, crews, insurance and inspections.`,
  },
  {
    test: /\b(how much|price|pricing|cost|costs|fee|what is event access|what do i get)\b/,
    answer: (p) => {
      const std = p.standard ?? p.ferris;
      return `${bothTiersSentence(p)} ${FEE_NOTE}${std ? ` Each purchase covers one event and one ride requirement, with contact details for up to ${std.unlockLimit} matching operators over ${std.validityDays} days.` : ""} You see how many operators match before you pay, and the offer states the exact number of contacts. We take no commission or markup on the rental.`;
    },
  },
  {
    test: /\b(book|booking|reserve|reservation|availability|available on)\b/,
    answer: () =>
      `We don't book rides or confirm dates. Event Access gives you direct contact details for matching operators, and you arrange availability, price and payment with them. You can also press "Request Availability" on a ride and our team will look into it; nothing is sent to operators automatically.`,
  },
  {
    test: /\b(human|real person|talk to (someone|a person|you)|speak (to|with)|customer service|contact (you|support)|support)\b/,
    answer: () => `You can reach our team at ${SUPPORT}.`,
  },
];

/** "Did you send me the email?", "I never got the email", "where's my email". */
const EMAIL_STATUS = /\b(did|have|has|was|were|is)\b[^.?!]{0,40}\b(send|sent|email(ed)?|mail(ed)?)\b|\b(where'?s|where is|wheres)\b[^.?!]{0,20}\bemail\b|\b(didn'?t|did not|haven'?t|have not|never) (get|got|receive[d]?|see|saw)\b[^.?!]{0,20}\bemail\b|\bno email\b/;

export interface EmailStatus { emailOnFile: boolean; savedSearchEmailSent: boolean; missingForEmail: string[] }

/** Whether the options email went out, from the application's own record (never a guess). */
export function emailStatusAnswer(message: string, state: EmailStatus): string | null {
  if (!EMAIL_STATUS.test(normalise(message))) return null;
  if (state.savedSearchEmailSent) return "Yes. Your ride options were emailed to the address you gave; check your spam folder if you don't see them. Tell me if you'd like them sent again or to a different address.";
  if (state.missingForEmail.length) return `Not yet. I still need your ${listOf(state.missingForEmail)} before I can match operators and email the options. Tell me in the chat and I'll send them.`;
  if (!state.emailOnFile) return `Not yet. Press "Email me these options" under the ride results and enter your email, and I'll send them right away.`;
  return `Not yet. Press "Email me these options" under the ride results and I'll send them to the address you gave.`;
}

/** A policy answer for a customer-service question, or null when none applies. */
export function faqAnswer(message: string, products: AccessProducts, state?: EmailStatus): string | null {
  const fromState = state ? emailStatusAnswer(message, state) : null;
  if (fromState) return fromState;
  const text = normalise(message);
  return FAQ.find((f) => f.test.test(text))?.answer(products) ?? null;
}
