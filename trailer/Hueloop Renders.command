#!/bin/bash
# Hueloop Renders: double-click to make Hueloop's posts and videos.
# Finished files go to the "Hueloop Renders" folder on your Desktop.
#
# It keeps its own hidden copy of the render tools (~/.hueloop-renders) and updates it every time.
# Your Hueloop folder on the Desktop is only read from, never changed.

APP="$HOME/Desktop/Background-Image-Generator"
WORK="$HOME/.hueloop-renders"
BRANCH="claude/intelligent-clarke-26w16a"

stop() {
  echo
  echo "$1"
  read -r -p "Press Return to close this window."
  exit 1
}

cd "$HOME" || stop "Couldn't open your home folder."
[ -d "$APP/.git" ] || stop "Couldn't find the Background-Image-Generator folder on your Desktop."

echo "Getting the latest render tools…"
git -C "$APP" fetch -q origin "$BRANCH" || stop "Couldn't reach GitHub. Check your internet and try again."
if [ -d "$WORK" ]; then
  git -C "$WORK" reset -q --hard "origin/$BRANCH" || stop "Couldn't update the render tools."
else
  git -C "$APP" worktree add -q --detach "$WORK" "origin/$BRANCH" || stop "Couldn't set up the render tools."
fi

cd "$WORK/trailer" || stop "The render tools are missing."
echo "Checking what the tools need (the first time takes a minute)…"
npm install --no-audit --no-fund --loglevel=error || stop "Couldn't install what the tools need."
npx playwright install chromium > /dev/null 2>&1

node renders.mjs
echo
read -r -p "Press Return to close this window."
