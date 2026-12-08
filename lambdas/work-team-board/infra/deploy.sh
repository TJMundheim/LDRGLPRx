#!/usr/bin/env bash
# deploy.sh — build, provision IAM role, create/update Lambda, wire JWT-authed routes
# GET /api/work/team-board and POST /api/work/team. Idempotent. Do not run without TJ's OK.
set -euo pipefail

FUNCTION_NAME="my4mlife-work-team-board"
ROLE_NAME="my4mlife-work-team-board-role"
REGION="us-east-2"
AWS_ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
API_ID="v9svm8ds74"
POOL_ID="us-east-2_kIpKnr17R"
# Challenge window (ISO dates). Leave empty to default to the current calendar month.
CHALLENGE_START="${CHALLENGE_START:-}"
CHALLENGE_END="${CHALLENGE_END:-}"
# Active challenge: steps (default) | sleep | water | texas (Texas map race, valid now). Invalid values fall back to steps in the Lambda.
CHALLENGE_METRIC="${CHALLENGE_METRIC:-steps}"
ROUTES=("GET /api/work/team-board" "POST /api/work/team")

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
AWS="aws --region $REGION"
log() { echo "==> $*"; }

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
    {"Effect":"Allow","Action":["dynamodb:GetItem"],
     "Resource":"arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/Users"},
    {"Effect":"Allow","Action":["dynamodb:Query"],
     "Resource":"arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/Adherence"},
    {"Effect":"Allow","Action":["dynamodb:Query","dynamodb:PutItem","dynamodb:DeleteItem"],
     "Resource":"arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/WorkTeams"},
    {"Effect":"Allow","Action":["dynamodb:Scan"],
     "Resource":"arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/WorkOrg"}
  ]
}
EOF
)
$AWS iam put-role-policy --role-name "$ROLE_NAME" --policy-name "${ROLE_NAME}-policy" --policy-document "$POLICY"
ROLE_ARN="arn:aws:iam::$AWS_ACCOUNT_ID:role/$ROLE_NAME"

log "Deploying Lambda $FUNCTION_NAME..."
ENV_VARS="Variables={USERS_TABLE=Users,ADHERENCE_TABLE=Adherence,TEAMS_TABLE=WorkTeams,CHALLENGE_START=$CHALLENGE_START,CHALLENGE_END=$CHALLENGE_END,CHALLENGE_METRIC=$CHALLENGE_METRIC}"
if $AWS lambda get-function --function-name "$FUNCTION_NAME" >/dev/null 2>&1; then
  $AWS lambda update-function-code --function-name "$FUNCTION_NAME" --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" >/dev/null
  $AWS lambda wait function-updated --function-name "$FUNCTION_NAME"
  $AWS lambda update-function-configuration --runtime nodejs24.x --function-name "$FUNCTION_NAME" --environment "$ENV_VARS" >/dev/null
else
  sleep 8
  $AWS lambda create-function --function-name "$FUNCTION_NAME" --runtime nodejs24.x --role "$ROLE_ARN" \
    --handler handler.handler --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" --environment "$ENV_VARS" \
    --timeout 29 --memory-size 256 >/dev/null
fi
$AWS lambda wait function-active --function-name "$FUNCTION_NAME"
FN_ARN="arn:aws:lambda:$REGION:$AWS_ACCOUNT_ID:function:$FUNCTION_NAME"

log "Ensuring Cognito JWT authorizer..."
POOL_CLIENT_ID="$($AWS cognito-idp list-user-pool-clients --user-pool-id "$POOL_ID" --query 'UserPoolClients[0].ClientId' --output text)"
ISSUER="https://cognito-idp.$REGION.amazonaws.com/$POOL_ID"
AUTH_ID="$($AWS apigatewayv2 get-authorizers --api-id "$API_ID" --query "Items[?Name=='CognitoJwt'].AuthorizerId | [0]" --output text)"
if [ -z "$AUTH_ID" ] || [ "$AUTH_ID" = "None" ]; then
  AUTH_ID="$($AWS apigatewayv2 create-authorizer --api-id "$API_ID" --name CognitoJwt --authorizer-type JWT \
    --identity-source '$request.header.Authorization' \
    --jwt-configuration "Issuer=${ISSUER},Audience=[\"${POOL_CLIENT_ID}\"]" --query 'AuthorizerId' --output text)"
fi

log "Wiring routes with JWT authorizer..."
$AWS lambda remove-permission --function-name "$FUNCTION_NAME" --statement-id apigw-work-team-board >/dev/null 2>&1 || true
$AWS lambda add-permission --function-name "$FUNCTION_NAME" --statement-id apigw-work-team-board \
  --action lambda:InvokeFunction --principal apigateway.amazonaws.com \
  --source-arn "arn:aws:execute-api:$REGION:$AWS_ACCOUNT_ID:$API_ID/*/*/api/work/*" >/dev/null

INTEG_ID="$($AWS apigatewayv2 get-integrations --api-id "$API_ID" --query "Items[?IntegrationUri=='$FN_ARN'].IntegrationId | [0]" --output text | tr '\t' '\n' | grep -v -e '^None$' -e '^$' | head -n 1 || true)"
if [ -z "$INTEG_ID" ]; then
  INTEG_ID="$($AWS apigatewayv2 create-integration --api-id "$API_ID" --integration-type AWS_PROXY \
    --integration-uri "$FN_ARN" --payload-format-version 2.0 --query IntegrationId --output text)"
fi
for ROUTE_KEY in "${ROUTES[@]}"; do
  ROUTE_ID="$($AWS apigatewayv2 get-routes --api-id "$API_ID" --query "Items[?RouteKey=='$ROUTE_KEY'].RouteId | [0]" --output text | tr '\t' '\n' | grep -v -e '^None$' -e '^$' | head -n 1 || true)"
  if [ -z "$ROUTE_ID" ]; then
    $AWS apigatewayv2 create-route --api-id "$API_ID" --route-key "$ROUTE_KEY" --target "integrations/$INTEG_ID" \
      --authorization-type JWT --authorizer-id "$AUTH_ID" >/dev/null
  else
    $AWS apigatewayv2 update-route --api-id "$API_ID" --route-id "$ROUTE_ID" --target "integrations/$INTEG_ID" \
      --authorization-type JWT --authorizer-id "$AUTH_ID" >/dev/null
  fi
done
log "Done. https://$API_ID.execute-api.$REGION.amazonaws.com/api/work/team-board"
