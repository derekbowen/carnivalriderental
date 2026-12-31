/**
 * Customer-service answers that need no AI: the common questions, answered from the published guide to
 * the free directory (/access-policy). The chat uses them when the
 * AI step is unavailable, so a customer is never left without an answer.
 */
import { BRAND } from "../config";
import { ANY_RIDE_COST, costText } from "../pricing/published-prices";
import { paths } from "../seo/routes";
import { HOW_IT_WORKS } from "./site-guide";
import { listOf } from "./state";

const SUPPORT = `support@${BRAND.domain}`;
const site = (path: string) => `${BRAND.domain}${path}`;
/** Said whenever cost comes up: the directory is free, the rental is the operator's price. */
const FREE_NOTE = "Using the site is free: no fee, no commission. Each operator quotes and charges for the ride rental itself.";

/** Shown when no answer applies and the AI step is unavailable. */
export const NO_AI_REPLY = `I can't answer that automatically right now. To find rides for your event, use the event form at ${site(paths.concierge())}. For anything else, email ${SUPPORT}.`;

const DEAD_CONTACT = /\b(disconnected|wrong number|not in service|out of service|bounced?|bouncing|undeliverable|(number|email|phone|contact|website|site|link) (is )?(dead|down|gone|(does ?n'?t|doesnt|did ?n'?t|didnt|is ?n'?t|is not) work(ing)?))\b/;
const NO_REPLY = /\b((did ?n'?t|didnt|did not|does ?n'?t|doesnt|won'?t|wont|not|never|nobody|no one)\b[^.?!]{0,30}\b(answer(ing)?|respond(ing)?|repl(y|ying|ied)|pick(ing|ed)? up|call(ed)? (me )?back|get back to me)|no (answer|reply|response)|voice ?mail|unanswered)\b/;
const normalise = (message: string) => message.toLowerCase().replace(/[\u2019\u2018]/g, "'");

/** A report that an operator didn't reply or a contact didn't work: support, not a request to reveal contacts. */
export const isContactProblem = (message: string) => DEAD_CONTACT.test(normalise(message)) || NO_REPLY.test(normalise(message));

const DIDNT_WORK = `open your list of contacts and press "This contact didn't work" next to that operator. We check it and fix or remove it.`;

/** Questions in the order they are checked: the first match answers. */
const FAQ: { test: RegExp; answer: () => string }[] = [
  {
    // A contact that doesn't work at all (before "no answer": "doesn't work" is not a missed call).
    test: DEAD_CONTACT,
    answer: () => `Sorry about that. If a contact doesn't work (number disconnected, email bounces, website gone), ${DIDNT_WORK}`,
  },
  {
    test: NO_REPLY,
    answer: () =>
      `Operators are independent businesses and don't always pick up right away. Leave a voicemail with your event date and location, then try their email or website, and call the next operator on your list. If the contact itself doesn't work (number disconnected, email bounces, website gone), ${DIDNT_WORK}`,
  },
  {
    test: /\b(refund|money back|charge ?back|dispute|credits?|expires?|expired)\b/,
    answer: () => `The site is free now: no credits, and nothing to refund. If you bought Event Access before 2026-12-31, email ${SUPPORT} and we'll sort it out under the terms on your receipt.`,
  },
  {
    test: /\b(lost (my )?(pass|link|access|list|contacts)|can'?t find (my )?(pass|link|list|contacts)|cannot find (my )?(pass|link|list|contacts)|recover|new link|log ?in|sign ?in)\b/,
    answer: () => `Go to ${site(paths.passRecover())} and enter the email you searched with. We'll send you a fresh link to your operator contacts. There is no account or password.`,
  },
  {
    // "How does this work?", "I'm confused", "where do I start": the steps and where to go.
    test: /\b(how (does|do|will) ((this|the|your) (web)?site|this|it|event access|you( guys)?) work|how (do|can|should) i (use|start|begin)|where (do|should|can) i (start|begin)|how to use|confus(ed|ing)|navigate|new here|what do i do)\b/,
    answer: () => `${HOW_IT_WORKS} ${FREE_NOTE} To browse first, see ${site(paths.search())} or the buyer's guide at ${site(paths.guide("how-to-rent-carnival-rides"))}.`,
  },
  {
    // "How does contacting operators work?"
    test: /\b(how (does|do|will) (the )?(direct )?contact(ing)?( operators?)? work|how do i (contact|reach|call|get in touch with) (the )?operators?)\b/,
    answer: () => `Fill in the form at ${site(paths.connect())}: the ride, your city and date, and a few questions about your event and budget. It shows what a ride really costs. If you're ready to rent, you see each matching operator's company name and the phone, email or website they list, and we email you a copy. Then you contact them yourself: ask for a quote, and agree price, delivery, crew and the contract with them. We aren't part of the call or the rental.`,
  },
  {
    // "Are you a broker?", "do you own the rides?": who the customer deals with. We don't verify ownership.
    test: /\b(brokers?|middle ?m[ae]n|mark ?-?ups?|re-?sell(er|ers|ing)?|do you (guys )?own|are you the owners?|who owns)\b/,
    answer: () =>
      `No, we're not a broker, and we don't rent rides ourselves. We list rides from independent ride operators and give you the contact details of the ones that match your event, free, so you contact them yourself, compare quotes and book directly. We take no commission or markup on the rental. We don't verify who owns each ride, so ask each operator; ${site(paths.guide("ride-owner-vs-rental-broker"))} lists the questions to ask about ownership, crews, insurance and inspections.`,
  },
  {
    test: /\b(for sale|buy (a|an|used|new)|used (ride|equipment)|sell my|selling my)\b/,
    answer: () => `Rides and equipment for sale have their own section: ${site(paths.sale())}. Each page says what the item is, the asking price when there is one, and links to the seller's ad.`,
  },
  {
    test: /\b(how much|price|pricing|costs?|fee|free|pay|charge|catch|worth it|what is event access|what do i get)\b/,
    answer: () => `${FREE_NOTE} Rental companies' published prices run from ${costText(ANY_RIDE_COST)} per ride for an event, and distance, hours, crew and power move them. If you're ready to rent, ${site(paths.connect())} gives you the operators near your event, so ask two or three for a quote.`,
  },
  {
    test: /\b(book|booking|reserve|reservation|availability|available on)\b/,
    answer: () =>
      `We don't book rides or confirm dates. You get direct contact details for matching operators, and you arrange availability, price and payment with them. You can also press "Request Availability" on a ride and our team will look into it; nothing is sent to operators automatically.`,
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
export function faqAnswer(message: string, state?: EmailStatus): string | null {
  const fromState = state ? emailStatusAnswer(message, state) : null;
  if (fromState) return fromState;
  const text = normalise(message);
  return FAQ.find((f) => f.test.test(text))?.answer() ?? null;
}
