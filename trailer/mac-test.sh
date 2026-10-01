#!/bin/bash
# One-time setup + a speed test for rendering Hueloop videos on a Mac (GPU, Metal).
#
#   cd <repo> && bash trailer/mac-test.sh
#
# Installs Playwright, its Chromium and ffmpeg into trailer/node_modules (nothing system-wide),
# renders three stills of the landing-page sketch animation, then the full 13 s video, and
# prints how long each took. Results land in trailer/landing-sketch/out/.

set -euo pipefail
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is missing. Install it from https://nodejs.org (LTS), or: brew install node"
  exit 1
fi
echo "Node $(node -v) · $(uname -sm)"

echo "→ Installing Playwright + ffmpeg (first time only)…"
npm install --no-audit --no-fund --silent
npx playwright install chromium

export GL="${GL:-metal}"
SECONDS=0
echo "→ Test 1: three stills of the landing sketch…"
node landing-sketch/render-sketch.mjs --stills 120,230,389
echo "   stills took ${SECONDS} s"

SECONDS=0
echo "→ Test 2: the full 13 s landing sketch video (390 frames, 1920×1080)…"
node landing-sketch/render-sketch.mjs
echo "   video took ${SECONDS} s"

echo "Done. Files: $(pwd)/landing-sketch/out/"
open landing-sketch/out/ 2>/dev/null || true
