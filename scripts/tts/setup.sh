#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
CACHE="$ROOT/.cache-tts"
PYTHON="${PYTHON:-python3.13}"

mkdir -p "$CACHE"

if [ ! -x "$CACHE/venv/bin/python" ]; then
  "$PYTHON" -m venv "$CACHE/venv"
fi

"$CACHE/venv/bin/pip" install --quiet --upgrade pip
"$CACHE/venv/bin/pip" install --quiet -r "$ROOT/scripts/tts/requirements.txt"

"$CACHE/venv/bin/python" - "$CACHE" <<'PY'
import sys
from huggingface_hub import snapshot_download

cache = sys.argv[1]
snapshot_download("RobertasTa/lt_LT-ingute-medium", local_dir=f"{cache}/ingute")
PY

echo "Готово: $CACHE/venv и $CACHE/ingute"
