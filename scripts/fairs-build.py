#!/usr/bin/env python3
"""Builds src/lib/fairs/fairs.json from one file per state (docs/FAIRS.md).

  python3 -I scripts/fairs-build.py <folder with {state}.json> <folder with the Census gazetteer files>

Each fair: name, kind, city, county, venue, next, last, website, rides, source. Coordinates are the town's middle from the
Census Bureau's gazetteer (public domain), or the county's when the town isn't in it. Nothing is made up: an unknown
field is left out. Stops when something looks wrong, so a bad file never reaches the site.
"""
import csv, datetime, glob, json, os, re, sys, unicodedata
from urllib.parse import urlsplit

YEAR = 2027
CHECKED = "January 2027"
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KINDS = {"state", "county", "regional", "festival"}
src, gaz = sys.argv[1], sys.argv[2]
problems: list[str] = []


def key(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\bsaint\b", "st", s).replace("mount ", "mt ").replace("fort ", "ft ")
    return re.sub(r"[^a-z0-9]", "", s)


SUFFIX = re.compile(r" (city and borough|consolidated government.*|metro(politan)? government.*|unified government.*|city|town|village|borough|CDP|municipality|township|plantation|charter township|urban county|census area|county|parish)( \(.*\))?$", re.I)


def table(pattern: str) -> dict:
    out: dict = {}
    for path in glob.glob(os.path.join(gaz, pattern)):
        with open(path, encoding="utf-8") as f:
            rows = csv.reader(f, delimiter="\t")
            head = [h.strip() for h in next(rows)]
            st, nm, la, lo = (head.index(x) for x in ("USPS", "NAME", "INTPTLAT", "INTPTLONG"))
            for r in rows:
                name = r[nm].strip()
                for n in {name, SUFFIX.sub("", name)}:
                    out.setdefault((r[st].lower(), key(n)), (round(float(r[la]), 3), round(float(r[lo]), 3)))
    return out


places, towns, counties = table("*place_national.txt"), table("*cousubs_national.txt"), table("*counties_national.txt")


def days(v, year: int, where: str):
    if not v:
        return None
    a, b = (v["start"], v["end"]) if isinstance(v, dict) else v
    da, db = datetime.date.fromisoformat(a), datetime.date.fromisoformat(b)
    if not (da <= db and (db - da).days <= 75 and year in (da.year, db.year)):
        problems.append(f"{where}: odd dates {v}")
    return [a, b]


def slugify(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.replace("&", " and ").replace("'", "").replace("’", "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", s)).strip("-")[:80].strip("-")


with open(os.path.join(HERE, "scripts/fairs-dead-sites.json"), encoding="utf-8") as f:
    DEAD = json.load(f)


def site(u, where: str):
    if not u:
        return None
    u = u.strip()
    if u in DEAD:
        u = DEAD[u]
        if not u.startswith("http"):
            return None
    if u.startswith("http://") or u.startswith("https://"):
        p = urlsplit(u)
        if p.hostname and "." in p.hostname and " " not in u:
            return u
    problems.append(f"{where}: odd address {u}")
    return None


fairs, far = [], 0
for path in sorted(glob.glob(os.path.join(src, "??.json"))):
    st = os.path.basename(path)[:2]
    with open(path, encoding="utf-8") as f:
        rows = json.load(f)
    rows = rows["fairs"] if isinstance(rows, dict) else rows
    used: dict = {}
    for r in rows:
        name = re.sub(r"\s+", " ", r["name"]).strip()
        where = f"{st} {name}"
        if r["kind"] not in KINDS:
            problems.append(f"{where}: kind {r['kind']}")
        city = (r.get("city") or "").strip() or None
        county = re.sub(r" (county|parish|borough)$", "", (r.get("county") or "").strip(), flags=re.I) or None
        if not city and not county:
            print(f"left out, nobody says where it is: {where}")
            continue
        slug = slugify(name)
        if slug in used:
            slug = slugify(f"{name} {city or county or ''}")
        if slug in used or not slug:
            problems.append(f"{where}: twice ({slug})")
            continue
        used[slug] = True
        at = None
        if city:
            at = places.get((st, key(city))) or towns.get((st, key(city)))
        if not at and county:
            at = counties.get((st, key(county)))
        if not at:
            far += 1
        f = {
            "slug": slug, "name": name, "kind": r["kind"], "state": st, "city": city, "county": county,
            "venue": (r.get("venue") or "").strip() or None,
            "next": days(r.get("next"), YEAR, where), "last": days(r.get("last"), YEAR - 1, where),
            "website": site(r.get("website"), where), "rides": True if r.get("rides") is True else None, "source": site(r.get("source"), where),
            "lat": at[0] if at else None, "lng": at[1] if at else None,
        }
        if not f["source"]:
            problems.append(f"{where}: no source")
        fairs.append({k: v for k, v in f.items() if v is not None})

# Two counties of the same name: one of them has been given the other's website, and its dates with it.
by_host: dict = {}
for f in fairs:
    if "website" in f:
        by_host.setdefault(re.sub(r"^www\.", "", urlsplit(f["website"]).hostname.lower()), {})[f["state"]] = f["name"]
problems += [f"one website, two states: {h} {v}" for h, v in by_host.items() if len(v) > 1]

for p in problems:
    print("PROBLEM", p)
print(f"{len(fairs)} fairs in {len({f['state'] for f in fairs})} states; {sum('next' in f for f in fairs)} with {YEAR} dates, {sum('last' in f for f in fairs)} with {YEAR - 1}, {sum('website' in f for f in fairs)} websites, {sum('rides' in f for f in fairs)} say rides, {far} without a place on the map")
if problems and "--anyway" not in sys.argv:
    sys.exit(1)
fairs.sort(key=lambda f: (f["state"], f["slug"]))
with open(os.path.join(HERE, "src/lib/fairs/fairs.json"), "w", encoding="utf-8") as f:
    f.write('{"year":%d,"checked":%s,"fairs":[\n' % (YEAR, json.dumps(CHECKED)) + ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in fairs) + "\n]}\n")
