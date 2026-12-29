#!/bin/bash
# r60.sh k n : 540 frames at 60 fps = 9.0 s, portrait then landscape; resumable
cd /tmp/m26;export SPP=4 CORE_THREADS=1
for o in "p 720 1280" "l 1280 720";do read k W H <<<"$o";mkdir -p n6/$k;j=0
for sn in "rocket 102 7.8 28.3 a" "pot 84 11.5 23 a" "chak 78 10.8 21.6 a" "spark 66 7 17.6 b" "cake 90 5.4 23 b" "name 120 5.2 12 b";do read s N A B b <<<"$sn"
for((f=0;f<N;f++));do u=n6/$k/$(printf %03d $j).png;j=$((j+1));[ $((j%$2)) -eq $1 ]||continue;[ -s $u ]&&continue
t=$(awk -v s=$s -v f=$f -v N=$N -v A=$A -v B=$B 'BEGIN{x=f/(N-1);if(s=="name")x=1-(1-x)^2.2;print A+(B-A)*x}')
./shots_$b $s $t $W $H 1 | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s ${W}x$H -i - -compression_level 1 n6/t$1.png && mv n6/t$1.png $u
done;done;done;touch n6/done$1
