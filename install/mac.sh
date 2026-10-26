#!/bin/bash
# Installs Hueloop for After Effects and Premiere Pro on this Mac, from Terminal:
#
#   curl -fsSL https://hueloop.app/install/mac.sh | bash
#
# It downloads the same zip as hueloop.app/plugins and runs its installer. A file Terminal downloads
# isn't flagged as downloaded from the internet, so macOS doesn't ask to verify it.
set -e
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
echo "Downloading Hueloop for After Effects..."
curl -fsSL "https://hueloop.app/downloads/hueloop-after-effects.zip" -o "$TMP/hueloop.zip"
ditto -x -k "$TMP/hueloop.zip" "$TMP"
bash "$TMP/Hueloop for After Effects/install-mac.command"
