#!/usr/bin/env bash
# deploy.sh — build, least-privilege IAM role, create/update Lambda, nightly EventBridge rule created DISABLED.
# Idempotent. Do not run without Dr. TJ's OK. Enabling the rule is a SEPARATE step (see end of script).
set -euo pipefail

FUNCTION_NAME="my4mlife-work-points-scorer"
ROLE_NAME="my4mlife-work-points-scorer-role"
RULE_NAME="work-points-scorer-nightly"
REGION="us-east-2"
AWS_ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
AWS="aws --region $REGION"
log() { echo "==> $*"; }
TBL="arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table"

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
POLICY=$(cat <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {"Effect":"Allow","Action":["logs:CreateLogGroup","logs:CreateLogStream","logs:PutLogEvents"],
     "Resource":"arn:aws:logs:$REGION:$AWS_ACCOUNT_ID:log-group:/aws/lambda/$FUNCTION_NAME:*"},
    {"Effect":"Allow","Action":["dynamodb:Scan"],"Resource":["$TBL/Users","$TBL/WorkOrg"]},
    {"Effect":"Allow","Action":["dynamodb:Query"],"Resource":["$TBL/Adherence","$TBL/AssessmentHistory","$TBL/WorkPoints","$TBL/WorkRewards/index/byUser"]},
    {"Effect":"Allow","Action":["dynamodb:PutItem"],"Resource":["$TBL/WorkPoints","$TBL/WorkRewards"]}
  ]
}
EOF
)
$AWS iam put-role-policy --role-name "$ROLE_NAME" --policy-name "${ROLE_NAME}-policy" --policy-document "$POLICY"
ROLE_ARN="arn:aws:iam::$AWS_ACCOUNT_ID:role/$ROLE_NAME"

log "Deploying Lambda $FUNCTION_NAME..."
ENV_VARS="Variables={USERS_TABLE=Users,ADHERENCE_TABLE=Adherence,ASSESSMENT_HISTORY_TABLE=AssessmentHistory,WORK_ORG_TABLE=WorkOrg,WORK_POINTS_TABLE=WorkPoints,WORK_REWARDS_TABLE=WorkRewards}"
if $AWS lambda get-function --function-name "$FUNCTION_NAME" >/dev/null 2>&1; then
  $AWS lambda update-function-code --function-name "$FUNCTION_NAME" --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" >/dev/null
  $AWS lambda wait function-updated --function-name "$FUNCTION_NAME"
  $AWS lambda update-function-configuration --runtime nodejs24.x --function-name "$FUNCTION_NAME" --environment "$ENV_VARS" >/dev/null
else
  sleep 8
  $AWS lambda create-function --function-name "$FUNCTION_NAME" --runtime nodejs24.x --role "$ROLE_ARN" \
    --handler handler.handler --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" --environment "$ENV_VARS" \
    --timeout 300 --memory-size 256 >/dev/null
fi
$AWS lambda wait function-active --function-name "$FUNCTION_NAME"
LAMBDA_ARN="arn:aws:lambda:$REGION:$AWS_ACCOUNT_ID:function:$FUNCTION_NAME"

log "Ensuring EventBridge rule $RULE_NAME (nightly 07:00 UTC) as DISABLED..."
# Only create/update the rule as DISABLED when it does not exist; never flip an enabled rule back or on here.
if ! $AWS events describe-rule --name "$RULE_NAME" >/dev/null 2>&1; then
  $AWS events put-rule --name "$RULE_NAME" --schedule-expression "cron(0 7 * * ? *)" --state DISABLED \
    --description "Nightly At Work participation points scorer. Enable only with Dr. TJ's OK." >/dev/null
fi
$AWS lambda add-permission --function-name "$FUNCTION_NAME" --statement-id "eventbridge-work-points-scorer" \
  --action lambda:InvokeFunction --principal events.amazonaws.com \
  --source-arn "arn:aws:events:$REGION:$AWS_ACCOUNT_ID:rule/$RULE_NAME" 2>/dev/null || true
$AWS events put-targets --rule "$RULE_NAME" --targets "Id=work-points-scorer-target,Arn=$LAMBDA_ARN" >/dev/null

log "Done. Rule $RULE_NAME is DISABLED. To enable later (Dr. TJ's OK): aws events enable-rule --name $RULE_NAME --region $REGION"
