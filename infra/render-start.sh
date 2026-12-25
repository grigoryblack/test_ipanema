#!/bin/bash
set -eu

./node_modules/.bin/prisma migrate deploy

node infra/webhook.mjs &
receiver=$!
./node_modules/.bin/next start --hostname 0.0.0.0 --port "${PORT:-10000}" &
web=$!

# Завершаем оба процесса при остановке сервиса или сбое одного из них.
trap 'kill "$receiver" "$web" 2>/dev/null || true; wait || true' EXIT
trap 'exit 0' TERM INT
wait -n "$receiver" "$web"
exit 1
