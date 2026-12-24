n=$1; [ -f ${n}_t.png ] || timeout 1200 python3 bake.py $n.npz $n.png - ${n}_t > $n.log2 2>&1; python3 sheet.py render $n ${n}_sh.png >> $n.log2 2>&1; echo sheet $n $(date +%T)
