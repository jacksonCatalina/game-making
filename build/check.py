"""Checks the built site: every link and image resolves, one H1 per page, titles/descriptions/canonicals present,
and (when given a folder of saved old pages) that titles, descriptions, headings and body copy match the previous site.
Usage: python3 build/check.py [folder-of-old-pages]"""
import re,glob,os,sys,html,json
S=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'site'); B='https://www.catalinaclosets.com'
def text(h):
    h=re.sub(r'<(script|style|noscript|svg)\b.*?</\1>',' ',h,flags=re.S); h=html.unescape(re.sub(r'<[^>]+>',' ',h))
    return h
nz=lambda t:re.sub(r'[^a-z0-9]+','',html.unescape(t).lower().replace('\xa0',''))
def g(p,h):
    m=re.search(p,h,re.S); return html.unescape(m.group(1)).replace('\xa0',' ').strip() if m else ''
def path(f): p=f[len(S):-5]; return '/' if p=='/index' else p
P={path(f):open(f).read() for f in glob.glob(S+'/**/*.html',recursive=True)}
bad=[];links=0;T={}
for p,h in P.items():
    ids=set(re.findall(r'\bid="?([\w-]+)',h))
    for u in re.findall(r'(?:href|src|data-full|data-f)="([^"]+)"',h)+[x.split(' ')[0] for s in re.findall(r'(?:srcset|imagesrcset)="([^"]+)"',h) for x in s.split(', ')]:
        u=html.unescape(u).replace(B,'') or '/'
        if u.startswith('#'):
            if u[1:] and u[1:] not in ids: bad.append((p,'anchor',u))
            continue
        if not u.startswith('/'): continue
        links+=1; q=u.split('?')[0].split('#')[0]
        if q not in P and not os.path.isfile(S+q): bad.append((p,'missing',u))
    if len(re.findall(r'<h1',h))!=1: bad.append((p,'h1 count',len(re.findall(r'<h1',h))))
    for i in re.findall(r'<img[^>]*>',h):
        if 'alt=' not in i: bad.append((p,'no alt',i[:90]))
    t=g(r'<title>(.*?)</title>',h); T.setdefault(t,[]).append(p)
    if p!='/404' and p!='/thank-you' and not g(r'name="description" content="([^"]*)"',h): bad.append((p,'no description',''))
    for j in re.findall(r'<script type="application/ld\+json">(.*?)</script>',h,re.S): json.loads(j)
print(len(P),'pages,',links,'internal references,',len(bad),'problems'); [print('  ',b) for b in bad[:40]]
if len(sys.argv)>1:
    n=0;miss=[];diff=[]
    for f in sorted(os.listdir(sys.argv[1])):
        o=open(os.path.join(sys.argv[1],f)).read(); c=g(r'<link rel="canonical" href="([^"]+)"',o) or g(r'<link[^>]*href="([^"]+)"[^>]*rel="canonical"',o)
        p=c.replace(B,'').rstrip('/') or '/'
        if 'noindex' in g(r'<meta name="robots" content="([^"]*)"',o): continue
        if p not in P: diff.append((p,'PAGE MISSING','')); continue
        n+=1; h=P[p]
        for k,r in (('title',r'<title>(.*?)</title>'),('description',r'<meta name="description" content="([^"]*)"'),('canonical',r'rel="canonical" href="([^"]+)"'),('og:title',r'property="og:title" content="([^"]*)"')):
            a,b=g(r,o),g(r,h)
            if a and a!=b: diff.append((p,k,a+'  →  '+b))
        new=nz(text(h)); main=re.sub(r'<header.*?</header>|<footer.*?</footer>','',o,flags=re.S)
        for t in re.findall(r'<(?:p|h[1-6]|li)\b[^>]*>(.*?)</(?:p|h[1-6]|li)>',re.sub(r'<(script|style)\b.*?</\1>','',main,flags=re.S),re.S):
            x=html.unescape(re.sub(r'<[^>]+>','',re.sub(r'<br ?/?>',' ',t))).strip()
            if len(nz(x))>14 and nz(x) not in new: miss.append((p,x[:150]))
    print(n,'old pages compared;',len(diff),'head differences;',len(miss),'text blocks not found'); [print('  ',d) for d in diff]; print(); [print('  ',m) for m in miss[:90]]
