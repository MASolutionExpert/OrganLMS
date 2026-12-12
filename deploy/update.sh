#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0
set -Eeuo pipefail

SELF="${BASH_SOURCE[0]}"
PROJECT_DIR="$(cd "$(dirname "$SELF")/.." && pwd)"

# The update replaces tracked files (including this script) with the content of
# the release tag. Bash reads scripts incrementally, so the remaining steps run
# from a temporary copy to avoid executing a half-written file.
if [[ -z "${ORGANLMS_UPDATE_RUNNER:-}" ]]; then
  export ORGANLMS_UPDATE_RUNNER=1
  export ORGANLMS_PROJECT_DIR="$PROJECT_DIR"
  runner="$(mktemp /tmp/organlms-update.XXXXXX.sh)"
  cp "$SELF" "$runner"
  chmod 0755 "$runner"
  status=0
  bash "$runner" "$@" || status=$?
  rm -f "$runner"
  exit $status
fi

PROJECT_DIR="${ORGANLMS_PROJECT_DIR}"
COMPOSE_FILE="$PROJECT_DIR/deploy/docker-compose.prod.yml"
ENV_FILE="$PROJECT_DIR/.env"
VERSION="${1:-}"
[[ -n "$VERSION" ]] || { echo "Usage: bash deploy/update.sh vX.Y.Z" >&2; exit 1; }
[[ "$VERSION" =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-rc\.[0-9]+)?$ ]] || { echo "Invalid release tag." >&2; exit 1; }
cd "$PROJECT_DIR"
[[ -d .git ]] || { echo "The installation has no Git metadata. Install from a Git clone to enable updates." >&2; exit 1; }
[[ -f "$ENV_FILE" ]] || { echo "The installation has no .env file at $ENV_FILE." >&2; exit 1; }
compose=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE")

original_branch="$(git symbolic-ref --short -q HEAD || true)"
original_ref="$(git rev-parse HEAD)"
restore_ref() {
  if [[ -n "$original_branch" ]]; then
    git checkout --force "$original_branch" >/dev/null 2>&1 || git checkout --force "$original_ref" >/dev/null 2>&1 || true
  else
    git checkout --force "$original_ref" >/dev/null 2>&1 || true
  fi
}
trap 'code=$?; if [[ $code -ne 0 ]]; then echo "Update failed; restoring the previous checkout." >&2; restore_ref; fi; exit $code' ERR

echo "Creating a backup before update..."
bash deploy/backup.sh

echo "Fetching $VERSION..."
git_dir="$(git rev-parse --git-dir)"
if [[ -f "$git_dir/shallow" ]]; then
  git fetch --unshallow --tags --force origin || git fetch --tags --force origin
else
  git fetch --tags --force origin
fi
git rev-parse -q --verify "refs/tags/$VERSION" >/dev/null || { echo "Tag $VERSION does not exist on the remote." >&2; exit 1; }
git checkout --force --detach "$VERSION"

if grep -q '^RELEASE_VERSION=' .env; then
  sed -i "s/^RELEASE_VERSION=.*/RELEASE_VERSION=$VERSION/" .env
else
  printf 'RELEASE_VERSION=%s\n' "$VERSION" >> .env
fi
"${compose[@]}" build --pull backend web
"${compose[@]}" up -d --no-build backend celery beat web

echo "Waiting for the API"
backend_id="$("${compose[@]}" ps -q backend)"
health=""
for _ in $(seq 1 60); do
  health="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$backend_id" 2>/dev/null || true)"
  [[ "$health" == "healthy" ]] && break
  [[ "$health" == "unhealthy" ]] && { echo "The backend container is unhealthy. Check its logs." >&2; exit 1; }
  sleep 2
done
[[ "${health:-}" == "healthy" ]] || { echo "The backend did not become healthy. Check its logs." >&2; exit 1; }
"${compose[@]}" exec -T backend python manage.py migrate --noinput

trap - ERR
printf '\n\033[1;32mUpdate to %s completed.\033[0m\n' "$VERSION"
printf 'Application: https://%s\n' "$(awk -F= '/^DOMAIN=/{print $2}' .env)"
