from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
F=TTFont('fonts/node_modules/@fontsource/tenor-sans/files/tenor-sans-latin-400-normal.woff2')
gs=F.getGlyphSet();cm=F.getBestCmap();CAP=F['OS/2'].sCapHeight or 700
print('cap',CAP,'upm',F['head'].unitsPerEm)
H=100.0;s=H/CAP
OX='#5E0F22';LK='#0F7C82';WH='#fff'
kern={('A','T'):-9,('T','A'):-9,('L','I'):0,('A','L'):0,('L','O'):-6,('C','L'):0,('N','A'):-1}
def drawerE(x,y,w=60,col=LK,hole=None):
    g=12;h=(H-2*g)/3;o='';cut=''
    for i in range(3):
        yy=y+i*(h+g)
        # drawer front with a pull cut out (evenodd)
        px=x+w/2-7;py=yy+h*0.28
        o+=f'<path class="dr d{i+1}" fill="{col}" fill-rule="evenodd" d="M{x:.2f} {yy:.2f}h{w}v{h:.2f}h-{w}zM{px:.2f} {py:.2f}v3.4h14v-3.4z"/>'
    return o
def word(t,x,y,track,ink,dcol,drawer_at=None):
    out='';d=''
    prev=None
    for i,c in enumerate(t):
        if c==' ': x+=track*2.6+20;prev=None;continue
        if prev: x+=kern.get((prev,c),0)
        if i==drawer_at:
            out+=drawerE(x+5,y,col=dcol);x+=68+track;prev='E';continue
        g=gs[cm[ord(c)]];p=SVGPathPen(gs,ntos=lambda v:f'{v:.2f}'.rstrip('0').rstrip('.'))
        g.draw(TransformPen(p,(s,0,0,-s,x,y+H)));d+=p.getCommands();x+=g.width*s+track;prev=c
    return f'<path class="ltr" fill="{ink}" d="{d}"/>'+out,x-track
def svg(w,h,body,extra=''): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h:.0f}" role="img" aria-label="Catalina Closets"{extra}>{body}</svg>'
def horiz(ink,d):
    b,x=word('CATALINA CLOSETS',2,8,15,ink,d,drawer_at=13); return svg(x+6,116,b)
def stacked(ink,d,fr):
    a,xa=word('CATALINA',0,0,17,ink,d); b,xb=word('CLOSETS',0,0,17,ink,d,drawer_at=4)
    W=xa+120;pad=60
    # widen second line tracking to match width of first
    n=6;tr=17+(xa-xb)/n; b,xb=word('CLOSETS',0,0,tr,ink,d,drawer_at=4)
    body=f'<g transform="translate({pad} 58)">{a}</g><g transform="translate({pad} 192)">{b}</g>'
    # tagline as small tracked caps
    ss=.27;t,xt=word('CUSTOM MADE',0,0,46,d,d); tw=xt*ss
    cx=W/2;gap=34;Y=366
    fr_=f'<path fill="none" stroke="{fr}" stroke-width="3" d="M{cx-tw/2-gap:.1f} {Y}H1.5V1.5H{W-1.5:.1f}V{Y}H{cx+tw/2+gap:.1f}"/>'
    return svg(W,384,fr_+body+f'<g transform="translate({cx-tw/2:.1f} {Y-13.5}) scale({ss})">{t}</g>')
def emblem(bg,ln,dr):
    # closet elevation: a tall door and three drawers inside a frame
    b=(f'<rect width="100" height="100" fill="{bg}"/>' if bg else '')
    b+=f'<path fill="{ln}" fill-rule="evenodd" d="M18 14h64v72H18zM22 18v64h56V18z"/>'
    b+=f'<path class="door" fill="{ln}" fill-rule="evenodd" d="M26 22h22v56H26zM42.5 45v11h2V45z"/>'
    for i in range(3):
        y=22+i*(16.9+2.65)
        b+=f'<path class="dr" fill="{dr}" fill-rule="evenodd" d="M52 {y:.2f}h22v16.9H52zM59.5 {y+5:.2f}v2h7v-2z"/>'
    return svg(100,100,b)
import os
os.makedirs('brand/out',exist_ok=True)
O={'logo.svg':horiz(OX,LK),'logo-light.svg':horiz('#FBF6F5','#8FCBCB'),'logo-stacked.svg':stacked(OX,LK,LK),'logo-stacked-light.svg':stacked('#FBF6F5','#8FCBCB','#8FCBCB'),
'emblem.svg':emblem(OX,'#FBF6F5','#8FCBCB'),'emblem-light.svg':emblem('#FBF6F5',OX,LK)}
for k,v in O.items(): open('brand/out/'+k,'w').write(v)
