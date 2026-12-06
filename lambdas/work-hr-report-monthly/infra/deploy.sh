#!/usr/bin/env bash
# deploy.sh — build, scoped IAM role, Lambda, SentLog marker table, monthly EventBridge rule.
# The rule is created DISABLED and SEND_ENABLED=false (dry run) until Dr. TJ says go. Idempotent.
# Do not run without Dr. TJ's OK. To go live later: SEND_ENABLED=true ./deploy.sh, then enable the rule (see end of output).
set -euo pipefail

FUNCTION_NAME="my4mlife-work-hr-report-monthly"
ROLE_NAME="my4mlife-work-hr-report-monthly-role"
RULE_NAME="my4mlife-work-hr-report-monthly"
REGION="us-east-2"
AWS_ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
SEND_ENABLED="${SEND_ENABLED:-false}"
SENT_TABLE="SentLog"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
AWS="aws --region $REGION"
log() { echo "==> $*"; }

log "Building with esbuild..."
cd "$SCRIPT_DIR"
pnpm install --frozen-lockfile
pnpm build
cd dist && rm -f handler.zip && zip -q handler.zip handler.js && cd "$SCRIPT_DIR"

log "Ensuring marker table $SENT_TABLE..."
if ! $AWS dynamodb describe-table --table-name "$SENT_TABLE" >/dev/null 2>&1; then
  $AWS dynamodb create-table --table-name "$SENT_TABLE" --billing-mode PAY_PER_REQUEST \
    --attribute-definitions AttributeName=key,AttributeType=S --key-schema AttributeName=key,KeyType=HASH >/dev/null
  $AWS dynamodb wait table-exists --table-name "$SENT_TABLE"
fi

log "Ensuring IAM role $ROLE_NAME..."
TRUST_DOC='{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
if ! $AWS iam get-role --role-name "$ROLE_NAME" >/dev/null 2>&1; then
  $AWS iam create-role --role-name "$ROLE_NAME" --assume-role-policy-document "$TRUST_DOC" >/dev/null
fi
T="arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table"
POLICY=$(cat <<POL
{
  "Version": "2012-10-17",
  "Statement": [
    {"Effect":"Allow","Action":["logs:CreateLogGroup","logs:CreateLogStream","logs:PutLogEvents"],
     "Resource":"arn:aws:logs:$REGION:$AWS_ACCOUNT_ID:log-group:/aws/lambda/$FUNCTION_NAME:*"},
    {"Effect":"Allow","Action":["dynamodb:Scan","dynamodb:GetItem"],"Resource":["$T/Users","$T/WorkOrg"]},
    {"Effect":"Allow","Action":["dynamodb:Query"],"Resource":["$T/Adherence","$T/AssessmentHistory","$T/WorkRewards/index/byOrg"]},
    {"Effect":"Allow","Action":["dynamodb:GetItem","dynamodb:PutItem"],"Resource":"$T/$SENT_TABLE"},
    {"Effect":"Allow","Action":["lambda:InvokeFunction"],
     "Resource":"arn:aws:lambda:$REGION:$AWS_ACCOUNT_ID:function:my4mlife-email-sender"}
  ]
}
POL
)
$AWS iam put-role-policy --role-name "$ROLE_NAME" --policy-name "${ROLE_NAME}-policy" --policy-document "$POLICY"
ROLE_ARN="arn:aws:iam::$AWS_ACCOUNT_ID:role/$ROLE_NAME"

log "Deploying Lambda $FUNCTION_NAME (SEND_ENABLED=$SEND_ENABLED)..."
ENV_VARS="Variables={SEND_ENABLED=$SEND_ENABLED,USERS_TABLE=Users,WORK_ORG_TABLE=WorkOrg,WORK_REWARDS_TABLE=WorkRewards,ADHERENCE_TABLE=Adherence,ASSESSMENT_HISTORY_TABLE=AssessmentHistory,SENT_TABLE=$SENT_TABLE}"
if $AWS lambda get-function --function-name "$FUNCTION_NAME" >/dev/null 2>&1; then
  $AWS lambda update-function-code --function-name "$FUNCTION_NAME" --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" >/dev/null
  $AWS lambda wait function-updated --function-name "$FUNCTION_NAME"
  $AWS lambda update-function-configuration --runtime nodejs24.x --function-name "$FUNCTION_NAME" --environment "$ENV_VARS" >/dev/null
else
  sleep 8
  $AWS lambda create-function --function-name "$FUNCTION_NAME" --runtime nodejs24.x --role "$ROLE_ARN" \
    --handler handler.handler --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" --environment "$ENV_VARS" \
    --timeout 300 --memory-size 512 >/dev/null
fi
$AWS lambda wait function-active --function-name "$FUNCTION_NAME"
LAMBDA_ARN="arn:aws:lambda:$REGION:$AWS_ACCOUNT_ID:function:$FUNCTION_NAME"

log "Ensuring EventBridge rule $RULE_NAME (cron(0 14 1 * ? *), 1st of month 14:00 UTC)..."
STATE="DISABLED"   # a re-deploy never silently turns the schedule on; keep whatever state it already has
EXISTING="$($AWS events describe-rule --name "$RULE_NAME" --query State --output text 2>/dev/null || true)"
[ "$EXISTING" = "ENABLED" ] && STATE="ENABLED"
$AWS events put-rule --name "$RULE_NAME" --schedule-expression "cron(0 14 1 * ? *)" --state "$STATE" \
  --description "Monthly My4MLife at Work HR report (created DISABLED)" >/dev/null
$AWS lambda add-permission --function-name "$FUNCTION_NAME" --statement-id "eventbridge-work-hr-report-monthly" \
  --action lambda:InvokeFunction --principal events.amazonaws.com \
  --source-arn "arn:aws:events:$REGION:$AWS_ACCOUNT_ID:rule/$RULE_NAME" 2>/dev/null || true
$AWS events put-targets --rule "$RULE_NAME" --targets "Id=work-hr-report-monthly-target,Arn=$LAMBDA_ARN" >/dev/null

log "Done. Rule $RULE_NAME is $STATE; SEND_ENABLED=$SEND_ENABLED."
log "To go live (Dr. TJ's OK only): SEND_ENABLED=true bash $0, then: aws --region $REGION events enable-rule --name $RULE_NAME"
