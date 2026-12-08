#!/usr/bin/env bash
# deploy.sh — build, IAM role, Lambda, public HTTP API route GET /api/work/org. Idempotent.
# Pattern: lambdas/work-org-signup/infra/deploy.sh. Do not run without TJ's OK.
# Needs the WorkOrg table to exist already. Read-only: the role can only GetItem on WorkOrg.
set -euo pipefail

FUNCTION_NAME="my4mlife-work-org-public"
ROLE_NAME="my4mlife-work-org-public-role"
REGION="us-east-2"
AWS_ACCOUNT_ID="879696522760"
ORG_TABLE="WorkOrg"
API_ID="v9svm8ds74"
ROUTE_PATH="/api/work/org"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
AWS="aws --region $REGION"
log() { echo "==> $*"; }
first_id() { tr '\t' '\n' | grep -v -e '^None$' -e '^$' | head -n 1 || true; }

log "Installing, testing, building..."
cd "$SCRIPT_DIR"
pnpm install --frozen-lockfile
pnpm test
pnpm build
(cd "$SCRIPT_DIR/dist" && rm -f handler.zip && zip -q handler.zip handler.js)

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
    {"Effect":"Allow","Action":["dynamodb:GetItem"],
     "Resource":"arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/$ORG_TABLE"}
  ]
}
EOF
)
$AWS iam put-role-policy --role-name "$ROLE_NAME" --policy-name "${ROLE_NAME}-policy" --policy-document "$POLICY"
ROLE_ARN="arn:aws:iam::$AWS_ACCOUNT_ID:role/$ROLE_NAME"

log "Deploying Lambda $FUNCTION_NAME..."
ENV_VARS="Variables={WORK_ORG_TABLE=$ORG_TABLE}"
if $AWS lambda get-function --function-name "$FUNCTION_NAME" >/dev/null 2>&1; then
  $AWS lambda update-function-code --function-name "$FUNCTION_NAME" --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" >/dev/null
  $AWS lambda wait function-updated --function-name "$FUNCTION_NAME"
  $AWS lambda update-function-configuration --runtime nodejs24.x --function-name "$FUNCTION_NAME" --environment "$ENV_VARS" --timeout 5 >/dev/null
else
  sleep 8
  $AWS lambda create-function --function-name "$FUNCTION_NAME" --runtime nodejs24.x --role "$ROLE_ARN" \
    --handler handler.handler --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" --environment "$ENV_VARS" \
    --timeout 5 --memory-size 128 >/dev/null
fi
$AWS lambda wait function-active --function-name "$FUNCTION_NAME"

log "Wiring public route GET $ROUTE_PATH..."
LAMBDA_ARN="arn:aws:lambda:$REGION:$AWS_ACCOUNT_ID:function:$FUNCTION_NAME"
STATEMENT_ID="apigateway-work-org-public"
if ! $AWS lambda get-policy --function-name "$FUNCTION_NAME" --query Policy --output text 2>/dev/null | grep -q "$STATEMENT_ID"; then
  $AWS lambda add-permission --function-name "$FUNCTION_NAME" --statement-id "$STATEMENT_ID" \
    --action lambda:InvokeFunction --principal apigateway.amazonaws.com \
    --source-arn "arn:aws:execute-api:$REGION:$AWS_ACCOUNT_ID:$API_ID/*/GET$ROUTE_PATH" >/dev/null
fi
INTEGRATION_ID=$($AWS apigatewayv2 get-integrations --api-id "$API_ID" \
  --query "Items[?IntegrationUri=='$LAMBDA_ARN'].IntegrationId" --output text | first_id)
if [[ -z "$INTEGRATION_ID" ]]; then
  INTEGRATION_ID=$($AWS apigatewayv2 create-integration --api-id "$API_ID" --integration-type AWS_PROXY \
    --integration-uri "$LAMBDA_ARN" --payload-format-version 2.0 --query IntegrationId --output text)
fi
for METHOD in GET; do
  ROUTE_KEY="$METHOD $ROUTE_PATH"
  EXISTING=$($AWS apigatewayv2 get-routes --api-id "$API_ID" --query "Items[?RouteKey=='$ROUTE_KEY'].RouteId" --output text | first_id)
  if [[ -z "$EXISTING" ]]; then
    $AWS apigatewayv2 create-route --api-id "$API_ID" --route-key "$ROUTE_KEY" --target "integrations/$INTEGRATION_ID" >/dev/null
    log "Route created: $ROUTE_KEY"
  fi
done
log "Log retention 30 days for /aws/lambda/$FUNCTION_NAME..."
LOG_GROUP="/aws/lambda/$FUNCTION_NAME"
$AWS logs create-log-group --log-group-name "$LOG_GROUP" 2>&1 | grep -v -i "ResourceAlreadyExistsException" || true
$AWS logs put-retention-policy --log-group-name "$LOG_GROUP" --retention-in-days 30

log "Checking CORS (read-only; this script never changes the shared API's CORS)..."
CORS_JSON=$($AWS apigatewayv2 get-api --api-id "$API_ID" --query CorsConfiguration --output json)
log "Current CORS: $CORS_JSON"
echo "NOTE: a simple GET already receives access-control-allow-origin with today's settings. If browsers on www.my4mlife.com ever block the join page lookup, review the API CORS by hand." >&2
log "Done. Endpoint: https://$API_ID.execute-api.$REGION.amazonaws.com$ROUTE_PATH?code=<code>"
log "Then deploy the website (it uses PUBLIC_WORK_SIGNUP_API_URL, same base as signup)."
