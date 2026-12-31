#!/usr/bin/env python3
"""
Reads each product page of the rows that still lack facts, once, one page at a time per website and only where its
robots.txt allows it; a website that refuses is left alone after four refusals. Keeps the visible text for
scripts/party-more.py. Private and gitignored: imports/party-rentals/source/pages.jsonl. Run it again to carry on.

  python3 -I scripts/party-pages.py
"""
import json,re,subprocess,html,collections as C,urllib.parse,urllib.robotparser,glob,threading,time,os,csv
from concurrent.futures import ThreadPoolExecutor
BASE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','imports','party-rentals')
PAGES=os.path.join(BASE,'source/pages.jsonl')
os.umask(0o077)
it=json.load(open(os.path.join(BASE,'source/items.json')))
jobs=C.defaultdict(list)
for r in it:
    if r['publish_status']=='Needs facts': jobs[urllib.parse.urlparse(r['original_product_url']).netloc].append(r['original_product_url'])
for f in glob.glob(os.path.join(BASE,'extra','*.csv')):
    for r in csv.DictReader(open(f,encoding='utf-8-sig')): jobs[urllib.parse.urlparse(r['original_product_url']).netloc].append(r['original_product_url'])
done=set()
if os.path.exists(PAGES):
    for l in open(PAGES):
        try: done.add(json.loads(l)['u'])
        except ValueError: pass
UA="Mozilla/5.0 (compatible; directory-check/1.0)"; lock=threading.Lock(); out=open(PAGES,'a'); st=C.Counter()
def get(u):
    r=subprocess.run(["curl","-s","-L","-m","25","--max-filesize","4000000","-A",UA,"-w","\n%{http_code}",u],capture_output=True); b,_,c=r.stdout.decode("utf8","replace").rpartition("\n"); return c,b
def text(b):
    t=re.sub(r"<(script|style|noscript|svg|header|footer|nav)\b[\s\S]*?</\1>"," ",b); t=re.sub(r"</(p|div|li|tr|td|th|h\d|dt|dd|span|strong|b)>|<br\s*/?>","\n",t); t=html.unescape(re.sub(r"<[^>]+>"," ",t))
    return re.sub(r"\s*\n\s*","\n",re.sub(r"[ \t\r\xa0]+"," ",t)).strip()[:14000]
def site(d):
    c,b=get(f"https://{d}/robots.txt"); rp=urllib.robotparser.RobotFileParser(); rp.parse(b.splitlines() if c=="200" and "<html" not in b[:300].lower() else [])
    wait=max(1.0,min(float(rp.crawl_delay(UA) or 0),10)); bad=0
    for u in dict.fromkeys(jobs[d]):
        if u in done: continue
        if not rp.can_fetch(UA,u): st['robots']+=1; continue
        c,b=get(u); st[c]+=1; bad=bad+1 if c in("403","429","503","000") else 0
        with lock: out.write(json.dumps({"u":u,"c":c,"t":text(b) if c=="200" else ""},ensure_ascii=False)+"\n")
        if bad>=4: st['site stopped']+=1; return
        time.sleep(wait if not bad else 20)
def report():
    while True: time.sleep(60); out.flush(); print(time.strftime("%T"),dict(st),flush=True)
threading.Thread(target=report,daemon=True).start()
with ThreadPoolExecutor(32) as ex: list(ex.map(site,sorted(jobs,key=lambda d:-len(jobs[d]))))
out.flush(); print("finished",dict(st),flush=True)
