#!/usr/bin/env bash
# deploy.sh — build and deploy my4mlife-work-sms-reminders with SEND_ENABLED=false and the
# hourly EventBridge rule DISABLED. Idempotent. Do not run without TJ's OK.
# Use --plan to print the steps without calling AWS.
set -euo pipefail

FUNCTION_NAME="my4mlife-work-sms-reminders"
ROLE_NAME="my4mlife-work-sms-reminders-role"
RULE_NAME="my4mlife-work-sms-reminders-hourly"
REGION="us-east-2"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
AWS="aws --region $REGION"
log() { echo "==> $*"; }

if [ "${1:-}" = "--plan" ]; then
  log "PLAN: build, role $ROLE_NAME (Users scan/update, SNS publish + opt-out check), Lambda $FUNCTION_NAME (SEND_ENABLED=false),"
  log "PLAN: rule $RULE_NAME cron(0 * * * ? *) created DISABLED. Enabling is a separate manual step after the origination number is registered."
  exit 0
fi

AWS_ACCOUNT_ID="$($AWS sts get-caller-identity --query Account --output text)"

log "Building with esbuild..."
cd "$SCRIPT_DIR"
pnpm install --frozen-lockfile
pnpm build
cd dist && rm -f handler.zip && zip -q handler.zip handler.js && cd "$SCRIPT_DIR"

log "Ensuring IAM role $ROLE_NAME..."
TRUST_DOC='{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
if ! $AWS iam get-role --role-name "$ROLE_NAME" >/dev/null 2>&1; then
  $AWS iam create-role --role-name "$ROLE_NAME" --assume-role-policy-document "$TRUST_DOC" >/dev/null
fi
POLICY=$(cat <<POL
{
  "Version": "2012-10-17",
  "Statement": [
    {"Effect":"Allow","Action":["logs:CreateLogGroup","logs:CreateLogStream","logs:PutLogEvents"],
     "Resource":"arn:aws:logs:$REGION:$AWS_ACCOUNT_ID:log-group:/aws/lambda/$FUNCTION_NAME:*"},
    {"Effect":"Allow","Action":["dynamodb:Scan","dynamodb:UpdateItem"],
     "Resource":"arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/Users"},
    {"Effect":"Allow","Action":["sns:Publish","sns:CheckIfPhoneNumberIsOptedOut"],"Resource":"*"}
  ]
}
POL
)
$AWS iam put-role-policy --role-name "$ROLE_NAME" --policy-name "${ROLE_NAME}-policy" --policy-document "$POLICY"
ROLE_ARN="arn:aws:iam::$AWS_ACCOUNT_ID:role/$ROLE_NAME"

log "Deploying Lambda $FUNCTION_NAME (SEND_ENABLED=false)..."
ORIG_KV=""; [ -n "${ORIGINATION_NUMBER:-}" ] && ORIG_KV=",ORIGINATION_NUMBER=${ORIGINATION_NUMBER}"
ENV_VARS="Variables={USERS_TABLE=Users,SEND_ENABLED=false${ORIG_KV}}"
if $AWS lambda get-function --function-name "$FUNCTION_NAME" >/dev/null 2>&1; then
  $AWS lambda update-function-code --function-name "$FUNCTION_NAME" --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" >/dev/null
  $AWS lambda wait function-updated --function-name "$FUNCTION_NAME"
  # Keep an already-enabled SEND_ENABLED untouched on redeploy.
  CUR="$($AWS lambda get-function-configuration --function-name "$FUNCTION_NAME" --query 'Environment.Variables.SEND_ENABLED' --output text)"
  [ "$CUR" = "true" ] && ENV_VARS="Variables={USERS_TABLE=Users,SEND_ENABLED=true${ORIG_KV}}"
  $AWS lambda update-function-configuration --runtime nodejs24.x --function-name "$FUNCTION_NAME" --environment "$ENV_VARS" >/dev/null
else
  sleep 8
  $AWS lambda create-function --function-name "$FUNCTION_NAME" --runtime nodejs24.x --role "$ROLE_ARN" \
    --handler handler.handler --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" --environment "$ENV_VARS" \
    --timeout 120 --memory-size 256 >/dev/null
fi
$AWS lambda wait function-active --function-name "$FUNCTION_NAME"
FN_ARN="arn:aws:lambda:$REGION:$AWS_ACCOUNT_ID:function:$FUNCTION_NAME"

log "Ensuring hourly rule $RULE_NAME (DISABLED)..."
# put-rule would reset the state, so only create it when missing; an enabled rule stays as is.
if ! $AWS events describe-rule --name "$RULE_NAME" >/dev/null 2>&1; then
  $AWS events put-rule --name "$RULE_NAME" --schedule-expression "cron(0 * * * ? *)" --state DISABLED \
    --description "Hourly opt-in text reminders. Created DISABLED." >/dev/null
fi
$AWS lambda add-permission --function-name "$FUNCTION_NAME" --statement-id eventbridge-work-sms-reminders \
  --action lambda:InvokeFunction --principal events.amazonaws.com \
  --source-arn "arn:aws:events:$REGION:$AWS_ACCOUNT_ID:rule/$RULE_NAME" >/dev/null 2>&1 || true
$AWS events put-targets --rule "$RULE_NAME" --targets "Id=work-sms-reminders-target,Arn=$FN_ARN" >/dev/null

log "Deployed with sending OFF and the rule DISABLED."
log "Register the origination number first (outstanding blocker). Only then, with TJ's OK:"
log "  1) set SEND_ENABLED=true on $FUNCTION_NAME   2) aws events enable-rule --name $RULE_NAME --region $REGION"
