#!/bin/zsh
# Puts a chosen variant on the site: its loop, encoded for the 2:1 card (1200×600 H.264, muted, faststart), goes to
# site/public/media/<project>.mp4, and its poster becomes the project's still, site/assets/img/<project>.jpg.
# Usage: tools/shots/publish.sh <project> <variant>     (run from the repo root)
set -e
p=$1; v=$2; src=tools/shots/out/$p/$v
[[ -f $src.mp4 && -f $src.jpg ]] || { echo "missing $src.mp4/.jpg"; exit 1; }
mkdir -p site/public/media
ffmpeg -v error -y -i $src.mp4 -an -vf "scale=1200:600:flags=lanczos" -c:v libx264 -profile:v high -pix_fmt yuv420p \
  -crf 24 -preset veryslow -movflags +faststart site/public/media/$p.mp4
python3 -c "from PIL import Image; Image.open('$src.jpg').convert('RGB').save('site/assets/img/$p.jpg', quality=88, optimize=True, progressive=True)"
echo "$p ← $v: $(du -h site/public/media/$p.mp4 | cut -f1) video, $(du -h site/assets/img/$p.jpg | cut -f1) still"
