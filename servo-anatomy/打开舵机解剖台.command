#!/bin/bash
cd "$(dirname "$0")" || exit 1
PORT=8799
if ! lsof -nP -tiTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  nohup python3 -m http.server $PORT --bind 127.0.0.1 >/tmp/microduck_servo_anatomy.log 2>&1 &
  sleep 0.6
fi
open "http://127.0.0.1:$PORT/"
