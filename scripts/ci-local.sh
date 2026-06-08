#!/usr/bin/env bash
#
# ci-local.sh — run the exact CI gates locally before pushing.
# Mirrors .github/workflows/ci.yml so a red push is caught here, not on GitHub.
#
# Usage:
#   scripts/ci-local.sh            # run every gate
#   SKIP_AUDIT=1 scripts/ci-local.sh   # skip the npm audit gates (offline)
#
# Wire it to git push once with:
#   git config core.hooksPath .githooks
#
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND="$ROOT/main-project/backend"
FRONTEND="$ROOT/main-project/frontend"

bold() { printf '\033[1m%s\033[0m\n' "$1"; }
step() { printf '\n\033[36m▸ %s\033[0m\n' "$1"; }

bold "Running local CI gates (mirrors .github/workflows/ci.yml)"

# ── Backend ────────────────────────────────────────────────────────────────
step "Backend · lint (eslint --max-warnings=0)"
( cd "$BACKEND" && npx eslint src/ --max-warnings=0 )

if [ "${SKIP_AUDIT:-0}" != "1" ]; then
  step "Backend · security audit (--audit-level=moderate)"
  ( cd "$BACKEND" && npm audit --audit-level=moderate )
fi

step "Backend · tests with coverage"
( cd "$BACKEND" && NODE_ENV=test npm test )

# ── Frontend ───────────────────────────────────────────────────────────────
step "Frontend · lint (eslint --max-warnings=500)"
( cd "$FRONTEND" && npx eslint src/ --max-warnings=500 )

if [ "${SKIP_AUDIT:-0}" != "1" ]; then
  step "Frontend · security audit (--audit-level=moderate)"
  ( cd "$FRONTEND" && npm audit --audit-level=moderate )
fi

step "Frontend · production build"
( cd "$FRONTEND" && npx ng build --configuration=production )

printf '\n\033[32m✓ All CI gates passed locally.\033[0m\n'
