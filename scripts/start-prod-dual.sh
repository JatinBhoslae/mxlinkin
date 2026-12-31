#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUNTIME_DIR="$ROOT_DIR/.runtime"
BACKEND_PORT="${BACKEND_PORT:-3068}"
FRONTEND_PORT="${FRONTEND_PORT:-3069}"
PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-${NEXTAUTH_URL:-https://mxlinkedin.mimeld.com}}"
NEXTAUTH_SECRET_VALUE="${NEXTAUTH_SECRET:-dev-production-secret-32-characters-minimum!!}"

cd "$ROOT_DIR"
mkdir -p "$RUNTIME_DIR"

ensure_env_file() {
  if [[ ! -f "$ROOT_DIR/.env" ]]; then
    cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
    echo "Created .env from .env.example. Update required secrets before production use."
  fi
}

kill_port_listener() {
  local port="$1"
  local pids
  pids="$(lsof -tiTCP:"$port" -sTCP:LISTEN || true)"
  if [[ -n "$pids" ]]; then
    echo "Stopping process on port $port: $pids"
    kill -9 $pids || true
  fi
}

wait_for_http() {
  local port="$1"
  local attempts=30

  for _ in $(seq 1 "$attempts"); do
    if curl -fsSI "http://localhost:${port}" >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done

  return 1
}

ensure_env_file
set -a
source "$ROOT_DIR/.env"
set +a

# Environment variables supplied by the caller win over .env.
export NEXTAUTH_SECRET="${NEXTAUTH_SECRET:-$NEXTAUTH_SECRET_VALUE}"
export NEXTAUTH_URL="${NEXTAUTH_URL:-$PUBLIC_BASE_URL}"
export PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-$NEXTAUTH_URL}"
export NODE_ENV="${NODE_ENV:-production}"
export REQUIRE_HTTPS="${REQUIRE_HTTPS:-true}"
export CORS_ORIGINS="${CORS_ORIGINS:-$PUBLIC_BASE_URL,http://localhost:${FRONTEND_PORT}}"
export WS_CORS_ORIGIN="${WS_CORS_ORIGIN:-$PUBLIC_BASE_URL}"

kill_port_listener "$BACKEND_PORT"
kill_port_listener "$FRONTEND_PORT"

echo "Starting backend instance on $BACKEND_PORT"
PORT="$BACKEND_PORT" npm run -s start:prod:backend > "$RUNTIME_DIR/backend-${BACKEND_PORT}.log" 2>&1 &
echo $! > "$RUNTIME_DIR/backend-${BACKEND_PORT}.pid"

echo "Starting frontend instance on $FRONTEND_PORT"
PORT="$FRONTEND_PORT" npm run -s start:prod:frontend > "$RUNTIME_DIR/frontend-${FRONTEND_PORT}.log" 2>&1 &
echo $! > "$RUNTIME_DIR/frontend-${FRONTEND_PORT}.pid"

if ! wait_for_http "$BACKEND_PORT"; then
  echo "Backend failed to become ready on port $BACKEND_PORT"
  exit 1
fi

if ! wait_for_http "$FRONTEND_PORT"; then
  echo "Frontend failed to become ready on port $FRONTEND_PORT"
  exit 1
fi

echo "Backend ready:  http://localhost:${BACKEND_PORT}"
echo "Frontend ready: http://localhost:${FRONTEND_PORT}"
echo "Public base URL: ${PUBLIC_BASE_URL}"
