#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUNTIME_DIR="$ROOT_DIR/.runtime"
BACKEND_PORT="${BACKEND_PORT:-3068}"
FRONTEND_PORT="${FRONTEND_PORT:-3069}"
PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-https://mxlinkedin.mimeld.com}"

cd "$ROOT_DIR"
mkdir -p "$RUNTIME_DIR"

require_env() {
  local name="$1"
  if [[ -z "${!name:-}" ]]; then
    echo "Missing required environment variable: $name" >&2
    exit 1
  fi
}

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Created .env from .env.example; update it before rerunning if values are still placeholders." >&2
fi

set -a
source ./.env
set +a

export NODE_ENV=production
export NEXTAUTH_URL="${NEXTAUTH_URL:-$PUBLIC_BASE_URL}"
export PUBLIC_BASE_URL
export REQUIRE_HTTPS="${REQUIRE_HTTPS:-true}"
export CORS_ORIGINS="${CORS_ORIGINS:-$PUBLIC_BASE_URL,http://localhost:${FRONTEND_PORT}}"
export WS_CORS_ORIGIN="${WS_CORS_ORIGIN:-$PUBLIC_BASE_URL}"

require_env DATABASE_URL
require_env NEXTAUTH_SECRET

echo "Using public base URL: $PUBLIC_BASE_URL"
echo "Installing dependencies"
npm ci

echo "Building production bundle"
npm run build

echo "Restarting production instances"
BACKEND_PORT="$BACKEND_PORT" FRONTEND_PORT="$FRONTEND_PORT" PUBLIC_BASE_URL="$PUBLIC_BASE_URL" ./scripts/stop-prod-dual.sh || true
BACKEND_PORT="$BACKEND_PORT" FRONTEND_PORT="$FRONTEND_PORT" PUBLIC_BASE_URL="$PUBLIC_BASE_URL" ./scripts/start-prod-dual.sh

echo "Checking local health endpoints"
curl -fsS "http://localhost:${FRONTEND_PORT}/api/health" | tee "$RUNTIME_DIR/last-health.json"

echo
echo "Deployment complete. Logs:"
echo "  Backend:  $RUNTIME_DIR/backend-${BACKEND_PORT}.log"
echo "  Frontend: $RUNTIME_DIR/frontend-${FRONTEND_PORT}.log"
echo
echo "Demo URL: $PUBLIC_BASE_URL"