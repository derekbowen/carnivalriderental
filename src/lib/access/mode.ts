/**
 * Free directory (founder decision 2026-12-31): nobody pays to see operator contacts. The visitor fills in the
 * short form, the search is saved (that is what we collect), and every matching operator's contact details open
 * at once. The paid Event Access machinery (Stripe checkout, refunds, prices) stays in the code, switched off:
 * `DIRECTORY_MODE=paid` runs it again and is only for its own tests until the founder decides how to charge.
 */
export const freeDirectory = (env: Record<string, string | undefined> = process.env): boolean => env.DIRECTORY_MODE !== "paid";
