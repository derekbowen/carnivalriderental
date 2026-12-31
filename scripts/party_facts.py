"""Facts a product page states next to a clear label. Anything unclear stays blank."""
import re
Q=r"(?:'|’|′|‘|ft\.?|feet|foot)"; I=r"(?:\"|”|″|“|''|in\.?|inch(?:es)?)"
NUM=r"\d{1,3}(?:\.\d{1,2})?"
AX={'l':'long','length':'long','long':'long','lenght':'long','w':'wide','width':'wide','wide':'wide','h':'tall','height':'tall','high':'tall','tall':'tall','d':'deep','depth':'deep','deep':'deep'}
ONE=re.compile(rf"^\s*(?:(length|lenght|width|height|depth|l|w|h|d)\s*[:=]?\s*)?(?:({NUM})\s*(?:-\s*)?{Q}\s*(?:({NUM})\s*{I})?|({NUM})\s*{I}|({NUM}))\s*\.?\s*(?:\(?(length|lenght|long|width|wide|height|high|tall|depth|deep|l|w|h|d)\b\)?)?\s*\.?\s*$",re.I)
def ft(n): return str(int(n)) if float(n)==int(float(n)) else None
def show(f,i):
    if i is not None and float(i)>=12 and not f: f,i=float(i)//12,float(i)%12
    f=float(f or 0); i=float(i or 0)
    if f!=int(f): i+=(f-int(f))*12; f=int(f)
    i=round(i); f=int(f)
    if i==12: f+=1; i=0
    return (f"{f} ft" if f else "")+(" " if f and i else "")+(f"{i} in" if i else "")
def dims(s):
    """'15'W x 23'L x 14'H' -> '23 ft long x 15 ft wide x 14 ft tall'. None unless every part is clear."""
    s=re.sub(r"(?i)\(?\s*(lxwxh|l x w x h|approx(?:imately|\.)?|about)\s*\)?","",s).strip(" :.-–")
    s=re.split(r"(?i)\s(?:actual|setup|monitors?|outlets?|age|weight|space|power|circuits?|description|please|and|or|with|wet|dry)\b",s+" ")[0].split(";")[0]
    s=re.split(r"[💲🔹|/]",s)[0]
    parts=[p for p in re.split(r"\s*(?:x|X|×|\*|\bby\b|,)\s*(?=(?:l|w|h|d|length|lenght|width|height|depth)?\s*[:=]?\s*\d)|(?<=[LWHDlwhd])\s+(?=\d)",s) if p and p.strip()]
    if not 2<=len(parts)<=3: return None
    out=[]; unit=False
    ms=[ONE.match(p) for p in parts]
    if not all(ms): return None
    feet=any(m.group(2) for m in ms); inches=any(m.group(4) for m in ms)
    if not feet and not inches: return None
    for m in ms:
        ax=(m.group(1) or m.group(6) or "").lower(); f,i=m.group(2),m.group(3)
        if m.group(4): i=m.group(4)
        elif m.group(5):
            if feet and not inches: f=m.group(5)
            elif inches and not feet: i=m.group(5)
            else: return None
        t=show(f,i)
        size=float(f or 0)+float(i or 0)/12
        if not t or size>160 or size<0.05: return None
        out.append((AX.get(ax,''),t))
    axes=[a for a,_ in out]
    if all(axes) and len(set(axes))==len(axes):
        order=['long','deep','wide','tall']; out.sort(key=lambda x:order.index(x[0])); return " x ".join(f"{t} {a}" for a,t in out)
    if any(axes): 
        if len(set(a for a in axes if a))<sum(1 for a in axes if a): return None
    return " x ".join(t for _,t in out)
W={'one':1,'two':2,'three':3,'four':4,'five':5,'six':6}
def count(s,mx):
    m=re.match(r"^\W*\(?(\d{1,2}|one|two|three|four|five|six)\)?\b(?!\s*[-–]\s*\d)",s.strip(),re.I)
    if not m: return None
    n=int(m.group(1)) if m.group(1).isdigit() else W[m.group(1).lower()]
    return n if 1<=n<=mx else None
def ages(s):
    s=s.strip(" :.").replace("–","-").replace("—","-")
    m=re.match(r"^(?:ages?\s*)?(\d{1,2})\s*(?:years?|yrs?)?\s*(?:-|to|thru|through)\s*(\d{1,2})\b(?!\s*(?:ft|'))",s,re.I)
    if m and int(m.group(1))<int(m.group(2))<=99: return f"Ages {int(m.group(1))} to {int(m.group(2))}"
    m=re.match(r"^(?:ages?\s*)?(\d{1,2})\s*(?:years?|yrs?)?\s*(?:old\s*)?(?:\+|and up|& up|and older|and over|or older)",s,re.I)
    if m and int(m.group(1))<=21: return f"Ages {int(m.group(1))} and up"
    m=re.match(r"^(?:up to age|ages?|up to)?\s*(\d{1,2})\s*(?:and under|& under|and younger)",s,re.I)
    if m: return f"Ages {int(m.group(1))} and under"
    if re.match(r"^(all ages|all|everyone|any age|kids ?\| ?teens ?\| ?adults)\.?$",s,re.I): return "All ages"
    return None
LAB={
 'size':r"(?:actual size|unit size|item dimensions?|product dimensions?|dimensions?(?: \(l ?[x×] ?w ?[x×] ?h\))?|size|actual dimensions|inflatable size|overall dimensions|equipment size)",
 'space':r"(?:set[- ]?up area|space needed|required space|space requirements?|space required|area required for setup|set[- ]?up space|minimum space required|area needed|setup dimensions|floor space|footprint)",
 'outlets':r"(?:outlets?(?: needed| required)?|required outlets?|electrical outlets?|number of outlets)",
 'circuits':r"(?:circuits? needed|circuits?(?: required)?|\d\damp circuits|power(?: needed| required| requirements?)?|electrical(?: requirements?)?)",
 'staff':r"(?:monitors?|attendants?(?: needed| required)?|operators?(?: needed| required)?|staff(?: needed| required)?)",
 'ages':r"(?:age group|required age group|ages?|age range|recommended ages?|suitable ages?|age recommendation)"}
RX={k:re.compile(rf"^[^\w(]*{v}\s*(?::|-|–|$)\s*(.*)$",re.I) for k,v in LAB.items()}
def facts(text):
    L=[x.strip() for x in text.split("\n") if x.strip()]; got={}
    def val(i,rest,n=1):
        if rest: return rest
        return L[i+1] if i+1<len(L) else ""
    for i,x in enumerate(L):
        if len(x)>170: continue
        # one line with several labels, "Setup Area: … Actual Size: … Monitors: …"
        for seg in re.split(r"(?<=[\w'\"’”.)])\s+(?=(?:Actual Size|Setup Area|Monitors|Outlets|Age Group|Unit Size|Required Space|Space Needed|Circuits needed|Item Dimensions)\s*:)",x):
            for k,rx in RX.items():
                m=rx.match(seg)
                if not m: continue
                rest=m.group(1).strip()
                if k in('size','space'):
                    if k in got: continue
                    if not rest and i+1<len(L) and any(r.match(L[i+1]) and ':' in L[i+1] for r in RX.values()): continue
                    v=dims(val(i,rest))
                    if not v and not rest:  # one measure per line: "Wide: / 15 ft / Deep: / 12 ft" or "10ft / 10ft / 8ft"
                        run=[]; j=i+1; ax=None
                        while j<len(L) and len(run)<3 and j<i+8:
                            a=re.match(r"(?i)^(length|lenght|width|wide|height|high|depth|deep|long|tall|l|w|h|d)\s*:?$",L[j])
                            if a: ax=a.group(1)
                            else:
                                mm=ONE.match(L[j]) or re.match(r"x$",L[j],re.I)
                                if not mm: break
                                if L[j].lower()!='x': run.append((L[j]+(" "+ax if ax else ""))); ax=None
                            j+=1
                        if len(run)>=2: v=dims(" x ".join(run))
                    if v: got[k]=v
                elif k=='outlets' and 'power' not in got:
                    n=count(val(i,rest),12)
                    if n:
                        a=re.search(r"(15|20|30|50)\s*-?\s*amps?\b",val(i,rest),re.I); got['power']=f"{n} outlet{'s' if n>1 else ''}"+(f" ({a.group(1)} amp)" if a else "")
                elif k=='circuits' and 'power' not in got:
                    s=val(i,rest); n=count(s,12) if re.match(r"(?i)^\W*(circuit|\d\damp)",seg) or re.search(r"(?i)outlet|circuit",s) else None
                    if n:
                        a=re.search(r"\b(15|20|30|50)\s*-?\s*amps?\b",s+" "+(seg if re.match(r"\d\damp",seg) else ""),re.I); w='outlet' if re.search(r"(?i)outlet",s) else 'circuit'
                        got['power']=f"{n} {w}{'s' if n>1 else ''}"+(f" ({a.group(1)} amp)" if a else "")
                elif k=='staff' and 'staff' not in got:
                    s=val(i,rest)
                    if len(s)<60 and not re.search(r"\$|hour|hr\b",s,re.I):
                        n=count(s,9); w='operator' if re.match(r"(?i)^\W*operator",seg) else 'attendant'
                        if n: got['staff']=f"{n} {w}{'s' if n>1 else ''}"
                elif k=='ages' and 'ages' not in got and (rest or ':' in seg):
                    v=ages(val(i,rest))
                    if v: got['ages']=v
        if 'power' not in got:
            m=re.match(r"^\((\d)\)\s*110 volt\s*(15|20|30) amp circuits?$",x,re.I)
            if m: got['power']=f"{m.group(1)} circuit{'s' if m.group(1)!='1' else ''} ({m.group(2)} amp)"
    return got
