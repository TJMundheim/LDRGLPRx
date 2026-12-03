#!/usr/bin/env bash
# deploy.sh: build, provision IAM, create/update my4mlife-card-update + its public Function URL (auth NONE).
# The HMAC-signed link (same key as refill links, 'cardupdate|' scoped, 8 days) is the auth, not URL secrecy.
# Read-only on PatientRecords; the order-handler charges the order once the card is saved. Idempotent.
set -euo pipefail

FUNCTION_NAME="my4mlife-card-update"
ROLE_NAME="${FUNCTION_NAME}-role"
REGION="us-east-2"
ACCOUNT="879696522760"
RUNTIME="nodejs24.x"
HANDLER="handler.handler"
TIMEOUT=30
MEMORY=256
PATIENT_RECORDS_TABLE="PatientRecords"
STRIPE_SECRET_ID="all-stripe-keys"
HMAC_PARAM="/my4mlife/push-patch/refill-hmac-key"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
AWS="aws --region $REGION"
log() { echo "==> $*"; }

log "Build"
cd "$SCRIPT_DIR"
pnpm install --frozen-lockfile
pnpm build
(cd dist && rm -f handler.zip && zip -q handler.zip handler.js)

TRUST='{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
if ! $AWS iam get-role --role-name "$ROLE_NAME" >/dev/null 2>&1; then
  log "Creating IAM role $ROLE_NAME"
  $AWS iam create-role --role-name "$ROLE_NAME" --assume-role-policy-document "$TRUST" >/dev/null
  sleep 10
fi
POLICY=$(cat <<JSON
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": ["logs:CreateLogGroup","logs:CreateLogStream","logs:PutLogEvents"],
      "Resource": "arn:aws:logs:${REGION}:${ACCOUNT}:log-group:/aws/lambda/${FUNCTION_NAME}:*" },
    { "Effect": "Allow", "Action": "dynamodb:GetItem",
      "Resource": "arn:aws:dynamodb:${REGION}:${ACCOUNT}:table/${PATIENT_RECORDS_TABLE}" },
    { "Effect": "Allow", "Action": "ssm:GetParameter",
      "Resource": "arn:aws:ssm:${REGION}:${ACCOUNT}:parameter${HMAC_PARAM}" },
    { "Effect": "Allow", "Action": "secretsmanager:GetSecretValue",
      "Resource": "arn:aws:secretsmanager:${REGION}:${ACCOUNT}:secret:${STRIPE_SECRET_ID}-*" }
  ]
}
JSON
)
$AWS iam put-role-policy --role-name "$ROLE_NAME" --policy-name "${ROLE_NAME}-policy" --policy-document "$POLICY"
ROLE_ARN="arn:aws:iam::${ACCOUNT}:role/${ROLE_NAME}"

ENV_VARS="{\"Variables\":{\"STRIPE_MODE\":\"live\",\"PATIENT_RECORDS_TABLE\":\"${PATIENT_RECORDS_TABLE}\"}}"
if $AWS lambda get-function --function-name "$FUNCTION_NAME" >/dev/null 2>&1; then
  log "Updating $FUNCTION_NAME"
  $AWS lambda update-function-code --function-name "$FUNCTION_NAME" --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" >/dev/null
  $AWS lambda wait function-updated --function-name "$FUNCTION_NAME"
  $AWS lambda update-function-configuration --function-name "$FUNCTION_NAME" \
    --runtime "$RUNTIME" --handler "$HANDLER" --timeout "$TIMEOUT" --memory-size "$MEMORY" --environment "$ENV_VARS" >/dev/null
else
  log "Creating $FUNCTION_NAME"
  $AWS lambda create-function --function-name "$FUNCTION_NAME" --runtime "$RUNTIME" --role "$ROLE_ARN" \
    --handler "$HANDLER" --timeout "$TIMEOUT" --memory-size "$MEMORY" --environment "$ENV_VARS" \
    --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" >/dev/null
fi
$AWS lambda wait function-active --function-name "$FUNCTION_NAME"

log "Ensuring public Function URL (auth NONE)"
if $AWS lambda get-function-url-config --function-name "$FUNCTION_NAME" >/dev/null 2>&1; then
  FUNCTION_URL="$($AWS lambda get-function-url-config --function-name "$FUNCTION_NAME" --query FunctionUrl --output text)"
else
  FUNCTION_URL="$($AWS lambda create-function-url-config --function-name "$FUNCTION_NAME" --auth-type NONE --query FunctionUrl --output text)"
fi
$AWS lambda add-permission --function-name "$FUNCTION_NAME" --action lambda:InvokeFunctionUrl \
  --principal '*' --function-url-auth-type NONE --statement-id url-public >/dev/null 2>&1 || log "  url-public already present (ignored)."
# Since Oct 2025 a NONE-auth URL ALSO needs lambda:InvokeFunction scoped to URL invocations.
$AWS lambda add-permission --function-name "$FUNCTION_NAME" --action lambda:InvokeFunction \
  --principal '*' --invoked-via-function-url --statement-id url-public-invoke >/dev/null 2>&1 || log "  url-public-invoke already present (ignored)."

log "Done. CARD_UPDATE_BASE_URL=${FUNCTION_URL}"
log "NEXT: set CARD_UPDATE_BASE_URL=${FUNCTION_URL} on push-patch-decision, push-patch-decide-admin, order-handler, stripe-events-retry and push-patch-reminder."
