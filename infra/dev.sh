#!/bin/sh
set -eu

# Все команды работают с одним набором файлов и тем же проектом Compose.
dev_compose() {
  docker compose -f compose.yaml -f compose.dev.yaml "$@"
}

if dev_compose up -d --build --wait; then
  exit 0
else
  status=$?
fi

# Сохраняем исходный код ошибки даже при недоступности Docker.
dev_compose ps -a application || true
dev_compose logs --no-color --tail 60 application || true
container=$(dev_compose ps -aq application || true)
if [ -n "$container" ]; then
  docker inspect --format '{{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}} {{.State.Error}}{{if .State.Health}}{{range .State.Health.Log}}{{println .Output}}{{end}}{{end}}' "$container" || true
fi
exit "$status"
