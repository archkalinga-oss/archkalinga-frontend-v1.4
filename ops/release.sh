#!/usr/bin/env bash
set -euo pipefail
cd /opt/archkalinga-frontend
exec 9>.release.lock
flock -n 9 || { echo 'Another release is running'; exit 1; }
image=${1:?Usage: release.sh archkalinga-frontend:COMMIT_SHA}
[[ "$image" =~ ^archkalinga-frontend:[a-f0-9]{40}$ ]] || exit 2
previous=$(sed -n 's/^FRONTEND_IMAGE=//p' .env 2>/dev/null || true)
printf 'FRONTEND_IMAGE=%s\n' "$image" > .env
if docker compose up -d --wait --wait-timeout 120; then
  printf '%s\n' "$previous" > .previous-image
  echo "Released $image"
else
  if [[ -n "$previous" ]]; then
    printf 'FRONTEND_IMAGE=%s\n' "$previous" > .env
    docker compose up -d --wait --wait-timeout 120
  else
    docker compose logs --tail 50 web
    docker compose down
    rm -f .env
  fi
  echo 'Release failed' >&2
  exit 1
fi
