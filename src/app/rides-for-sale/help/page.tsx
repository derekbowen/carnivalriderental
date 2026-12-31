import type { Metadata } from "next";
import { HelpPage } from "@/components/sale/SaleInfoPages";
import { saleGate } from "@/lib/sale/gate";
import { HELP } from "@/lib/sale/pages";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

export const revalidate = 86400;
export const metadata: Metadata = seoMetadata({ path: paths.saleHelp(), ...HELP, gate: saleGate() });

export default HelpPage;
