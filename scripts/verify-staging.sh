#!/usr/bin/env bash

set -Eeuo pipefail

BASE_URL_INPUT="${1:-${BASE_URL:-}}"

if [ -z "$BASE_URL_INPUT" ]; then
  echo "Error: base URL is required (arg1 or BASE_URL env var)"
  exit 1
fi

BASE_URL="${BASE_URL_INPUT%/}"
CONNECT_TIMEOUT="${CONNECT_TIMEOUT:-10}"
MAX_TIME="${MAX_TIME:-20}"

if ! command -v curl >/dev/null 2>&1; then
  echo "Error: curl is required"
  exit 1
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: python3 is required"
  exit 1
fi

fetch_json() {
  local endpoint="$1"
  local output_file="$2"
  local status

  status="$(curl \
    --silent \
    --show-error \
    --connect-timeout "$CONNECT_TIMEOUT" \
    --max-time "$MAX_TIME" \
    --output "$output_file" \
    --write-out "%{http_code}" \
    "$BASE_URL$endpoint")"

  echo "$status"
}

assert_json_field_equals() {
  local json_file="$1"
  local field_name="$2"
  local expected_value="$3"

  python3 - "$json_file" "$field_name" "$expected_value" <<'PY'
import json
import sys

json_path, field_name, expected_value = sys.argv[1], sys.argv[2], sys.argv[3]
with open(json_path, "r", encoding="utf-8") as handle:
    payload = json.load(handle)

actual_value = payload.get(field_name)
if actual_value != expected_value:
    raise SystemExit(f"Expected '{field_name}' to be '{expected_value}', got '{actual_value}'")
PY
}

assert_json_has_fields() {
  local json_file="$1"
  shift

  python3 - "$json_file" "$@" <<'PY'
import json
import sys

json_path = sys.argv[1]
required_fields = sys.argv[2:]

with open(json_path, "r", encoding="utf-8") as handle:
    payload = json.load(handle)

missing = [field for field in required_fields if field not in payload]
if missing:
    raise SystemExit(f"Missing required fields: {', '.join(missing)}")
PY
}

check_health_endpoint() {
  local body_file
  body_file="$(mktemp)"
  trap 'rm -f "$body_file"' RETURN

  local status
  status="$(fetch_json "/api/health" "$body_file")"

  if [ "$status" != "200" ]; then
    echo "Health check failed: expected HTTP 200, got $status"
    cat "$body_file"
    exit 1
  fi

  assert_json_field_equals "$body_file" "status" "ok"
  assert_json_has_fields "$body_file" "db"
  echo "✓ /api/health is healthy"
}

check_jobs_endpoint() {
  local body_file
  body_file="$(mktemp)"
  trap 'rm -f "$body_file"' RETURN

  local status
  status="$(fetch_json "/api/jobs?limit=5" "$body_file")"

  if [ "$status" != "200" ]; then
    echo "Jobs endpoint failed: expected HTTP 200, got $status"
    cat "$body_file"
    exit 1
  fi

  assert_json_has_fields "$body_file" "jobs" "total" "limit" "offset"
  echo "✓ /api/jobs responds with expected shape"
}

check_auth_protection() {
  local body_file
  body_file="$(mktemp)"
  trap 'rm -f "$body_file"' RETURN

  local status
  status="$(fetch_json "/api/user/profile" "$body_file")"

  if [ "$status" != "401" ]; then
    echo "Auth guard check failed: expected HTTP 401, got $status"
    cat "$body_file"
    exit 1
  fi

  assert_json_has_fields "$body_file" "error"
  echo "✓ /api/user/profile correctly rejects unauthenticated requests"
}

echo "Running staging verification against: $BASE_URL"
check_health_endpoint
check_jobs_endpoint
check_auth_protection
echo "✓ Verification completed successfully"
