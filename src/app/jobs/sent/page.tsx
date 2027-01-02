import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/config";
import { paths } from "@/lib/seo/routes";

export const metadata: Metadata = { title: `You applied | ${BRAND.name}`, robots: { index: false, follow: false } };
export default function JobSent() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl" data-testid="job-sent">You applied</h1>
      <p className="mt-4 text-lg text-ink-soft">Your answers are on their way to the employer, who calls or emails you if it&rsquo;s a fit. Keep your phone close, and apply for more than one.</p>
      <p className="mt-3 text-ink-soft">A real employer never asks you to pay for a job, and doesn&rsquo;t need your Social Security number or bank details before you are hired. If one does, tell us at <a className="font-semibold underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a>.</p>
      <Link href={paths.jobs()} className="btn-primary mt-8">See more jobs</Link>
    </div>
  );
}
