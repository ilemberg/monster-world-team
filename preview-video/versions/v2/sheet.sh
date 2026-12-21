#!/bin/bash
# usage: sheet.sh name t1,t2,t3,t4  -> stills/sheet_name.jpg (2x2)
set -e
cd /home/user/preview-video
node render.cjs stills "$2" | grep -v "GL Driver" | grep -v PCFSoft || true
files=""
IFS=',' read -ra TS <<< "$2"
for t in "${TS[@]}"; do files="$files -i stills/t_$(printf '%06.2f' $t).jpg"; done
ffmpeg -y -loglevel error $files -filter_complex "[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack,scale=1600:900" -q:v 3 stills/sheet_$1.jpg
