import type { Metadata } from "next";
import { FinancingPage } from "@/components/sale/SaleInfoPages";
import { saleGate } from "@/lib/sale/gate";
import { FINANCING } from "@/lib/sale/pages";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";

export const revalidate = 86400;
export const metadata: Metadata = seoMetadata({ path: paths.saleFinancing(), ...FINANCING, gate: saleGate() });

export default FinancingPage;
