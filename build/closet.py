"""The Catalina elevation: one closet drawn front-on as SVG.
Used for the finish studio (panels take real finish images) and the process animation (draws itself, then fills)."""
def R(x,y,w,h,c='',ex=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}"'+(f' class="{c}"' if c else '')+f'{ex}/>'
IV,OA,CA,OX,LK,LI='#f3ece3','#dccdb9','#b98f66','#6b1428','#2b7f86','#e9e1d8'
def garment(x,y,w,h,c,kind='coat'):
    """hung sideways, as you see it in a closet: hanger, sloped shoulder, a sleeve down the front"""
    w+=4; m=x+w*.46; sl=h*(.60 if kind=='coat' else .72)
    f=lambda *v:' '.join(f'{n:.1f}' for n in v)
    hook=f'<path d="M{f(m,y+7)}v-11q0 -6 5 -5" fill="none" stroke="#8b6f45" stroke-width="2.2" stroke-linecap="round"/>'
    body=f'M{f(m-w*.16,y+7)}Q{f(m,y+3,m+w*.18,y+7)}C{f(m+w*.36,y+13,x+w-1,y+24,x+w-1,y+44)}L{f(x+w+1.5,y+h-3)}Q{f(x+w*.5,y+h+4,x-1.5,y+h-1)}L{f(x+1,y+44)}C{f(x+1,y+24,m-w*.34,y+13,m-w*.16,y+7)}z'
    slv=f'M{f(m-w*.02,y+13)}C{f(m+w*.30,y+20,m+w*.32,y+44,m+w*.31,y+sl)}q{f(-w*.24,4,-w*.5,0)}C{f(m-w*.22,y+48,m-w*.24,y+22,m-w*.02,y+13)}z'
    return (f'<g class="gm">{hook}<path d="{body}" fill="{c}"/><path d="{body}" fill="#1e0a0f" opacity=".06"/><path d="{slv}" fill="{c}"/><path d="{slv}" fill="#fff" opacity=".10"/>'
      f'<path d="M{f(m+w*.31,y+sl)}C{f(m+w*.32,y+44,m+w*.30,y+20,m-w*.02,y+13)}M{f(m-w*.19,y+sl)}q{f(w*.25,4,w*.5,0)}M{f(x+w*.8,y+sl*.7)}v{h*.5:.1f}M{f(x+w*.2,y+sl+14)}v{h-sl-26:.1f}" fill="none" stroke="#1e0a0f" stroke-opacity=".17" stroke-width="1.4"/></g>')
def stack(x,y,w,cols):
    o='';yy=y
    for c in cols:
        yy-=11; o+=f'<rect x="{x}" y="{yy}" width="{w}" height="10.5" rx="5" fill="{c}"/><path d="M{x+4} {yy+8.6}h{w-8}" stroke="#2b1218" stroke-opacity=".13" stroke-width="1.4"/>'
    return o
def shoes(x,y,c):
    a=''
    for d in (24,0): a+=f'<path transform="translate({x+d} {y})" d="M0 -30C5 -27 8 -25 12 -20C17 -12 24 -9 31 -7Q36 -5 36 0H22C15 -1 10 -7 6 -14L4 0H1.5L1 -16Q-2 -23 0 -30z" fill="{c}" stroke="#1e0a0f" stroke-opacity=".2" stroke-width="1"/>'
    return a
def bag(x,y,c): return f'<path d="M{x+15} {y-34}q0 -20 17 -20t17 20" fill="none" stroke="{c}" stroke-width="4"/><path d="M{x+4} {y-36}h56l5 36h-66z" fill="{c}"/><path d="M{x+3} {y-24}h60" stroke="#fff" stroke-opacity=".25" stroke-width="1.5"/><rect x="{x+28}" y="{y-28}" width="8" height="8" rx="1.5" fill="#c9a468"/>'
def basket(x,y,w,h,c='#c7ab85'): return f'<rect x="{x}" y="{y-h}" width="{w}" height="{h}" rx="4" fill="{c}"/><path d="M{x+4} {y-h*.72:.0f}h{w-8}M{x+4} {y-h*.48:.0f}h{w-8}M{x+4} {y-h*.24:.0f}h{w-8}" stroke="#2b1218" stroke-opacity=".12" stroke-width="2"/><rect x="{x+w/2-9}" y="{y-h+8}" width="18" height="5" rx="2.5" fill="#2b1218" opacity=".25"/>'
def box(x,y,w,h,c): return f'<rect x="{x}" y="{y-h}" width="{w}" height="{h}" rx="1.5" fill="{c}"/><rect x="{x-2}" y="{y-h}" width="{w+4}" height="10" rx="1.5" fill="{c}"/><path d="M{x-2} {y-h+10}h{w+4}" stroke="#2b1218" stroke-opacity=".14"/>'
def closet(uid,img,label):
    """returns svg markup. panels use pattern #uid-f; .pull elements take --pull colour"""
    F=f'url(#{uid}-f)'
    fr=lambda x,y,w,h:R(x,y,w,h,'fin',f' fill="{F}"')
    o=[f'<svg class="closet" viewBox="0 0 1200 800" role="img" aria-label="{label}"><defs>'
       f'<pattern id="{uid}-f" width="372" height="800" patternUnits="userSpaceOnUse"><image class="tex" href="{img}" width="372" height="800" preserveAspectRatio="xMidYMid slice"/></pattern>'
       f'<linearGradient id="{uid}-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e0a0f" stop-opacity=".34"/><stop offset=".16" stop-color="#1e0a0f" stop-opacity=".12"/><stop offset="1" stop-color="#1e0a0f" stop-opacity=".05"/></linearGradient>'
       f'<linearGradient id="{uid}-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".20"/><stop offset="1" stop-color="#1e0a0f" stop-opacity=".07"/></linearGradient>'
       f'<linearGradient id="{uid}-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9c9" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9c9" stop-opacity="0"/></linearGradient></defs>']
    # carcass + backs
    o.append('<g class="c-carc">'+fr(40,40,1120,720)+'<path class="shade" d="M40 40h1120v14H40z" fill="#fff" opacity=".18"/>')
    bays=[(56,336),(406,388),(808,336)]; opens=[]
    cub=[(b[0],62,b[1],96) for b in bays]
    A=[(56,172,336,468),(56,654,336,82)]
    B=[(406,172,388,96),(406,282,388,96)]
    C=[(808,172,336,236),(808,422,336,218),(808,654,336,82)]
    for x,y,w,h in cub+A+B+C:
        opens.append(fr(x,y,w,h)+R(x,y,w,h,'dk',f' fill="url(#{uid}-s)"')+R(x,y,w,h,'dk2',' fill="#1e0a0f" opacity=".10"'))
    o.append(''.join(opens)+'</g>')
    o.append('<g class="c-lights">'+''.join(R(x,y,w,min(h,120),'',f' fill="url(#{uid}-l)"') for x,y,w,h in cub+[A[0],B[0],C[0]])+'</g>')
    # rods
    rod=lambda x,y,w:f'<rect class="pull" x="{x}" y="{y}" width="{w}" height="6" rx="3"/>'
    o.append('<g class="c-rods">'+rod(56,192,336)+rod(808,192,336)+rod(808,440,336)+'</g>')
    # contents
    g=[]
    x=68
    for w,h,c in [(30,372,IV),(32,392,OA),(28,350,IV),(34,404,CA),(30,366,IV),(36,410,OX),(30,362,OA),(28,346,IV),(32,384,CA)]:
        g.append(garment(x,198,w,h,c)); x+=w+5
    x=820
    for w,h,c in [(24,178,IV),(26,170,'#fbf8f4'),(24,184,OA),(25,172,IV),(26,186,LK),(24,176,'#fbf8f4'),(25,180,IV),(26,170,CA),(24,178,OA),(24,172,IV),(25,182,'#fbf8f4')]:
        g.append(garment(x,198,w,h,c,'s')); x+=w+4.5
    x=822
    for w,h,c in [(24,172,CA),(26,166,OA),(25,176,'#4a3a37'),(24,168,IV),(26,178,OX),(25,170,OA),(24,174,CA),(26,166,IV),(25,176,'#4a3a37'),(24,170,OA),(24,172,IV)]:
        g.append(garment(x,446,w,h,c,'s')); x+=w+4.5
    g+= [stack(424,268,92,[IV,OA,IV,CA,OA]),stack(534,268,92,[OX,IV,OA,IV]),bag(684,268,OX)]
    g+= [stack(424,378,92,[LI,CA,IV,OA]),stack(534,378,92,[IV,LK,LI,OA,IV]),stack(684,378,92,[OA,IV,LI])]
    g+= [box(76,158,92,66,LI),box(186,158,92,66,LI),box(296,158,78,50,OA),basket(426,158,104,64),basket(548,158,104,64),basket(670,158,104,64),box(828,158,92,66,LI),box(938,158,92,66,LI),bag(1060,158,CA)]
    for i,c in enumerate([CA,OX,'#4a3a37',OA,IV]): g.append(shoes(74+i*64,736,c))
    for i,c in enumerate([IV,CA,'#4a3a37',OX,OA]): g.append(shoes(826+i*64,736,c))
    # drawers
    dr=[]
    def drawer(x,y,w,h,n):
        pw=min(96,w*.42)
        return f'<g class="dw" style="--i:{n}"><rect x="{x+3}" y="{y+5}" width="{w-6}" height="{h}" fill="#1e0a0f" opacity=".28" class="ds"/>{fr(x,y,w,h)}{R(x,y,w,h,"",f" fill=\"url(#{uid}-g)\"")}<path d="M{x} {y+.5}h{w}" stroke="#fff" stroke-opacity=".35"/><rect class="pull" x="{x+w/2-pw/2:.0f}" y="{y+h*.36:.0f}" width="{pw:.0f}" height="6" rx="3"/><rect x="{x+w/2-pw/2:.0f}" y="{y+h*.36+7:.0f}" width="{pw:.0f}" height="3" rx="1.5" fill="#1e0a0f" opacity=".18"/></g>'
    dr.append(R(406,392,388,344,'dk2',' fill="#1e0a0f" opacity=".45"'))
    dr.append(drawer(408,394,191,64,0)+drawer(601,394,191,64,1))
    yy=460
    for i,h in enumerate([84,90,98]): dr.append(drawer(408,yy,384,h,i+2)); yy+=h+2
    o.append('<g class="c-drawers">'+''.join(dr)+'</g>')
    o.append('<g class="c-stuff">'+''.join(x if x.startswith('<g') else f'<g>{x}</g>' for x in g)+'</g>')
    # line drawing layer
    L=[f'M40 40h1120v720H40z']+[f'M{x} {y}h{w}v{h}h-{w}z' for x,y,w,h in cub+A+B+C]+['M408 394h191v64H408zM601 394h191v64H601z','M408 460h384v84H408z','M408 546h384v90H408z','M408 638h384v98H408z','M56 195h336M808 195h336M808 443h336']+['M464 420h80M656 420h80M552 492h96M552 580h96M552 676h96']
    o.append('<g class="c-lines">'+''.join(f'<path pathLength="1" style="--i:{i}" d="{d}"/>' for i,d in enumerate(L))+'</g>')
    dims='<path d="M40 16h1120M40 8v16M1160 8v16M400 10v12M800 10v12M1184 40v720M1176 40h16M1176 760h16M1178 165h12M1178 647h12"/>'
    o.append(f'<g class="c-dims">{dims}'+''.join(f'<g><rect x="{x-34}" y="{y-13}" width="68" height="26"/><text x="{x}" y="{y+6}">{t}</text></g>' for x,y,t in [(220,16,'36″'),(600,16,'40″'),(980,16,'36″')])+'<g transform="rotate(90 1184 400)"><rect x="1150" y="387" width="68" height="26"/><text x="1184" y="406">96″</text></g></g>')
    o.append('</svg>'); return ''.join(o)
if __name__=='__main__':
    import sys
    open(sys.argv[1],'w').write('<style>body{margin:0;background:#f3eae7;padding:40px}svg{width:1100px}.pull{fill:#b08a4e}.c-lines,.c-dims{display:none}</style>'+closet('t',sys.argv[2],'x'))
