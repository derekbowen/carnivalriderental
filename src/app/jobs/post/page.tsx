import type { Metadata } from "next";
import { PostJobForm } from "@/components/jobs/JobForms";
import { Breadcrumbs, JsonLd } from "@/components/pseo";
import { jobGate } from "@/lib/jobs/gate";
import { JOB_KINDS } from "@/lib/jobs/kinds";
import { PAY_PER, YES_NO } from "@/lib/jobs/own";
import { seoMetadata } from "@/lib/seo/metadata";
import { paths } from "@/lib/seo/routes";
import { pageGraph } from "@/lib/seo/structured-data";
import { US_STATES } from "@/lib/taxonomy/states";

const META = { title: "Post a Carnival Job for Free", description: "Hiring ride operators, game and food stand workers, drivers or mechanics? Post the job for free. People apply on the page and their answers go to your email." };
export const metadata: Metadata = seoMetadata({ path: paths.postJob(), ...META, gate: jobGate() });

export default function PostJob() {
  const crumbs = [{ name: "Home", path: paths.home() }, { name: "Carnival jobs", path: paths.jobs() }, { name: "Post a job", path: paths.postJob() }];
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <JsonLd nodes={pageGraph({ path: paths.postJob(), name: "Post a job", description: META.description, crumbs })} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-6 text-4xl">Post a job for free</h1>
      <p className="mb-8 mt-3 text-lg text-ink-soft">A person looks at every ad before it goes up. It stays up for 60 days, or until you take it down with the link in your email.</p>
      <PostJobForm kinds={JOB_KINDS.map(({ id, label }) => ({ id, label }))} per={PAY_PER} yesNo={YES_NO} states={US_STATES.map((s) => ({ abbr: s.abbr, name: s.name }))} />
    </div>
  );
}
