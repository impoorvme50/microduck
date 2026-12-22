#!/bin/bash
cd "$(dirname "$0")" || exit 1
PORT=8828
if ! lsof -nP -tiTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  nohup python3 -m http.server $PORT --bind 127.0.0.1 >/tmp/xiaoxiaobai_assembly.log 2>&1 &
  sleep 0.5
fi
open "http://127.0.0.1:$PORT/"
