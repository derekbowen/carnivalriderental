#!/usr/bin/env python3
"""
Makes public/photos/{topic}-{n}.webp and src/lib/photos/library.json from scripts/photo-picks.json: photos that are free
to use and that someone looked at. Photos already made stay as they are, so a new pick only downloads itself.

  python3 scripts/photo-library.py            # new picks
  python3 scripts/photo-library.py --check    # downloads nothing: every pick has its file and every file its pick

A pick: {"id", "url", "page", "by", "source", "license", "licenseUrl", "alt", "crop": [left, top, right, bottom] as shares
of the picture, "blur": boxes with a business name, as shares of the finished photo, "pad": true for a tall photo that
would lose its subject: it is shown whole on a blurred copy of itself}. One request at a time, straight from the library
that holds the photo. Wikimedia asks who is asking and is told the site's name (founder's yes, 2026-12-31); take one of its
ready-made widths (330, 500, 960, 1280), never the original.
"""
import io, json, os, subprocess, sys, time
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
PICKS, OUT, DATA = (os.path.join(ROOT, p) for p in ("scripts/photo-picks.json", "public/photos", "src/lib/photos/library.json"))
W, H = 960, 640

UA = "CarnivalRideRentalBot/1.0 (https://carnivalriderental.us/) curl"

def fetch(url):
    who = ["-A", UA, "--retry", "4"] if "wikimedia.org/" in url else []  # curl waits as long as a 429 says
    r = subprocess.run(["curl", "-s", "-f", "-L", "-m", "60", *who, url], capture_output=True)
    if r.returncode: raise SystemExit(f"could not download {url} ({r.returncode})")
    time.sleep(0.3)
    return r.stdout

def frame(raw, crop, blur=(), pad=False):
    from PIL import Image, ImageFilter, ImageOps, ImageStat
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
    l, t, r, b = crop or (0, 0, 1, 1)
    im = im.crop((int(l * im.width), int(t * im.height), int(r * im.width), int(b * im.height)))
    whole = im
    im = ImageOps.fit(im, (W, H), Image.LANCZOS, centering=(0.5, 0.5))
    if pad:
        im = im.filter(ImageFilter.GaussianBlur(30)); whole = ImageOps.contain(whole, (W, H), Image.LANCZOS)
        im.paste(whole, ((W - whole.width) // 2, (H - whole.height) // 2))
    for a in blur:
        box = tuple(int(v * n) for v, n in zip(a, (W, H, W, H))); im.paste(im.crop(box).filter(ImageFilter.GaussianBlur(7)), box)
    if ImageStat.Stat(im.convert("L")).stddev[0] < 5: raise SystemExit("the picture is blank: the library's file is broken, take another size")
    for q in (80, 72, 64, 56, 48, 40, 32):  # below 56 only what is far too heavy: grass, gravel
        buf = io.BytesIO(); im.save(buf, "WEBP", quality=q, method=6)
        if buf.tell() <= (110_000 if q > 56 else 160_000): break
    return buf.getvalue()

def main():
    picks = json.load(open(PICKS)); library, files = {}, set()
    os.makedirs(OUT, exist_ok=True)
    for topic, of in sorted(picks.items()):
        for p in of:
            name = f"{topic}-{p['id'].lower()}.webp"; files.add(name); path = os.path.join(OUT, name)
            if not os.path.exists(path):
                if "--check" in sys.argv: raise SystemExit(f"missing {name}")
                made = frame(fetch(p["url"]), p.get("crop"), p.get("blur", ()), p.get("pad", False))
                open(path, "wb").write(made)
            elif not os.path.getsize(path): raise SystemExit(f"empty file {name}: remove it and run this again")
            library.setdefault(topic, []).append({"src": f"/photos/{name}", **{k: p.get(k) for k in ("alt", "by", "source", "page", "license", "licenseUrl")}})
    extra = sorted(set(os.listdir(OUT)) - files)
    if extra: raise SystemExit(f"files without a pick: {extra}")
    text = json.dumps(library, indent=1, ensure_ascii=False) + "\n"
    if "--check" in sys.argv:
        if open(DATA).read() != text: raise SystemExit("library.json is out of date")
    else: open(DATA, "w").write(text)
    print(json.dumps({"topics": len(library), "photos": len(files), "KB": sum(os.path.getsize(os.path.join(OUT, f)) for f in files) // 1000}))

if __name__ == "__main__": main()
