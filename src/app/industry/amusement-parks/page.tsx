import { ParksPage, PARKS_META } from "@/components/industry/IndustryPages";
import { parks } from "@/lib/industry";
import { industryGate } from "@/lib/industry/gate";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

export const metadata = seoMetadata({ path: paths.industryList("amusement-parks"), ...PARKS_META, gate: industryGate(parks.length) });
export default ParksPage;
