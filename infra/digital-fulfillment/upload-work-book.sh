#!/usr/bin/env bash
# Uploads the At Work welcome-edition book PDF to the digital-fulfillment bucket.
# Do not run without TJ's OK.
# Usage: upload-work-book.sh [--plan]   (--plan prints the command, uploads nothing)
set -euo pipefail
BUCKET="${DIGITAL_FULFILLMENT_BUCKET:-my4mlife-digital-fulfillment}"
REGION="${AWS_REGION:-us-east-2}"
KEY="at-work/My4MLife-Wellness-at-Work.pdf"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$ROOT/docs/book-my4mlife-at-work/My4MLife-Wellness-at-Work-v1-welcome.pdf"
[ -f "$SRC" ] || { echo "missing $SRC" >&2; exit 1; }
CMD=(aws --region "$REGION" s3 cp "$SRC" "s3://$BUCKET/$KEY" --content-type application/pdf --cache-control "public, max-age=300")
if [ "${1:-}" = "--plan" ]; then echo "PLAN: ${CMD[*]}"; exit 0; fi
"${CMD[@]}"
echo "uploaded: https://$BUCKET.s3.$REGION.amazonaws.com/$KEY"
