#!/bin/bash
# Slim a PDF's embedded fonts, and keep the result only if nothing a reader
# can see or copy has changed.
#
#   tools/slim-pdf.sh files/my-fatawa/some-fatwa.pdf [more.pdf ...]
#
# Not part of the website. Run it when `node tools/check.mjs` warns that a
# PDF "embeds a font program of N MB". For each file it runs
# tools/slim-pdf.py, then replaces the file ONLY if all of these hold:
#
#   - the same number of pages;
#   - byte-identical text from pdftotext, so copy and search are unchanged;
#   - on every page, under two independent renderers (Poppler and
#     Ghostscript) at 150 dpi, the ink — the dark pixels — within 0.5% of
#     the original. A lost word or glyph removes ink; a change in edge
#     smoothing, which re-subsetting does cause, barely moves it. A plain
#     pixel difference was tried first and could not tell the two apart.
#     Checked by putting the fault back: a version that lost words changed
#     ink by 1.67% and was refused; the fixed one changed it by 0.07%.
#   - at least 15% smaller.
#
# Otherwise the original is left exactly as it was, and the reason is said.
#
# Needs: python3 with pikepdf and fonttools (pip install pikepdf fonttools),
# poppler-utils (pdfinfo, pdftotext, pdftoppm), ghostscript, imagemagick.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
PY=${PYTHON:-python3}
for tool in pdfinfo pdftotext pdftoppm gs convert; do
  command -v $tool >/dev/null || { echo "missing $tool — see the Needs line at the top of this file"; exit 2; }
done
"$PY" -c 'import pikepdf, fontTools' 2>/dev/null || { echo "missing pikepdf or fonttools: $PY -m pip install pikepdf fonttools"; exit 2; }

# -precision and round: without them ImageMagick prints a large count as
# 1.2e+06, which bc cannot read — and a comparison bc cannot read passed
# silently, so on the darkest pages (the slides) this check saw nothing.
ink() { convert "$1" -colorspace gray -threshold 60% -negate -precision 16 -format '%[fx:round(mean*w*h)]' info:; }
worst_ink() {
  local w=0 a b io in d r
  for a in "$1"/o-*.png; do b=${a/\/o-/\/n-}; [ -f "$b" ] || { echo 100; return; }
    io=$(ink "$a"); in=$(ink "$b")
    [[ "$io" =~ ^[0-9]+$ && "$in" =~ ^[0-9]+$ ]] || { echo 100; return; }   # unreadable is a failure, never a pass
    d=$(echo "$io-$in" | bc -l); d=${d#-}
    r=$(echo "100*$d/($io+1)" | bc -l); (( $(echo "$r > $w" | bc -l) )) && w=$r
  done; echo "$w"; }

status=0
for f in "$@"; do
  work=$(mktemp -d); n=$work/slim.pdf
  note=$("$PY" -I "$HERE/slim-pdf.py" "$f" "$n" 2>/dev/null | tail -1)
  if [ ! -s "$n" ]; then echo "✗ $f — could not be processed; left as it was"; rm -rf "$work"; status=1; continue; fi
  o=$(stat -c%s "$f"); s=$(stat -c%s "$n")
  po=$(pdfinfo "$f" | awk '/^Pages/{print $2}'); pn=$(pdfinfo "$n" | awk '/^Pages/{print $2}')
  why=
  [ "$po" = "$pn" ] || why="$why pages $po→$pn;"
  cmp -s <(pdftotext -raw "$f" -) <(pdftotext -raw "$n" -) || why="$why the text changed;"
  mkdir -p "$work/p" "$work/g"
  pdftoppm -r 150 -png "$f" "$work/p/o"; pdftoppm -r 150 -png "$n" "$work/p/n"
  gs -q -dNOPAUSE -dBATCH -dSAFER -sDEVICE=png16m -r150 -sOutputFile="$work/g/o-%03d.png" "$f"
  gs -q -dNOPAUSE -dBATCH -dSAFER -sDEVICE=png16m -r150 -sOutputFile="$work/g/n-%03d.png" "$n"
  pw=$(worst_ink "$work/p"); gw=$(worst_ink "$work/g")
  (( $(echo "$pw <= 0.5 && $gw <= 0.5" | bc -l) )) || why="$why ink changed $(printf %.2f "$pw")%/$(printf %.2f "$gw")%;"
  saved=$(echo "100-100*$s/$o" | bc -l)
  (( $(echo "$saved >= 15" | bc -l) )) || why="$why saves only $(printf %.0f "$saved")%;"
  if [ -z "$why" ]; then
    cp "$n" "$f"
    printf '✓ %s — %.1f MB → %.1f MB (%s pages, text identical, ink within %.2f%%) [%s]\n' "$f" $(echo "$o/1048576" | bc -l) $(echo "$s/1048576" | bc -l) "$po" "$pw" "$note"
  else
    echo "· $f — left as it was:$why"
  fi
  rm -rf "$work"
done
exit $status
