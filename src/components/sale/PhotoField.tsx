"use client";

import { useState, type ChangeEvent } from "react";

const LONGEST = 1600;

/** A phone photo is far too big to send and says where it was taken: draw it again, smaller, as a plain JPEG. */
async function smaller(file: File): Promise<File | null> {
  try {
    const picture = await createImageBitmap(file);
    const k = Math.min(1, LONGEST / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * k);
    canvas.height = Math.round(picture.height * k);
    canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    return blob && new File([blob], "photo.jpg", { type: "image/jpeg" });
  } catch {
    return null;
  }
}

export function PhotoField({ id, max }: { id: string; max: number }) {
  const [note, setNote] = useState("");
  async function onChange(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const chosen = [...(input.files ?? [])];
    if (!chosen.length) return setNote("");
    setNote("Getting your photos ready…");
    const ready = (await Promise.all(chosen.slice(0, max).map(smaller))).filter((f) => f !== null);
    const list = new DataTransfer();
    ready.forEach((f) => list.items.add(f));
    input.files = list.files;
    const lost = Math.min(chosen.length, max) - ready.length;
    setNote([`${ready.length} photo${ready.length === 1 ? "" : "s"} ready.`, chosen.length > max ? `We take ${max}, so the first ${max} are used.` : "", lost ? `${lost} couldn’t be read. Try a JPEG or a screenshot of it.` : ""].filter(Boolean).join(" "));
  }
  return (
    <div className="sm:col-span-2">
      <label className="label" htmlFor={id}>Photos <span className="font-normal text-muted">(optional, up to {max})</span></label>
      <input className="input file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-ink" id={id} name="photos" type="file" accept="image/*" multiple onChange={onChange} />
      <p className="mt-1 text-xs text-muted" role="status">{note || "Your own photos sell it: the whole thing set up, then the parts that wear."}</p>
    </div>
  );
}
