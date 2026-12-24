python3 pack.py $1 $1 $1_c.png $(for m in blink talk yell glad sad sick; do echo $m=$1_c_$m.png; done) 2>&1 | grep "Error\|^tris"
