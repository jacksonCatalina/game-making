# fa.sh name : faces + pack again with the saved mood pictures
n=$1; x=""; for m in yell sick; do case "$n-$m" in sam-*|grandpa-yell|jackson-yell|nikki-yell|kieran-yell) [ -f ${n}_$m.png ] && x="$x $m=${n}_$m.png";; esac; done
FACES=1 timeout 100 python3 fin.py $n - $x > $n.fin 2>&1; grep -h "neck\|Error" $n.fin | grep -v "skin ref\|neck r" | sed "s/^/$n: /"
