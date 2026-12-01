#!/bin/bash
# Запускает локальный сервер и открывает архив курса в браузере.
cd "$(dirname "$0")" || exit 1
PORT=8000
while lsof -i ":$PORT" >/dev/null 2>&1; do PORT=$((PORT+1)); done
echo "Архив курса: http://127.0.0.1:$PORT"
echo "Остановить: Ctrl+C"
(sleep 1 && open "http://127.0.0.1:$PORT/") &
exec python3 -m http.server "$PORT"
