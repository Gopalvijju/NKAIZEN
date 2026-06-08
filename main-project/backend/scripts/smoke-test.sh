#!/usr/bin/env bash
# NKAIZEN smoke test — verify a deployed backend is healthy.
# Usage: ./smoke-test.sh [base_url]   (default: http://localhost:3000)
set -e
BASE="${1:-http://localhost:3000}"
PASS=0; FAIL=0

run() {
  local name="$1" cmd="$2" expect="$3"
  local actual
  actual=$(eval "$cmd" 2>/dev/null || echo "ERROR")
  if echo "$actual" | grep -q "$expect"; then
    echo "  ✅ $name"
    PASS=$((PASS+1))
  else
    echo "  ❌ $name"
    echo "     expected: $expect"
    echo "     got: $actual"
    FAIL=$((FAIL+1))
  fi
}

echo "Smoke testing: $BASE"
echo ""

run "Health endpoint /health"        "curl -sf $BASE/health"                "\"status\":\"ok\""
run "Health endpoint /api/v1/health" "curl -sf $BASE/api/v1/health"         "\"status\":\"ok\""
run "AI status endpoint reachable"   "curl -s -o /dev/null -w '%{http_code}' $BASE/api/v1/ai/status" "200\|401"
run "404 on unknown route"           "curl -s -o /dev/null -w '%{http_code}' $BASE/api/v1/does-not-exist" "404"
run "401 on protected without auth"  "curl -s -o /dev/null -w '%{http_code}' $BASE/api/v1/users"          "401"
run "Security headers present"       "curl -sI $BASE/health"                "Strict-Transport-Security\|X-Content-Type-Options\|x-content-type"

echo ""
echo "Result: $PASS passed, $FAIL failed"
exit $FAIL
