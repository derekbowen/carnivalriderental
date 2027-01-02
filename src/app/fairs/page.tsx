import type { Metadata } from "next";
import { FairsHub, HUB_META } from "@/components/fairs/FairPages";
import { fairGate } from "@/lib/fairs/gate";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

/** "Coming up" moves with the calendar. */
export const revalidate = 86400;
export const metadata: Metadata = seoMetadata({ path: paths.fairs(), ...HUB_META, gate: fairGate() });
export default function Page() {
  return <FairsHub today={new Date().toISOString().slice(0, 10)} />;
}
