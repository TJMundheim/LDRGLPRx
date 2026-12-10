#!/usr/bin/env bash
# Uploads the free main-book PDF (Begin with the End in Mind) that the welcome emails link to.
# Do not run without TJ's OK.
# Usage: upload-main-book.sh <version> [--plan]   e.g. upload-main-book.sh v27
#   --plan prints the command, uploads nothing.
set -euo pipefail
VERSION="${1:?usage: upload-main-book.sh <version, e.g. v27> [--plan]}"
BUCKET="${DIGITAL_FULFILLMENT_BUCKET:-my4mlife-digital-fulfillment}"
REGION="${AWS_REGION:-us-east-2}"
KEY="begin-with-the-end-in-mind.pdf"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$ROOT/docs/book/Begin-with-the-End-in-Mind-$VERSION.pdf"
[ -f "$SRC" ] || { echo "missing $SRC" >&2; exit 1; }
CMD=(aws --region "$REGION" s3 cp "$SRC" "s3://$BUCKET/$KEY" --content-type application/pdf --cache-control "public, max-age=300")
if [ "${2:-}" = "--plan" ]; then echo "PLAN: ${CMD[*]}"; exit 0; fi
"${CMD[@]}"
echo "uploaded $VERSION: https://$BUCKET.s3.$REGION.amazonaws.com/$KEY"
