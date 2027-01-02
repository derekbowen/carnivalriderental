"""One look at each fair's website before we link to it: is it there, and is it still the fair's? Old addresses get bought by
gambling sites. Writes scripts/fairs-dead-sites.json, which fairs-build.py leaves out (or swaps for the address given there). Run it after fairs-build.py, then
build again: python3 -I scripts/fairs-links.py <cache file>  (addresses already in the cache file are not asked again)."""
import concurrent.futures as cf
import html
import json
import os
import re
import ssl
import sys
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, "scripts/fairs-dead-sites.json")
CA = os.environ.get("SSL_CERT_FILE") or ("/root/.ccr/ca-bundle.crt" if os.path.exists("/root/.ccr/ca-bundle.crt") else None)
CTX = ssl.create_default_context(cafile=CA)
# What the gambling and parking pages say; a fair with a casino as a sponsor says none of it.
TAKEN = re.compile(r"gacor|togel|platform permainan|game online|toto (macau|hk|slot)|slot ?(88|777|online|demo|resmi)|situs |maxwin|judi online|mahjong ways|link alternatif|sportsbook|viagra|domain (is|may be) for sale|buy this domain|hugedomains|browse domains|this domain (is|has)|parkingcrew", re.I)
FOREIGN = re.compile(r"[\u4e00-\u9fff\u3040-\u30ff\u0e00-\u0e7f\u0400-\u04ff]")


def look(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; FairListingsBot/1.0)", "Accept": "text/html"})
    try:
        with urllib.request.urlopen(req, timeout=15, context=CTX) as r:
            page = r.read(400_000).decode("utf-8", "replace")
            title = re.search(r"<title[^>]*>(.*?)</title>", page, re.S | re.I)
            text = re.sub(r"<(script|style).*?</\1>", " ", page, flags=re.S | re.I)
            text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", text)))
            return {"status": r.status, "title": html.unescape(title.group(1)).strip()[:160] if title else "", "text": text[:20_000]}
    except urllib.error.HTTPError as e:
        return {"status": e.code}
    except Exception as e:  # noqa: BLE001 - whatever went wrong, the answer is "could not look"
        return {"status": 0, "error": str(e)[:160]}


def verdict(r: dict) -> "str | None":
    if r["status"] in (404, 410):
        return "gone"
    if r["status"] == 0 and re.search(r"Name or service|No address associated|nodename", r.get("error", "")):
        return "gone"
    if r["status"] == 200:
        title, text = r.get("title", ""), r.get("text", "")
        if TAKEN.search(title) or len(TAKEN.findall(text)) > 2 or len(FOREIGN.findall(title)) > 3:
            return "taken over"
        if re.search(r"(account|website|site) (is |has been )?suspended", title + " " + text[:600], re.I):
            return "gone"
        if len(text) < 2500 and TAKEN.search(text):
            return "for sale"
    return None


if __name__ == "__main__":
    cache = sys.argv[1]
    seen = json.load(open(cache, encoding="utf-8")) if os.path.exists(cache) else {}
    with open(os.path.join(HERE, "src/lib/fairs/fairs.json"), encoding="utf-8") as f:
        sites = {x["website"] for x in json.load(f)["fairs"] if x.get("website")}
    todo = sorted(u for u in sites if u not in seen or seen[u]["status"] == 0)
    with cf.ThreadPoolExecutor(24) as pool:
        seen.update(zip(todo, pool.map(look, todo)))
    with open(cache, "w", encoding="utf-8") as f:
        json.dump(seen, f)
    old = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {}
    # A page that moved: the front of the same website, when it is there and about a fair.
    for u in [u for u, r in seen.items() if verdict(r) == "gone" and u in sites]:
        front = re.match(r"https?://[^/]+/", u + "/").group(0)
        r = look(front) if front.rstrip("/") != u.rstrip("/") else {"status": 0}
        seen[u]["front"] = front if r["status"] == 200 and not verdict(r) and re.search(r"\bfair", r["text"], re.I) else None
    # A reason written by hand ("another fair's") stays.
    bad = {**{u: w for u, w in old.items() if w not in ("gone", "taken over", "for sale") and not w.startswith("http")}, **{u: r.get("front") or v for u, r in seen.items() if u in sites | old.keys() and (v := verdict(r))}}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(dict(sorted(bad.items())), f, indent=1, ensure_ascii=False)
        f.write("\n")
    print(f"{len(sites)} addresses, {len(todo)} looked at now; {len(bad)} left out; {sum(r['status'] == 0 and not verdict(r) for u, r in seen.items() if u in sites)} could not be reached")
