# bd.sh out a b : whole-body poses
i=0; for n in $2 $3; do timeout 58 node pv.js b$i.png 1900x760 1 "ids=$n&n=6&dx=.95&d=5.6&fov=22&cy=.95&tall=1.65&p=stand:still:.3,wave:glad:.1,sit:still:-.6,cheer:yell:.2,run:glad:-1.2,drink:still:-.4" >/dev/null 2>&1 & i=$((i+1)); done; wait
python3 -c "
from PIL import Image
o=Image.new('RGB',(1900,1520))
for i in (0,1):o.paste(Image.open(f'b{i}.png').convert('RGB'),(0,760*i))
o.save('$1')"
