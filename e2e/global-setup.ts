import { writeCategorySamples } from "./harness";
import { seedJobOrders } from "./job-orders";
import { seedSaleAds } from "./sale-ads";

export default async function globalSetup() {
  writeCategorySamples();
  await seedSaleAds();
  await seedJobOrders();
}
