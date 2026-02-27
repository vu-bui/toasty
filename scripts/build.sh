#!/usr/bin/env bash
#
# Build script for Toasty Chrome Extension
# Produces a distributable .zip file ready for Chrome Web Store or sideloading.
#
# Usage:
#   ./scripts/build.sh          # builds dist/toasty-1.0.0.zip
#   ./scripts/build.sh --clean  # removes dist/ first

set -euo pipefail

# Navigate to project root (one level up from scripts/)
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

# Read version from manifest.json
VERSION=$(python3 -c "import json; print(json.load(open('manifest.json'))['version'])")
NAME="toasty"
DIST_DIR="dist"
ZIP_NAME="${NAME}-${VERSION}.zip"

# ---- Clean ----
if [[ "${1:-}" == "--clean" ]]; then
  echo "Cleaning dist/..."
  rm -rf "$DIST_DIR"
fi

# ---- Validate ----
echo "Validating extension files..."

REQUIRED_FILES=(
  "manifest.json"
  "background.js"
  "offscreen.html"
  "offscreen.js"
  "worker.js"
  "popup.html"
  "popup.css"
  "popup.js"
  "icons/icon16.png"
  "icons/icon48.png"
  "icons/icon128.png"
)

MISSING=0
for f in "${REQUIRED_FILES[@]}"; do
  if [[ ! -f "$f" ]]; then
    echo "  MISSING: $f"
    MISSING=1
  fi
done

if [[ $MISSING -eq 1 ]]; then
  echo "Build failed: missing required files."
  exit 1
fi

echo "  All files present."

# ---- Build ----
mkdir -p "$DIST_DIR"

echo "Packing ${ZIP_NAME}..."
zip -r -q "$DIST_DIR/$ZIP_NAME" \
  manifest.json \
  background.js \
  offscreen.html \
  offscreen.js \
  worker.js \
  popup.html \
  popup.css \
  popup.js \
  icons/

ZIP_SIZE=$(du -h "$DIST_DIR/$ZIP_NAME" | cut -f1 | xargs)
FILE_COUNT=$(unzip -l "$DIST_DIR/$ZIP_NAME" | tail -1 | awk '{print $2}')

echo ""
echo "Build complete!"
echo "  Output: $DIST_DIR/$ZIP_NAME"
echo "  Size:   $ZIP_SIZE"
echo "  Files:  $FILE_COUNT"
echo ""
echo "To install:"
echo "  1. Open chrome://extensions"
echo "  2. Enable Developer mode"
echo "  3. Drag & drop $DIST_DIR/$ZIP_NAME into the page"
echo "  — or —"
echo "  3. Click 'Load unpacked' and select the project root"
