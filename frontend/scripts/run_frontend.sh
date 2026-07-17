#!/usr/bin/env bash
set -euo pipefail
trap "" HUP

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
FRONTEND_DIR="${ROOT_DIR}/frontend"
LOG_DIR="${ROOT_DIR}/logs/frontend"
DEV_LOG="${LOG_DIR}/vite-dev.log"

mkdir -p "$LOG_DIR"
cd "$FRONTEND_DIR"

cleanup() {
  rm -f "${LOG_DIR}/frontend.pid"
}
trap cleanup EXIT INT TERM

if [[ ! -d "node_modules" ]]; then
  echo "Installing frontend dependencies..." >> "$DEV_LOG" 2>&1
  npm install >> "$DEV_LOG" 2>&1
fi

export CI=true
npm run dev >> "$DEV_LOG" 2>&1 &
frontend_pid=$!
echo "$frontend_pid" > "${LOG_DIR}/frontend.pid"
wait "$frontend_pid"
