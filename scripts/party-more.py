#!/usr/bin/env python3
"""
More rows for scripts/party-items.ts, in the sheet's own columns (docs/PARTY_RENTALS.md, "Adding more").

  python3 -I scripts/party-more.py        # reads and writes imports/party-rentals/ (private, gitignored)

Three sources:
  1. the sheet's "Needs facts" rows, with the sizes, power needs and ages the operator's own product page states next to a
     clear label (source/pages.jsonl, read by scripts/party-pages.py; party_facts.py says what counts as clear);
  2. the sheet's rows held back only because their kind came from the company's own menu: used when the item's name, on its
     own, says the same kind;
  3. single-company lists (extra/*.csv, extra/places.json).

A row with two or more facts is "Ready"; one with fewer is "Short": it has a page and counts for matching, but the page
stays out of search engines. Rows held back for any other reason (brand names, packages, companies to check) stay out.
Prints counts only.
"""
import collections as C, csv, glob, hashlib, json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from party_facts import dims, facts  # noqa: E402

BASE = os.path.join(HERE, "..", "imports", "party-rentals")
os.umask(0o077)
load = lambda f: json.load(open(os.path.join(BASE, f)))
items, companies = load("source/items.json"), {c["company_id"]: c for c in load("source/companies.json")}
STATES = {"AL":"Alabama","AK":"Alaska","AZ":"Arizona","AR":"Arkansas","CA":"California","CO":"Colorado","CT":"Connecticut","DE":"Delaware","DC":"District of Columbia","FL":"Florida","GA":"Georgia","HI":"Hawaii","ID":"Idaho","IL":"Illinois","IN":"Indiana","IA":"Iowa","KS":"Kansas","KY":"Kentucky","LA":"Louisiana","ME":"Maine","MD":"Maryland","MA":"Massachusetts","MI":"Michigan","MN":"Minnesota","MS":"Mississippi","MO":"Missouri","MT":"Montana","NE":"Nebraska","NV":"Nevada","NH":"New Hampshire","NJ":"New Jersey","NM":"New Mexico","NY":"New York","NC":"North Carolina","ND":"North Dakota","OH":"Ohio","OK":"Oklahoma","OR":"Oregon","PA":"Pennsylvania","RI":"Rhode Island","SC":"South Carolina","SD":"South Dakota","TN":"Tennessee","TX":"Texas","UT":"Utah","VT":"Vermont","VA":"Virginia","WA":"Washington","WV":"West Virginia","WI":"Wisconsin","WY":"Wyoming"}
kind_of = lambda r: (r["type_page_url"] or "")[len("/rentals/"):]
pick = lambda s, n: int(hashlib.sha256(s.encode()).hexdigest()[:8], 16) % n
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", re.sub(r"[’'‘]", "", s.lower())).strip("-")

# ---- facts, in the sheet's order and words
COLS = [("dimensions", "It measures {}."), ("space_requirements", "Setup space needed: {}."), ("power_requirements", "Power needed: {}."),
        ("operator_requirements", "The listing calls for {}."), ("age_requirements", "Age range: {}."), ("maximum_capacity", "Listed capacity: {}."), ("height_requirements", "Rider height: {}."), ("indoor_outdoor", "")]
FACT = re.compile(r"^(It measures|It stands|It can be set up|It is for outdoor|Listed size|Setup space needed|Plan for a setup space|Power needed|The listing calls for|Age range|Listed capacity|Rider height)\b")
FROM_PAGE = {"size": "dimensions", "space": "space_requirements", "power": "power_requirements", "staff": "operator_requirements", "ages": "age_requirements"}
#: Kinds nobody rides or plugs in: a power or age figure on their page is the shop software's default.
STILL = {"furniture-and-lounge", "props-and-decor", "tents-barriers-and-support", "dance-floors-podiums-and-cages", "staging-and-trussing", "entertainers-and-characters", "drink-dessert-and-candy-stations", "booths-and-midway-equipment", "giant-games"}
NO_AGES = STILL | {"food-carts-and-machines", "sound-lighting-and-screens", "special-effects", "casino-tables-and-equipment", "photo-booths-and-photo-experiences", "giant-inflatable-displays", "signs-and-banners", "scoreboards-and-timers"}

def fact_sentence(col, tpl, v):
    if col == "age_requirements": v = "all ages" if v.lower() == "all ages" else re.sub(r"^Ages ", "", v)
    if col == "maximum_capacity": v = re.sub(r"^Up to", "up to", v)
    if col == "indoor_outdoor": return {"Indoor or outdoor": "It can be set up indoors or outdoors.", "Outdoor only": "It is for outdoor use only."}[v]
    if col == "dimensions" and v.endswith(" tall") and " x " not in v: return f"It stands {v}."
    return tpl.format(v)
sentences = lambda t: re.split(r"(?<=[.?!]) (?=[A-Z])", re.sub(r"\s+", " ", t or "").strip())
def area(v):
    n = [float(a or 0) + float(b or 0) / 12 for a, b in re.findall(r"(?:(\d+) ft)?(?: ?(\d+) in)?(?: (?:long|wide|deep|tall))?(?: x |$)", v) if a or b]
    return n[0] * n[1] if len(n) >= 2 else 0
def n_facts(r): return sum(1 for c, _ in COLS if r.get(c))
def with_facts(r):
    """The row's text again, with every fact it now has."""
    S = [s for s in sentences(r["directory_description"]) if not FACT.match(s)]
    use = r["party_rental_use_cases"] or "\0"
    at = next((i for i, s in enumerate(S) if use in s), len(S))
    S[at:at] = [fact_sentence(c, t, r[c]) for c, t in COLS if r.get(c)]
    r["directory_description"] = " ".join(S)
    if r.get("dimensions") and "Size:" not in r["meta_description"]:
        r["meta_description"] = f"{r['product_name']} for rent in {STATES[r['state']]}. Size: {r['dimensions']}. Check specs and what to ask before you book."
    r["listed_facts"] = str(n_facts(r))
    r["publish_status"] = "Ready" if n_facts(r) >= 2 else "Short"
    return r

# ---- names that must not go up
BRAND = re.compile(r"(?i)\b(spider ?-?man|pj ?masks|princess and the frog|rescue pups|paw ?patrol|disney|marvel|star ?wars|mickey|minnie|frozen elsa|cocomelon|bluey|peppa|minecraft|fortnite|roblox|pokemon|lego|barbie|batman|avengers|game of thrones|flintstone)\b")
NOT_ITEM = re.compile(r"(?i)rental(?! (?:tent|chair))|\bpackages?\b|\badults? only|\bgift card|https?:|www\.|\.com\b|\d{3}[-. )]\d{3}[-. ]\d{4}|\bdelivery\b|\bdeposit\b|\bcleaning fee|\bphoto to be added|\bcopy$|\btest\b|\.(?:jpe?g|png|webp)\b|^\d+ (?:pros|tips|reasons|ways|things)\b|^(?:how|where) to\b|\binstructional\b|\bfor [\w ]+ (?:parties and )?events$")
#: The names of all companies on the list, apart from ones made only of ordinary words ("Bounce House Rental"). An item
#: called after one of them stays out, whoever lists it: the page would name a company.
ORDINARY = set("the and of a in for to bounce bouncy house houses party parties rental rentals event events jump jumper jumpers slide slides fun inflatable inflatables carnival amusement amusements water game games".split())
plain = lambda t: " ".join(re.sub(r"[^a-z0-9]+", " ", re.sub(r"[’']", "", (t or "").lower()).replace("&", " and ")).split())
NAMES = {n for n in (re.sub(r" (inc|llc|co|ltd|corp)\b", "", plain((c.get("company") or "").split(" | ")[0])) for c in companies.values()) if (" " in n or len(n) > 7) and set(n.split()) - ORDINARY}
def tells_who(r, c):
    if any(f" {n} " in f" {plain(r['product_name'])} " for n in NAMES): return True
    n = re.sub(r"[^a-z0-9]", "", r["product_name"].lower())
    host = re.sub(r"^(https?://)?(www\.)?", "", (c["website"] or "").lower()).split("/")[0].rsplit(".", 1)[0]
    city = (c["city"] or "").lower()
    return any(len(x) >= 6 and x in n for x in (re.sub(r"[^a-z0-9]", "", host), re.sub(r"[^a-z0-9]|\b(llc|inc)\b", "", (c["company"] or "").lower()))) or (len(city) > 3 and re.search(rf"\b{re.escape(city)}\b", r["product_name"].lower()) is not None)

# ---- the kind a name says by itself: naive Bayes over the rows the sheet sorted by name
def words(n):
    w = [x for x in re.findall(r"[a-z]+", re.sub(r"[’'`]", "", (n or "").lower())) if x not in ("the", "a", "an", "of", "and", "with", "w", "for", "in", "ft", "feet", "foot", "x", "by")]
    w = [x[:-1] if len(x) > 3 and x.endswith("s") and not x.endswith("ss") else x for x in w]
    return w + [f"{a}_{b}" for a, b in zip(w, w[1:])]
known = [r for r in items if r["publish_status"] in ("Ready", "Needs facts") and r["product_name"]]
n_kind, by_kind, df = C.Counter(), C.defaultdict(C.Counter), C.Counter()
for r in known:
    n_kind[kind_of(r)] += 1
    for t in set(words(r["product_name"])): by_kind[kind_of(r)][t] += 1; df[t] += 1
def says(name):
    T = [t for t in set(words(name)) if df[t] >= 2]
    if not T: return None, 0
    L = {k: math.log(n / len(known)) * .5 + sum(math.log((by_kind[k][t] + .02) / (n + 1)) for t in T) for k, n in n_kind.items()}
    m = max(L.values()); k = max(L, key=L.get)
    return k, 1 / sum(math.exp(v - m) for v in L.values())

# ---- 1. "Needs facts"
pages = {}
for line in open(os.path.join(BASE, "source/pages.jsonl")):
    try: d = json.loads(line)
    except ValueError: continue
    if d["c"] == "200": pages[d["u"]] = facts(d["t"])
rows = [r for r in items if r["publish_status"] == "Needs facts" and not r["hold_reason"].startswith("Same name")]
rows += [r for r in items if r["hold_reason"] == "Type taken from the company category, not the name" and r["page_url"] and (lambda s: s[0] == kind_of(r) and s[1] >= .5)(says(r["product_name"]))]
#: The same size on most of a shop's pages is a form's default, not a measurement.
seen = C.defaultdict(C.Counter)
for u, f in pages.items():
    for k in ("size", "space"):
        if k in f: seen[(u.split("/")[2], k)][f[k]] += 1
default = {(h, k, v) for (h, k), c in seen.items() for v, n in c.items() if sum(c.values()) >= 10 and n > sum(c.values()) / 2}

out, dropped, filled = [], C.Counter(), C.Counter()
def keep(r, c):
    why = "brand" if BRAND.search(r["product_name"]) else "not one item" if NOT_ITEM.search(r["product_name"]) or len(r["product_name"]) < 3 else "tells who" if tells_who(r, c) else None
    if why: dropped[why] += 1
    return not why
for r in rows:
    if r["state"] not in STATES or not r["page_url"] or not keep(r, companies[r["company_id"]]): continue
    r, k = dict(r), kind_of(r)
    f = pages.get(r["original_product_url"]) or {}
    for a, col in FROM_PAGE.items():
        v = f.get(a)
        if not v or r[col] or (r["original_product_url"].split("/")[2], a, v) in default: continue
        if (a in ("power", "staff") and k in STILL) or (a == "ages" and k in NO_AGES): continue
        if a == "space" and (r["dimensions"] or f.get("size")) and area(v) < area(r["dimensions"] or f["size"]) * .95: continue
        r[col] = v; filled[a] += 1
    out.append(with_facts(r))

# ---- 2. single-company lists: the sheet's wording for the same kind of thing
SAME = {"Bounce houses & play structures": "bounce-houses", "Kids play areas": "bounce-houses", "Props & decor": "props-and-decor", "Photo booths & photo experiences": "photo-booths-and-photo-experiences", "Furniture & lounge": "furniture-and-lounge",
  "LED furniture": "furniture-and-lounge", "Seating & bleachers": "furniture-and-lounge", "Bars": "furniture-and-lounge", "Entertainers & characters": "entertainers-and-characters", "Signage & branding": "signs-and-banners", "Scoreboards & timers": "scoreboards-and-timers",
  "Bar & table games": "bar-and-table-games", "Racing games": "racing-games", "Ride-on racers": "racing-games", "Game shows & trivia": "game-shows-and-trivia", "Casino tables & equipment": "casino-tables-and-equipment", "Midway & booth games": "midway-and-booth-games",
  "Throwing games": "midway-and-booth-games", "Western skill games": "midway-and-booth-games", "Dance floors, podiums & cages": "dance-floors-podiums-and-cages", "Food carts & machines": "food-carts-and-machines", "Sound, lighting & screens": "sound-lighting-and-screens",
  "Staging & trussing": "staging-and-trussing", "Podiums & display stands": "staging-and-trussing", "Drink, dessert & candy stations": "drink-dessert-and-candy-stations", "Water games & attractions": "water-games-and-attractions", "Hockey & winter sports": "hockey-and-winter-sports",
  "Inflatable entrances & arches": "giant-inflatable-displays", "LED & themed entrances": "props-and-decor", "Axe, archery & target games": "axe-archery-and-target-games", "Simulators & virtual reality": "simulators-and-virtual-reality", "Tents, barriers & support": "tents-barriers-and-support",
  "Cooling & misting": "tents-barriers-and-support", "Charging & utility stations": "tents-barriers-and-support", "Live animals & hay rides": "live-animals-and-hay-rides", "Booths & midway equipment": "booths-and-midway-equipment", "Spin & bungee attractions": "bungee-and-spin",
  "Strength testers & novelty machines": "strength-testers-and-novelty-machines", "Free fall & rappel": "free-fall-and-rappel", "Prize wheels & money booths": "prize-wheels-and-money-booths", "Mazes & walk-throughs": "mazes-and-walk-throughs", "Ferris wheels": "ferris-wheel",
  "Laser tag & laser mazes": "laser-tag-and-laser-mazes", "Kiddie rides": "more-kiddie-rides", "Snow slides & sledding": "snow-slides", "Trackless trains": "trackless-train", "Fiberglass slides": "giant-slide"}
#: kind -> what it is, what to ask, what it is good for, and the kind in "is one … option": for names no sheet row resembles.
PLAIN = {
  "racing-games": ("Players race each other to the finish line, some by riding and some by scoring.", "Ask how many can race at once, the space it needs and who runs it.", "school carnivals, grad nights, company picnics and festivals", "racing game"),
  "signs-and-banners": ("It is a sign, banner or printed piece that names the event or points guests the right way.", "Ask about size, printing time and setup.", "company events, grand openings, festivals and tournaments", "sign"),
  "scoreboards-and-timers": ("It shows the score or the time so players and the crowd can follow along.", "Ask about size, power and who runs it.", "tournaments, school games, races and company sports days", "scoreboard or timer"),
  "arcade-games": ("It is an arcade game that guests play standing up or sitting down.", "Ask about free play, power and whether it fits through your door.", None, "arcade game"),
  "axe-archery-and-target-games": ("Players aim at a target and keep score.", "Ask about age limits, staff and the space it needs.", None, "target game"),
  "bar-and-table-games": ("It is a table game for two or more players.", "Ask about table size and delivery path.", None, "table game"),
  "baseball": ("Players throw or hit a ball and keep score.", None, None, "baseball game"),
  "basketball": ("Players shoot baskets for points or race another shooter.", None, None, "basketball game"),
  "bungee-and-spin": ("It is a staffed attraction where riders bounce or spin in a harness or seat.", None, None, "bungee or spin attraction"),
  "drink-dessert-and-candy-stations": ("It is a serving station for sweets or drinks.", "Ask about size and what is included.", None, "drink or dessert station"),
  "entertainers-and-characters": ("It is live entertainment for guests, with the performer or crew who runs it.", "Ask about hours, audience age and space.", None, "entertainment"),
  "food-carts-and-machines": ("It is a food cart or machine for serving guests on site.", "Ask how many servings of supplies are included, and about power and cleanup.", None, "food cart or machine"),
  "furniture-and-lounge": ("It is furniture for guests to sit, eat, drink or rest at.", "Ask about sizes, colors and how many are available.", None, "furniture"),
  "giant-games": ("It is an oversized game for a lawn, patio or party floor.", "Ask about size and what is included.", None, "giant game"),
  "giant-inflatable-displays": ("It is a large inflatable that guests can see from across the event.", "Ask about size, anchoring and power.", None, "inflatable display"),
  "golf": ("It is a golf challenge where players putt or chip for points.", "Ask about size and whether clubs and balls are included.", None, "golf game"),
  "hockey-and-winter-sports": ("It is a hockey or winter sports game for a party or team event.", "Ask about size, surface and what is included.", None, "hockey or winter game"),
  "interactive-inflatables": ("It is an inflatable game where guests take each other on.", None, None, "interactive inflatable"),
  "live-animals-and-hay-rides": ("It brings live animals or a ride to the event, with handlers.", None, None, "animal or hay ride"),
  "midway-and-booth-games": ("It is a booth-style skill game where players try for a prize.", None, None, "carnival game"),
  "photo-booths-and-photo-experiences": ("It gives guests a place to take pictures during the event.", None, None, "photo"),
  "prize-wheels-and-money-booths": ("It is a game of chance for handing out prizes.", "Ask about size and whether you can change the prizes.", None, "prize game"),
  "props-and-decor": ("It is a decoration or prop that sets the theme.", None, None, "decor"),
  "reaction-games": ("Players react as fast as they can when a light or sound goes off.", None, None, "reaction game"),
  "simulators-and-virtual-reality": ("It is a simulator that puts players in the driver’s seat or inside a game.", None, None, "simulator"),
  "sound-lighting-and-screens": ("It adds sound, light or a screen to a room, tent or stage.", None, None, "sound, light or screen"),
  "special-effects": ("It makes an effect such as fog, foam, snow, bubbles or confetti.", None, None, "special effect"),
  "staging-and-trussing": ("It is a stage, frame or stand for speakers, bands or displays.", None, None, "staging"),
  "strength-testers-and-novelty-machines": ("It is a test-your-strength or novelty machine for the midway.", "Ask about height, power and who runs it.", None, "novelty machine"),
  "tents-barriers-and-support": ("It is support gear that keeps an event running.", "Ask about size, power and setup.", None, "event support"),
  "water-games-and-attractions": ("This is water play equipment for warm days.", None, None, "water game"),
}
examples, common = C.defaultdict(list), {}
for r in known:
    S = sentences(r["directory_description"]); n = r["product_name"]
    body = [s for s in S if n not in s and not FACT.match(s) and not s.startswith(("Ask ", "Confirm ", "Planning ", "This is a repeat")) and (r["party_rental_use_cases"] or "\0") not in s]
    examples[kind_of(r)].append((set(words(n)), " ".join(body), next((s for s in S if s.startswith("Ask ")), None), r["party_rental_use_cases"]))
def wording(k, name):
    """What the sheet says about the item of this kind with the most similar name, or the plain wording."""
    T = set(words(name)); best, score = None, 0
    for ex in examples[k]:
        s = sum(math.log(len(known) / df[t]) for t in T & ex[0]); s = s / (1 + .15 * len(ex[0] - T))
        if ex[1] and s > score: best, score = ex, s
    p = PLAIN.get(k)
    top = lambda i: C.Counter(e[i] for e in examples[k] if e[i]).most_common(1)[0][0] if any(e[i] for e in examples[k]) else None
    use = (p and p[2]) or top(3)
    if best and score >= (6.5 if p else 0): return best[1], best[2] or (p and p[1]) or top(2), use
    return ((p[0], p[1] or top(2), use) if p else (top(1), top(2), use))

taken = {r["page_url"] for r in items if r["page_url"]}
extra_companies = []
places = load("extra/places.json")
def measure(v):
    v = (v or "").strip()
    m = re.match(r"^(\d+) (?:x|by) (\d+) ft\b", v)
    if m: return f"{m[1]} ft x {m[2]} ft"
    m = re.match(r"^(\d+)(?:'| ft)\.? ?(?:h|tall|high)$", v, re.I)
    if m: return f"{m[1]} ft tall"
    return dims(re.sub(r"(?i)(\d)\s*ft\s*([LWHD])\b", r"\1'\2", v)) if v else None
POWER = [(r"^(\d+) circuits?$", lambda m: f"{m[1]} circuit{'' if m[1] == '1' else 's'}"), (r"(?i)^one dedicated 20-amp outlet", lambda m: "1 outlet (20 amp)"), (r"(?i)^one 20-amp circuit", lambda m: "1 circuit (20 amp)"), (r"(?i)^no (power|electricity) required", lambda m: "No power needed")]
for n, f in enumerate(sorted(glob.glob(os.path.join(BASE, "extra", "*.csv"))), 1):
    R = list(csv.DictReader(open(f, encoding="utf-8-sig"))); a = R[0]; cid = f"extra-{os.path.basename(f)[:-4]}"
    at = places[os.path.basename(f)]
    c = {"company_id": cid, "company": a["company_name"], "website": a["company_website"], "city": a["city"], "state": a["state"], "phone": a["business_phone"], "email": a["business_email"] or None, "other_sites_same_company": None}
    extra_companies.append(c); names = set()
    for x in R:
        name = re.sub(r"\s+", " ", re.sub(r"(?i)\s+(rental|equipment rental)\s*(/ ?eq)?$", "", re.split(r" \| | — | / (?=[A-Z][^)]*$)", x["product_name"])[0])).strip(" -–")
        if name.isupper() and len(name) > 6: name = name.title()
        k = SAME.get(x["subcategory"]) or slug(x["subcategory"])
        if x["subcategory"] == "Sports games" or x["subcategory"] == "LED games": k = (lambda s: s[0] if s[1] >= .5 else None)(says(name))
        if x["subcategory"] in ("Swing & pendulum rides", "Spinning rides"): k = "swinging-pirate-ship" if re.search(r"(?i)pirate", name) else "reckless" if re.search(r"(?i)reckless", name) else "chair-swing-ride"
        if re.search(r"third-party brand|Possible duplicate", x["notes"]): dropped["brand or duplicate"] += 1; continue
        if not k or (k not in n_kind and k not in PLAIN): dropped["no page for its kind"] += 1; continue
        if name.lower() in names: dropped["same name twice"] += 1; continue
        r = {**{q: None for q in items[0]}, "product_name": name, "state": x["state"], "company_id": cid, "type_page_url": f"/rentals/{k}", "original_product_url": x["original_product_url"], "latitude": str(at[0]), "longitude": str(at[1])}
        if not keep(r, c): continue
        names.add(name.lower())
        r["category_page_url"] = next((y["category_page_url"] for y in known if kind_of(y) == k), {"racing-games": "/categories/interactive-games", "signs-and-banners": "/categories/event-equipment", "scoreboards-and-timers": "/categories/event-equipment"}.get(k))
        r["dimensions"] = measure(x["dimensions"]); sp = measure(x["space_requirements"])
        r["space_requirements"] = sp if sp and " x " in sp and area(sp) >= area(r["dimensions"] or "") * .95 else None
        r["power_requirements"] = next((fn(m) for p, fn in POWER for m in [re.search(p, x["power_requirements"])] if m), None)
        m = re.match(r"^(?:Up to )?(\d+) (players|participants|contestants|people|riders)$", x["maximum_capacity"]); r["maximum_capacity"] = x["maximum_capacity"] if m else None
        r["indoor_outdoor"] = x["indoor_outdoor"] if x["indoor_outdoor"] in ("Indoor or outdoor", "Outdoor only") else None
        for q, col in FROM_PAGE.items():
            v = (pages.get(x["original_product_url"]) or {}).get(q)
            if v and not r[col] and not (q in ("power", "staff") and k in STILL) and not (q == "ages" and k in NO_AGES) and not (q == "space" and r["dimensions"] and area(v) < area(r["dimensions"]) * .95): r[col] = v; filled[q] += 1
        s, body = STATES[x["state"]], wording(k, name)
        one = (PLAIN.get(k) or (0, 0, 0, None))[3]
        opening = [f"An operator based in {s} lists {name} for rent.", f"{name} is listed for rent by an operator based in {s}."] + ([f"Planning an event in {s}? {name} is one {one} option to ask about."] if one else [])
        r["party_rental_use_cases"] = body[2]
        r["directory_description"] = " ".join(filter(None, [opening[pick(name, len(opening))], body[0], f"{'It works well for' if pick(name + 'u', 2) else 'A good fit for'} {body[2]}.", body[1]]))
        title = f"{name} Rental in {s}"; r["seo_title"] = title if len(title) <= 60 else name[:60]
        r["h1_heading"] = f"{name} rental in {s}"
        r["meta_description"] = f"{name} for rent in {s}. Good for {' and '.join(re.split(r', | and ', body[2])[:2])}. Check specs and what to ask before you book."
        url = base = f"/rentals/{k}/{slug(name)}-{slug(s)}"; i = 2
        while url in taken: url, i = f"{base}-{i}", i + 1
        taken.add(url); r["page_url"] = url
        out.append(with_facts(r))

dup = [u for u, n in C.Counter([r["page_url"] for r in out] + [r["page_url"] for r in items if r["publish_status"] == "Ready"]).items() if n > 1]
if dup: raise SystemExit(f"{len(dup)} page addresses used twice")
json.dump({"items": out, "companies": extra_companies}, open(os.path.join(BASE, "source/more.json"), "w"), ensure_ascii=False)
print(json.dumps({"rows": len(out), "status": C.Counter(r["publish_status"] for r in out), "companies": len({r["company_id"] for r in out}), "pagesRead": len(pages), "factsFilled": filled, "leftOut": dropped, "kinds": len({kind_of(r) for r in out})}, indent=1))
