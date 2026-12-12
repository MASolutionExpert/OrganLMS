#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0
set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="$PROJECT_DIR/deploy/docker-compose.prod.yml"
ENV_FILE="$PROJECT_DIR/.env"
BACKUP_DIR="${BACKUP_DIR:-$PROJECT_DIR/backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
PROJECT_NAME="organlms"

cd "$PROJECT_DIR"
[[ -f "$ENV_FILE" ]] || { echo "The installation has no .env file at $ENV_FILE." >&2; exit 1; }
compose=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE")
mkdir -p "$BACKUP_DIR"

# Docker Hub sometimes rejects manifest requests with HTTP 403. These helpers
# try Docker Hub first, then public mirrors, and tag the result with the
# original image name so Docker Compose uses the local copy.
organlms_mirrors() {
  printf '%s\n' ${ORGANLMS_DOCKER_MIRRORS:-"mirror.gcr.io/library public.ecr.aws/docker/library"}
}

organlms_pull_image() {
  local image="$1" attempt mirrored mirror retry_delay="${ORGANLMS_PULL_RETRY_DELAY:-3}"
  if docker image inspect "$image" >/dev/null 2>&1; then
    return 0
  fi
  for attempt in 1 2 3; do
    if docker pull "$image"; then
      return 0
    fi
    [[ "$attempt" -lt 3 ]] && sleep "$retry_delay"
  done
  for mirror in $(organlms_mirrors); do
    mirrored="$mirror/$image"
    if docker pull "$mirrored"; then
      docker tag "$mirrored" "$image"
      return 0
    fi
  done
  return 1
}

# Find a Docker volume by its Compose name, for example media_data.
compose_volume() {
  local logical_name="$1"
  docker volume ls -q \
    --filter "label=com.docker.compose.project=$PROJECT_NAME" \
    --filter "label=com.docker.compose.volume=$logical_name" | sed -n '1p'
}

db_container="$("${compose[@]}" ps -q db)"
backend_container="$("${compose[@]}" ps -q backend)"

media_volume=""
if [[ -n "$backend_container" ]]; then
  media_volume="$(docker inspect "$backend_container" --format '{{range .Mounts}}{{if eq .Destination "/app/media"}}{{.Name}}{{end}}{{end}}' 2>/dev/null || true)"
fi
[[ -n "$media_volume" ]] || media_volume="$(compose_volume media_data)"
postgres_volume="$(compose_volume postgres_data)"

if [[ -z "$postgres_volume" && -z "$media_volume" ]]; then
  echo "No database or media volume found. There is nothing to back up yet."
  exit 0
fi

started_db=false
if [[ -n "$postgres_volume" ]]; then
  if [[ -z "$db_container" ]]; then
    echo "The database container is not running. Starting it for the backup..."
    organlms_pull_image "postgres:16-alpine" || { echo "Could not download postgres:16-alpine." >&2; exit 1; }
    "${compose[@]}" up -d db
    started_db=true
  fi
  db_container=""
  for _ in $(seq 1 60); do
    db_container="$("${compose[@]}" ps -q db)"
    [[ -n "$db_container" ]] && break
    sleep 2
  done
  [[ -n "$db_container" ]] || { echo "The database container did not start." >&2; exit 1; }
  for _ in $(seq 1 60); do
    health="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$db_container" 2>/dev/null || true)"
    [[ "$health" == "healthy" ]] && break
    [[ "$health" == "unhealthy" ]] && { echo "The database container is unhealthy." >&2; exit 1; }
    sleep 2
  done
  echo "Saving the database..."
  "${compose[@]}" exec -T db sh -c \
    'pg_dump --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --format=custom' \
    > "$BACKUP_DIR/database-$STAMP.dump"
  chmod 600 "$BACKUP_DIR/database-$STAMP.dump" 2>/dev/null || true
else
  echo "No database volume found. Skipping the database backup."
fi

if [[ -n "$media_volume" ]]; then
  echo "Saving the media files..."
  organlms_pull_image "alpine:3.21" || { echo "Could not download alpine:3.21." >&2; exit 1; }
  docker run --rm \
    -v "$media_volume:/source:ro" \
    -v "$BACKUP_DIR:/backup" \
    alpine:3.21 tar -czf "/backup/media-$STAMP.tar.gz" -C /source .
  chmod 600 "$BACKUP_DIR/media-$STAMP.tar.gz" 2>/dev/null || true
else
  echo "No media volume found. Skipping the media backup."
fi

if [[ "$started_db" == true ]]; then
  "${compose[@]}" stop db
fi

printf 'Backup created in %s\n' "$BACKUP_DIR"
