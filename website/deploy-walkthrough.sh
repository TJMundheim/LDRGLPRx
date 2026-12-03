#!/usr/bin/env bash
# Uploads ONLY the hidden /walkthrough/ prefix (same bucket + distribution as deploy.sh). Never touches the live site.
set -euo pipefail
BUCKET="website-my4mlifecom"
DISTRIBUTION_ID="E3J19LI34BC2VR"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "==> Building walkthrough copy..."
bash "$SCRIPT_DIR/scripts/build-walkthrough.sh"
SRC="$SCRIPT_DIR/dist-walkthrough/walkthrough"
[[ -f "$SRC/go/glp-1/index.html" && -f "$SRC/go/push-patch/index.html" ]] || { echo "ERROR: walkthrough build is incomplete"; exit 1; }

echo "==> Syncing assets (long cache)..."
aws s3 sync "$SRC" "s3://$BUCKET/walkthrough/" \
  --exclude "*.html" \
  --cache-control "public, max-age=31536000, immutable" \
  --delete

echo "==> Syncing HTML files (no-cache)..."
aws s3 sync "$SRC" "s3://$BUCKET/walkthrough/" \
  --exclude "*" --include "*.html" \
  --cache-control "no-cache, no-store, must-revalidate" \
  --delete

echo "==> Invalidating /walkthrough/* on $DISTRIBUTION_ID..."
aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION_ID" --paths "/walkthrough/*"
echo "==> Walkthrough deployed: https://my4mlife.com/walkthrough/go/glp-1"
