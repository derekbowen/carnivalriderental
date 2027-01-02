/**
 * The ride emails for people on the "wants to rent rides" list (founder, 2027-01-02): six, a week or two apart, sent by
 * an automation in Emailit. Written here, so prices come from published-prices.ts and links from `paths`, then saved as
 * templates there (`npm run emails:rides` writes /emails/*.mjml). Never an operator's name, a promise that a ride is
 * free on a date, or a price of one listing. Photos: public-domain ones from the photo library, as JPG in public/email
 * because some mail programs can't show WebP.
 */
import { NAMED_RIDES } from "../home";
import { COST_RANGES, costText, type CostGroupId } from "../pricing/published-prices";
import { paths } from "../seo/routes";

const SITE = "https://carnivalriderental.us";
/** In Emailit, a value the founder fills in once; US law wants a mailing address in every marketing email. */
export const ADDRESS_TAG = "{{global.carnival_mailing_address}}";

interface Ride { photo: string; alt: string; title: string; text: string; href: string; link: string }
export interface RideEmail { id: string; waitDays: number; subject: string; preview: string; heading: string; intro: string; rides: Ride[]; table?: { label: string; cost: string }[]; after?: string; button: { label: string; href: string } }

const cost = (id: CostGroupId) => { const r = COST_RANGES.find((c) => c.id === id)!; return costText(r); };
const seen = (id: CostGroupId) => `Published prices we found: ${cost(id)}.`;
const kind = (label: string) => NAMED_RIDES.find((r) => r.label === label)!.href;
const TELL = { label: "Tell us about your event", href: paths.connect() };

export const RIDE_EMAILS: RideEmail[] = [
  {
    id: "1-most-asked", waitDays: 0, subject: "Carnival rides you can rent", preview: "A Ferris wheel, a carousel, swings. They come to you.",
    heading: "Yes, you can rent a Ferris wheel", intro: "And a carousel, and the swings. Ride operators bring them on trailers, set them up and run them. Here are three to start with.",
    rides: [
      { photo: "ferris-wheel-2015634076", alt: "A Ferris wheel with colorful cars", title: "Ferris wheels", text: `The one everybody sees from the road. ${seen("ferris-wheel")}`, href: kind("Ferris wheels"), link: "See Ferris wheels" },
      { photo: "carousel-2017711610", alt: "Painted carousel horses", title: "Carousels", text: `Grandparents ride this one too. ${seen("carousel")}`, href: kind("Carousels"), link: "See carousels" },
      { photo: "swings-2013630667", alt: "A swing ride in the air", title: "Swing rides", text: "Chairs on chains that fly out over the crowd. There are small ones for kids and big ones for everybody.", href: kind("Swing rides"), link: "See swing rides" },
    ],
    button: TELL,
  },
  {
    id: "2-little-kids", waitDays: 7, subject: "Rides for little kids", preview: "Small rides that fit a school lot or a church picnic.",
    heading: "Small rides for small people", intro: "School carnival, church picnic, birthday with the whole class. These take less room than the big rides and cost a lot less.",
    rides: [
      { photo: "kiddie-planes-2013630660", alt: "A helicopter ride for small children", title: "Kiddie rides", text: `Little planes, cars and boats that go round and round. ${seen("kiddie")}`, href: kind("Kiddie rides"), link: "See kiddie rides" },
      { photo: "family-coaster-2016630301", alt: "A green caterpillar roller coaster", title: "Small roller coasters", text: "A first coaster, close to the ground. Good practice for the big ones.", href: kind("Roller coasters"), link: "See roller coasters" },
      { photo: "tea-cups-2017880871", alt: "Giant teacups", title: "Spinning teacups", text: "You turn the wheel, so it’s your own fault how dizzy you get.", href: kind("Spinning teacups"), link: "See teacups" },
    ],
    after: `Short on room? <a href="${SITE}${kind("Trackless trains")}?utm_source=email&amp;utm_campaign=rides-2">Trackless trains</a> drive around the parking lot, no rails needed. ${seen("train")}`,
    button: TELL,
  },
  {
    id: "3-big-thrills", waitDays: 14, subject: "The rides teenagers stand in line for", preview: "Upside down, sideways, and very fast.",
    heading: "The loud end of the midway", intro: "For a county fair, a college or a festival that wants a line of teenagers. These are big, so check your space and power first.",
    rides: [
      { photo: "zipper-2013632992", alt: "A Zipper ride against a blue sky", title: "Thrill rides", text: `Zippers, drop towers and everything else that turns you over. Published prices we found: ${cost("big")} for one.`, href: kind("Thrill rides"), link: "See thrill rides" },
      { photo: "coaster-2017712043", alt: "A roller coaster car going over a hill", title: "Roller coasters", text: "Some coasters travel. They come apart, ride on trucks and go back together at your event.", href: kind("Roller coasters"), link: "See roller coasters" },
      { photo: "pirate-ship-2017712399", alt: "A swinging pirate ship ride", title: "Pirate ships", text: "Swings higher every time. The back row is the best one.", href: kind("Pirate ships"), link: "See pirate ships" },
    ],
    button: TELL,
  },
  {
    id: "4-what-it-costs", waitDays: 14, subject: "What does a carnival ride cost?", preview: "Real prices that rental companies put on their own websites.",
    heading: "What one ride costs", intro: "These are prices that rental companies publish on their own websites, for one ride for a few hours or a day. Yours depends on the date, the drive and the site, so ask each company what’s included.",
    rides: [], table: COST_RANGES.map((r) => ({ label: r.label, cost: costText(r) })),
    after: "Tell us your date, place and budget, and we’ll show you phone numbers of companies that list what you want. It’s free, and you deal with them directly.",
    button: TELL,
  },
  {
    id: "5-games-and-more", waitDays: 14, subject: "Dunk your boss", preview: "Games, dunk tanks and obstacle courses, for when a big ride is too much.",
    heading: "No room for a Ferris wheel?", intro: "You can have a good time without one. These fit almost anywhere.",
    rides: [
      { photo: "dunk-tank-wm-1c63f60a19", alt: "A dunk tank right after a splash", title: "Dunk tanks", text: "One target, one cold bath. Good for raising money.", href: paths.rentalType("dunk-tanks"), link: "See dunk tanks" },
      { photo: "game-stand-2013632987", alt: "A carnival game stand", title: "Carnival games", text: "Ring toss, water guns, balloon darts. Bring your own prizes or ask the company.", href: paths.rentalType("midway-and-booth-games"), link: "See carnival games" },
      { photo: "obstacle-course-wm-65f6b1b04f", alt: "A jungle-themed inflatable obstacle course on a lawn", title: "Obstacle courses", text: "Two people race, everybody else yells. Plan on a flat spot and a power outlet.", href: paths.rentalType("obstacle-courses"), link: "See obstacle courses" },
    ],
    button: TELL,
  },
  {
    id: "6-will-it-fit", waitDays: 14, subject: "Will it fit?", preview: "Three things to check before you call anybody.",
    heading: "Three things to check first", intro: "Know these before you call, and the call takes five minutes.",
    rides: [
      { photo: "ferris-wheel-2013633010", alt: "A Ferris wheel at sunset", title: "How much room do you have?", text: "Here is what each ride takes up, from the rides listed with us. Hold it against your lot.", href: paths.guide("carnival-ride-space-requirements"), link: "Space each ride needs" },
      { photo: "kiddie-cars-2015631917", alt: "Little cars on a ride for children", title: "How tall are your riders?", text: "Most rides have a height rule. Pick rides your crowd can really go on.", href: paths.guide("carnival-ride-height-requirements"), link: "Height rules by ride" },
      { photo: "swings-2013633014", alt: "A swing ride at a fair at dusk", title: "Who brings it?", text: "Some companies own their rides and some book them from others. Ask. Here’s what to say.", href: paths.guide("ride-owner-vs-rental-broker"), link: "Owner or broker?" },
    ],
    button: TELL,
  },
];

/** Every link says which email it came from ("rides-1"), so the leads page shows what works. */
export const emailLink = (href: string, id: string) => `${SITE}${href}${href.includes("?") ? "&amp;" : "?"}utm_source=email&amp;utm_campaign=rides-${id[0]}`;
export const emailPhoto = (name: string) => `${SITE}/email/${name}.jpg`;

export function rideEmailMjml(e: RideEmail): string {
  const rides = e.rides.map((r) => `
<mj-section padding="8px 0 20px"><mj-column>
<mj-image src="${emailPhoto(r.photo)}" alt="${r.alt}" href="${emailLink(r.href, e.id)}" />
<mj-text mj-class="title">${r.title}</mj-text>
<mj-text>${r.text}</mj-text>
<mj-text><a href="${emailLink(r.href, e.id)}">${r.link}</a></mj-text>
</mj-column></mj-section>`).join("");
  const table = e.table ? `
<mj-section padding="0 0 20px"><mj-column>
<mj-table css-class="costs">${e.table.map((t) => `<tr><td>${t.label}</td><td align="right"><b>${t.cost}</b></td></tr>`).join("")}</mj-table>
</mj-column></mj-section>` : "";
  return `<mjml lang="en">
<mj-head>
<mj-title>${e.subject}</mj-title>
<mj-preview>${e.preview}</mj-preview>
<mj-attributes>
<mj-all font-family="Arial, Helvetica, sans-serif" />
<mj-section background-color="#ffffff" />
<mj-text color="#0b1b3f" font-size="16px" line-height="1.5" padding="8px 24px 0" />
<mj-image padding="0 24px" border-radius="10px" />
<mj-table color="#0b1b3f" font-size="16px" line-height="24px" padding="0 24px" />
<mj-button background-color="#ffc629" color="#0b1b3f" font-size="17px" font-weight="700" border-radius="10px" inner-padding="15px 26px" align="left" padding="20px 24px 0" />
<mj-class name="title" font-size="21px" font-weight="700" padding="16px 24px 0" />
<mj-class name="small" color="#56627d" font-size="13px" />
</mj-attributes>
<mj-style inline="inline">a { color: #0b1b3f; font-weight: 700 } .small a { color: #56627d; font-weight: 400 } .top a { color: #ffffff; text-decoration: none } .costs td { border-bottom: 1px solid #e1e5ee; padding: 11px 0 }</mj-style>
</mj-head>
<mj-body background-color="#f3f5fa">
<mj-section background-color="#0b1b3f" padding="10px 0 18px"><mj-column><mj-text css-class="top" font-size="18px"><a href="${emailLink(paths.home(), e.id)}">Carnival Ride Rental</a></mj-text></mj-column></mj-section>
<mj-section padding="20px 0"><mj-column>
<mj-text font-size="30px" line-height="1.15" font-weight="700">${e.heading}</mj-text>
<mj-text>${e.intro}</mj-text>
</mj-column></mj-section>${rides}${table}
<mj-section padding="0 0 32px"><mj-column>
${e.after ? `<mj-text>${e.after}</mj-text>\n` : ""}<mj-button href="${emailLink(e.button.href, e.id)}">${e.button.label}</mj-button>
</mj-column></mj-section>
<mj-section background-color="#f3f5fa" padding="12px 0 32px"><mj-column>
<mj-text mj-class="small">You left your email on carnivalriderental.us and said you want to rent rides. Photos show the same kind of ride, not the exact one you would rent. Companies set their own prices and dates.</mj-text>
<mj-text mj-class="small" css-class="small"><a href="{{unsubscribe_url}}">Unsubscribe</a></mj-text>
<mj-text mj-class="small">Carnival Ride Rental, ${ADDRESS_TAG}</mj-text>
</mj-column></mj-section>
</mj-body>
</mjml>
`;
}
