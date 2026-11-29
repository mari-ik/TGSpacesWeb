#!/usr/bin/env bash
set -euo pipefail
project_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
cd "$project_dir"
if [[ ! -d tests/node_modules ]]; then
  docker run --rm -v "$project_dir:/work" -w /work/tests node:24-alpine npm ci --ignore-scripts --no-audit --no-fund
fi
python3 -B -m unittest discover -s tests -p 'test_*.py'
docker run --rm -v "$project_dir:/work:ro" -w /work node:24-alpine node tests/run.mjs
if [[ "${1:-}" != "--browser" ]]; then exit 0; fi
check_port=${CHECK_PORT:-3022}
check_container="telegram-prototype-check-$$"
cleanup() { docker stop --timeout 1 "$check_container" >/dev/null 2>&1 || true; }
trap cleanup EXIT INT TERM
docker run -d --rm --name "$check_container" \
  -p "127.0.0.1:$check_port:8080" \
  -v "$project_dir:/work:ro" -w /work \
  -e DATA_DIR=/tmp/prototype-check -e BOT_TOKEN_FILE=/nonexistent -e BOT_POLLING=0 \
  -e "APP_URL=http://127.0.0.1:$check_port" \
  python:3.13-alpine python server.py >/dev/null
python3 - "$check_port" <<'PY'
import sys, time, urllib.request
for attempt in range(30):
    try:
        urllib.request.urlopen('http://127.0.0.1:'+sys.argv[1]+'/healthz', timeout=1).close()
        break
    except OSError:
        if attempt == 29: raise
        time.sleep(.2)
PY
playwright_version=$(python3 -c 'import json; print(json.load(open("tests/package.json"))["devDependencies"]["@playwright/test"])')
docker run --rm --shm-size=1g --network host -v "$project_dir:/work:ro" \
  -w /work/tests -e "BASE_URL=http://127.0.0.1:$check_port" \
  "mcr.microsoft.com/playwright:v${playwright_version}-noble" node browser.mjs
