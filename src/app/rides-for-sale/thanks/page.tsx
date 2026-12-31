import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/config";
import { paths } from "@/lib/seo/routes";

export const metadata: Metadata = { title: `We have your request | ${BRAND.name}`, robots: { index: false, follow: false } };

export default function Thanks() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl" data-testid="buyer-thanks">We have your request</h1>
      <p className="mt-4 text-lg text-ink-soft">A person reads it. We&rsquo;ll call or email you when we know of equipment that fits.</p>
      <p className="mt-3 text-ink-soft">Forgot something? Email <a className="font-semibold underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a>.</p>
      <Link href={paths.sale()} className="btn-primary mt-8">Back to rides for sale</Link>
    </div>
  );
}
