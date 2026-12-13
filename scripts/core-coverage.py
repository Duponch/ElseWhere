#!/usr/bin/env python3
"""Coverage of RimWorld Core definitions by Elsewhere: a progress measure.

python scripts/core-coverage.py [CoreDefsDir] [--missing IncidentDef,MentalBreakDef]

For each Core definition type, counts the non-abstract defNames, those the
save import maps (src/import/rimworld/map-*.ts), and those cited anywhere in
src/. A cited name is not proof that the mechanic is played as in Core: read
the result as a ceiling (docs/development/avancement-20261213.md). Only
identifiers and counts are printed; no text of the game is copied.
"""
import sys
sys.stdout.reconfigure(encoding="utf-8")
import os,re,collections,json
args=[a for i,a in enumerate(sys.argv[1:],1) if not a.startswith('--') and sys.argv[i-1]!='--missing']
root=args[0] if args else 'E:/Steam/steamapps/common/RimWorld/Data/Core/Defs'
defs=[]  # (type,defName,name,parent,cat,abstract)
for d,_,fs in os.walk(root):
    for f in fs:
        if not f.endswith('.xml'):continue
        s=open(os.path.join(d,f),encoding='utf8',errors='ignore').read()
        s=re.sub(r'<!--.*?-->','',s,flags=re.S)
        for m in re.finditer(r'<([A-Za-z]+Def)(\s[^>]*)?>(.*?)</\1>',s,flags=re.S):
            t,attrs,body=m.group(1),m.group(2) or '',m.group(3)
            g=lambda k:(re.search(r'(?<![A-Za-z])'+k+r'="([^"]+)"',attrs) or [None,None])[1]
            dn=re.search(r'<defName>([^<]+)</defName>',body)
            cat=re.search(r'^\s*<category>([^<]+)</category>',body,flags=re.M)
            defs.append(dict(t=t,dn=dn.group(1).strip() if dn else None,name=g('Name'),parent=g('ParentName'),cat=cat.group(1) if cat else None,abs='Abstract="True"' in attrs or 'Abstract="true"' in attrs,body=body))
byname={x['name']:x for x in defs if x['name']}
def cat(x,depth=0):
    if x['cat'] or depth>10:return x['cat']
    p=byname.get(x['parent'])
    return cat(p,depth+1) if p else None
# tokens in Elsewhere source
tok=collections.Counter()
for d,_,fs in os.walk('src'):
    for f in fs:
        if f.endswith('.ts'):
            for w in re.findall(r'[A-Za-z_][A-Za-z0-9_]*',open(os.path.join(d,f),encoding='utf8',errors='ignore').read()):tok[w]+=1
maps=''.join(open('src/import/rimworld/'+f,encoding='utf8').read() for f in os.listdir('src/import/rimworld') if f.startswith('map-'))
mapped=set(re.findall(r'[A-Za-z_][A-Za-z0-9_]*',maps))
res={}
groups=collections.defaultdict(list)
for x in defs:
    if x['abs'] or not x['dn']:continue
    t=x['t']
    if t=='ThingDef':
        c=cat(x) or 'Item?'
        t='ThingDef:'+c
    groups[t].append(x['dn'])
out=[]
for t,names in sorted(groups.items(),key=lambda kv:-len(kv[1])):
    n=len(set(names));inmap=sum(1 for d in set(names) if d in mapped);insrc=sum(1 for d in set(names) if tok[d]>0)
    out.append((t,n,inmap,insrc))
for t,n,a,b in out[:70]:print(f'{t:32} {n:5} importés={a:4} cités={b:4} {round(100*b/n)}%')
if '--missing' in sys.argv:
    for t in sys.argv[sys.argv.index('--missing')+1].split(','):
        print(t,'absents :',' '.join(sorted({d for d in groups.get(t,[]) if tok[d]==0})))
