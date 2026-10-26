#!/bin/bash
# Installs the Hueloop panel for After Effects and Premiere Pro on this Mac (for your user account): double-click it.
# If macOS says it can't be verified: System Settings > Privacy & Security > Open Anyway. Or paste
# this in Terminal instead, which needs no zip at all: curl -fsSL https://hueloop.app/install/mac.sh | bash
set -e
cd "$(dirname "$0")"
DEST="$HOME/Library/Application Support/Adobe/CEP/extensions/app.hueloop.ae"
mkdir -p "$DEST"
rsync -a --delete --exclude 'install-*' --exclude 'README*' --exclude 'HOW-TO-*' --exclude '*.mcpb' ./ "$DEST/"
# Not flagged as downloaded from the internet, so After Effects loads it without asking.
xattr -dr com.apple.quarantine "$DEST" 2>/dev/null || true
# The panel isn't from Adobe's store, so After Effects is told to load it (CEP 11 and 12, 2023 on).
for v in 11 12 13; do defaults write "com.adobe.CSXS.$v" PlayerDebugMode 1; done
echo
echo "Hueloop is installed. Restart After Effects or Premiere Pro, then open Window > Extensions > Hueloop."
# Hueloop for Claude (optional): the same panel, driven by Claude. Offered when the Claude app is here.
MCPB="Hueloop for Claude.mcpb"
if [ -f "$MCPB" ] && { [ -d /Applications/Claude.app ] || [ -d "$HOME/Applications/Claude.app" ]; }; then
  printf "\nThe Claude app is on this Mac. Add Hueloop to it too, so you can ask Claude to put backgrounds in your comps? [y/N] "
  read -r ans < /dev/tty || ans=""
  case "$ans" in
    [yY]*)
      mkdir -p "$HOME/Downloads"
      cp "$MCPB" "$HOME/Downloads/$MCPB"
      open "$HOME/Downloads/$MCPB"
      echo "Claude opens and asks to install Hueloop: press Install."
      ;;
  esac
fi
