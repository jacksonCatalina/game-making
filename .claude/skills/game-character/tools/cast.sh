# cast.sh out name[:cy[:d]] ... : heads, front + side, 3 across
o=$1; shift; printf '%s\n' "$@" | xargs -P 3 -I{} sh -c 'IFS=: read n c d <<X
{}
X
timeout 50 node pv.js c_$n.png 630x500 1 "ids=$n&n=2&dx=.5&d=${d:-3.4}&fov=17&cy=${c:-1.42}&tall=1.75&p=stand:still:.35,stand:still:-1.2" >/dev/null 2>&1'
python3 - $o "$@" <<'P'
import sys
from PIL import Image
L=[a.split(':')[0] for a in sys.argv[2:]];o=Image.new('RGB',(1890,500*((len(L)+2)//3)))
for i,n in enumerate(L):o.paste(Image.open(f'c_{n}.png').convert('RGB'),(630*(i%3),500*(i//3)))
o.save(sys.argv[1],quality=90)
P
