#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0
set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="$PROJECT_DIR/deploy/docker-compose.prod.yml"
VERSION="${1:-}"
[[ -n "$VERSION" ]] || { echo "Usage: bash deploy/update.sh vX.Y.Z" >&2; exit 1; }
[[ "$VERSION" =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-rc\.[0-9]+)?$ ]] || { echo "Invalid release tag." >&2; exit 1; }
cd "$PROJECT_DIR"
[[ -d .git ]] || { echo "The installation has no Git metadata. Install from a Git clone to enable updates." >&2; exit 1; }

echo "Creating a backup before update..."
bash deploy/backup.sh

echo "Fetching $VERSION..."
git fetch --tags origin
original_ref="$(git symbolic-ref --short HEAD 2>/dev/null || git rev-parse HEAD)"
git checkout --detach "$VERSION"

sed -i "s/^RELEASE_VERSION=.*/RELEASE_VERSION=$VERSION/" .env
docker compose -f "$COMPOSE_FILE" build --pull backend web
docker compose -f "$COMPOSE_FILE" up -d --no-build backend celery beat web
docker compose -f "$COMPOSE_FILE" exec -T backend python manage.py migrate --noinput
git checkout "$original_ref"

echo "Update completed. Verify https://$(awk -F= '/^DOMAIN=/{print $2}' .env)"
