import { writeCategorySamples } from "./harness";
import { seedSaleAds } from "./sale-ads";

export default async function globalSetup() {
  writeCategorySamples();
  await seedSaleAds();
}
