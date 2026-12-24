# two.sh a b out : both heads and shoulders, whole hat in frame
timeout 58 node pv.js w0.png 1900x760 1 "ids=$1&n=4&dx=.46&d=2.35&fov=15&cy=1.40&tall=1.65&p=stand:still:.45,stand:still:-.1,stand:still:-.7,stand:still:-1.4" >/dev/null 2>&1 &
timeout 58 node pv.js w1.png 1900x760 1 "ids=$2&n=4&dx=.46&d=2.35&fov=15&cy=1.40&tall=1.65&p=stand:still:.45,stand:still:-.1,stand:still:-.7,stand:still:-1.4" >/dev/null 2>&1 &
wait; python3 -c "
from PIL import Image
o=Image.new('RGB',(1900,1520))
for i in (0,1):o.paste(Image.open(f'w{i}.png').convert('RGB'),(0,760*i))
o.save('$3')"
