#!/usr/bin/env bash
# deploy.sh — Referrals table, IAM role, Lambda. Idempotent. No API route (async-invoked by push-patch-intake).
# Usage: infra/deploy.sh [--thanks on|off]   (default: keep the current THANKS_ENABLED; new function starts off)
set -euo pipefail

FUNCTION_NAME="my4mlife-order-referral-notify"
ROLE_NAME="my4mlife-order-referral-notify-role"
REGION="us-east-2"
AWS_ACCOUNT_ID="879696522760"
TABLE="Referrals"
EMAIL_SENDER_FN="my4mlife-email-sender"
ALERT_TO="drtj@my4mlife.com"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
AWS="aws --region $REGION"
log() { echo "==> $*"; }

THANKS_FLAG=""
if [[ "${1:-}" == "--thanks" ]]; then
  case "${2:-}" in on) THANKS_FLAG="true" ;; off) THANKS_FLAG="false" ;; *) echo "usage: --thanks on|off" >&2; exit 1 ;; esac
fi

# ── 1. Build ──────────────────────────────────────────────────────────────────
cd "$SCRIPT_DIR"
pnpm install --frozen-lockfile
pnpm test
pnpm build
(cd "$SCRIPT_DIR/dist" && rm -f handler.zip && zip -q handler.zip handler.js)

# ── 2. DynamoDB table ─────────────────────────────────────────────────────────
if $AWS dynamodb describe-table --table-name "$TABLE" >/dev/null 2>&1; then
  log "Table $TABLE exists."
else
  log "Creating table $TABLE..."
  $AWS dynamodb create-table --table-name "$TABLE" \
    --attribute-definitions AttributeName=pk,AttributeType=S AttributeName=sk,AttributeType=S \
    --key-schema AttributeName=pk,KeyType=HASH AttributeName=sk,KeyType=RANGE \
    --billing-mode PAY_PER_REQUEST >/dev/null
  $AWS dynamodb wait table-exists --table-name "$TABLE"
fi

# ── 3. IAM role ───────────────────────────────────────────────────────────────
TRUST_DOC='{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
if ! $AWS iam get-role --role-name "$ROLE_NAME" >/dev/null 2>&1; then
  $AWS iam create-role --role-name "$ROLE_NAME" --assume-role-policy-document "$TRUST_DOC" >/dev/null
  log "Role created."
fi
INLINE_POLICY=$(cat <<POLICY
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["logs:CreateLogGroup","logs:CreateLogStream","logs:PutLogEvents"],
      "Resource": "arn:aws:logs:$REGION:$AWS_ACCOUNT_ID:log-group:/aws/lambda/$FUNCTION_NAME:*"
    },
    {
      "Effect": "Allow",
      "Action": ["dynamodb:PutItem","dynamodb:UpdateItem"],
      "Resource": "arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/$TABLE"
    },
    {
      "Effect": "Allow",
      "Action": ["lambda:InvokeFunction"],
      "Resource": "arn:aws:lambda:$REGION:$AWS_ACCOUNT_ID:function:$EMAIL_SENDER_FN"
    }
  ]
}
POLICY
)
$AWS iam put-role-policy --role-name "$ROLE_NAME" --policy-name "${ROLE_NAME}-policy" --policy-document "$INLINE_POLICY"
ROLE_ARN="arn:aws:iam::$AWS_ACCOUNT_ID:role/$ROLE_NAME"

# ── 4. Lambda create or update ────────────────────────────────────────────────
if $AWS lambda get-function --function-name "$FUNCTION_NAME" >/dev/null 2>&1; then
  CURRENT=$($AWS lambda get-function-configuration --function-name "$FUNCTION_NAME" \
    --query 'Environment.Variables.THANKS_ENABLED' --output text 2>/dev/null || true)
  [[ "$CURRENT" == "true" || "$CURRENT" == "false" ]] || CURRENT="false"
  THANKS="${THANKS_FLAG:-$CURRENT}"
  ENV_VARS="Variables={ALERT_TO=$ALERT_TO,THANKS_ENABLED=$THANKS,REFERRALS_TABLE=$TABLE}"
  $AWS lambda update-function-code --function-name "$FUNCTION_NAME" --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" >/dev/null
  $AWS lambda wait function-updated --function-name "$FUNCTION_NAME"
  $AWS lambda update-function-configuration --runtime nodejs24.x --function-name "$FUNCTION_NAME" \
    --environment "$ENV_VARS" --timeout 30 >/dev/null
  log "Lambda updated (THANKS_ENABLED=$THANKS)."
else
  THANKS="${THANKS_FLAG:-false}"
  ENV_VARS="Variables={ALERT_TO=$ALERT_TO,THANKS_ENABLED=$THANKS,REFERRALS_TABLE=$TABLE}"
  sleep 8
  $AWS lambda create-function --function-name "$FUNCTION_NAME" --runtime nodejs24.x \
    --role "$ROLE_ARN" --handler handler.handler --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" \
    --environment "$ENV_VARS" --timeout 30 --memory-size 128 >/dev/null
  log "Lambda created (THANKS_ENABLED=$THANKS)."
fi
$AWS lambda wait function-active --function-name "$FUNCTION_NAME"
log "Done."
