# mk1.sh name [rig args] : model -> rig + sheet
n=$1; shift; cp --update=none ${n}0.png $n.png; [ -f $n.npz ] || timeout 1200 ../bv/bin/python ex.py -- $n.glb $n.npz -90 > $n.log 2>&1
(OPENBLAS_NUM_THREADS=1 timeout 1200 python3 bake.py $n.npz $n.png - ${n}_t >> $n.log 2>&1) & (timeout 1200 ../bv/bin/python rig.py -- $n "$@" > $n.rig 2>&1) & wait
python3 sheet.py render $n ${n}_sh.png >> $n.log 2>&1; grep -h "fit\|Error" $n.log; grep -v "^{" $n.rig | grep -v INFO | tail -5; grep "^{" $n.rig | cut -c1-700
