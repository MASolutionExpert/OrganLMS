#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0
set -Eeuo pipefail

SELF="${BASH_SOURCE[0]}"
PROJECT_DIR="$(cd "$(dirname "$SELF")/.." && pwd)"
LOG_DIR="${ORGANLMS_LOG_DIR:-/var/log/organlms}"
LOG_FILE="${ORGANLMS_LOG_FILE:-}"

setup_logging() {
  if [[ -z "$LOG_FILE" ]]; then
    if ! install -d -m 0750 "$LOG_DIR" 2>/dev/null; then
      LOG_DIR="$PROJECT_DIR/logs"
      mkdir -p "$LOG_DIR" 2>/dev/null || LOG_DIR="${TMPDIR:-/tmp}"
    fi
    LOG_FILE="$LOG_DIR/update-$(date -u +%Y%m%dT%H%M%SZ).log"
    touch "$LOG_FILE" 2>/dev/null || LOG_FILE="$LOG_DIR/update.log"
    chmod 0640 "$LOG_FILE" 2>/dev/null || true
  fi
  export ORGANLMS_LOG_FILE="$LOG_FILE"
}

write_log() {
  [[ -n "$LOG_FILE" ]] || return 0
  printf '[%s] %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$*" >> "$LOG_FILE" 2>/dev/null || true
}

log() {
  printf '==> %s\n' "$*"
  write_log "INFO  $*"
}
fail() {
  write_log "ERROR $*"
  printf 'ERROR: %s\n' "$*" >&2
  exit 1
}

# Docker Hub sometimes rejects manifest requests with HTTP 403. These helpers
# try Docker Hub first, then public mirrors, and tag the result with the
# original image name so Docker Compose uses the local copy.
organlms_mirrors() {
  printf '%s\n' ${ORGANLMS_DOCKER_MIRRORS:-"mirror.gcr.io/library public.ecr.aws/docker/library"}
}

organlms_pull_image() {
  local image="$1" attempt mirrored mirror retry_delay="${ORGANLMS_PULL_RETRY_DELAY:-3}"
  if docker image inspect "$image" >/dev/null 2>&1; then
    write_log "INFO  Image $image is already available locally."
    return 0
  fi
  for attempt in 1 2 3; do
    if docker pull "$image"; then
      return 0
    fi
    write_log "WARN  Docker Hub pull failed for $image (attempt $attempt)."
    [[ "$attempt" -lt 3 ]] && sleep "$retry_delay"
  done
  for mirror in $(organlms_mirrors); do
    mirrored="$mirror/$image"
    write_log "INFO  Trying mirror $mirrored."
    if docker pull "$mirrored"; then
      docker tag "$mirrored" "$image"
      write_log "INFO  Tagged $mirrored as $image."
      return 0
    fi
  done
  return 1
}

organlms_pull_base_images() {
  local project_dir="$1" dockerfile image
  for dockerfile in "$project_dir/Dockerfile" "$project_dir/Dockerfile.web"; do
    [[ -f "$dockerfile" ]] || continue
    while read -r image; do
      [[ -n "$image" ]] || continue
      organlms_pull_image "$image" || return 1
    done < <(awk 'tolower($1) == "from" {print $2}' "$dockerfile" | grep -v '\$' || true)
  done
}

# The update replaces tracked files (including this script) with the content of
# the release tag. Bash reads scripts incrementally, so the remaining steps run
# from a temporary copy to avoid executing a half-written file.
if [[ -z "${ORGANLMS_UPDATE_RUNNER:-}" ]]; then
  export ORGANLMS_UPDATE_RUNNER=1
  export ORGANLMS_PROJECT_DIR="$PROJECT_DIR"
  setup_logging
  trap 'write_log "ERROR failed at line $LINENO: $BASH_COMMAND"' ERR
  trap 'write_log "EXIT  update.sh finished with status $?"' EXIT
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
setup_logging
trap 'write_log "ERROR failed at line $LINENO: $BASH_COMMAND"' ERR
trap 'write_log "EXIT  update runner finished with status $?"' EXIT
[[ -n "$VERSION" ]] || fail "Usage: bash deploy/update.sh vX.Y.Z"
[[ "$VERSION" =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-rc\.[0-9]+)?$ ]] || fail "Invalid release tag."
cd "$PROJECT_DIR"
[[ -d .git ]] || fail "The installation has no Git metadata. Install from a Git clone to enable updates."
[[ -f "$ENV_FILE" ]] || fail "The installation has no .env file at $ENV_FILE."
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
trap 'code=$?; if [[ $code -ne 0 ]]; then write_log "ERROR update failed with status $code; restoring the previous checkout"; echo "Update failed; restoring the previous checkout." >&2; restore_ref; fi; exit $code' ERR

log "Creating a backup before update"
bash deploy/backup.sh

log "Fetching $VERSION"
git_dir="$(git rev-parse --git-dir)"
if [[ -f "$git_dir/shallow" ]]; then
  git fetch --unshallow --tags --force origin || git fetch --tags --force origin
else
  git fetch --tags --force origin
fi
git rev-parse -q --verify "refs/tags/$VERSION" >/dev/null || fail "Tag $VERSION does not exist on the remote."
git checkout --force --detach "$VERSION"
log "Checked out $VERSION"

if grep -q '^RELEASE_VERSION=' .env; then
  sed -i "s/^RELEASE_VERSION=.*/RELEASE_VERSION=$VERSION/" .env
else
  printf 'RELEASE_VERSION=%s\n' "$VERSION" >> .env
fi
log "Downloading images"
organlms_pull_image "postgres:16-alpine" || fail "Could not download postgres:16-alpine from Docker Hub or its mirrors."
organlms_pull_image "redis:7-alpine" || fail "Could not download redis:7-alpine from Docker Hub or its mirrors."
organlms_pull_base_images "$PROJECT_DIR" || fail "Could not download the base images needed to build the application."

log "Building images"
"${compose[@]}" build backend web

log "Starting the application services"
"${compose[@]}" up -d db redis
"${compose[@]}" up -d --no-build backend celery beat web

log "Waiting for the API"
backend_id="$("${compose[@]}" ps -q backend)"
health=""
for _ in $(seq 1 60); do
  health="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$backend_id" 2>/dev/null || true)"
  [[ "$health" == "healthy" ]] && break
  [[ "$health" == "unhealthy" ]] && fail "The backend container is unhealthy. Check its logs."
  sleep 2
done
[[ "${health:-}" == "healthy" ]] || fail "The backend did not become healthy. Check its logs."
log "Applying database migrations"
"${compose[@]}" exec -T backend python manage.py migrate --noinput

trap - ERR
write_log "INFO  Update to $VERSION completed"
printf '\n\033[1;32mUpdate to %s completed.\033[0m\n' "$VERSION"
printf 'Application: https://%s\n' "$(awk -F= '/^DOMAIN=/{print $2}' .env)"
printf 'Log file: %s\n' "$LOG_FILE"
