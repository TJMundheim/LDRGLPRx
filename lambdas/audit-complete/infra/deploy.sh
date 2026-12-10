#!/usr/bin/env bash
# deploy.sh — build, provision IAM role, create/update Lambda, wire HTTP API route.
# Idempotent. Run from any directory.
set -euo pipefail

FUNCTION_NAME="my4mlife-audit-complete"
ROLE_NAME="my4mlife-audit-complete-role"
REGION="us-east-2"
AWS_ACCOUNT_ID="879696522760"
CONTACT_TABLE="Contact"
API_ID="v9svm8ds74"
EMAIL_SENDER_FN="my4mlife-email-sender"
COORDINATOR_BRIEF_FN="my4mlife-coordinator-brief"
NURTURE_QUEUE_NAME="my4mlife-nurture-queue"
PATIENT_RECORDS_TABLE="PatientRecords"

# Weekly Monday Zoom time shown in the talk welcome email (e.g. "7:00 PM CT").
# Set it here or export ZOOM_TIME before running. Deploy is refused while TBD.
ZOOM_TIME="${ZOOM_TIME:-7 p.m. Central}"
if [[ -z "${ZOOM_TIME// /}" || "$(echo "$ZOOM_TIME" | tr '[:lower:]' '[:upper:]')" == "TBD" ]]; then
  echo "ERROR: ZOOM_TIME is unset or TBD. Set the Monday Zoom time (e.g. ZOOM_TIME='7:00 PM CT' bash $0) before deploying." >&2
  exit 1
fi
if [[ "$ZOOM_TIME" =~ [,={}\"] ]]; then
  echo "ERROR: ZOOM_TIME must not contain , = { } or quotes (breaks Lambda env shorthand): $ZOOM_TIME" >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
AWS="aws --region $REGION"

log() { echo "==> $*"; }

# ── 1. Build ──────────────────────────────────────────────────────────────────
log "Installing dependencies..."
cd "$SCRIPT_DIR"
pnpm install --frozen-lockfile

log "Building with esbuild..."
pnpm build

log "Packaging dist/handler.zip..."
cd "$SCRIPT_DIR/dist"
rm -f handler.zip
zip -q handler.zip handler.js
cd "$SCRIPT_DIR"

# ── 2. IAM role ───────────────────────────────────────────────────────────────
log "Ensuring IAM role $ROLE_NAME..."
TRUST_DOC='{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}'

if ! $AWS iam get-role --role-name "$ROLE_NAME" >/dev/null 2>&1; then
  $AWS iam create-role --role-name "$ROLE_NAME" --assume-role-policy-document "$TRUST_DOC" >/dev/null
  log "Role created."
fi

INLINE_POLICY=$(cat <<EOF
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
      "Action": ["dynamodb:UpdateItem","dynamodb:PutItem"],
      "Resource": [
        "arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/$CONTACT_TABLE",
        "arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/Users"
      ]
    },
    {
      "Effect": "Allow",
      "Action": ["dynamodb:GetItem"],
      "Resource": "arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/Users"
    },
    {
      "Effect": "Allow",
      "Action": ["dynamodb:PutItem"],
      "Resource": "arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/AssessmentHistory"
    },
    {
      "Effect": "Allow",
      "Action": ["dynamodb:GetItem"],
      "Resource": "arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/WorkFamily"
    },
    {
      "Effect": "Allow",
      "Action": ["dynamodb:GetItem","dynamodb:Scan"],
      "Resource": "arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/WorkOrg"
    },
    {
      "Effect": "Allow",
      "Action": ["cognito-idp:AdminGetUser","cognito-idp:AdminCreateUser"],
      "Resource": "arn:aws:cognito-idp:$REGION:$AWS_ACCOUNT_ID:userpool/us-east-2_kIpKnr17R"
    },
    {
      "Effect": "Allow",
      "Action": ["sqs:SendMessage"],
      "Resource": "arn:aws:sqs:$REGION:$AWS_ACCOUNT_ID:$NURTURE_QUEUE_NAME"
    },
    {
      "Effect": "Allow",
      "Action": ["lambda:InvokeFunction"],
      "Resource": "arn:aws:lambda:$REGION:$AWS_ACCOUNT_ID:function:$EMAIL_SENDER_FN"
    },
    {
      "Effect": "Allow",
      "Action": ["lambda:InvokeFunction"],
      "Resource": "arn:aws:lambda:$REGION:$AWS_ACCOUNT_ID:function:$COORDINATOR_BRIEF_FN"
    },
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject"],
      "Resource": "arn:aws:s3:::my4mlife-digital-fulfillment/*"
    },
    {
      "Effect": "Allow",
      "Action": ["dynamodb:Query","dynamodb:GetItem"],
      "Resource": "arn:aws:dynamodb:$REGION:$AWS_ACCOUNT_ID:table/$PATIENT_RECORDS_TABLE"
    }
  ]
}
EOF
)

$AWS iam put-role-policy \
  --role-name "$ROLE_NAME" \
  --policy-name "${ROLE_NAME}-policy" \
  --policy-document "$INLINE_POLICY"
log "Role policy updated."

ROLE_ARN="arn:aws:iam::$AWS_ACCOUNT_ID:role/$ROLE_NAME"

# ── 3. Lambda create or update ────────────────────────────────────────────────
log "Deploying Lambda $FUNCTION_NAME..."
NURTURE_QUEUE_URL="https://sqs.$REGION.amazonaws.com/$AWS_ACCOUNT_ID/$NURTURE_QUEUE_NAME"
ENV_VARS="Variables={CONTACT_TABLE=$CONTACT_TABLE,USER_PROFILE_TABLE=Users,COGNITO_USER_POOL_ID=us-east-2_kIpKnr17R,EMAIL_SENDER_FN=$EMAIL_SENDER_FN,COORDINATOR_BRIEF_FN=$COORDINATOR_BRIEF_FN,NURTURE_QUEUE_URL=$NURTURE_QUEUE_URL,DIGITAL_FULFILLMENT_BUCKET=my4mlife-digital-fulfillment,PROTEGE_BOOK_S3_KEY=begin-with-the-end-in-mind.pdf,WORK_BOOK_S3_KEY=at-work/My4MLife-Wellness-at-Work.pdf,PROTEGE_WORKBOOK_S3_KEY=the-logbook-month1.pdf,PATIENT_RECORDS_TABLE=$PATIENT_RECORDS_TABLE,COORDINATOR_MODE=true,ZOOM_TIME=$ZOOM_TIME}"

if $AWS lambda get-function --function-name "$FUNCTION_NAME" >/dev/null 2>&1; then
  $AWS lambda update-function-code \
    --function-name "$FUNCTION_NAME" \
    --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" >/dev/null
  $AWS lambda wait function-updated --function-name "$FUNCTION_NAME"
  $AWS lambda update-function-configuration \
    --runtime nodejs24.x \
    --function-name "$FUNCTION_NAME" \
    --environment "$ENV_VARS" >/dev/null
  log "Lambda updated."
else
  sleep 8
  $AWS lambda create-function \
    --function-name "$FUNCTION_NAME" \
    --runtime nodejs24.x \
    --role "$ROLE_ARN" \
    --handler handler.handler \
    --zip-file "fileb://$SCRIPT_DIR/dist/handler.zip" \
    --environment "$ENV_VARS" \
    --timeout 15 \
    --memory-size 256 >/dev/null
  log "Lambda created."
fi

$AWS lambda wait function-active --function-name "$FUNCTION_NAME"

# ── 4. HTTP API route ─────────────────────────────────────────────────────────
log "Wiring HTTP API route POST /api/audit-complete..."
ROUTE_KEY="POST /api/audit-complete"

EXISTING_ROUTE=$($AWS apigatewayv2 get-routes --api-id "$API_ID" \
  --query "Items[?RouteKey=='$ROUTE_KEY'].RouteId | [0]" --output text | tr '\t' '\n' | grep -v -e '^None$' -e '^$' | head -n 1 || true)

if [[ "$EXISTING_ROUTE" != "None" && -n "$EXISTING_ROUTE" ]]; then
  log "Route already exists ($EXISTING_ROUTE). Skipping."
else
  LAMBDA_ARN="arn:aws:lambda:$REGION:$AWS_ACCOUNT_ID:function:$FUNCTION_NAME"

  $AWS lambda add-permission \
    --function-name "$FUNCTION_NAME" \
    --statement-id "apigateway-audit-complete" \
    --action "lambda:InvokeFunction" \
    --principal "apigateway.amazonaws.com" \
    --source-arn "arn:aws:execute-api:$REGION:$AWS_ACCOUNT_ID:$API_ID/*/*/api/audit-complete" \
    2>/dev/null || true

  INTEGRATION_ID=$($AWS apigatewayv2 create-integration \
    --api-id "$API_ID" \
    --integration-type AWS_PROXY \
    --integration-uri "$LAMBDA_ARN" \
    --payload-format-version "2.0" \
    --query "IntegrationId" --output text)

  $AWS apigatewayv2 create-route \
    --api-id "$API_ID" \
    --route-key "$ROUTE_KEY" \
    --target "integrations/$INTEGRATION_ID" >/dev/null
  log "Route created: $ROUTE_KEY -> $INTEGRATION_ID"
fi

log "Done. Endpoint: https://$API_ID.execute-api.$REGION.amazonaws.com/api/audit-complete"
