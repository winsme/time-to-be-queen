import sys, os, collections
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
name=sys.argv[1]
ko=open('_i18n/ko/%s.txt'%name,encoding='utf-8').read().split('\n')
en=open('_i18n/en/%s.txt'%name,encoding='utf-8').read().split('\n')
if ko and ko[-1]=='':ko=ko[:-1]
if en and en[-1]=='':en=en[:-1]
def sig(s):
    return collections.Counter(ch for ch in s if not (ch.isalnum() or ch==' ' or ch.isalpha()))
def pair_cost(a,b):
    sa,sb=sig(a),sig(b)
    diff=sum(((sa-sb)+(sb-sa)).values())
    la,lb=len(a),len(b)
    exp=max(4.0,la*1.7)
    dev=abs(lb-exp)/exp
    if la<=2: dev*=0.4
    if b.strip() in ('-',''): dev*=0.3
    return diff*1.2+dev
def align_cost(ko,en):
    n,m=len(ko),len(en); INF=1e9; G=0.6
    prev=[INF]*(m+1); prev[0]=0
    for j in range(1,m+1): prev[j]=prev[j-1]+G
    for i in range(1,n+1):
        cur=[INF]*(m+1); cur[0]=prev[0]+G
        ri=ko[i-1]
        for j in range(1,m+1):
            cur[j]=min(cur[j-1]+G, prev[j]+G, prev[j-1]+pair_cost(ri,en[j-1]))
        prev=cur
    return prev[m]
print('ko %d en %d'%(len(ko),len(en)))
if len(en)>len(ko):
    res=[]
    for k in range(len(en)):
        res.append((align_cost(ko,en[:k]+en[k+1:]),k))
    res.sort()
    for c,k in res[:6]:
        print(round(c,2),'EXTRA en line',k+1,repr(en[k][:70]))
elif len(ko)>len(en):
    res=[]
    for k in range(len(ko)):
        res.append((align_cost(ko[:k]+ko[k+1:],en),k))
    res.sort()
    for c,k in res[:6]:
        print(round(c,2),'MISSING ko line',k+1,repr(ko[k][:70]))
else:
    print('same count')
