#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0
set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="$PROJECT_DIR/deploy/docker-compose.prod.yml"
ENV_FILE="$PROJECT_DIR/.env"
BACKUP_DIR="${BACKUP_DIR:-$PROJECT_DIR/backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

cd "$PROJECT_DIR"
[[ -f "$ENV_FILE" ]] || { echo "The installation has no .env file at $ENV_FILE." >&2; exit 1; }
compose=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE")
mkdir -p "$BACKUP_DIR"

db_container="$("${compose[@]}" ps -q db)"
backend_container="$("${compose[@]}" ps -q backend)"
media_volume="$(docker inspect "$backend_container" --format '{{range .Mounts}}{{if eq .Destination "/app/media"}}{{.Name}}{{end}}{{end}}')"
[[ -n "$media_volume" ]] || { echo "Could not find the media volume." >&2; exit 1; }

"${compose[@]}" exec -T db sh -c \
  'pg_dump --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --format=custom' \
  > "$BACKUP_DIR/database-$STAMP.dump"

docker run --rm \
  -v "$media_volume:/source:ro" \
  -v "$BACKUP_DIR:/backup" \
  alpine:3.21 tar -czf "/backup/media-$STAMP.tar.gz" -C /source .

chmod 600 "$BACKUP_DIR/database-$STAMP.dump" "$BACKUP_DIR/media-$STAMP.tar.gz"
printf 'Backup created in %s\n' "$BACKUP_DIR"
