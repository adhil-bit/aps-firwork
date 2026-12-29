k=$1; M=/home/claude/aps-firwork/site/media/intro; cd /tmp/m26/n6
F="0:102 102:84 186:78 264:66 330:90 420:120"; v=""
for x in $F; do s=${x%:*}; n=${x#*:}; e=$((s+n)); [ $s -gt 0 ] && v="$v,eq=brightness=0:enable=0"; [ $s -gt 0 ] && v="$v,lutyuv=y='16+(val-16)*0.35':enable='between(n,$s,$((s+1)))',lutyuv=y='16+(val-16)*0.7':enable='between(n,$((s+2)),$((s+3)))'"; [ $e -lt 540 ] && v="$v,lutyuv=y='16+(val-16)*0.7':enable='between(n,$((e-4)),$((e-3)))',lutyuv=y='16+(val-16)*0.35':enable='between(n,$((e-2)),$((e-1)))'"; done
v=$(echo "$v" | sed 's/,eq=brightness=0:enable=0//g')
C="-color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart -an"
[ $k = p ] && { A=720:1280;B=432:768; } || { A=1280:720;B=768:432; }
KF="0,1.7,3.1,4.4,5.5,7.0"
ffmpeg -v error -y -framerate 60 -i $k/%03d.png -vf "scale=$A:out_color_matrix=bt709:out_range=tv,format=yuv420p$v" -c:v libx264 -profile:v high -level 4.0 -preset veryslow -tune film -crf ${2:-29} -g 240 -force_key_frames $KF $C $M/popperzin-intro-$k.mp4
ffmpeg -v error -y -framerate 60 -i $k/%03d.png -vf "scale=$A:out_color_matrix=bt709:out_range=tv,format=yuv420p$v,fps=30,scale=$B:flags=lanczos" -c:v libx264 -profile:v main -level 3.1 -preset veryslow -tune film -crf ${3:-29} -g 120 -force_key_frames $KF $C $M/popperzin-intro-$k-lite.mp4
ffmpeg -v error -y -i $k/000.png -vf scale=$A -quality 66 $M/first-$k.webp; ffmpeg -v error -y -i $k/539.png -vf scale=$A -quality 70 $M/end-$k.webp
ls -la $M/*-$k* ; ffprobe -v error -show_entries stream=nb_frames,duration,r_frame_rate -of csv $M/popperzin-intro-$k.mp4
