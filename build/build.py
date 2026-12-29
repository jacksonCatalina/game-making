"""Catalina Closets static site generator.  Run:  python3 build/build.py   →  writes ../site
Content lives in content.json (extracted 1:1 from the previous site), curation in data.py, look in site/assets/site.css."""
import json,re,os,html,math,sys
from datetime import datetime
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from data import *; from closet import closet
SITE=os.path.join(os.path.dirname(HERE),'site')
C=json.loads(re.sub(r'<a href=\\"/blog/hashtags/[^>]*>(.*?)</a>',r'\1',open(f'{HERE}/content.json').read())); M=json.load(open(f'{HERE}/images.json')); IM,SW=M['img'],M['sw']
FULL={k[:14] if '_' in k else k:k for k in IM}
key=lambda i:(i[:14] if '_' in i else i)
GALLERY=[k for k in C if k.startswith('/gallery/')]
for _p,_d in C.items():
    if _p.startswith(('/post/','/gallery')) or 'secs' not in _d: continue
    for _s in _d['secs']:
        for _b in _s:
            if _b['t']=='img' and key(_b['id']) in SWAP: _b['id']=SWAP[key(_b['id'])]; _b['alt']=''
            if _b['t']=='img' and _p.startswith('/service-areas/') and _b is _d['secs'][0][-1] and _p.split('/')[-1] in AREAPIC: _b['id']=AREAPIC[_p.split('/')[-1]]
        if len(_s)>2 and _s[0]['t']=='h2' and _s[1]['t']=='img' and _s[2]['t']=='h2' and _p.startswith('/service-areas/'): _s[0],_s[1]=_s[1],_s[0]
e=lambda s:html.escape(str(s or ''),quote=True)
plain=lambda x:html.unescape(re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',x or ''))).strip().replace(' ,',',').replace(' .','.').replace(' !','!').replace(' ?','?')
V='1'
# ---------- images
def rec(i): return IM[FULL.get(key(i),i)]
def alt_for(i,fallback=''):
    k=key(i); return ALT.get(k) or GENALT.get(k) or rec(i)['alt'] or fallback
def url(i,w=None): r=rec(i); w=w or r['ws'][-1]; return f"/assets/img/{r['n']}-{w}.webp"
def absimg(i):
    r=rec(i); j=f"{SITE}/assets/img/{r['n']}.jpg"
    return BASE+(f"/assets/img/{r['n']}.jpg" if os.path.exists(j) else url(i))
def img(i,sizes='100vw',alt=None,eager=False,cls=''):
    r=rec(i); ws=r['ws']; w=ws[-1]; h=round(r['h']*w/r['w'])
    return (f'<img src="{url(i,ws[0] if len(ws)==1 else ws[min(1,len(ws)-1)])}" srcset="{", ".join(f"{url(i,x)} {x}w" for x in ws)}" sizes="{sizes}" width="{w}" height="{h}" alt="{e(alt if alt is not None else alt_for(i))}"'
            f'{" fetchpriority=high" if eager else " loading=lazy decoding=async"} style="background-color:{r["c"]}"'+(f' class="{cls}"' if cls else '')+'>')
has=lambda i:FULL.get(key(i)) is not None
rough=lambda i:key(i) in ROUGH
# ---------- finishes
FINS=[]
def finishes():
    seen={};cur=None
    for s in C['/colors']['secs']:
        for b in s:
            if b['t']=='img': cur=b['id']
            elif b['t']=='h2' and cur in SW:
                n=FIX.get(plain(b['x']),plain(b['x'])); st=SW[cur]['strip']
                k='edge' if st else 'wood' if re.search(r'Oak|Walnut|Elm|Maple|Ash|Pine|Wood|Fineline|Eucal|Larch|Halifax',n) else 'texture' if re.search(r'Textile|Linen|Chromix',n) else 'solid'
                kk=(n,cur)
                if kk in seen: continue
                seen[kk]=1; FINS.append(dict(n=n,f=f'/assets/finishes/{cur[7:15]}.webp',c=SW[cur]['c'],k=k,id=cur[7:15]))
finishes()
STUDIO=['Light Vicenza Oak','Premium White','Natural Halifax Oak','Lincoln Walnut','Cashmere Grey','Indigo Blue','Reed Green','Natural Carini Walnut','Misty Blue','Graphite Grey','White Casella Oak','Rusty Red','Chocolate Carini Walnut','Fog Grey','Honey Carini Walnut','Classic White']
def fin(n): return next(f for f in FINS if f['n']==n and f['k']!='edge')
# ---------- chrome
ORG={"@context":"https://schema.org/","@type":["LocalBusiness","HomeAndConstructionBusiness"],"@id":BASE+"/#business","name":"Catalina Closets","legalName":"Catalina Closets and Carpentry","url":BASE,"telephone":"608-205-5000","email":"info@catalinaclosets.com","image":BASE+"/assets/brand/og.jpg","logo":BASE+"/assets/brand/logo-stacked.png","priceRange":"$","address":{"@type":"PostalAddress","addressCountry":"US","addressLocality":"Madison","addressRegion":"WI","postalCode":"53716","streetAddress":"3240 Progress Road"},"openingHoursSpecification":{"@type":"OpeningHoursSpecification","opens":"09:00","closes":"15:00","dayOfWeek":["Monday","Tuesday","Wednesday","Thursday","Friday"]},"sameAs":["https://www.facebook.com/catalinaclosets"]}
LOGO=open(f'{SITE}/assets/brand/logo.svg').read(); LOGOL=open(f'{SITE}/assets/brand/logo-stacked-light.svg').read()
ARROW='<svg class="ar" viewBox="0 0 24 10" aria-hidden="true"><path d="M0 5h22M18 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>'
def btn(t,h,c=''): return f'<a class="btn {c}" href="{e(h)}"'+(' target="_blank" rel="noopener"' if h.startswith('http') else '')+f'><span>{t}</span></a>'
def more(t,h): return f'<a class="more" href="{e(h)}">{t}{ARROW}</a>'
def panel(items,pics):
    return '<div class="mega"><div class="w mega-in"><ul>'+''.join(f'<li><a href="{h}">{t}</a></li>' for h,t in items)+'</ul><div class="mega-p">'+''.join(f'<a href="{h}" tabindex="-1">{img(i,"220px")}<span>{t}</span></a>' for h,t,i in pics)+'</div></div></div>'
def header(path):
    def top(t,h,items,pics):
        on=' aria-current="true"' if (any(path==x for x,_ in items) and path!='/closet-design-process') or (path.startswith('/service-areas') and h=='/about-us') or (path.startswith('/post/') and h=='/about-us') else ''
        return f'<li class="has"><a href="{h}"{on} aria-haspopup="true">{t}</a>{panel(items,pics)}</li>'
    li=lambda t,h:f'<li><a href="{h}"'+(' aria-current="page"' if path==h or (h=='/gallery' and path.startswith('/gallery')) else '')+f'>{t}</a></li>'
    nav=(top('Closets','/custom-closet-systems',CLOSETS,[('/walk-in-closet-designs','Walk-in','heroport'),('/reach-in-closet-ideas','Reach-in','reachin'),('/wardrobe-closet','Wardrobes','wardrobe')])
        +top('Other Rooms','/custom-storage-cabinets',ROOMS,[('/pantry-shelving','Pantry','pantry'),('/mudroom-bench','Mudroom','mudroom'),('/home-library-shelving','Library','library')])
        +top('Finishes','/closet-finishes',FIN,[('/colors','Colors','materials'),('/closet-drawers','Accessories','drawer')])
        +li('Gallery','/gallery')+li('How We Do It','/closet-design-process')
        +top('About','/about-us',ABOUT,[('/about-us','Our story','082d80_28f81ea'),('/blog','Blog','woman')]))
    grp=lambda t,items:f'<details><summary>{t}</summary><ul>'+''.join(f'<li><a href="{h}">{x}</a></li>' for h,x in items)+'</ul></details>'
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="w top-in"><a class="logo" href="/" aria-label="Catalina Closets home">{LOGO}</a>
<nav class="nav" aria-label="Main"><ul>{nav}</ul></nav>
<div class="top-r"><a class="tel" href="tel:+16082055000">608-205-5000</a>{btn("Book a free consultation",CAL,"sm")}<button class="burger" type="button" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><i></i><i></i><i></i></button></div></div></header>
<div class="menu" id="menu" hidden><div class="menu-in">{grp("Closets",CLOSETS)}{grp("Other rooms",ROOMS)}{grp("Finishes",FIN)}<a href="/gallery">Gallery</a><a href="/closet-design-process">How we do it</a>{grp("About",ABOUT)}<div class="menu-f">{btn("Book a free consultation",CAL)}<a href="tel:+16082055000">608-205-5000</a></div></div></div>'''
def footer():
    ul=lambda t,i:f'<div><p class="f-h">{t}</p><ul>'+''.join(f'<li><a href="{h}">{x}</a></li>' for h,x in i)+'</ul></div>'
    areas=[(p,town(p)) for p in C if p.startswith('/service-areas/')]
    pri=['madison','middleton','verona','waunakee','sun-prairie','fitchburg','maple-bluff','shorewood-hills','lake-geneva','wisconsin-dells']
    return f'''<footer class="foot"><div class="w"><div class="f-top"><div class="f-id">{LOGOL}<p>Let’s create a space that works for you. Catalina Closets — Custom Storage, Made Simple.</p>
<address><a href="tel:+16082055000">608-205-5000</a><a href="mailto:info@catalinaclosets.com">info@catalinaclosets.com</a><a href="https://www.google.com/maps/search/?api=1&query=Catalina+Closets+3240+Progress+Rd+Madison+WI+53716" target="_blank" rel="noopener">3240 Progress Rd, Madison, WI 53716</a></address>
<p class="f-hr">Monday – Friday: 9:00 AM – 3:00 PM<br>Saturday &amp; Sunday: By appointment—give us a call!</p></div>
<nav class="f-nav" aria-label="Footer">{ul("Closets",CLOSETS)}{ul("Other rooms",ROOMS[1:])}{ul("Company",[("/closet-design-process","How We Do It"),("/colors","Colors"),("/closet-finishes","Finishes"),("/closet-drawers","Accessories"),("/gallery","Gallery"),("/about-us","About Us"),("/blog","Blog"),("/contact-us","Contact Us")])}{ul("Areas we serve",[("/service-areas/"+x,dict(areas)["/service-areas/"+x]) for x in pri]+[("/service-areas","All service areas")])}</nav></div>
<div class="f-bot"><p>© {datetime.now().year} Catalina Closets and Carpentry</p><p><a href="/privacy-policy">Privacy Policy</a><a href="/terms-and-conditions">Terms and Conditions</a><a href="https://www.facebook.com/catalinaclosets/" target="_blank" rel="noopener">Facebook</a><a href="https://www.closetinstitute.org/" target="_blank" rel="noopener">Closet Institute</a></p></div></div></footer>'''
def town(p):
    for s in C['/service-areas']['secs']:
        for j,b in enumerate(s):
            pass
    t=p.split('/')[-1]; return {'deforest':'DeForest','mcfarland':'McFarland'}.get(t,t.replace('-',' ').title())
def form(path,h='Get a Free Consultation',lead='Ready to transform your space? Contact us today for a free, no-obligation consultation and discover how Catalina Closets can help you organize your life.',sec=True,pic='reachin'):
    f=f'''<form class="form" name="consultation" method="POST" action="/thank-you" data-netlify="true" netlify-honeypot="bot-field"><input type="hidden" name="form-name" value="consultation"><input type="hidden" name="page" value="{e(path)}"><input type="hidden" name="finish" value=""><p class="hp"><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
<p class="fin-note" hidden></p><div class="f2"><p><label for="fn">First name *</label><input id="fn" name="first-name" autocomplete="given-name" required></p><p><label for="ln">Last name</label><input id="ln" name="last-name" autocomplete="family-name"></p></div>
<div class="f2"><p><label for="em">Email *</label><input id="em" type="email" name="email" autocomplete="email" required></p><p><label for="ph">Phone *</label><input id="ph" type="tel" name="phone" autocomplete="tel" required></p></div>
<p><label for="ms">Write a message</label><textarea id="ms" name="message" rows="4" placeholder="Which room, and what would you love it to do?"></textarea></p>
<button class="btn" type="submit"><span>Request my free consultation</span></button></form>'''
    if not sec: return f
    return f'<section class="consult" id="consultation"><div class="consult-pic">{img(pic,"(max-width:900px) 100vw, 45vw","")}</div><div class="consult-in"><h2>{h}</h2><p>{lead}</p>{f}<p class="or">Prefer to pick a time now? <a href="{CAL}" target="_blank" rel="noopener">Open the online calendar</a> or call <a href="tel:+16082055000">608-205-5000</a>.</p></div></section>'
def crumbs(items):
    ld={"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i+1,"name":plain(t),"item":BASE+(h if h!='/' else '')} for i,(h,t) in enumerate(items)]}
    return '<nav class="crumbs" aria-label="Breadcrumb">'+''.join(f'<a href="{h}">{t}</a>' for h,t in items[:-1])+f'<span aria-current="page">{items[-1][1]}</span></nav>',ld
def fixld(o):
    s=json.dumps(o,ensure_ascii=False)
    def r(m):
        i=m.group(1); return absimg(i) if has(i) else BASE+'/assets/brand/og.jpg'
    s=re.sub(r'https://static\.wixstatic\.com/media/([0-9a-f]{6}_[0-9a-f]{32})[^"]*',r,s); s=s.replace('240 Progress Rd, Madison','3240 Progress Rd, Madison').replace('33240','3240')
    return json.loads(s)
PAGES=[]
def page(path,main,ogimg=None,ld=(),title=None,cls='',pre=''):
    d=C.get(path,{}); t=title or d.get('title'); desc=d.get('desc') or DESC.get(path,'')
    desc=desc.replace('\xa0',' ')
    can=BASE+(path if path!='/' else ''); ogt=d.get('ogtitle') or t; ogd=(d.get('ogdesc') or desc).replace('\xa0',' ')
    og=absimg(ogimg) if ogimg else BASE+'/assets/brand/og.jpg'
    L=[fixld(x) for x in ld if x]
    out=f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(t)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{can}">
<meta property="og:title" content="{e(ogt)}"><meta property="og:description" content="{e(ogd)}"><meta property="og:url" content="{can}"><meta property="og:site_name" content="Catalina Closets"><meta property="og:type" content="{d.get('ogtype') or 'website'}"><meta property="og:image" content="{og}">
{"".join(f'<meta property="{k}" content="{e(v)}">' for k,v in (("article:published_time",d.get("pub")),("article:modified_time",d.get("mod")),("article:author",d.get("author"))) if v)}
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{e(ogt)}"><meta name="twitter:description" content="{e(ogd)}"><meta name="twitter:image" content="{og}">
<meta name="google-site-verification" content="zoW0NM4PLf98zaC5-qnM53rknTDpmN_ZDomJbR2AwZs"><meta name="fb_admins_meta_tag" content="radiocrestview"><meta property="fb:admins" content="radiocrestview">
<link rel="alternate" href="{BASE}/blog-feed.xml" type="application/rss+xml" title="Catalina Closets - RSS">
<link rel="icon" href="/assets/brand/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png"><meta name="theme-color" content="#fbf8f7">
<link rel="preload" href="/assets/fonts/tenor-sans.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/figtree.woff2" as="font" type="font/woff2" crossorigin>{pre}
<link rel="stylesheet" href="/assets/site.css?v={V}"><script>document.documentElement.className='js'</script>
{"".join('<script type="application/ld+json">'+json.dumps(x,ensure_ascii=False).replace("</","<\\/")+"</script>" for x in L)}
</head><body class="{cls}">{header(path)}<main id="main">{main}</main>{footer()}<script src="/assets/site.js?v={V}" defer></script></body></html>'''
    f=SITE+('/index.html' if path=='/' else path+'.html'); os.makedirs(os.path.dirname(f),exist_ok=True); open(f,'w').write(out); PAGES.append(path)
# ---------- block helpers
nostrong=lambda x:re.sub(r'</?strong>','',x)
FEAT=re.compile(r'^(?:<strong>)?((?:(?! [–—] |[–—] )[^.!?<]|<a [^>]+>|</a>|&amp;){3,58}?)(?:</strong>)?\s*(?: –|–|—)\s+(?:</strong>)?\s*(.+)$',re.S)
def feat(x):
    m=FEAT.match(x)
    if not m: return None
    a,b=nostrong(m.group(1)).strip(),m.group(2).strip()
    if b.count('</strong>')>b.count('<strong>'): b=b.replace('</strong>','',1)
    if a.count('<a ')!=a.count('</a>'): return None
    if len(plain(a).split())>8 : return None
    return a,b
def dl(rows): return '<dl class="spec">'+''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a,b in rows)+'</dl>'
def lst(items,tag='ul'):
    r=[feat(i) for i in items]
    if len(items)>1 and all(r): return dl(r)
    return f'<{tag}>'+''.join(f'<li>{i}</li>' for i in items)+f'</{tag}>'
def nb(x): return re.sub(r' (–|—) ','&nbsp;\\1 ',re.sub(r'(?<![\w>])((?:Walk|Reach|Step|Built|Must|Pull|Clean)-(?:In|Have|Out|Up)s?)\b',r'<span class="nb">\1</span>',x))
def norm(bl):
    """merge split headings, turn typed bullets into lists, dash rows into spec rows"""
    o=[]
    for b in bl:
        b=dict(b)
        if b['t']=='p' and plain(b['x']) in('CATALINA CLOSETS',''): continue
        if b['t']=='p': b['x']=re.sub(r'\s*\(This is where we could include[^)]*\)','',b['x'])
        if b['t'] in('h1','h2','h3','h4'): b['x']=nb(re.sub(r'\s*<br>\s*',' ',nostrong(b['x'])).replace('</em>','').replace('<em>','').strip())
        if b['t']=='h2' and o and o[-1]['t']=='h2' and not o[-1].get('k'):
            prev=plain(o[-1]['x'])
            if prev in('Our Services','FAQs') or prev in TN: o[-1]['k']=1
            elif prev=='Explore Our Range': o[-1]['x']='Explore Our Range of Finishes'; continue
            else: o[-1]['x']=re.sub(r'Catalina\s+Catalina','Catalina',o[-1]['x']+' '+b['x']); continue
        if b['t']=='p': b['x']=re.sub(r'\s*<br>\s*(?=[a-z])',' ',b['x'])
        if b['t']=='p' and re.match(r'^(<strong>|<em>)?\s*[•·▪✔✅✓-]\ufe0f?\s',b['x']):
            x=re.sub(r'^((?:<strong>|<em>)?)\s*[•·▪✔✅✓-]\ufe0f?\s*',r'\1',b['x'])
            if o and o[-1]['t']=='ul' and o[-1].get('typed'): o[-1]['items'].append(x)
            else: o.append(dict(t='ul',items=[x],typed=1))
            continue
        o.append(b)
    r=[];i=0
    while i<len(o):
        j=i;rows=[]
        while j<len(o) and o[j]['t']=='p' and feat(o[j]['x']): rows.append(feat(o[j]['x'])); j+=1
        if len(rows)>=2: r.append(dict(t='dl',rows=rows)); i=j; continue
        sh=lambda b:b['t']=='p' and 8<len(plain(b['x']))<68 and not re.search(r'[.:?!;,…]$',plain(b['x'])) and '<a ' not in b['x'] and not re.match(r'^[-—]',plain(b['x']))
        j=i
        while j<len(o) and sh(o[j]): j+=1
        if j-i>=3: r.append(dict(t='ul',items=[b['x'] for b in o[i:j]])); i=j; continue
        r.append(o[i]); i+=1
    return r
TN={town(p) for p in C if p.startswith('/service-areas/')}
def rend(bl,sizes='720px',lazyimg=True):
    o=''
    for b in bl:
        t=b['t']
        if t=='p': o+=f'<p>{b["x"]}</p>'
        elif t in('h1','h2','h3','h4','h5','h6'): o+=f'<{t}'+(' class="kick"' if b.get('k') else '')+f'>{b["x"]}</{t}>'
        elif t in('ul','ol'): o+=lst(b['items'],t)
        elif t=='dl': o+=dl(b['rows'])
        elif t=='quote': o+=f'<blockquote>{b["x"]}</blockquote>'
        elif t=='table': o+='<div class="tw"><table>'+''.join('<tr>'+''.join(f'<{"th" if i==0 else "td"}>{c}</{"th" if i==0 else "td"}>' for c in r)+'</tr>' for i,r in enumerate(b['rows']))+'</table></div>'
        elif t=='img' and has(b['id']): o+=f'<figure>{img(b["id"],sizes,b.get("alt") if b.get("alt") and not re.search(r"[.](jpe?g|png)$",b["alt"],re.I) else None)}'+(f'<figcaption>{b["cap"]}</figcaption>' if b.get('cap') else '')+'</figure>'
        elif t=='btn': o+=f'<p>{btn(b["x"],"/contact-us" if b["href"]=="/" and "Contact" in b["x"] else b["href"])}</p>'
    return o
def faq(bl):
    qs=[];cur=None
    for b in bl:
        if b['t']=='h3': cur=[b['x'],[]]; qs.append(cur)
        elif cur: cur[1].append(b)
    h='<div class="faq">'+''.join(f'<details{" open" if i==0 else ""}><summary><h3>{q}</h3></summary><div>{rend(a)}</div></details>' for i,(q,a) in enumerate(qs))+'</div>'
    return h,{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":plain(q),"acceptedAnswer":{"@type":"Answer","text":plain(rend(a))}} for q,a in qs]}
def compartments(bl):
    """group h3 + following blocks; returns (before, groups, after)"""
    pre=[];gs=[];after=[]
    for b in bl:
        if b['t']=='h3': gs.append([b,[]])
        elif gs:
            if b['t']=='p' and gs[-1][1] and gs[-1][1][-1]['t'] in('ul','ol','dl'): after.append(b)
            elif after: after.append(b)
            else: gs[-1][1].append(b)
        else: pre.append(b)
    return pre,gs,after
def subsections(bl):
    out=[[]]
    for b in bl:
        if b['t']=='h2' and any(x['t'] not in('img',) and not x.get('k') for x in out[-1]): out.append([])
        out[-1].append(b)
    return out
class Flow:
    """lays out content sections: picture+text rows alternate sides, text-only rows put the heading beside the copy"""
    def __init__(s): s.side=0; s.n=0; s.used=set()
    def tone(s): s.n+=1; return ['','blush','','lake'][ (s.n-1)%4 ]
    def section(s,bl):
        bl=norm(bl); pics=[]
        for b in bl:
            if b['t']=='img' and has(b['id']) and key(b['id']) not in s.used and not rough(b['id']) and key(b['id']) not in SKIP: pics.append(b); s.used.add(key(b['id']))
        txt=[b for b in bl if b['t']!='img']
        subs=[x for x in subsections(txt) if x]; o=''
        for k,sb in enumerate(subs):
            pic=pics[k:k+1] if k<len(subs)-1 else pics[k:]
            o+=s.one(sb,pic)
        if not subs and pics: o+=s.pics(pics)
        return o
    def pics(s,p): return '<section class="sec"><div class="w duo">'+''.join(f'<figure class="cub">{img(x["id"],"(max-width:800px) 100vw, 50vw")}</figure>' for x in p)+'</div></section>'
    def one(s,bl,pics):
        heads=[b for b in bl if b['t'] in('h1','h2')]; rest=[b for b in bl if b not in heads]
        pre,gs,after=compartments(rest); H=''.join(f'<h2{" class=kick" if b.get("k") else ""}>{b["x"]}</h2>' for b in heads); T=s.tone()
        if len(gs)>=3:
            pc=f'<figure class="cub">{img(pics[0]["id"],"(max-width:900px) 100vw, 40vw")}</figure>' if pics else ''
            return f'<section class="sec {T}"><div class="w"><div class="side {"wp" if pc else ""}"><div class="rv">{H}{"" if pc else ""}</div><div class="copy rv">{rend(pre)}</div></div><div class="cells n{len(gs)}">'+''.join(f'<div class="cell rv"><h3>{g[0]["x"]}</h3>{rend(g[1])}</div>' for g in gs)+(f'<div class="cell pic rv">{pc}</div>' if pc else '')+f'</div>{"<div class=copy-after>"+rend(after)+"</div>" if after else ""}</div></section>'
        if pics:
            s.side^=1; p=pics[0]; r=rec(p['id']); tall='tall' if r['h']>r['w'] else ''
            extra=''.join(f'<figure class="cub">{img(x["id"],"(max-width:900px) 100vw, 45vw")}</figure>' for x in pics[1:2])
            return f'<section class="sec {T}"><div class="w split {"flip" if s.side else ""} {tall}"><div class="split-p rv"><figure class="cub">{img(p["id"],"(max-width:900px) 100vw, 46vw")}</figure>{extra}</div><div class="copy rv">{H}{rend(rest)}</div></div></section>'
        if not heads:
            return f'<section class="sec {T} lead"><div class="w"><div class="rv">{rend(rest)}</div></div></section>'
        return f'<section class="sec {T}"><div class="w side"><div class="rv">{H}</div><div class="copy rv">{rend(rest)}</div></div></section>'
def hero(cr,h1,body,pic,cta=True,alt=None):
    r=rec(pic); wide='wide' if r['w']>r['h']*1.15 else ''
    return f'<section class="phero {wide}"><div class="ph-t"><div class="ph-in">{cr}<h1>{h1}</h1><div class="ph-b">{body}</div>'+(f'<div class="acts">{btn("Book a free consultation",CAL)}{more("See our work","/gallery")}</div>' if cta else '')+f'</div></div><div class="ph-p">{img(pic,"(max-width:900px) 100vw, 55vw",alt,True)}<i class="slide" aria-hidden="true"></i></div></section>'
def pre(pic): 
    r=rec(pic); return f'<link rel="preload" as="image" imagesrcset="{", ".join(f"{url(pic,x)} {x}w" for x in r["ws"])}" imagesizes="(max-width:900px) 100vw, 55vw" fetchpriority="high">'
def studio(full=False):
    d=fin('Light Vicenza Oak'); items=[fin(n) for n in STUDIO]
    sw=lambda f,i:f'<button type="button" class="sw" data-f="{f["f"]}" data-n="{e(f["n"])}" aria-pressed="{"true" if i==0 else "false"}" title="{e(f["n"])}"><i style="background:{f["c"]} url({f["f"]}) center/cover"></i><span class="vh">{e(f["n"])}</span></button>'
    return f'''<div class="studio" data-studio><div class="st-stage">{closet("st",d["f"],"Closet elevation shown in the selected finish")}</div>
<div class="st-bar"><div class="st-name"><p class="st-now" aria-live="polite">{d["n"]}</p><p class="st-of">{"Choose any finish below" if full else f"16 of our {len([f for f in FINS if f['k']!='edge'])} finishes"}</p></div>
<div class="st-sw" role="group" aria-label="Finishes">{"".join(sw(f,i) for i,f in enumerate(items))}</div>
<div class="st-hw" role="group" aria-label="Hardware"><button type="button" data-p="#b08a4e" aria-pressed="true"><i style="background:#b08a4e"></i>Brass</button><button type="button" data-p="#a9adb0" aria-pressed="false"><i style="background:#a9adb0"></i>Brushed nickel</button><button type="button" data-p="#231c1d" aria-pressed="false"><i style="background:#231c1d"></i>Matte black</button></div>
<div class="st-go">{"" if full else more("See every color","/colors")}<a class="btn sm" data-take href="/contact-us?finish=Light%20Vicenza%20Oak"><span>Bring this to my consultation</span></a></div></div></div>'''
def townmap(cur=None):
    la=[v[0] for v in TOWNS.values()]; lo=[v[1] for v in TOWNS.values()]; k=math.cos(math.radians(43.05))
    x0,x1,y0,y1=min(lo),max(lo),min(la),max(la); asp=((x1-x0)*k)/(y1-y0)
    show={'madison','wisconsin-dells','baraboo','portage','beaver-dam','watertown','lake-geneva','beloit','monroe','dodgeville','mount-horeb','stoughton','janesville','fort-atkinson','columbus','sauk-city','new-glarus'}
    d=''.join(f'<a href="/service-areas/{t}" class="{"on" if t in show else ""}{(" me" if cur else " me hub") if t==(cur or "madison") else ""}{" lft" if x>(x0+(x1-x0)*.8) or t in ("sauk-city","mount-horeb") else ""}" style="left:{(x-x0)/(x1-x0)*100:.2f}%;top:{(y1-y)/(y1-y0)*100:.2f}%"><span>{town("/"+t)}</span></a>' for t,(y,x) in TOWNS.items())
    return f'<div class="tmap" style="aspect-ratio:{asp:.3f}"><div class="ring r1" style="left:{(-89.334-.01-x0)/(x1-x0)*100:.1f}%;top:{(y1-43.06)/(y1-y0)*100:.1f}%"></div>{d}</div>'
def relstrip(path):
    pool=[p for p,_ in CLOSETS+ROOMS if p in HERO and p!=path and p not in('/custom-storage-cabinets','/custom-closet-systems')]
    grp=CLOSETS if any(p==path for p,_ in CLOSETS) else ROOMS; names=dict(CLOSETS+ROOMS)
    near=[p for p,_ in grp if p in pool]; idx=[p for p,_ in grp].index(path) if any(p==path for p,_ in grp) else 0
    near=(near[idx%max(1,len(near)):]+near)[:0] or (near[idx:]+near[:idx]); far=[p for p in pool if p not in near]
    pick=(near[:3]+far[(idx*2)%len(far):]+far)[:4]
    return '<section class="sec rel"><div class="w"><h2>More rooms to put in order</h2><div class="tiles">'+''.join(tile(p,names[p],HERO[p]) for p in pick)+'</div></div></section>'
def tile(h,t,i,sub=''): return f'<a class="tile rv" href="{h}"><span class="op">{img(i,"(max-width:700px) 50vw, 25vw")}</span><span class="front"><b>{t}</b>{f"<small>{sub}</small>" if sub else ""}</span></a>'
# ---------- service pages
def service(path):
    d=C[path]; secs=d['secs']; fl=Flow(); first=norm(secs[0]); h1=next(b['x'] for b in first if b['t']=='h1'); i=[b['t'] for b in first].index('h1')
    body=[b for b in first[i+1:] if b['t'] not in('img',)]; pics=[b for b in first if b['t']=='img' and has(b['id']) and key(b['id']) not in SKIP and not rough(b['id'])]
    names=dict(CLOSETS+ROOMS+FIN+ABOUT); nm=names.get(path,plain(h1))
    par=('/custom-closet-systems','Closets') if any(p==path for p,_ in CLOSETS[1:]) else ('/custom-storage-cabinets','Other Rooms') if any(p==path for p,_ in ROOMS[1:]) else None
    cr,ld=crumbs([('/','Home')]+([par] if par else [])+[(path,nm)])
    lede,rest=(body[:1],body[1:]) if sum(len(plain(b.get('x',''))) for b in body)>420 else (body,[])
    hp=HERO[path]; m=hero(cr,h1,rend(lede),hp); fl.used.add(key(hp))
    secs2=secs[1:]
    if pics:
        # original header photo joins the first copy-only section
        if secs2 and not any(b['t']=='img' for b in secs2[0]): secs2=[[pics[0]]+rest+secs2[0]]+secs2[1:]; rest=[]
        elif rest: secs2=[[pics[0]]+rest]+secs2; rest=[]
    elif rest: secs2=[rest]+secs2
    last=len(secs2)-1
    for k,s in enumerate(secs2):
        if any(b['t']=='form' for b in s): continue
        if k==last and any(b['t']=='btn' for b in s): m+=closing(s)
        else: m+=fl.section(s)
        if path=='/closet-finishes' and k==1: m+=f'<section class="sec st-sec"><div class="w"><h2>See a finish on a closet</h2></div>{studio()}</section>'
    m+=relstrip(path)+form(path,pic=hp if rec(hp)['k']=='gen' else 'reachin')
    page(path,m,hp,[*d['ld'],ld,{"@context":"https://schema.org","@type":"Service","name":plain(h1),"serviceType":nm,"provider":{"@id":BASE+"/#business"},"areaServed":"Dane County and southern Wisconsin","url":BASE+path,"description":d.get('desc') or DESC.get(path,'')},ORG],cls='svc',pre=pre(hp))
def closing(s):
    b=norm([x for x in s if x['t']!='img']); h=''.join(f'<h2>{x["x"]}</h2>' for x in b if x['t'] in('h2','h1')); r=[x for x in b if x['t'] not in('h2','h1','btn')]; bt=[x for x in b if x['t']=='btn']
    fix=lambda x:'/contact-us' if x['href']=='/' else x['href']
    return f'<section class="close"><div class="door-lines" aria-hidden="true"></div><div class="w side"><div class="rv">{h}</div><div class="copy rv">{rend(r)}<div class="acts">{"".join(btn(x["x"],fix(x),"inv" if n==0 else "ghost") for n,x in enumerate(bt))}</div></div></div></section>'
for p in HERO:
    if p!='/about-us': service(p)
# ---------- about
def about():
    p='/about-us'; d=C[p]; secs=d['secs']; f=norm(secs[0]); h1=next(b['x'] for b in f if b['t']=='h1'); body=[b for b in f if b['t']=='p']
    cr,ld=crumbs([('/','Home'),(p,'About')]); m=hero(cr,h1,rend(body),HERO[p]); fl=Flow(); fl.used|={key(HERO[p])}
    shop=dict(t='img',id=FULL['082d80_caf0d99'],alt=ALT['082d80_caf0d99']); done=0
    for k,s in enumerate(secs[1:]):
        if any(b['t']=='form' for b in s): continue
        s=[dict(b,x=b['x'].replace('Catalina Catalina','Catalina')) if b.get('x') else b for b in s]
        if any(b['t']=='btn' for b in s): m+=closing(s)
        else:
            if not done and any('Our Story' in b.get('x','') for b in s): s=[shop]+[b for b in s if b['t']!='img']; done=1
            m+=fl.section(s)
    page(p,m+form(p,pic='woman'),HERO[p],[*d['ld'],ld,ORG],cls='svc',pre=pre(HERO[p]))
about()
# ---------- process
def steps():
    out=[]
    for s in C['/closet-design-process']['secs'][1:]:
        for b in norm(s):
            if b['t']=='h2':
                m=re.match(r'^0(\d)\s*(.+)$',plain(b['x']))
                if m: out.append(dict(n=int(m.group(1)),t=m.group(2).replace('\xa0',' '),b=[]))
                else: out.append(dict(n=0,t=b['x'],b=[]))
            elif out: out[-1]['b'].append(b)
            else: out.append(dict(n=0,t='',b=[b]))
    return out
STEPS=steps()
def process():
    p='/closet-design-process'; d=C[p]; f=norm(d['secs'][0]); h1=next(b['x'] for b in f if b['t']=='h1'); body=[b for b in f if b['t']=='p']
    cr,ld=crumbs([('/','Home'),(p,'How We Do It')]); st=[s for s in STEPS if s['n']]; other=[s for s in STEPS if not s['n']]
    lead=next((s['t'] for s in other if 'From our first' in s['t']),''); end=next(s for s in other if 'Get Started' in s['t'])
    photos={4:'082d80_caf0d99',5:'082d80_28f81ea',6:'27930d_0123b78'}
    m=f'<section class="pintro"><div class="w">{cr}<h1>{h1}</h1><div class="side"><h2 class="lede">{lead}</h2><div class="copy">{rend(body)}</div></div></div></section>'
    m+=f'<section class="story" data-process="scroll"><div class="story-v"><div class="story-s" data-step="1">{closet("pr",fin("Light Vicenza Oak")["f"],"A closet drawing that is measured, built and filled as the steps progress")}</div></div><ol class="story-t">'+''.join(f'<li data-s="{s["n"]}"><h2>{e(s["t"])}</h2>{rend([b for b in s["b"] if b["t"]=="p"])}'+(f'<figure class="cub">{img(photos[s["n"]],"(max-width:900px) 100vw, 420px")}</figure>' if s['n'] in photos else '')+'</li>' for s in st)+'</ol></section>'
    m+=closing([dict(t='h2',x=end['t'])]+[b for b in end['b'] if b['t']!='img'])
    how={"@context":"https://schema.org","@type":"HowTo","name":"How Catalina Closets designs, builds and installs custom storage","step":[{"@type":"HowToStep","position":s['n'],"name":s['t'],"text":plain(rend([b for b in s['b'] if b['t']=='p']))} for s in st]}
    page(p,m+form(p,pic='materials'),'082d80_28f81ea',[*d['ld'],ld,how,ORG],cls='proc')
process()
# ---------- service areas
def km(a,b): return math.hypot((a[0]-b[0])*111,(a[1]-b[1])*81)
def area(path):
    d=C[path]; t=path.split('/')[-1]; nm=town(path); secs=d['secs']; f=norm(secs[0]); h1=next(b['x'] for b in f if b['t']=='h1')
    pics=[b for s in secs for b in s if b['t']=='img' and has(b['id'])]; hp=next((b['id'] for b in f if b['t']=='img' and has(b['id']) and not rough(b['id'])),FULL['heroport'] if 'heroport' in FULL else 'heroport')
    cr,ld=crumbs([('/','Home'),('/service-areas','Service Areas'),(path,nm)]); intro=next((b['x'] for s in secs[1:] for b in s if b['t']=='p'),'')
    m=hero(cr,h1,f'<p>{e(d["desc"])}</p>',hp,True,alt_for(hp,f'Custom closet storage for {nm}, Wisconsin homes')); fl=Flow(); fl.used.add(key(hp)); F=None
    for s in secs[1:]:
        if any('Frequently Asked' in plain(b.get('x','')) for b in s):
            fh,F=faq(norm(s)); m+=f'<section class="sec"><div class="w side"><div class="rv"><h2>Frequently Asked Questions</h2></div><div>{fh}</div></div></section>'; continue
        if any(b['t']=='btn' and 'Contact' in b['x'] for b in s): cta=s; m+='%CTA%'; continue
        m+=fl.section(s)
        if any('Our Services' in plain(b.get('x','')) for b in s):
            m+='<section class="sec tight"><div class="w"><div class="tiles five">'+''.join(tile(h,x,HERO[h]) for h,x in [('/walk-in-closet-designs','Walk-In Closets'),('/pantry-shelving','Pantries'),('/mudroom-bench','Mudrooms'),('/garage-shelving','Garages'),('/built-in-cabinets','Home Offices')])+'</div></div></section>'
    m=m.replace('%CTA%',closing(cta) if '%CTA%' in m else '',1).replace('%CTA%','')
    near=sorted((x for x in TOWNS if x!=t),key=lambda x:km(TOWNS[x],TOWNS[t]))[:8]
    m+=f'<section class="sec blush near"><div class="w side"><h2>Also serving near {nm}</h2><ul class="towns">'+''.join(f'<li><a href="/service-areas/{x}">{town("/"+x)}</a></li>' for x in near)+f'<li>{more("All service areas","/service-areas")}</li></ul></div></section>'
    page(path,m+form(path,pic='mudroom'),hp,[*d['ld'],ld,F,{"@context":"https://schema.org","@type":"Service","name":plain(h1),"serviceType":"Custom closets and storage","provider":{"@id":BASE+"/#business"},"areaServed":{"@type":"City","name":nm+", Wisconsin"},"url":BASE+path},ORG],cls='svc',pre=pre(hp))
AREAS=[p for p in C if p.startswith('/service-areas/')]
for p in AREAS: area(p)
def areas():
    p='/service-areas'; d=C[p]; bl=[b for s in d['secs'] for b in s]; h1=next(b['x'] for b in bl if b['t']=='h1'); i=next(k for k,b in enumerate(bl) if b['t']=='h1'); intro=[]
    for b in bl[i+1:]:
        if b['t']!='p': break
        intro.append(b)
    blurb={}
    for k,b in enumerate(bl):
        if b['t']=='h2' and k+1<len(bl) and bl[k+1]['t']=='p': blurb[plain(b['x'])]=plain(bl[k+1]['x'])
    for a in AREAS: blurb.setdefault(town(a),plain(next(b['x'] for b in C[a]['secs'][0] if b['t']=='h1')))
    localpic={}
    for a in AREAS:
        ps=[b['id'] for s in C[a]['secs'][1:] for b in s if b['t']=='img' and has(b['id'])]; localpic[a]=ps[0] if ps else None
    cr,ld=crumbs([('/','Home'),(p,'Service Areas')]); order=sorted(AREAS,key=lambda a:(a!='/service-areas/madison',km(TOWNS[a.split('/')[-1]],TOWNS['madison'])))
    m=f'<section class="sec areas-top"><div class="w split-map"><div>{cr}<h1>{h1}</h1><div class="copy">{rend(intro)}</div></div>{townmap()}</div></section><section class="sec blush"><div class="w acards">'+''.join(f'<a class="acard rv" href="{a}">{img(localpic[a],"(max-width:700px) 40vw, 260px",f"{town(a)}, Wisconsin") if localpic[a] else ""}<span><h2>{town(a)}</h2><small>{e(blurb[town(a)])}</small></span></a>' for a in order)+'</div></section>'
    page(p,m+form(p,pic='mudroom'),'mudroom',[*d['ld'],ld,ORG],cls='areas')
areas()
# ---------- galleries
def dedup(ids):
    from PIL import Image
    import glob
    out=[];hs=[]
    for i in ids:
        im=Image.open(f"{SITE}/assets/img/{rec(i)['n']}-{rec(i)['ws'][0]}.webp").convert('L').resize((17,16)); px=list(im.getdata())
        h=[px[y*17+x]>px[y*17+x+1] for y in range(16) for x in range(16)]
        if any(sum(a!=b for a,b in zip(h,k))<26 for k in hs): continue
        hs.append(h); out.append(i)
    return out
def gallery(path):
    d=C[path]; nm=plain(next(b['x'] for s in d['secs'] for b in s if b['t']=='h1')); ids=[]
    for i in [*GALLERY_ADD.get(path,[]),*[key(b['id']) for s in d['secs'] for b in s if b['t']=='img' and has(b['id'])]]:
        if has(i) and i not in ids: ids.append(i)
    ids=dedup(ids); styles=[i for i in ids if i.startswith('6b0b63')]; ids=[i for i in ids if i not in styles]; good=[i for i in ids if not rough(i)]; bad=[i for i in ids if rough(i)]; cov=GCOVER[path]; good.sort(key=lambda i:i!=cov)
    fb=lambda n:f'{GNAME[path][0].upper()+GNAME[path][1:]} by Catalina Closets, project photo {n}'
    fig=lambda i,n:f'<button type="button" class="gi" data-full="{url(i)}">{img(i,"(max-width:700px) 50vw, 33vw",ALT.get(i) or fb(n))}</button>'
    tabs='<nav class="gtabs" aria-label="Galleries"><a href="/gallery">All</a>'+''.join(f'<a href="{g}"'+(' aria-current="page"' if g==path else '')+f'>{GT[g]}</a>' for g in GORD)+'</nav>'
    cr,ld=crumbs([('/','Home'),('/gallery','Gallery'),(path,nm)])
    svc={'/gallery/closets':'/custom-closet-systems','/gallery/pantry':'/pantry-shelving','/gallery/mudroom':'/mudroom-bench','/gallery/laundry-room':'/laundry-cabinets','/gallery/garage':'/garage-shelving','/gallery/basement':'/basement-storage','/gallery/murphy-bed':'/murphy-bed-in-closet'}[path]
    ba=''
    if path=='/gallery/pantry': ba=f'<section class="sec blush"><div class="w side"><div><h2>Same closet, five pull-out trays later</h2><p>Drag the handle to compare the wire shelves that were there with the pantry we built.</p></div>{beforeafter()}</div></section>'
    m=f'<section class="ghead"><div class="w">{cr}<h1>{nm}</h1>{tabs}</div></section><section class="sec tight"><div class="w masonry" data-lightbox>{"".join(fig(i,n+1) for n,i in enumerate(good))}</div></section>{ba}'
    if bad: m+=f'<section class="sec tight"><div class="w faq"><details><summary><h2 class="h3">Before and in progress</h2></summary><p class="note">Where these spaces started, and the work along the way.</p><div class="masonry small" data-lightbox>{"".join(fig(i,len(good)+n+1) for n,i in enumerate(bad))}</div></details></div></section>'
    if styles: m+=f'<section class="sec tight"><div class="w"><h2>Wall bed styles</h2><p class="note">Upright, sideways or over a sofa. Tell us how the room is used and we’ll suggest a fit.</p><div class="duo" data-lightbox style="margin-top:26px">{"".join(f"<button type=button class=gi data-full={url(i)}>{img(i,'(max-width:700px) 100vw, 33vw',a)}</button>" for i,a in zip(styles,["White wall bed folding down beside tall cabinets","Walnut wall bed lowering over a sofa","Wall bed with integrated sofa and side shelving"]))}</div></div></section>'
    m+=f'<section class="sec tight"><div class="w endlink">{more(f"How we design a {GNAME[path]}",svc)}</div></section>'
    page(path,m+form(path,pic={'/gallery/pantry':'pantry','/gallery/mudroom':'mudroom','/gallery/laundry-room':'laundry','/gallery/garage':'garage','/gallery/basement':'basement','/gallery/murphy-bed':'murphy'}.get(path,'reachin')),cov,[*d['ld'],ld,{"@context":"https://schema.org","@type":"ImageGallery","name":d['title'],"url":BASE+path,"image":[absimg(i) for i in good[:12]]}],cls='gal')
GORD=['/gallery/closets','/gallery/pantry','/gallery/mudroom','/gallery/laundry-room','/gallery/garage','/gallery/basement','/gallery/murphy-bed']; GT={g:plain(next(b['x'] for s in C[g]['secs'] for b in s if b['t']=='h1')) for g in GORD}
def beforeafter():
    im=lambda n,a:f'<img src="/assets/img/pantry-{n}.webp" width="760" height="1520" alt="{a}" loading="lazy">'
    return f'<div class="ba" data-ba><div class="ba-a">{im("after","The same pantry fitted with five birch pull-out trays")}<span>After</span></div><div class="ba-b">{im("before","A reach-in pantry with overfilled wire shelves")}<span>Before</span></div><input type="range" min="0" max="100" value="50" aria-label="Compare before and after"><i aria-hidden="true"></i></div>'
for g in GORD: gallery(g)
def gindex():
    p='/gallery'; d=C[p]; cr,ld=crumbs([('/','Home'),(p,'Gallery')]); h1='Projects Gallery'
    m=f'<section class="ghead"><div class="w">{cr}<h1>{h1}</h1><p class="note">Real projects, photographed in our customers’ homes across Dane County and southern Wisconsin.</p></div></section><section class="sec tight"><div class="w cabinet gcab">'+''.join(f'<a class="bay g{n}" href="{g}"><span class="op">{img(GCOVER[g],"(max-width:800px) 100vw, 50vw")}</span><span class="front"><b>{GT[g]}</b></span></a>' for n,g in enumerate(GORD))+'</div></section>'
    page(p,m+form(p,pic='woman'),'391d83_202f1d8',[*d['ld'],ld],title='Projects Gallery | Catalina Closets',cls='gal')
gindex()
# ---------- colors
def colors():
    p='/colors'; d=C[p]; cr,ld=crumbs([('/','Home'),('/closet-finishes','Finishes'),(p,'Colors')]); lab=[('all','All'),('wood','Woodgrain'),('solid','Solid color'),('texture','Textured'),('edge','Edges')]
    cnt=lambda k:len(FINS) if k=='all' else sum(f['k']==k for f in FINS)
    m=f'<section class="ghead"><div class="w">{cr}<h1>Colors List</h1><p class="note">Pick any color to see it on the closet. Screens vary, so ask to see samples at your consultation.</p></div></section><section class="st-sec pin">{studio(True)}</section><section class="sec tight" id="library"><div class="w"><div class="filt" role="group" aria-label="Filter colors">'+''.join(f'<button type="button" data-k="{k}" aria-pressed="{"true" if k=="all" else "false"}">{t} <small>{cnt(k)}</small></button>' for k,t in lab)+'</div><div class="lib">'+''.join(f'<div class="chip" data-k="{f["k"]}">'+(f'<button type="button" class="sw big" data-f="{f["f"]}" data-n="{e(f["n"])}" aria-pressed="false" aria-label="Show {e(f["n"])} on the closet">' if f['k']!='edge' else '<div class="big">')+f'<img src="{f["f"]}" alt="{e(f["n"])} cabinet finish" loading="lazy" width="420" height="905" style="background:{f["c"]}">'+('</button>' if f['k']!='edge' else '</div>')+f'<h2>{e(f["n"])}</h2></div>' for f in FINS)+'</div></div></section>'
    page(p,m+form(p,pic='materials'),'materials',[*d['ld'],ld],cls='colors')
colors()
# ---------- blog
POSTS=sorted([p for p in C if p.startswith('/post/')],key=lambda p:C[p]['pub'] or '',reverse=True)
def dt(s): return datetime.fromisoformat(s.replace('Z','+00:00'))
nice=lambda s:dt(s).strftime('%B %-d, %Y')
def cover(p): return next((b['id'] for b in C[p]['blocks'] if b['t']=='img' and has(b['id'])),None) or 'woman'
def topic(p):
    for k,t in [('mudroom','Mudrooms'),('pantry|kitchen','Pantry & kitchen'),('garage','Garage'),('laundry|washer','Laundry'),('office','Home office'),('wall-bed','Wall beds'),('hobby|craft','Hobby rooms')]:
        if re.search(k,p): return t
    return 'Closets & cabinetry'
def bcard(p,big=False): d=C[p]; return f'<a class="post {"big" if big else ""} rv" href="{p}" data-t="{e(topic(p))}"><span class="op">{img(cover(p),"(max-width:700px) 100vw, "+("60vw" if big else "33vw"),d["h1"])}</span><span class="pt"><small>{topic(p)} · {d["time-to-read"] or ""}</small><h2>{e(d["h1"])}</h2>'+(f'<span class="ex">{e(short(d["desc"]))}</span>' if big else '')+'</span></a>'
def short(s,n=190): s=plain(s); return s if len(s)<=n else s[:n].rsplit(' ',1)[0].rstrip(',;:')+'…'
def post(p):
    d=C[p]; bl=norm(d['blocks']); cv=cover(p); fl=[];seen=False
    for b in bl:
        if b['t']=='img' and has(b['id']) and key(b['id'])==key(cv) and not seen: seen=True; continue
        fl.append(b)
    toc=[];n=0
    for b in fl:
        if b['t']=='h2': n+=1; b['id_']=f's{n}'; toc.append((b['id_'],plain(b['x'])))
    body='';buf=[]
    for b in fl:
        if b.get('id_'): body+=rend(buf); buf=[]; body+=f'<h2 id="{b["id_"]}">{b["x"]}</h2>'
        else: buf.append(b)
    body+=rend(buf); cr,ld=crumbs([('/','Home'),('/blog','Blog'),(p,topic(p))])
    rel=[r for r in dict.fromkeys(d['related']) if r in C and r!=p]; rel=(rel+[q for q in POSTS if topic(q)==topic(p) and q!=p and q not in rel]+[q for q in POSTS if q!=p])[:3]; rel=list(dict.fromkeys(rel))
    m=f'<article class="art"><header class="a-h"><div class="w">{cr}<h1>{e(d["h1"])}</h1><p class="by">By {e(d["author"] or d["user-name"])} · <time datetime="{d["pub"]}">{nice(d["pub"])}</time> · {d["time-to-read"]}</p></div></header><div class="w a-c"><figure class="cub">{img(cv,"(max-width:1320px) 100vw, 1320px",None,True)}</figure></div><div class="w a-b">'+(f'<aside class="toc"><p>In this article</p><ol>'+''.join(f'<li><a href="#{i}">{e(t)}</a></li>' for i,t in toc)+'</ol></aside>' if len(toc)>2 else '<aside></aside>')+f'<div class="prose">{body}</div><aside class="a-cta"><p>Planning a project like this?</p>{btn("Book a free consultation",CAL,"sm")}<a href="tel:+16082055000">608-205-5000</a></aside></div></article><section class="sec blush"><div class="w"><h2>Keep reading</h2><div class="posts three">{"".join(bcard(r) for r in rel)}</div></div></section>'
    page(p,m+form(p,pic='reachin'),cv,[*d['ld'],ld],cls='blogp',pre=pre(cv))
for p in POSTS: post(p)
def blog():
    p='/blog'; d=C[p]; cr,ld=crumbs([('/','Home'),(p,'Blog')]); tp=sorted({topic(x) for x in POSTS})
    m=f'<section class="ghead"><div class="w">{cr}<h1>All Posts</h1><div class="filt" role="group" aria-label="Filter posts"><button type="button" data-k="all" aria-pressed="true">Everything</button>'+''.join(f'<button type="button" data-k="{e(t)}" aria-pressed="false">{e(t)}</button>' for t in tp)+f'</div></div></section><section class="sec tight"><div class="w posts">{bcard(POSTS[0],True)}{"".join(bcard(x) for x in POSTS[1:])}</div></section>'
    page(p,m+form(p,pic='woman'),'woman',[*d['ld'],ld],cls='blog')
blog()
# ---------- contact, thanks, legal
def contact():
    p='/contact-us'; d=C[p]; cr,ld=crumbs([('/','Home'),(p,'Contact')])
    m=f'''<section class="contact"><div class="w ct"><div class="ct-l">{cr}<h1>Contact Us</h1><p class="big-tel"><a href="tel:+16082055000">608-205-5000</a></p><dl class="spec"><div><dt>Email</dt><dd><a href="mailto:info@catalinaclosets.com">info@catalinaclosets.com</a></dd></div><div><dt>Address</dt><dd><a href="https://www.google.com/maps/search/?api=1&query=Catalina+Closets+3240+Progress+Rd+Madison+WI+53716" target="_blank" rel="noopener">3240 Progress Road<br>Madison, WI 53716</a></dd></div><div><dt>Hours</dt><dd>Monday – Friday: 9:00 AM – 3:00 PM<br>Saturday &amp; Sunday: By appointment</dd></div></dl><p>Or use our online calendar to book an in-home consultation:</p>{btn("Book Free In-Home Consultation",CAL)}</div><div class="ct-r">{form(p,sec=False)}</div></div></section><section class="ct-pic">{img("hero","100vw")}</section>'''
    page(p,m,'hero',[*d['ld'],ld,{**ORG,"@type":"LocalBusiness"}],cls='cont')
contact()
def thanks():
    p='/thank-you'; d=C[p]
    page(p,f'<section class="thanks"><div class="w"><div><h1>Thank You! You will receive a call or email from us shortly.</h1><p class="big">We look forward to helping you with your home storage needs.</p><div class="acts">{btn("Browse finished projects","/gallery")}{more("Try finishes on a closet","/colors")}</div></div><figure class="cub">{img("drawer","(max-width:900px) 100vw, 50vw",None,True)}</figure></div></section>','drawer',d['ld'],cls='ty')
thanks()
def legal(p):
    d=C[p]; bl=[b for s in d['secs'] for b in norm(s) if b['t'] not in('img','form')]; h=next((b['x'] for b in bl if b['t']=='h1'),d['title'].split('|')[0]); cr,ld=crumbs([('/','Home'),(p,plain(h))]); bl=[b for b in bl if b['t']!='h1']
    page(p,f'<section class="ghead"><div class="w">{cr}<h1>{h}</h1></div></section><section class="sec tight"><div class="w"><div class="prose">{rend(bl)}</div></div></section>',None,[*d['ld'],ld],cls='legal')
legal('/privacy-policy'); legal('/terms-and-conditions')
# ---------- home
def home():
    d=C['/']; bl=[b for s in d['secs'] for b in s]; T=lambda s:next(b['x'] for b in bl if b.get('x') and s in plain(b['x']))
    rooms=[('/custom-closet-systems','Closets','Walk-in, reach-in, and custom-built storage solutions','heroport'),('/mudroom-bench','Mudrooms &amp; Locker Systems','Functional entryway solutions','mudroom'),('/pantry-shelving','Pantries &amp; Kitchens','Maximized storage for a well-organized cooking space','pantry'),('/garage-shelving','Garages','Heavy-duty storage, workbenches, and tool organization','garage'),('/laundry-cabinets','Laundry Rooms &amp; Hobby Spaces','Keep your essentials within reach','laundry'),('/home-library-shelving','Libraries &amp; Offices','Custom shelving and workspaces','library'),('/murphy-bed-in-closet','Murphy Beds &amp; Built-ins','Stylish, space-saving solutions','murphy'),('/wine-cellar','Wine Rooms &amp; Cellars','Elegant storage for your collection','wine')]
    why=[feat(b['x']) for b in bl if b['t']=='p' and re.match(r'(Locally Owned|Custom Quality|Lifetime Warranty|Exceptional Service)',plain(b['x']))]
    q=[];
    for k,b in enumerate(bl):
        if b['t']=='p' and re.match(r'^[-—]\s*\w+ \w\.$',plain(b['x'])): q.append((re.sub(r'</?em>','',bl[k-1]['x']),re.sub(r'^[-—]\s*','',plain(b['x']))))
    vid=T('We’re not just another'); cut=vid.index('We ARE the factory'); vid1=vid[:cut].strip()
    st=[s for s in STEPS if s['n']]; tn=sorted(TOWNS,key=lambda x:km(TOWNS[x],TOWNS['madison']))
    m=f'''<section class="hero" data-hero><div class="stage"><picture class="h-img"><source media="(max-width:900px)" srcset="{", ".join(f"{url('heroport',x)} {x}w" for x in rec('heroport')['ws'])}" sizes="100vw">{img("hero","100vw",None,True)}</picture>
<div class="door dr" aria-hidden="true"><i></i></div><div class="door dl2" aria-hidden="true"><i></i></div>
<div class="door dl"><i aria-hidden="true"></i><div class="dl-in"><h1>Customizing Your Life with Tailored Storage Solutions</h1><p>Ready to transform your space? Contact us today for a <strong>free, no-obligation consultation</strong>.</p><div class="acts">{btn("Book Your Free In-Home Consultation",CAL,"inv")}{more("See our work","/gallery")}</div></div></div></div></section>
<section class="sec intro"><div class="w split tall"><div class="split-p rv"><figure class="cub">{img("woman","(max-width:900px) 100vw, 42vw")}</figure></div><div class="copy rv"><p class="tag">Designed for Your Life, Built for Your Space</p><h2>Elevate Your Space with Custom Organization</h2><p>{T("Does your home or office feel cluttered?")}</p><p>{T("From sleek walk-in closets")}</p>{btn("FREE Consult","/contact-us")}</div></div></section>
<section class="sec rooms"><div class="w"><div class="hd rv"><h2>Your Space, Your Way</h2><p>We design and build for every part of your home or office.</p></div><div class="cabinet">'''+''.join(f'<a class="bay b{n}" href="{h}"><span class="op">{img(i,"(max-width:800px) 100vw, 42vw")}</span><span class="front"><h3>{t}</h3><small>{s}</small></span></a>' for n,(h,t,s,i) in enumerate(rooms))+f'''</div><p class="endlink">{more("All rooms we build for","/custom-storage-cabinets")}</p></div></section>
<section class="factory"><div class="w"><div class="fx"><div class="rv"><h2>Experience the Catalina Closets Difference</h2><p>{vid1}</p><p class="shout">We <em>are</em> the factory.</p>{btn("Contact Us Today!","/contact-us","inv")}</div><div class="fx-p"><figure class="cub rv">{img("082d80_28f81ea","(max-width:900px) 100vw, 34vw")}<figcaption>Fitting crown moulding on a set of mudroom lockers</figcaption></figure><figure class="cub rv">{img("082d80_caf0d99","(max-width:900px) 100vw, 24vw")}<figcaption>A pull-out pantry in the workshop, before delivery</figcaption></figure></div></div>
<div class="why"><div class="rv"><h2>Why Choose Catalina Closets?</h2><p>{T("We believe in quality, craftsmanship")}</p>{more("Learn more about us","/about-us")}</div>{dl(why)}</div></div></section>
<section class="sec st-sec"><div class="w hd rv"><h2>Try it in your finish</h2><p>These are the real boards we build with. Choose one and we’ll dress the closet in it.</p></div>{studio()}</section>
<section class="sec how"><div class="w"><div class="hd rv"><h2>How We Do It</h2><p>From our first conversation to the final installation, our process is designed to be efficient, enjoyable, and tailored to your needs.</p></div><div class="how-g" data-process="auto"><div class="story-s" data-step="7">{closet("hw",fin("Lincoln Walnut")["f"],"A closet being drawn, measured, built and filled")}</div><ol>'''+''.join(f'<li><button type="button" data-go="{s["n"]}">{e(s["t"].split(" – ")[0])}'+(f'<small>{e(s["t"].split(" – ")[1])}</small>' if ' – ' in s['t'] else '')+'</button></li>' for s in st)+f'''</ol></div><p class="endlink">{more("See each step in detail","/closet-design-process")}</p></div></section>
<section class="sec blush work"><div class="w hd rv"><h2>Our Work Speaks for Itself</h2><p>Finished projects in real Wisconsin homes.</p></div><div class="rail" tabindex="0" aria-label="Project photos" data-lightbox>'''+''.join(f'<button type="button" class="gi" data-full="{url(i)}">{img(i,"(max-width:700px) 80vw, 520px")}</button>' for i in WORK if has(i))+f'''</div><div class="w rail-n"><div><button type="button" class="rb" data-d="-1" aria-label="Previous photos">{ARROW}</button><button type="button" class="rb" data-d="1" aria-label="Next photos">{ARROW}</button></div>{more("Browse the full gallery","/gallery")}</div></section>
<section class="sec say"><div class="w"><div class="hd rv"><h2>Our Customers Say It Best!</h2><p>Don't take our word for it...</p></div><div class="quotes">'''+''.join(f'<figure class="rv"><blockquote>{t}</blockquote><figcaption>{a}</figcaption></figure>' for t,a in q)+f'''</div><div class="acts">{btn("Read More Reviews",GOOGLE)}<a class="more" href="{GOOGLE}" target="_blank" rel="noopener">Leave us a Review{ARROW}</a></div></div></section>
<section class="sec lake serve"><div class="w split-map"><div class="rv"><h2>Areas We Serve</h2><p>Our workshop is on Madison’s east side, and we install throughout southern Wisconsin.</p><ul class="towns">'''+''.join(f'<li><a href="/service-areas/{x}">{town("/"+x)}</a></li>' for x in tn)+f'''</ul></div>{townmap()}</div></section>'''
    r=rec('hero'); rp=rec('heroport')
    pr=f'<link rel="preload" as="image" media="(min-width:901px)" imagesrcset="{", ".join(f"{url("hero",x)} {x}w" for x in r["ws"])}" imagesizes="100vw" fetchpriority="high"><link rel="preload" as="image" media="(max-width:900px)" imagesrcset="{", ".join(f"{url("heroport",x)} {x}w" for x in rp["ws"])}" imagesizes="100vw" fetchpriority="high">'
    ws={"@context":"https://schema.org/","@type":"WebSite","name":"Catalina Closets","url":BASE,"description":next((x.get('description') for x in d['ld'] if isinstance(x,dict) and x.get('description')),'')}
    page('/',m+form('/'),None,[ORG,ws],cls='home',pre=pr)
home()
# ---------- 404, feeds, sitemap, netlify
page('/404',f'<section class="thanks"><div class="w"><div><h1>This drawer is empty</h1><p class="big">The page you’re after has moved or never existed. These will get you back on track.</p><div class="acts">{btn("Go to the home page","/")}{more("See the gallery","/gallery")}</div></div><figure class="cub">{img("drawer","50vw",None,True)}</figure></div></section>',title='Page not found | Catalina Closets',cls='ty'); PAGES.remove('/404')
s=open(f'{SITE}/404.html').read().replace(f'<link rel="canonical" href="{BASE}/404">','<meta name="robots" content="noindex">'); open(f'{SITE}/404.html','w').write(s)
lm={p:(C[p].get('mod') or '')[:10] for p in PAGES}; today=datetime.now().strftime('%Y-%m-%d')
open(f'{SITE}/sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+'\n'.join(f'<url><loc>{BASE}{p if p!="/" else ""}</loc><lastmod>{lm[p] or today}</lastmod></url>' for p in ['/']+sorted(x for x in PAGES if x!='/'))+'\n</urlset>\n')
open(f'{SITE}/robots.txt','w').write(f'User-agent: *\nContent-Signal: search=yes, ai-input=yes\nAllow: /\n\nUser-agent: PetalBot\nDisallow: /\n\nUser-agent: dotbot\nCrawl-delay: 10\nUser-agent: AhrefsBot\nCrawl-delay: 10\n\nSitemap: {BASE}/sitemap.xml\n')
from email.utils import format_datetime
open(f'{SITE}/blog-feed.xml','w').write(f'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Catalina Closets</title><link>{BASE}/blog</link><description>Custom closet and storage ideas from Catalina Closets, Madison WI</description><language>en</language><atom:link href="{BASE}/blog-feed.xml" rel="self" type="application/rss+xml"/>'+''.join(f'<item><title>{e(C[p]["h1"])}</title><link>{BASE}{p}</link><guid isPermaLink="true">{BASE}{p}</guid><pubDate>{format_datetime(dt(C[p]["pub"]))}</pubDate><description>{e(plain(C[p]["desc"]))}</description></item>' for p in POSTS)+'</channel></rss>\n')
print(len(PAGES),'pages; missing from build:',[p for p in C if p not in PAGES])
