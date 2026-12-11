#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export npm_config_cache="$PWD/.wrangler/npm-cache" XDG_CONFIG_HOME="$PWD/.wrangler/config" WRANGLER_SEND_METRICS=false
case "${1:-}" in
  setup)
    command -v ffmpeg >/dev/null
    command -v ffprobe >/dev/null
    mkdir -p .wrangler
    npm ci --no-audit --no-fund
    UV_CACHE_DIR="$PWD/.wrangler/uv-cache" uv venv --allow-existing .wrangler/podcast-venv
    UV_CACHE_DIR="$PWD/.wrangler/uv-cache" uv pip install --python .wrangler/podcast-venv/bin/python -r podcast/requirements.txt
    CI=1 npm run db:local
    python3 - <<'PY'
from pathlib import Path
import os,secrets
os.umask(0o077)
path=Path('.dev.vars')
if path.is_symlink():
    raise SystemExit('Refusing to append local credentials through a symlink')
with path.open('a+') as f:
    f.seek(0)
    names={line.split('=',1)[0].strip() for line in f if '=' in line}
    for name in ('BOOTSTRAP_TOKEN','PODCAST_RUNNER_TOKEN'):
        if name not in names:
            f.write('\n'+name+'='+secrets.token_hex(32)+'\n')
PY
    ;;
  web) exec npm run dev -- --port 8788 ;;
  runner|import)
    export PODCAST_RUNNER_TOKEN
    PODCAST_RUNNER_TOKEN="$(python3 -c 'import re,pathlib; print(re.search(r"(?m)^PODCAST_RUNNER_TOKEN=(.+)$", pathlib.Path(".dev.vars").read_text())[1].strip().strip(chr(34)))')"
    command=(.wrangler/podcast-venv/bin/python podcast/runner.py http://127.0.0.1:8788 .wrangler/pod-runner)
    if [[ "$1" == import ]]; then command+=(--import-pilot "${2:?Supply a private pilot JSON file}"); fi
    exec "${command[@]}"
    ;;
  *) echo 'Usage: bash scripts/podcast-local.sh setup|web|runner|import [pilot.json]' >&2; exit 2 ;;
esac
