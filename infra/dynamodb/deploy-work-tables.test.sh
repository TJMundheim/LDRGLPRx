#!/usr/bin/env bash
# Tests deploy-work-tables.sh --plan: names + key schemas, and no AWS call.
set -uo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
SCRIPT="$DIR/deploy-work-tables.sh"
FAIL=0
fail() { echo "FAIL: $*"; FAIL=1; }

[[ -f "$SCRIPT" ]] || { echo "FAIL: $SCRIPT does not exist"; exit 1; }

# Fake aws on PATH: any call is recorded and fails the test.
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
printf '#!/usr/bin/env bash\necho "$@" >> "%s/aws-calls"\nexit 1\n' "$TMP" > "$TMP/aws"
chmod +x "$TMP/aws"

OUT="$(PATH="$TMP:$PATH" bash "$SCRIPT" --plan 2>&1)"; RC=$?
[[ $RC -eq 0 ]] || fail "--plan exited $RC"
[[ ! -e "$TMP/aws-calls" ]] || fail "plan mode called aws: $(cat "$TMP/aws-calls")"
grep -qE '^[[:space:]]*aws ' <<<"$OUT" && fail "plan output has an executed aws line"

has() { grep -qF -- "$1" <<<"$OUT" || fail "plan missing: $1"; }
for t in AssessmentHistory WorkOrg WorkPoints WorkRewards WorkFamily WorkTeams; do has "Table: $t"; done
has "PK userId(S), SK takenAt(S)"
has "PK orgCode(S)"
has "PK userId(S), SK eventKey(S)"
has "PK rewardId(S)"
has "byStatus(PK status, SK earnedAt)"
has "byOrg(PK orgCode, SK status)"
has "byUser(PK userId, SK earnedAt)"
grep -qF '"IndexName": "byUser"' "$SCRIPT" || fail "script creates no byUser GSI"
has "PK code(S)"
has "byInviter(PK inviterId)"
has "PK orgCode(S), SK sk(S)"
has "PITR"
[[ $(grep -c 'Point-in-time recovery: ON' <<<"$OUT") -eq 3 ]] || fail "PITR must be ON for exactly 3 tables"
has "6 tables would be created"

[[ $FAIL -eq 0 ]] && echo "PASS" || exit 1
