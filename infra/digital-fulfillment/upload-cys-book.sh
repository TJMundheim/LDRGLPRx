#!/usr/bin/env bash
# Uploads the PRIVATE Count Yourself Skinny e-book PDF that the free-book email attaches (read by the order lambdas with s3:GetObject; never public).
# Do not run without TJ's OK.
# Usage: upload-cys-book.sh <version> [--plan]   e.g. upload-cys-book.sh v6
#   --plan prints the command, uploads nothing.
set -euo pipefail
VERSION="${1:?usage: upload-cys-book.sh <version, e.g. v6> [--plan]}"
BUCKET="${DIGITAL_FULFILLMENT_BUCKET:-my4mlife-digital-fulfillment}"
REGION="${AWS_REGION:-us-east-2}"
KEY="count-yourself-skinny.pdf"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$ROOT/docs/book-cys/Count-Yourself-Skinny-$VERSION.pdf"
[ -f "$SRC" ] || { echo "missing $SRC" >&2; exit 1; }
CMD=(aws --region "$REGION" s3 cp "$SRC" "s3://$BUCKET/$KEY" --content-type application/pdf --cache-control "private, max-age=300")
if [ "${2:-}" = "--plan" ]; then echo "PLAN: ${CMD[*]}"; exit 0; fi
"${CMD[@]}"
echo "uploaded $VERSION: https://$BUCKET.s3.$REGION.amazonaws.com/$KEY"
