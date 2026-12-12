#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0
#
# Shared image helpers for install.sh, update.sh and backup.sh.
# Callers must define write_log before sourcing this file.

ORGANLMS_DEFAULT_IMAGE_REGISTRY="ghcr.io/masolutionexpert/organlms"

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

organlms_image_registry() {
  local env_file="${1:-}" registry="${ORGANLMS_REGISTRY:-}"
  if [[ -z "$registry" && -n "$env_file" && -f "$env_file" ]]; then
    registry="$(awk -F= '/^IMAGE_REGISTRY=/{sub(/^IMAGE_REGISTRY=/, ""); print; exit}' "$env_file")"
  fi
  printf '%s' "${registry:-$ORGANLMS_DEFAULT_IMAGE_REGISTRY}"
}

# Release images are built by GitHub Actions and published to a public GHCR
# repository. The local tag matches the names used by docker-compose.prod.yml.
organlms_pull_release_images() {
  local version="$1" env_file="${2:-}" component source target registry
  [[ "$version" =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-rc\.[0-9]+)?$ ]] || return 1
  registry="$(organlms_image_registry "$env_file")"
  for component in backend web; do
    source="$registry/$component:$version"
    target="organlms-$component:$version"
    write_log "INFO  Downloading release image $source"
    if ! docker pull "$source"; then
      write_log "WARN  Could not download release image $source."
      return 1
    fi
    docker tag "$source" "$target"
    write_log "INFO  Tagged $source as $target."
  done
  return 0
}
