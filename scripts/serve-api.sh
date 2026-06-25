#!/usr/bin/env bash
# Start the FastAPI backend from repo root (uses project venv).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -d .venv ]]; then
  echo "Run 'make init' first to create .venv and install packages."
  exit 1
fi

# shellcheck disable=SC1091
source .venv/bin/activate

exec uvicorn ct_api.main:app --reload --port "${API_PORT:-8000}" --host 127.0.0.1
