#!/usr/bin/env bash

set -Eeuo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1:3069}"
SMOKE_EMAIL="${SMOKE_EMAIL:-smoke.messaging.a@example.com}"
SMOKE_PASSWORD="${SMOKE_PASSWORD:-SmokePass123A}"
COOKIE_JAR="${COOKIE_JAR:-/tmp/messaging-smoke.cookies}"
SMOKE_MODE="${SMOKE_MODE:-full}"

require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Error: required command '$1' not found"
    exit 1
  fi
}

require_cmd curl
require_cmd node
require_cmd python3

request_json() {
  local method="$1"
  local url="$2"
  local data="${3:-}"
  local content_type="${4:-application/json}"
  local tmp status body

  tmp="$(mktemp)"
  if [ -n "$data" ]; then
    status="$(curl -sS -o "$tmp" -w "%{http_code}" -b "$COOKIE_JAR" -c "$COOKIE_JAR" -X "$method" "$url" -H "Content-Type: $content_type" --data "$data")"
  else
    status="$(curl -sS -o "$tmp" -w "%{http_code}" -b "$COOKIE_JAR" -c "$COOKIE_JAR" -X "$method" "$url")"
  fi

  body="$(cat "$tmp")"
  rm -f "$tmp"

  if [ "$status" -lt 200 ] || [ "$status" -ge 300 ]; then
    echo "Error: $method $url returned HTTP $status"
    echo "$body"
    exit 1
  fi

  python3 - "$body" <<'PY' >/dev/null
import json, sys
json.loads(sys.argv[1])
PY

  echo "$body"
}

assert_json_expr() {
  local json_input="$1"
  local expr="$2"
  local message="$3"

  python3 - "$json_input" "$expr" "$message" <<'PY'
import json, sys

d = json.loads(sys.argv[1])
expr = sys.argv[2]
message = sys.argv[3]

ok = bool(eval(expr, {}, {"d": d}))
if not ok:
    print(f"Assertion failed: {message}", file=sys.stderr)
    raise SystemExit(1)
PY
}

if [ "$SMOKE_MODE" != "full" ] && [ "$SMOKE_MODE" != "readonly" ]; then
  echo "Error: invalid SMOKE_MODE '$SMOKE_MODE' (expected 'full' or 'readonly')"
  exit 1
fi

rm -f "$COOKIE_JAR"

echo "[1/7] Getting CSRF token..."
CSRF_RESPONSE="$(request_json GET "$BASE_URL/api/auth/csrf")"
CSRF_TOKEN="$(printf '%s' "$CSRF_RESPONSE" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);process.stdout.write(j.csrfToken||'')})")"

if [ -z "$CSRF_TOKEN" ]; then
  echo "Error: failed to fetch CSRF token"
  exit 1
fi

echo "[2/7] Signing in as $SMOKE_EMAIL..."
AUTH_TMP="$(mktemp)"
AUTH_STATUS="$(curl -sS -o "$AUTH_TMP" -w "%{http_code}" -b "$COOKIE_JAR" -c "$COOKIE_JAR" -X POST "$BASE_URL/api/auth/callback/credentials" \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  --data-urlencode "email=$SMOKE_EMAIL" \
  --data-urlencode "password=$SMOKE_PASSWORD" \
  --data-urlencode "csrfToken=$CSRF_TOKEN" \
  --data-urlencode "callbackUrl=$BASE_URL/messaging" \
  --data-urlencode 'json=true')"
AUTH_BODY="$(cat "$AUTH_TMP")"
rm -f "$AUTH_TMP"

if [ "$AUTH_STATUS" -lt 200 ] || [ "$AUTH_STATUS" -ge 400 ]; then
  echo "Error: credentials callback returned HTTP $AUTH_STATUS"
  echo "$AUTH_BODY"
  exit 1
fi

SESSION_JSON="$(request_json GET "$BASE_URL/api/auth/session")"
SESSION_USER_ID="$(printf '%s' "$SESSION_JSON" | python3 -c "import json,sys;d=json.load(sys.stdin);print((d.get('user') or {}).get('id',''))")"

if [ -z "$SESSION_USER_ID" ]; then
  echo "Error: sign-in did not produce an authenticated session"
  echo "$SESSION_JSON"
  exit 1
fi

echo "Authenticated userId: $SESSION_USER_ID"

echo "[3/7] Resolving conversation/message IDs..."
CONVERSATIONS_JSON="$(curl -s -b "$COOKIE_JAR" "$BASE_URL/api/messaging/conversations?includeArchived=true")"
CONVERSATION_ID="$(printf '%s' "$CONVERSATIONS_JSON" | python3 -c "import json,sys;d=json.load(sys.stdin);cs=d.get('conversations') or [];print((cs[0] or {}).get('id','') if cs else '')")"

if [ -z "$CONVERSATION_ID" ]; then
  echo "Error: no conversation found for authenticated user"
  echo "$CONVERSATIONS_JSON"
  exit 1
fi

MESSAGES_JSON="$(curl -s -b "$COOKIE_JAR" "$BASE_URL/api/messaging/conversations/$CONVERSATION_ID/messages")"
MESSAGE_ID="$(printf '%s' "$MESSAGES_JSON" | python3 -c "import json,sys;d=json.load(sys.stdin);ms=d.get('messages') or [];print((ms[0] or {}).get('id','') if ms else '')")"

if [ -z "$MESSAGE_ID" ]; then
  echo "Error: no message found in conversation $CONVERSATION_ID"
  echo "$MESSAGES_JSON"
  exit 1
fi

echo "Using conversationId=$CONVERSATION_ID"
echo "Using messageId=$MESSAGE_ID"

assert_json_expr "$CONVERSATIONS_JSON" "'conversations' in d and isinstance(d['conversations'], list)" "messaging conversations response missing conversations[]"
assert_json_expr "$MESSAGES_JSON" "'messages' in d and isinstance(d['messages'], list)" "conversation messages response missing messages[]"

if [ "$SMOKE_MODE" = "readonly" ]; then
  echo "Readonly mode enabled: non-mutating checks only."

  echo "[4/7] Messaging conversations read checks..."
  CONV_DEFAULT="$(request_json GET "$BASE_URL/api/messaging/conversations")"
  CONV_ALL="$(request_json GET "$BASE_URL/api/messaging/conversations?includeArchived=true")"

  assert_json_expr "$CONV_DEFAULT" "'conversations' in d and isinstance(d['conversations'], list)" "default messaging conversations missing conversations[]"
  assert_json_expr "$CONV_ALL" "'conversations' in d and isinstance(d['conversations'], list)" "includeArchived conversations missing conversations[]"

  echo "$CONV_DEFAULT"
  echo "$CONV_ALL"

  echo "[5/7] Conversation messages read check..."
  MESSAGES_READONLY="$(request_json GET "$BASE_URL/api/messaging/conversations/$CONVERSATION_ID/messages")"
  assert_json_expr "$MESSAGES_READONLY" "'messages' in d and isinstance(d['messages'], list)" "readonly messages response missing messages[]"
  echo "$MESSAGES_READONLY"

  echo "[6/7] Reactions read check..."
  REACTION_GET="$(request_json GET "$BASE_URL/api/messaging/messages/$MESSAGE_ID/reactions")"
  assert_json_expr "$REACTION_GET" "'reactions' in d and isinstance(d['reactions'], list)" "readonly reactions response missing reactions[]"
  echo "$REACTION_GET"

  echo "[7/7] Legacy endpoint parity check..."
  LEGACY_DEFAULT="$(request_json GET "$BASE_URL/api/conversations")"
  LEGACY_ALL="$(request_json GET "$BASE_URL/api/conversations?includeArchived=true")"

  assert_json_expr "$LEGACY_DEFAULT" "'conversations' in d and isinstance(d['conversations'], list)" "legacy default response missing conversations[]"
  assert_json_expr "$LEGACY_ALL" "'conversations' in d and isinstance(d['conversations'], list)" "legacy includeArchived response missing conversations[]"

  echo "$LEGACY_DEFAULT"
  echo "$LEGACY_ALL"

  echo "Messaging smoke checks completed (readonly mode)."
  exit 0
fi

echo "[4/7] Archive/unarchive checks..."
ARCHIVE_POST="$(request_json POST "$BASE_URL/api/messaging/conversations/$CONVERSATION_ID/archive")"
ARCHIVE_GET_DEFAULT="$(request_json GET "$BASE_URL/api/messaging/conversations")"
ARCHIVE_GET_ALL="$(request_json GET "$BASE_URL/api/messaging/conversations?includeArchived=true")"
ARCHIVE_DELETE="$(request_json DELETE "$BASE_URL/api/messaging/conversations/$CONVERSATION_ID/archive")"

assert_json_expr "$ARCHIVE_POST" "d.get('success') is True and d.get('archived') is True" "archive POST did not report success=true and archived=true"
assert_json_expr "$ARCHIVE_GET_DEFAULT" "'conversations' in d and isinstance(d['conversations'], list)" "archive default list missing conversations[]"
assert_json_expr "$ARCHIVE_GET_ALL" "'conversations' in d and isinstance(d['conversations'], list)" "archive includeArchived list missing conversations[]"
assert_json_expr "$ARCHIVE_DELETE" "d.get('success') is True and d.get('archived') is False" "archive DELETE did not report success=true and archived=false"

echo "$ARCHIVE_POST"
echo "$ARCHIVE_GET_DEFAULT"
echo "$ARCHIVE_GET_ALL"
echo "$ARCHIVE_DELETE"

echo "[5/7] Mute/unmute checks..."
MUTE_POST="$(request_json POST "$BASE_URL/api/messaging/conversations/$CONVERSATION_ID/mute" '{"hours":2}')"
MUTE_DELETE="$(request_json DELETE "$BASE_URL/api/messaging/conversations/$CONVERSATION_ID/mute")"

assert_json_expr "$MUTE_POST" "d.get('success') is True and d.get('mutedUntil') is not None" "mute POST did not return success=true with mutedUntil"
assert_json_expr "$MUTE_DELETE" "d.get('success') is True and d.get('mutedUntil') is None" "mute DELETE did not return success=true with mutedUntil=null"

echo "$MUTE_POST"
echo "$MUTE_DELETE"

echo "[6/7] Reaction lifecycle checks..."
REACTION_POST="$(request_json POST "$BASE_URL/api/messaging/messages/$MESSAGE_ID/reactions" '{"emoji":"👍"}')"
REACTION_GET="$(request_json GET "$BASE_URL/api/messaging/messages/$MESSAGE_ID/reactions")"
REACTION_DELETE="$(request_json DELETE "$BASE_URL/api/messaging/messages/$MESSAGE_ID/reactions/%F0%9F%91%8D")"
REACTION_GET_FINAL="$(request_json GET "$BASE_URL/api/messaging/messages/$MESSAGE_ID/reactions")"

assert_json_expr "$REACTION_POST" "d.get('success') is True and d.get('action') in ('added','updated','removed') and isinstance(d.get('reactions'), list)" "reaction POST response invalid"
assert_json_expr "$REACTION_GET" "'reactions' in d and isinstance(d['reactions'], list)" "reaction GET missing reactions[]"
assert_json_expr "$REACTION_DELETE" "d.get('success') is True and isinstance(d.get('reactions'), list)" "reaction DELETE response invalid"
assert_json_expr "$REACTION_GET_FINAL" "'reactions' in d and isinstance(d['reactions'], list)" "final reaction GET missing reactions[]"

echo "$REACTION_POST"
echo "$REACTION_GET"
echo "$REACTION_DELETE"
echo "$REACTION_GET_FINAL"

echo "[7/7] Legacy endpoint parity check..."
LEGACY_DEFAULT="$(request_json GET "$BASE_URL/api/conversations")"
LEGACY_ALL="$(request_json GET "$BASE_URL/api/conversations?includeArchived=true")"

assert_json_expr "$LEGACY_DEFAULT" "'conversations' in d and isinstance(d['conversations'], list)" "legacy default response missing conversations[]"
assert_json_expr "$LEGACY_ALL" "'conversations' in d and isinstance(d['conversations'], list)" "legacy includeArchived response missing conversations[]"

echo "$LEGACY_DEFAULT"
echo "$LEGACY_ALL"

echo "Messaging smoke checks completed."
