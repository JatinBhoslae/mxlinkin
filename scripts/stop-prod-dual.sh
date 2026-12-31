#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUNTIME_DIR="$ROOT_DIR/.runtime"
BACKEND_PORT="${BACKEND_PORT:-3068}"
FRONTEND_PORT="${FRONTEND_PORT:-3069}"

cd "$ROOT_DIR"

stop_pid_file() {
  local pid_file="$1"
  if [[ -f "$pid_file" ]]; then
    local pid
    pid="$(cat "$pid_file")"
    if [[ -n "$pid" ]] && kill -0 "$pid" >/dev/null 2>&1; then
      echo "Stopping PID $pid"
      kill "$pid" || true
    fi
    rm -f "$pid_file"
  fi
}

kill_port_listener() {
  local port="$1"
  local pids
  pids="$(lsof -tiTCP:"$port" -sTCP:LISTEN || true)"
  if [[ -n "$pids" ]]; then
    echo "Stopping listeners on port $port: $pids"
    kill -9 $pids || true
  fi
}

stop_pid_file "$RUNTIME_DIR/backend-${BACKEND_PORT}.pid"
stop_pid_file "$RUNTIME_DIR/frontend-${FRONTEND_PORT}.pid"
kill_port_listener "$BACKEND_PORT"
kill_port_listener "$FRONTEND_PORT"

echo "Stopped dual production instances on ports ${BACKEND_PORT} and ${FRONTEND_PORT}"
