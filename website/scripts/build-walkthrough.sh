#!/usr/bin/env bash
# Builds the hidden test-mode walkthrough copy: PUBLIC_CHARGE_ON_APPROVAL=1, Astro base /walkthrough, only
# go/glp-1, go/push-patch (+ thank-you pages) and refund-policy, every page noindex,nofollow.
# Output: website/dist-walkthrough/walkthrough/{_astro,go/glp-1,go/push-patch,refund-policy}. Does not touch dist/.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
BUILD="$ROOT/dist-walkthrough-build"
OUT="$ROOT/dist-walkthrough"

cd "$ROOT"
rm -rf "$BUILD" "$OUT"
echo "==> Building walkthrough copy (switch ON, base /walkthrough)..."
WALKTHROUGH_BUILD=1 WALKTHROUGH_OUT_DIR="$BUILD" PUBLIC_CHARGE_ON_APPROVAL=1 pnpm exec astro build

mkdir -p "$OUT/walkthrough/go"
cp -R "$BUILD/_astro" "$OUT/walkthrough/_astro"
cp -R "$BUILD/go/glp-1" "$OUT/walkthrough/go/glp-1"
cp -R "$BUILD/go/push-patch" "$OUT/walkthrough/go/push-patch"
cp -R "$BUILD/refund-policy" "$OUT/walkthrough/refund-policy"
rm -rf "$BUILD"

echo "==> Pointing refund-policy links at the walkthrough refund policy..."
find "$OUT" -name '*.html' | while read -r f; do
  perl -pi -e 's|href="/refund-policy"|href="/walkthrough/refund-policy"|g;' "$f"
done

echo "==> Forcing noindex,nofollow on every page..."
NOINDEX='<meta name="robots" content="noindex,nofollow">'
find "$OUT" -name '*.html' | while read -r f; do
  if grep -q '<meta name="robots"' "$f"; then
    perl -0pi -e 's|<meta name="robots"[^>]*>|'"$NOINDEX"'|g' "$f"
  else
    perl -0pi -e 's|<head>|<head>'"$NOINDEX"'|' "$f"
  fi
done

BAD="$(grep -L 'content="noindex,nofollow"' $(find "$OUT" -name '*.html') || true)"
[[ -z "$BAD" ]] || { echo "ERROR: missing noindex on: $BAD"; exit 1; }
echo "==> Walkthrough ready: $OUT/walkthrough"
find "$OUT" -name '*.html' | sed "s|$OUT||" | sort
