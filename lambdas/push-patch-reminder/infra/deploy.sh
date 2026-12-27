#!/usr/bin/env bash
# Deploy push-patch-reminder Lambda — idempotent
# Triggered by EventBridge rule every 15 minutes.
# Scans Touchpoints for PUSH_PATCH_PENDING# rows past intakeDue with no intakeSubmittedAt
# (max 2 reminders), claims each conditionally, invokes email-sender (kind 'info', from 'support').
# Also scans PatientRecords for declined push-patch encounters with refundStatus 'pending' for 7+
# business days and emails TJ once (refundReminderSentAt guard).
# Also sweeps PatientRecords parents with refillDueAt <= now: Push Patch reorder reminders (35d, 42d) or a one-time
# re-review email when refills are used up/expired. Needs the SSM refill HMAC key (created by push-patch-refill deploy).
# Optional (ABANDONED_CART_ENABLED=true): nudges unpaid pending-intake# rows once, 60 min to 7 days after signing.
set -euo pipefail

FUNCTION_NAME="my4mlife-push-patch-reminder"
ROLE_NAME="my4mlife-push-patch-reminder-role"
REGION="us-east-2"
RUNTIME="nodejs24.x"
HANDLER="handler.handler"
TIMEOUT=60
MEMORY=512
RULE_NAME="push-patch-reminder-every-15min"

ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
ROLE_ARN="arn:aws:iam::${ACCOUNT_ID}:role/${ROLE_NAME}"
EMAIL_SENDER_FN="${EMAIL_SENDER_FN:-my4mlife-email-sender}"
INTAKE_BASE_URL="${INTAKE_BASE_URL:-https://www.my4mlife.com/go/push-patch/thank-you}"
PATIENT_RECORDS_TABLE="${PATIENT_RECORDS_TABLE:-PatientRecords}"
# Charge on approval: base URL of the card-update function (set when that lambda is deployed); empty until then.
CARD_UPDATE_BASE_URL="${CARD_UPDATE_BASE_URL:-$(aws lambda get-function-configuration --function-name "${FUNCTION_NAME}" --region "${REGION}" --query 'Environment.Variables.CARD_UPDATE_BASE_URL' --output text 2>/dev/null | sed 's/^None$//' || true)}"
# Abandoned-intake nudge email: DISABLED until TJ approves docs/launch/push-patch/abandoned-cart-copy.md.
# To enable, change this to true and redeploy.
ABANDONED_CART_ENABLED=true  # TJ approved copy 2026-10-19
WAITING_EMAIL_ENABLED=true  # "while you wait" shipping email: owner approved the copy
WAITING_EMAIL_SINCE="2026-11-12T19:45:00Z"  # go-live: only orders approved at/after this moment qualify
ENV_JSON="{\"Variables\":{\"EMAIL_SENDER_FN\":\"${EMAIL_SENDER_FN}\",\"INTAKE_BASE_URL\":\"${INTAKE_BASE_URL}\",\"PATIENT_RECORDS_TABLE\":\"${PATIENT_RECORDS_TABLE}\",\"CARD_UPDATE_BASE_URL\":\"${CARD_UPDATE_BASE_URL}\",\"ABANDONED_CART_ENABLED\":\"${ABANDONED_CART_ENABLED}\",\"WAITING_EMAIL_ENABLED\":\"${WAITING_EMAIL_ENABLED}\",\"WAITING_EMAIL_SINCE\":\"${WAITING_EMAIL_SINCE}\"}}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> Build"
pnpm install --frozen-lockfile
pnpm build
cd dist && zip -q -FS handler.zip handler.js genesis-order-form-2026.pdf && cd ..

echo "==> Ensure IAM role"
if ! aws iam get-role --role-name "$ROLE_NAME" >/dev/null 2>&1; then
  aws iam create-role --role-name "$ROLE_NAME" \
    --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}' >/dev/null
  aws iam attach-role-policy --role-name "$ROLE_NAME" \
    --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
  echo "    waiting for role propagation..."; sleep 10
fi

echo "==> Apply IAM inline policy"
POLICY_DOC=$(cat <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DDBTouchpoints",
      "Effect": "Allow",
      "Action": ["dynamodb:Scan", "dynamodb:Query", "dynamodb:UpdateItem", "dynamodb:PutItem"],
      "Resource": "arn:aws:dynamodb:${REGION}:${ACCOUNT_ID}:table/Touchpoints"
    },
    {
      "Sid": "DDBOrdersContact",
      "Effect": "Allow",
      "Action": ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:Query", "dynamodb:UpdateItem"],
      "Resource": ["arn:aws:dynamodb:${REGION}:${ACCOUNT_ID}:table/Orders", "arn:aws:dynamodb:${REGION}:${ACCOUNT_ID}:table/Orders/index/*", "arn:aws:dynamodb:${REGION}:${ACCOUNT_ID}:table/Contact", "arn:aws:dynamodb:${REGION}:${ACCOUNT_ID}:table/Contact/index/*"]
    },
    {
      "Sid": "DDBPatientRecords",
      "Effect": "Allow",
      "Action": ["dynamodb:Scan", "dynamodb:Query", "dynamodb:GetItem", "dynamodb:UpdateItem", "dynamodb:PutItem"],
      "Resource": ["arn:aws:dynamodb:${REGION}:${ACCOUNT_ID}:table/${PATIENT_RECORDS_TABLE}", "arn:aws:dynamodb:${REGION}:${ACCOUNT_ID}:table/${PATIENT_RECORDS_TABLE}/index/*"]
    },
    {
      "Sid": "ReadFreeBookPdf",
      "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::my4mlife-digital-fulfillment/count-yourself-skinny.pdf"
    },
    {
      "Sid": "InvokeEmailSender",
      "Effect": "Allow",
      "Action": "lambda:InvokeFunction",
      "Resource": ["arn:aws:lambda:${REGION}:${ACCOUNT_ID}:function:${EMAIL_SENDER_FN}"]
    },
    {
      "Sid": "RefillLinkKey",
      "Effect": "Allow",
      "Action": "ssm:GetParameter",
      "Resource": ["arn:aws:ssm:${REGION}:${ACCOUNT_ID}:parameter/my4mlife/genesis/*", "arn:aws:ssm:${REGION}:${ACCOUNT_ID}:parameter/my4mlife/push-patch/refill-hmac-key", "arn:aws:ssm:${REGION}:${ACCOUNT_ID}:parameter/my4mlife/provider/*"]
    },
    {
      "Sid": "StripeKeys",
      "Effect": "Allow",
      "Action": "secretsmanager:GetSecretValue",
      "Resource": "arn:aws:secretsmanager:${REGION}:${ACCOUNT_ID}:secret:all-stripe-keys-*"
    },
    {
      "Sid": "DecryptSsmSecureString",
      "Effect": "Allow",
      "Action": "kms:Decrypt",
      "Resource": "*",
      "Condition": { "StringEquals": { "kms:ViaService": "ssm.${REGION}.amazonaws.com" } }
    },
    {
      "Sid": "CloudWatchLogs",
      "Effect": "Allow",
      "Action": ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"],
      "Resource": "arn:aws:logs:${REGION}:${ACCOUNT_ID}:log-group:/aws/lambda/${FUNCTION_NAME}:*"
    }
  ]
}
EOF
)
aws iam put-role-policy --role-name "$ROLE_NAME" \
  --policy-name "push-patch-reminder-policy" \
  --policy-document "$POLICY_DOC" >/dev/null

echo "==> Deploy function"
if aws lambda get-function --function-name "$FUNCTION_NAME" --region "$REGION" >/dev/null 2>&1; then
  aws lambda update-function-code --function-name "$FUNCTION_NAME" --region "$REGION" \
    --zip-file "fileb://dist/handler.zip" >/dev/null
  aws lambda wait function-updated --function-name "$FUNCTION_NAME" --region "$REGION"
  aws lambda update-function-configuration --function-name "$FUNCTION_NAME" --region "$REGION" \
    --runtime "$RUNTIME" --handler "$HANDLER" \
    --timeout "$TIMEOUT" --memory-size "$MEMORY" --environment "$ENV_JSON" >/dev/null
else
  aws lambda create-function --function-name "$FUNCTION_NAME" --region "$REGION" \
    --runtime "$RUNTIME" --role "$ROLE_ARN" --handler "$HANDLER" \
    --timeout "$TIMEOUT" --memory-size "$MEMORY" --environment "$ENV_JSON" \
    --zip-file "fileb://dist/handler.zip" >/dev/null
fi
aws lambda wait function-updated --function-name "$FUNCTION_NAME" --region "$REGION"

FN_ARN="arn:aws:lambda:${REGION}:${ACCOUNT_ID}:function:${FUNCTION_NAME}"

echo "==> Wire EventBridge rule: $RULE_NAME"
aws events put-rule --name "$RULE_NAME" --region "$REGION" \
  --schedule-expression "rate(15 minutes)" \
  --state ENABLED >/dev/null

aws lambda remove-permission --function-name "$FUNCTION_NAME" --region "$REGION" \
  --statement-id eventbridge-every-15min >/dev/null 2>&1 || true
aws lambda add-permission --function-name "$FUNCTION_NAME" --region "$REGION" \
  --statement-id eventbridge-every-15min \
  --action lambda:InvokeFunction \
  --principal events.amazonaws.com \
  --source-arn "arn:aws:events:${REGION}:${ACCOUNT_ID}:rule/${RULE_NAME}" >/dev/null

aws events put-targets --rule "$RULE_NAME" --region "$REGION" \
  --targets "[{\"Id\":\"push-patch-reminder-target\",\"Arn\":\"${FN_ARN}\"}]" >/dev/null

echo "==> Done: $FUNCTION_NAME + EventBridge rule $RULE_NAME deployed to $REGION"
