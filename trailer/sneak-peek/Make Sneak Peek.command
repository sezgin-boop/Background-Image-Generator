#!/bin/bash
# Hueloop sneak peek: renders the background footage on this Mac with Hueloop's own engine, then
# opens After Effects and builds the project. Double-click it (the first time: right-click › Open).
#
# Creates ~/Desktop/Hueloop Sneak Peek/ with the footage, the music, and Hueloop Sneak Peek.aep.

set -e
cd "$(dirname "$0")"
OUT="$HOME/Desktop/Hueloop Sneak Peek"

pause() { read -r -p "Press Return to close this window." _; }
trap 'echo; echo "Something went wrong (see above)."; pause' ERR

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is needed to render the footage. Install the LTS version from https://nodejs.org,"
  echo "then double-click this file again."
  open "https://nodejs.org"
  pause
  exit 1
fi

echo "1/4 · Getting the renderer ready (the first time takes a minute)…"
npm install --no-audit --no-fund --loglevel=error
npx playwright install chromium

echo "2/4 · Installing the fonts (Outfit, Inter, JetBrains Mono)…"
mkdir -p "$HOME/Library/Fonts"
cp -f fonts/*.ttf "$HOME/Library/Fonts/"

echo "3/4 · Rendering the backgrounds with Hueloop's engine…"
node render-plates.mjs --out "$OUT"
cp -f "Build Hueloop Sneak Peek.jsx" hueloop-sneak-peek.wav wheel.png "$OUT/"

echo "4/4 · Building the After Effects project…"
AE_APP=$(ls -d /Applications/Adobe\ After\ Effects*/Adobe\ After\ Effects*.app 2>/dev/null | sort | tail -1 || true)
if [ -z "$AE_APP" ]; then
  echo "After Effects wasn't found in /Applications. Open it, then choose"
  echo "File › Scripts › Run Script File… › $OUT/Build Hueloop Sneak Peek.jsx"
else
  AE_NAME=$(basename "$AE_APP" .app)
  echo "Opening $AE_NAME… (if it was already open before the fonts were installed, restart it"
  echo "and run the script again from File › Scripts › Run Script File…)"
  osascript \
    -e "with timeout of 1800 seconds" \
    -e "tell application \"$AE_NAME\" to activate" \
    -e "tell application \"$AE_NAME\" to DoScriptFile \"$OUT/Build Hueloop Sneak Peek.jsx\"" \
    -e "end timeout"
fi

open "$OUT"
echo
echo "Done. Hueloop Sneak Peek.aep is in $OUT"
echo "In After Effects, press Render in the Render Queue to export Hueloop Sneak Peek.mp4."
pause
