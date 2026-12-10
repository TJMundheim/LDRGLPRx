#!/usr/bin/env bash
# deploy.sh — build and deploy my4mlife-work-race-weekly with SEND_ENABLED=false and the weekly
# EventBridge rule (Monday 14:00 UTC) DISABLED. Idempotent. Do not run without TJ's OK.
# Use --plan to print the steps without calling AWS.
set -euo pipefail

FUNCTION_NAME="my4mlife-work-race-weekly"
ROLE_NAME="my4mlife-work-race-weekly-role"
RULE_NAME="my4mlife-work-race-weekly-monday"
REGION="us-east-2"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
AWS="aws --region $REGION"
log() { echo "==> $*"; }

if [ "${1:-}" = "--plan" ]; then
  log "PLAN: build, role $ROLE_NAME (Users GetItem, WorkOrg Scan, WorkTeams Query, Adherence Query, invoke my4mlife-email-sender),"
  log "PLAN: Lambda $FUNCTION_NAME (SEND_ENABLED=false, 30-day logs), rule $RULE_NAME cron(0 14 ? * MON *) created DISABLED."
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
T="arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table"
POLICY=$(cat <<POL
{
  "Version": "2012-10-17",
  "Statement": [
    {"Effect":"Allow","Action":["logs:CreateLogGroup","logs:CreateLogStream","logs:PutLogEvents"],
     "Resource":"arn:aws:logs:$REGION:$AWS_ACCOUNT_ID:log-group:/aws/lambda/$FUNCTION_NAME:*"},
    {"Effect":"Allow","Action":["dynamodb:GetItem"],"Resource":"$T/Users"},
    {"Effect":"Allow","Action":["dynamodb:Scan"],"Resource":"$T/WorkOrg"},
    {"Effect":"Allow","Action":["dynamodb:Query"],"Resource":["$T/WorkTeams","$T/Adherence"]},
    {"Effect":"Allow","Action":["lambda:InvokeFunction"],
     "Resource":"arn:aws:lambda:$REGION:$AWS_ACCOUNT_ID:function:my4mlife-email-sender"}
  ]
}
POL
)
$AWS iam put-role-policy --role-name "$ROLE_NAME" --policy-name "${ROLE_NAME}-policy" --policy-document "$POLICY"
ROLE_ARN="arn:aws:iam::$AWS_ACCOUNT_ID:role/$ROLE_NAME"

log "Deploying Lambda $FUNCTION_NAME (SEND_ENABLED=false)..."
# CHALLENGE_METRIC defaults to steps, same as the boards: no race email unless the race is on.
SEND="false"; METRIC="${CHALLENGE_METRIC:-steps}"; CSTART="${CHALLENGE_START:-}"; CEND="${CHALLENGE_END:-}"
build_env() { echo "Variables={SEND_ENABLED=$SEND,CHALLENGE_METRIC=$METRIC${CSTART:+,CHALLENGE_START=$CSTART}${CEND:+,CHALLENGE_END=$CEND}}"; }
if $AWS lambda get-function --function-name "$FUNCTION_NAME" >/dev/null 2>&1; then
  $AWS lambda update-function-code --function-name "$FUNCTION_NAME" --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" >/dev/null
  $AWS lambda wait function-updated --function-name "$FUNCTION_NAME"
  # Never flip an already-enabled send flag back; keep the live challenge settings on redeploy.
  cur() { $AWS lambda get-function-configuration --function-name "$FUNCTION_NAME" --query "Environment.Variables.$1" --output text; }
  [ "$(cur SEND_ENABLED)" = "true" ] && SEND="true"
  for k in CHALLENGE_METRIC CHALLENGE_START CHALLENGE_END; do v="$(cur $k)"; [ "$v" != "None" ] && printf -v "$k" '%s' "$v"; done
  METRIC="$CHALLENGE_METRIC"; CSTART="${CHALLENGE_START:-}"; CEND="${CHALLENGE_END:-}"
  $AWS lambda update-function-configuration --runtime nodejs24.x --function-name "$FUNCTION_NAME" --environment "$(build_env)" >/dev/null
else
  sleep 8
  $AWS lambda create-function --function-name "$FUNCTION_NAME" --runtime nodejs24.x --role "$ROLE_ARN" \
    --handler handler.handler --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" --environment "$(build_env)" \
    --timeout 300 --memory-size 256 >/dev/null
fi
$AWS lambda wait function-active --function-name "$FUNCTION_NAME"
# No async retries: a timeout must never resend the whole batch. put- is idempotent.
$AWS lambda put-function-event-invoke-config --function-name "$FUNCTION_NAME" --maximum-retry-attempts 0 >/dev/null
FN_ARN="arn:aws:lambda:$REGION:$AWS_ACCOUNT_ID:function:$FUNCTION_NAME"
$AWS logs create-log-group --log-group-name "/aws/lambda/$FUNCTION_NAME" >/dev/null 2>&1 || true
$AWS logs put-retention-policy --log-group-name "/aws/lambda/$FUNCTION_NAME" --retention-in-days 30

log "Ensuring weekly rule $RULE_NAME (DISABLED)..."
# put-rule would reset the state, so only create it when missing; an enabled rule stays as is.
if ! $AWS events describe-rule --name "$RULE_NAME" >/dev/null 2>&1; then
  $AWS events put-rule --name "$RULE_NAME" --schedule-expression "cron(0 14 ? * MON *)" --state DISABLED \
    --description "Weekly Texas race team email. Created DISABLED." >/dev/null
fi
$AWS lambda add-permission --function-name "$FUNCTION_NAME" --statement-id eventbridge-work-race-weekly \
  --action lambda:InvokeFunction --principal events.amazonaws.com \
  --source-arn "arn:aws:events:$REGION:$AWS_ACCOUNT_ID:rule/$RULE_NAME" >/dev/null 2>&1 || true
$AWS events put-targets --rule "$RULE_NAME" --targets "Id=work-race-weekly-target,Arn=$FN_ARN" >/dev/null

log "Deployed with sending OFF and the rule DISABLED. Only with TJ's OK:"
log "  1) set SEND_ENABLED=true on $FUNCTION_NAME   2) aws events enable-rule --name $RULE_NAME --region $REGION"
