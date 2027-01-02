"""The fair's own front page beats the state's list: takes this year's and last year's dates from the pages fairs-links.py read.

  python3 -I scripts/fairs-own-dates.py <folder with {state}.json> <cache file of fairs-links.py> [--write]

Prints every change; read them before --write, then run fairs-build.py. A date is taken only when the page gives one range
that fits what we know: a few days from the list's own, or about the same time of year as the year before.
"""
import datetime as dt
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = "--write" in sys.argv
folder, cache = sys.argv[1], sys.argv[2]
L=json.load(open(cache)); BAD=json.load(open(os.path.join(HERE,'scripts/fairs-dead-sites.json')))
M=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']; mo='('+'|'.join(M)+r')[a-z]*\.?'; d=r'(\d{1,2})(?:st|nd|rd|th)?'; to=r'\s*(?:-|–|—|to|thru|through|&|and)\s*'; wd=r'(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day,?\s*)?'
P1=re.compile(mo+r'\s+'+d+to+wd+r'(?:'+mo+r'\s+)?'+d+r',?\s*(20\d\d)',re.I); P2=re.compile(mo+r'\s+'+d+r',?\s*(20\d\d)'+to+wd+mo+r'\s+'+d+r',?\s*(20\d\d)',re.I)
# Looked at by hand: the page's date is another event's.
SKIP={('co','Garfield County Fair'),('ut','Juab County Fair'),('in','Porter County Fair'),('ga','Georgia State Fair (Fall)'),('fl','Southwest Florida & Lee County Fair')}
def D(y,m,x):
    try: return dt.date(int(y),m,int(x))
    except ValueError: return None
def ranges(t):
    o={}
    for m in P1.finditer(t):
        a=M.index(m[1].lower()[:3])+1; b=M.index(m[3].lower()[:3])+1 if m[3] else a; s,e=D(m[5],a,m[2]),D(m[5],b,m[4])
        if s and e and s<=e: o.setdefault(m[5],set()).add((s,e))
    for m in P2.finditer(t):
        s,e=D(m[3],M.index(m[1].lower()[:3])+1,m[2]),D(m[6],M.index(m[4].lower()[:3])+1,m[5])
        if s and e and s<=e: o.setdefault(m[3],set()).add((s,e))
    return o
def get(v):
    if not v: return None
    v=[v['start'],v['end']] if isinstance(v,dict) else v
    return tuple(dt.date.fromisoformat(x) for x in v)
fill=fix=0
for p in sorted(glob.glob(os.path.join(folder,'??.json'))):
    st=p[-7:-5]
    doc=json.load(open(p)); rows=doc['fairs'] if isinstance(doc,dict) else doc; ch=False
    use={}
    for r in rows:
        if r.get('website'): use[r['website'].strip()]=use.get(r['website'].strip(),0)+1
    for r in rows:
        u=(r.get('website') or '').strip(); x=L.get(u)
        if not x or x['status']!=200 or u in BAD or use[u]>1 or (st,r['name']) in SKIP: continue
        g=ranges(x['title']+' '+x['text'])
        for y,k,other in(('2027','next','last'),('2026','last','next')):
            c={z for z in g.get(y,()) if 1<=(z[1]-z[0]).days<=24}
            if not c: continue
            mine=get(r.get(k)); o=get(r.get(other)); new=None
            if mine:
                if mine in c: continue
                c={z for z in c if abs((z[0]-mine[0]).days)<=10 and not (z[0]>=mine[0] and z[1]<=mine[1] and (mine[1]-mine[0]).days-(z[1]-z[0]).days>2)}
                if len(c)==1: new=c.pop()
            else:
                if o: c={z for z in c if abs((z[0].replace(year=2024)-o[0].replace(year=2024)).days)<=21}
                if len(c)==1 and len(g[y])<=3 and (o or re.search('fair|festival|carnival',x['title'],re.I)): new=c.pop()
            if new:
                print(('FIX ' if mine else 'NEW ')+st,r['name'],y,'|',*(mine or ('',)),'->',new[0],new[1],'| other year',*(o or ('',))); ch=True
                if mine: fix+=1
                else: fill+=1
                v=[str(new[0]),str(new[1])]; r[k]={'start':v[0],'end':v[1]} if isinstance(r.get(k) or r.get(other),dict) else v
    if ch and W: json.dump(doc,open(p,'w'),indent=1,ensure_ascii=False)
print('new',fill,'fixed',fix)
