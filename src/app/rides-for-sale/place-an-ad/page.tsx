import type { Metadata } from "next";
import { PlaceAdPage } from "@/components/sale/SaleInfoPages";
import { saleGate } from "@/lib/sale/gate";
import { PLACE_AD } from "@/lib/sale/pages";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

export const revalidate = 86400;
export const metadata: Metadata = seoMetadata({ path: paths.salePlaceAd(), ...PLACE_AD, gate: saleGate() });

export default PlaceAdPage;
