import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/pseo";
import { PhotoCredit } from "@/components/PhotoCredit";
import { BRAND } from "@/lib/config";
import { photosOf, photoTopics } from "@/lib/photos";
import { canonicalUrl, paths } from "@/lib/seo/routes";

/** Who took the library photos. For the photographers, whose licences ask for it, not for search: never indexed. */
export const metadata: Metadata = { title: `Photo credits | ${BRAND.name}`, alternates: { canonical: canonicalUrl(paths.photoCredits()) }, robots: { index: false, follow: true } };

export default function PhotoCreditsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Breadcrumbs items={[{ name: "Home", path: paths.home() }, { name: "Photo credits", path: paths.photoCredits() }]} />
      <h1 className="mt-6 text-4xl">Photo credits</h1>
      <p className="mt-3 text-ink-soft">Most photos here show the same kind of thing, not the exact one for rent or for sale. These are the people who took them. We cropped and resized the photos, and blurred business names and faces in some. If a photo is yours and something is wrong, email <a className="underline" href={`mailto:support@${BRAND.domain}`}>support@{BRAND.domain}</a>.</p>
      <ul className="mt-8 space-y-2 text-sm text-ink-soft">
        {photoTopics().flatMap((t) => photosOf(t)).map((p) => (
          <li key={p.src}><a className="underline" href={p.src}>{p.alt}</a>. <PhotoCredit photo={p} /></li>
        ))}
      </ul>
    </div>
  );
}
