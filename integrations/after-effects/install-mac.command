#!/bin/bash
# Installs the Hueloop panel for After Effects on this Mac (for your user account): double-click it.
# If macOS says it can't be opened, right-click it and choose Open, or run: bash install-mac.command
set -e
cd "$(dirname "$0")"
DEST="$HOME/Library/Application Support/Adobe/CEP/extensions/app.hueloop.ae"
mkdir -p "$DEST"
rsync -a --delete --exclude 'install-*' --exclude 'README*' --exclude 'HOW-TO-*' ./ "$DEST/"
# The panel isn't from Adobe's store, so After Effects is told to load it (CEP 11 and 12, 2023 on).
for v in 11 12 13; do defaults write "com.adobe.CSXS.$v" PlayerDebugMode 1; done
echo
echo "Hueloop is installed. Restart After Effects, then open Window > Extensions > Hueloop."
