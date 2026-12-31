import type { LibraryPhoto } from "@/lib/photos";

/** Who took a library photo, and where it comes from. */
export const PhotoCredit = ({ photo }: { photo: LibraryPhoto }) => (
  <span data-testid="photo-credit">
    Photo: <a className="underline" href={photo.page} rel="nofollow noopener" target="_blank">{photo.by}, {photo.source}</a>
    {photo.licenseUrl ? <>, <a className="underline" href={photo.licenseUrl} rel="nofollow noopener license" target="_blank">{photo.license}</a>, cropped and resized</> : null}.
    {photo.source === "U.S. Army" ? " Its use here doesn’t mean the Army endorses anything." : null}
  </span>
);
