import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/config";
import { paths } from "@/lib/seo/routes";

export const metadata: Metadata = { title: `We have your job | ${BRAND.name}`, robots: { index: false, follow: false } };
export default function JobPosted() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl" data-testid="job-posted">We have your job</h1>
      <p className="mt-4 text-lg text-ink-soft">A person looks at every ad before it goes up. We&rsquo;ll email you the moment yours is live.</p>
      <p className="mt-3 text-ink-soft">The email you get now has a private link to your ad. Use it to take the ad down when you&rsquo;ve hired. To change something, write to <a className="font-semibold underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a>.</p>
      <Link href={paths.jobs()} className="btn-primary mt-8">Back to the jobs</Link>
    </div>
  );
}
