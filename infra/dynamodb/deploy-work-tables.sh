#!/usr/bin/env bash
set -euo pipefail

# Provisions the My4MLife at Work app tables (idempotent, writes no data):
#   AssessmentHistory, WorkOrg, WorkPoints, WorkRewards, WorkFamily, WorkTeams
# Per docs/plan/at-work-app-additions-2026-12-05.md section 2.
#
# Usage:
#   ./infra/dynamodb/deploy-work-tables.sh           # execute (only on Dr. TJ's OK)
#   ./infra/dynamodb/deploy-work-tables.sh --plan    # dry-run summary, no AWS calls

REGION="us-east-2"
PROFILE="default"
AWS="aws --profile $PROFILE --region $REGION"

PLAN=0
if [[ "${1:-}" == "--plan" ]]; then
  PLAN=1
fi

log() { echo "==> $*"; }

plan_table() {
  local name="$1" keys="$2" gsis="$3" pitr="$4"
  echo "----------------------------------------"
  echo "Table: $name"
  echo "  Region:              $REGION"
  echo "  Billing:             PAY_PER_REQUEST (on-demand)"
  echo "  Deletion protection: ENABLED"
  echo "  Keys:                $keys"
  echo "  GSIs:                $gsis"
  echo "  Point-in-time recovery: $pitr (PITR)"
}

if [[ $PLAN -eq 1 ]]; then
  echo "DRY RUN — no AWS calls will be made."
  echo "Region: $REGION  |  Billing: PAY_PER_REQUEST  |  Deletion protection: ON"
  plan_table "AssessmentHistory" "PK userId(S), SK takenAt(S)" "none" "ON"
  plan_table "WorkOrg" "PK orgCode(S)" "none" "OFF"
  plan_table "WorkPoints" "PK userId(S), SK eventKey(S)" "none" "ON"
  plan_table "WorkRewards" "PK rewardId(S)" \
    "byStatus(PK status, SK earnedAt), byOrg(PK orgCode, SK status), byUser(PK userId, SK earnedAt)" "ON"
  plan_table "WorkFamily" "PK code(S)" "byInviter(PK inviterId)" "OFF"
  plan_table "WorkTeams" "PK orgCode(S), SK sk(S)" "none" "OFF"
  echo "----------------------------------------"
  echo "Plan complete. 6 tables would be created."
  exit 0
fi

# Real provisioning -----------------------------------------------------------
exists() {
  $AWS dynamodb describe-table --table-name "$1" >/dev/null 2>&1
}

# create_table NAME JSON PITR(0|1)
create_table() {
  local name="$1" cli_json="$2" pitr="$3" tmp
  if exists "$name"; then
    log "Table $name already exists — skipping."
    return 0
  fi
  log "Creating table $name..."
  tmp="$(mktemp)"
  echo "$cli_json" > "$tmp"
  $AWS dynamodb create-table --cli-input-json "file://$tmp" >/dev/null
  rm -f "$tmp"
  $AWS dynamodb wait table-exists --table-name "$name"
  $AWS dynamodb update-table --table-name "$name" \
    --deletion-protection-enabled >/dev/null
  if [[ "$pitr" == "1" ]]; then
    $AWS dynamodb update-continuous-backups --table-name "$name" \
      --point-in-time-recovery-specification PointInTimeRecoveryEnabled=true >/dev/null
  fi
  log "Table $name ready."
}

# ── AssessmentHistory (PITR) ─────────────────────────────────────────────────
create_table "AssessmentHistory" '{
  "TableName": "AssessmentHistory",
  "BillingMode": "PAY_PER_REQUEST",
  "AttributeDefinitions": [
    {"AttributeName": "userId",  "AttributeType": "S"},
    {"AttributeName": "takenAt", "AttributeType": "S"}
  ],
  "KeySchema": [
    {"AttributeName": "userId",  "KeyType": "HASH"},
    {"AttributeName": "takenAt", "KeyType": "RANGE"}
  ]
}' 1

# ── WorkOrg ──────────────────────────────────────────────────────────────────
create_table "WorkOrg" '{
  "TableName": "WorkOrg",
  "BillingMode": "PAY_PER_REQUEST",
  "AttributeDefinitions": [
    {"AttributeName": "orgCode", "AttributeType": "S"}
  ],
  "KeySchema": [
    {"AttributeName": "orgCode", "KeyType": "HASH"}
  ]
}' 0

# ── WorkPoints (PITR) ────────────────────────────────────────────────────────
create_table "WorkPoints" '{
  "TableName": "WorkPoints",
  "BillingMode": "PAY_PER_REQUEST",
  "AttributeDefinitions": [
    {"AttributeName": "userId",   "AttributeType": "S"},
    {"AttributeName": "eventKey", "AttributeType": "S"}
  ],
  "KeySchema": [
    {"AttributeName": "userId",   "KeyType": "HASH"},
    {"AttributeName": "eventKey", "KeyType": "RANGE"}
  ]
}' 1

# ── WorkRewards (PITR; GSIs byStatus, byOrg, byUser) ─────────────────────────
create_table "WorkRewards" '{
  "TableName": "WorkRewards",
  "BillingMode": "PAY_PER_REQUEST",
  "AttributeDefinitions": [
    {"AttributeName": "rewardId",  "AttributeType": "S"},
    {"AttributeName": "status",    "AttributeType": "S"},
    {"AttributeName": "earnedAt",  "AttributeType": "S"},
    {"AttributeName": "orgCode",   "AttributeType": "S"},
    {"AttributeName": "userId",    "AttributeType": "S"}
  ],
  "KeySchema": [
    {"AttributeName": "rewardId", "KeyType": "HASH"}
  ],
  "GlobalSecondaryIndexes": [
    {
      "IndexName": "byStatus",
      "KeySchema": [
        {"AttributeName": "status",   "KeyType": "HASH"},
        {"AttributeName": "earnedAt", "KeyType": "RANGE"}
      ],
      "Projection": {"ProjectionType": "ALL"}
    },
    {
      "IndexName": "byOrg",
      "KeySchema": [
        {"AttributeName": "orgCode", "KeyType": "HASH"},
        {"AttributeName": "status",  "KeyType": "RANGE"}
      ],
      "Projection": {"ProjectionType": "ALL"}
    },
    {
      "IndexName": "byUser",
      "KeySchema": [
        {"AttributeName": "userId",   "KeyType": "HASH"},
        {"AttributeName": "earnedAt", "KeyType": "RANGE"}
      ],
      "Projection": {"ProjectionType": "ALL"}
    }
  ]
}' 1

# ── WorkFamily (GSI byInviter) ───────────────────────────────────────────────
create_table "WorkFamily" '{
  "TableName": "WorkFamily",
  "BillingMode": "PAY_PER_REQUEST",
  "AttributeDefinitions": [
    {"AttributeName": "code",      "AttributeType": "S"},
    {"AttributeName": "inviterId", "AttributeType": "S"}
  ],
  "KeySchema": [
    {"AttributeName": "code", "KeyType": "HASH"}
  ],
  "GlobalSecondaryIndexes": [
    {
      "IndexName": "byInviter",
      "KeySchema": [{"AttributeName": "inviterId", "KeyType": "HASH"}],
      "Projection": {"ProjectionType": "ALL"}
    }
  ]
}' 0

# ── WorkTeams (sk = team#<teamId> or member#<teamId>#<userId>) ───────────────
create_table "WorkTeams" '{
  "TableName": "WorkTeams",
  "BillingMode": "PAY_PER_REQUEST",
  "AttributeDefinitions": [
    {"AttributeName": "orgCode", "AttributeType": "S"},
    {"AttributeName": "sk",      "AttributeType": "S"}
  ],
  "KeySchema": [
    {"AttributeName": "orgCode", "KeyType": "HASH"},
    {"AttributeName": "sk",      "KeyType": "RANGE"}
  ]
}' 0

log "All work tables provisioned in $REGION."
