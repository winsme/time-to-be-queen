import json,re,os,glob
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
src=open('inline_src/i18n_dict.js',encoding='utf-8').read()
DICT=json.loads(src[src.index('{'):src.rindex('}')+1])
byFirst={}
for k in DICT:
    if len(k)<2: continue
    byFirst.setdefault(k[0],[]).append(k)
for f in byFirst: byFirst[f].sort(key=len,reverse=True)
HANG=re.compile(r'[\uAC00-\uD7A3]')
RULES=[
 (re.compile(r'^(\d{1,2})\s*세\s*(\d{1,2})\s*월\s*(상순|중순|하순)$'),lambda m:f"Age {m.group(1)} · MON{m.group(2)} ({m.group(3)})"),
 (re.compile(r'^(\d{1,2})\s*세\s*(\d{1,2})\s*월$'),lambda m:f"Age {m.group(1)} · MON{m.group(2)}"),
 (re.compile(r'^별력\s*(\d{1,2})\s*년\s*·\s*(\d{1,2})\s*월\s*(상순|중순|하순)$'),lambda m:'Year'),
 (re.compile(r'^별력\s*(\d{1,2})\s*년$'),lambda m:'Year'),
 (re.compile(r'^(\d{1,2})\s*월\s*(상순|중순|하순)$'),lambda m:'M'),
 (re.compile(r'^(\d{1,2})\s*월$'),lambda m:'M'),
 (re.compile(r'^(\d{1,2})\s*세$'),lambda m:'A'),
 (re.compile(r'^(\d{1,3})\s*개월$'),lambda m:'m'),
 (re.compile(r'^(\d{1,3})\s*년$'),lambda m:'y'),
 (re.compile(r'^(\d{1,3})\s*일$'),lambda m:'d'),
 (re.compile(r'^(\d{1,3})\s*시간$'),lambda m:'h'),
 (re.compile(r'^(\d{1,3})\s*분$'),lambda m:'mi'),
 (re.compile(r'^(\d{1,3})\s*초$'),lambda m:'s'),
 (re.compile(r'^(\d{1,3})\s*개$'),lambda m:'n'),
 (re.compile(r'^(\d{1,3})\s*명$'),lambda m:'p'),
 (re.compile(r'^(\d{1,3})\s*번$'),lambda m:'t'),
 (re.compile(r'^(\d{1,3})\s*회$'),lambda m:'ti'),
 (re.compile(r'^(\d{1,3})\s*칸$'),lambda m:'k'),
 (re.compile(r'^(\d{1,3})\s*벌$'),lambda m:'x'),
 (re.compile(r'^(\d{1,3})\s*살$'),lambda m:'sa'),
]
def trcore(s):
    if s in DICT: return DICT[s]
    for rx,_ in RULES:
        if rx.match(s): return 'RULED'
    out='';i=0;n=len(s)
    while i<n:
        lst=byFirst.get(s[i]);hit=None;hk=None
        if lst:
            for key in lst:
                if len(key)<=n-i and s[i:i+len(key)]==key:
                    hit=DICT[key];hk=key;break
        if hit is not None and hit!='':
            out+=hit;i+=len(hk)
        elif hit=='':
            i+=len(hk)
        else:
            out+=s[i];i+=1
    return out
def tr(s):
    if '\n' in s:
        return '\n'.join(tr(x) if x else x for x in s.split('\n'))
    t=s.strip()
    if t!=s:
        i0=s.index(t);return s[:i0]+trcore(t)+s[i0+len(t):]
    return trcore(s)
lits=set()
pat=re.compile(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"|`((?:[^`\\]|\\.)*)`")
files=[f for f in glob.glob('inline_src/*.js') if 'i18n' not in os.path.basename(f)]
for f in files:
    txt=open(f,encoding='utf-8').read()
    for m in pat.finditer(txt):
        s=m.group(1) or m.group(2) or m.group(3)
        if s and HANG.search(s) and len(s)<400:
            lits.add((os.path.basename(f),s))
print('korean literals',len(lits))
bad=[]
for f,s in lits:
    s2=s.replace('\\n','\n')
    o=tr(s2)
    if HANG.search(o): bad.append((f,s,o))
print('leaking',len(bad))
bad.sort(key=lambda t:-len(t[1]))
for f,s,o in bad[:40]:
    print(f,'|',s[:70].replace('\n','\\n'),'=>',o[:60].replace('\n','\\n'))
json.dump([{'file':f,'ko':s,'en':o} for f,s,o in bad],open('_i18n/leaks.json','w'),ensure_ascii=False,indent=1)
