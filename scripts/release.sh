#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0
set -Eeuo pipefail

usage() {
  echo "Usage:"
  echo "  bash scripts/release.sh prerelease 1.2.0"
  echo "  RELEASE_APPROVED=1 bash scripts/release.sh stable 1.2.0"
  exit 1
}
[[ $# -eq 2 ]] || usage
MODE="$1"
VERSION="$2"
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || usage

cd "$(dirname "${BASH_SOURCE[0]}")/.."
[[ "$(git branch --show-current)" == "main" ]] || { echo "Run this command on main." >&2; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo "The working tree is not clean." >&2; exit 1; }
git fetch origin main --tags
[[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ]] || { echo "Push main before releasing." >&2; exit 1; }

if [[ "$MODE" == "prerelease" ]]; then
  highest=0
  while IFS= read -r tag; do
    number="${tag#v$VERSION-rc.}"
    [[ "$number" =~ ^[0-9]+$ ]] && (( number > highest )) && highest="$number"
  done < <(git tag -l "v$VERSION-rc.*")
  tag="v$VERSION-rc.$((highest + 1))"
elif [[ "$MODE" == "stable" ]]; then
  [[ "${RELEASE_APPROVED:-}" == "1" ]] || { echo "Set RELEASE_APPROVED=1 after the user approves the tested prerelease." >&2; exit 1; }
  tag="v$VERSION"
else
  usage
fi

git tag -a "$tag" -m "OrganLMS $tag"
git push origin main
git push origin "refs/tags/$tag"
echo "Published $tag. GitHub Actions will build the release."
