/** `npm run emails:rides`: writes the ride emails (src/lib/email/ride-emails.ts) to /emails, to save as templates in Emailit. Sends nothing. */
import fs from "node:fs";
import { RIDE_EMAILS, rideEmailMjml } from "../src/lib/email/ride-emails";

for (const e of RIDE_EMAILS) fs.writeFileSync(`emails/rides-${e.id}.mjml`, rideEmailMjml(e));
console.log(`${RIDE_EMAILS.length} emails written to emails/`);
