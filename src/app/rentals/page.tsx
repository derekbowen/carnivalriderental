import { RENTALS_META, RentalsPage } from "@/components/party/PartyPages";
import { partyGate } from "@/lib/party/routes";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

export const metadata = seoMetadata({ path: paths.rentals(), ...RENTALS_META, gate: partyGate(paths.rentals()) });
export default RentalsPage;
