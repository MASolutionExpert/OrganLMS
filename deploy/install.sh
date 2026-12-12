#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0
set -Eeuo pipefail

SOURCE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
INSTALL_DIR="${INSTALL_DIR:-/opt/organlms}"
COMPOSE_FILE="$INSTALL_DIR/deploy/docker-compose.prod.yml"
LOG_DIR="${ORGANLMS_LOG_DIR:-/var/log/organlms}"
LOG_FILE=""

# shellcheck source=deploy/docker-images.sh
source "$SOURCE_DIR/deploy/docker-images.sh"

setup_logging() {
  if ! install -d -m 0750 "$LOG_DIR" 2>/dev/null; then
    LOG_DIR="$SOURCE_DIR/logs"
    mkdir -p "$LOG_DIR" 2>/dev/null || LOG_DIR="${TMPDIR:-/tmp}"
  fi
  LOG_FILE="$LOG_DIR/install-$(date -u +%Y%m%dT%H%M%SZ).log"
  touch "$LOG_FILE" 2>/dev/null || LOG_FILE="$LOG_DIR/install.log"
  chmod 0640 "$LOG_FILE" 2>/dev/null || true
}

write_log() {
  [[ -n "$LOG_FILE" ]] || return 0
  printf '[%s] %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$*" >> "$LOG_FILE" 2>/dev/null || true
}

log() {
  printf '\n\033[1;36m==> %s\033[0m\n' "$*"
  write_log "INFO  $*"
}
fail() {
  write_log "ERROR $*"
  printf '\n\033[1;31mERROR: %s\033[0m\n' "$*" >&2
  exit 1
}

setup_logging
trap 'write_log "ERROR failed at line $LINENO: $BASH_COMMAND"' ERR
trap 'write_log "EXIT  install.sh finished with status $?"' EXIT
ask() {
  local prompt="$1" default="${2:-}" answer
  if [[ -n "$default" ]]; then
    read -r -p "$prompt [$default]: " answer
    printf '%s' "${answer:-$default}"
  else
    read -r -p "$prompt: " answer
    printf '%s' "$answer"
  fi
}
confirm() {
  local answer
  read -r -p "$1 [y/N]: " answer
  [[ "$answer" =~ ^[Yy]$ ]]
}
slugify() {
  printf '%s' "$1" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//'
}
valid_domain() {
  [[ "$1" =~ ^([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$ ]]
}
valid_email() { [[ "$1" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]]; }

if [[ "${EUID}" -ne 0 ]]; then
  fail "Run this installer as root: sudo bash deploy/install.sh"
fi
if [[ ! -f /etc/os-release ]]; then
  fail "This installer supports Debian and Ubuntu servers."
fi
# shellcheck disable=SC1091
source /etc/os-release
if [[ "${ID:-}" != "ubuntu" && "${ID:-}" != "debian" ]]; then
  fail "Unsupported OS '${ID:-unknown}'. Use Debian or Ubuntu and install Docker manually."
fi
# An installation is complete when its containers exist. When the .env file is
# there but no container exists, the previous installation stopped halfway, so
# this run continues it instead of asking for a full reinstall.
RESUME=false
if [[ -f "$INSTALL_DIR/.env" ]]; then
  existing_containers="$(docker ps -a --filter "label=com.docker.compose.project=organlms" -q 2>/dev/null || true)"
  if [[ -n "$existing_containers" ]]; then
    fail "$INSTALL_DIR is already installed. Use deploy/update.sh for upgrades."
  fi
  RESUME=true
  write_log "INFO  Found an incomplete installation in $INSTALL_DIR. The run will continue it."
fi
write_log "INFO  Installation started (install dir: $INSTALL_DIR)"

# Docker's download server can return HTTP 403 on some networks. These helpers
# try the official server first and then public mirrors. A repository that
# already works on the host is kept as it is.
docker_repo_candidates() {
  if [[ "${ID:-}" == "ubuntu" ]]; then
    printf '%s\n' \
      "https://download.docker.com/linux/${ID}" \
      "https://linux-mirror.liara.ir/repository/ubuntu-docker" \
      "https://mirrors.aliyun.com/docker-ce/linux/${ID}" \
      "https://mirrors.tuna.tsinghua.edu.cn/docker-ce/linux/${ID}" \
      "https://mirror.nju.edu.cn/docker-ce/linux/${ID}"
  else
    printf '%s\n' \
      "https://download.docker.com/linux/${ID}" \
      "https://mirrors.aliyun.com/docker-ce/linux/${ID}" \
      "https://mirrors.tuna.tsinghua.edu.cn/docker-ce/linux/${ID}" \
      "https://mirror.nju.edu.cn/docker-ce/linux/${ID}"
  fi
}

docker_key_candidates() {
  printf '%s\n' \
    "https://download.docker.com/linux/${ID}/gpg" \
    "https://mirrors.aliyun.com/docker-ce/linux/${ID}/gpg" \
    "https://mirrors.tuna.tsinghua.edu.cn/docker-ce/linux/${ID}/gpg" \
    "https://mirror.nju.edu.cn/docker-ce/linux/${ID}/gpg" \
    "https://mirrors.ustc.edu.cn/docker-ce/linux/${ID}/gpg"
  # Liara serves the Docker CE repository for Ubuntu. Its key is accepted
  # only when the fingerprint is the official Docker fingerprint.
  if [[ "${ID:-}" == "ubuntu" ]]; then
    printf '%s\n' "https://linux-mirror.liara.ir/repository/ubuntu-docker/gpg"
  fi
}

docker_key_fingerprint() {
  local key_file="$1"
  gpg --show-keys --with-colons "$key_file" 2>/dev/null \
    | awk -F: '$1 == "fpr" {print $10; exit}'
}

# The official Docker CE release key has this primary fingerprint. Mirrors
# are accepted only when they serve the exact same key.
readonly DOCKER_CE_KEY_FINGERPRINT="9DC858229FC7DD38854AE2D88D81803C0EBFCD88"

existing_docker_key() {
  local candidate fingerprint
  if [[ -f /etc/apt/sources.list.d/docker.list ]]; then
    candidate="$(awk '/^deb[[:space:]]/ {for (i=1;i<=NF;i++) if ($i ~ /^signed-by=/) {sub(/^signed-by=/,"",$i); print $i; exit}}' /etc/apt/sources.list.d/docker.list)"
    if [[ -n "$candidate" && -s "$candidate" ]]; then
      fingerprint="$(docker_key_fingerprint "$candidate")"
      if [[ "$fingerprint" == "$DOCKER_CE_KEY_FINGERPRINT" ]]; then
        printf '%s' "$candidate"
        return 0
      fi
      write_log "WARN  The existing Docker key $candidate has an unexpected fingerprint."
    fi
  fi
  for candidate in /etc/apt/keyrings/docker.gpg /etc/apt/keyrings/docker.asc \
    /etc/apt/trusted.gpg.d/docker.gpg; do
    [[ -s "$candidate" ]] || continue
    fingerprint="$(docker_key_fingerprint "$candidate")"
    if [[ "$fingerprint" == "$DOCKER_CE_KEY_FINGERPRINT" ]]; then
      printf '%s' "$candidate"
      return 0
    fi
  done
  return 1
}

fetch_docker_key() {
  local url tmp fingerprint
  tmp="$(mktemp)"
  for url in $(docker_key_candidates); do
    write_log "INFO  Trying the Docker signing key from $url"
    if curl -fsSL --connect-timeout 10 --max-time 60 "$url" -o "$tmp" && [[ -s "$tmp" ]]; then
      fingerprint="$(docker_key_fingerprint "$tmp")"
      if [[ "$fingerprint" == "$DOCKER_CE_KEY_FINGERPRINT" ]]; then
        if gpg --dearmor --yes -o /etc/apt/keyrings/docker.gpg "$tmp" 2>/dev/null && [[ -s /etc/apt/keyrings/docker.gpg ]]; then
          chmod a+r /etc/apt/keyrings/docker.gpg
          rm -f "$tmp"
          return 0
        fi
      fi
      write_log "WARN  The key from $url has fingerprint ${fingerprint:-unknown}; it was rejected."
    fi
  done
  rm -f "$tmp"
  return 1
}

install_docker_packages() {
  local key repo backup=""

  if docker --version >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
    write_log "INFO  Docker and Docker Compose are already installed."
    return 0
  fi

  install -m 0755 -d /etc/apt/keyrings
  if [[ -f /etc/apt/sources.list.d/docker.list ]]; then
    backup="$(mktemp)"
    cp /etc/apt/sources.list.d/docker.list "$backup"
  fi

  key="$(existing_docker_key || true)"
  if [[ -n "$key" ]]; then
    write_log "INFO  Using the existing Docker signing key $key"
  elif fetch_docker_key; then
    key="/etc/apt/keyrings/docker.gpg"
  else
    write_log "WARN  No verified Docker signing key could be downloaded."
    return 1
  fi

  # A repository that is already on the host may work, so try it unchanged.
  if [[ -n "$backup" ]]; then
    write_log "INFO  Trying the Docker repository that is already on the host."
    if apt-get update -o Dir::Etc::sourcelist=/etc/apt/sources.list.d/docker.list \
      -o Dir::Etc::sourceparts=/dev/null -o APT::Get::List-Cleanup=0 \
      && apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin; then
      rm -f "$backup"
      return 0
    fi
  fi

  for repo in $(docker_repo_candidates); do
    if [[ -z "$key" ]]; then
      echo "deb [arch=$(dpkg --print-architecture)] $repo ${VERSION_CODENAME} stable" > /etc/apt/sources.list.d/docker.list
    else
      echo "deb [arch=$(dpkg --print-architecture) signed-by=$key] $repo ${VERSION_CODENAME} stable" > /etc/apt/sources.list.d/docker.list
    fi
    write_log "INFO  Trying the Docker package repository $repo"
    if apt-get update -o Dir::Etc::sourcelist=/etc/apt/sources.list.d/docker.list \
      -o Dir::Etc::sourceparts=/dev/null -o APT::Get::List-Cleanup=0 \
      && apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin; then
      [[ -n "$backup" ]] && rm -f "$backup"
      return 0
    fi
  done

  if [[ -n "$backup" ]]; then
    cp "$backup" /etc/apt/sources.list.d/docker.list
    rm -f "$backup"
  fi
  return 1
}

log "Installing host prerequisites"
export DEBIAN_FRONTEND=noninteractive
missing_prerequisites=false
for prerequisite in curl git gpg openssl; do
  command -v "$prerequisite" >/dev/null 2>&1 || missing_prerequisites=true
done
[[ -s /etc/ssl/certs/ca-certificates.crt ]] || missing_prerequisites=true
if [[ "$missing_prerequisites" == true ]]; then
  apt-get update
  apt-get install -y --no-install-recommends ca-certificates curl gnupg git openssl
else
  write_log "INFO  Host prerequisites are already installed."
fi
install_docker_packages || fail "Could not install Docker. Check the network and the Docker repository."
if command -v systemctl >/dev/null 2>&1 && [[ -d /run/systemd/system ]]; then
  systemctl enable --now docker
else
  service docker start || fail "Could not start the Docker service."
fi

log "Collecting production configuration"
if [[ "$RESUME" == true ]]; then
  DOMAIN="$(awk -F= '/^DOMAIN=/{print $2; exit}' "$INSTALL_DIR/.env")"
  [[ -n "$DOMAIN" ]] || fail "The existing $INSTALL_DIR/.env has no DOMAIN value."
  log "Reusing the configuration in $INSTALL_DIR/.env for domain $DOMAIN"
else
  DOMAIN="$(ask 'Public domain (for example lms.example.com)')"
  valid_domain "$DOMAIN" || fail "The domain is not valid."
  ACME_EMAIL="$(ask 'Email for TLS certificate expiry notices')"
  valid_email "$ACME_EMAIL" || fail "The email is not valid."
fi
ORG_NAME="$(ask 'First organization name')"
[[ -n "$ORG_NAME" ]] || fail "Organization name is required."
ORG_SLUG="$(ask 'Organization slug' "$(slugify "$ORG_NAME")")"
[[ "$ORG_SLUG" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]] || fail "Slug must contain lowercase letters, numbers and hyphens."
ADMIN_EMAIL="$(ask 'First administrator email')"
valid_email "$ADMIN_EMAIL" || fail "Administrator email is not valid."
ADMIN_FIRST_NAME="$(ask 'Administrator first name' 'Admin')"
ADMIN_LAST_NAME="$(ask 'Administrator last name')"
read -r -s -p "Administrator password: " ADMIN_PASSWORD; echo
[[ ${#ADMIN_PASSWORD} -ge 12 ]] || fail "Use a password with at least 12 characters."

if [[ "$RESUME" != true ]]; then
EMAIL_MODE="$(ask 'Email delivery method (smtp, ses, console)' 'console')"
case "$EMAIL_MODE" in
  smtp)
    EMAIL_HOST="$(ask 'SMTP host')"
    EMAIL_PORT="$(ask 'SMTP port' '587')"
    EMAIL_USER="$(ask 'SMTP username')"
    read -r -s -p "SMTP password: " EMAIL_PASSWORD; echo
    DEFAULT_FROM_EMAIL="$(ask 'Sender email' "$EMAIL_USER")"
    EMAIL_ENV="EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=$EMAIL_HOST
EMAIL_PORT=$EMAIL_PORT
EMAIL_USE_TLS=True
EMAIL_HOST_USER=$EMAIL_USER
EMAIL_HOST_PASSWORD=$EMAIL_PASSWORD"
    ;;
  ses)
    AWS_SES_ACCESS_KEY_ID="$(ask 'AWS SES access key ID')"
    read -r -s -p "AWS SES secret access key: " AWS_SES_SECRET_ACCESS_KEY; echo
    AWS_SES_REGION="$(ask 'AWS SES region' 'ap-south-1')"
    DEFAULT_FROM_EMAIL="$(ask 'Sender email' "no-reply@$DOMAIN")"
    # Transactional mail goes through the application's own AWS SES client, so
    # Django only needs a fallback backend for direct mail calls.
    EMAIL_ENV="EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
AWS_SES_ACCESS_KEY_ID=$AWS_SES_ACCESS_KEY_ID
AWS_SES_SECRET_ACCESS_KEY=$AWS_SES_SECRET_ACCESS_KEY
AWS_SES_REGION=$AWS_SES_REGION"
    ;;
  console)
    DEFAULT_FROM_EMAIL="$(ask 'Sender email' "noreply@$DOMAIN")"
    EMAIL_ENV="EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend"
    ;;
  *) fail "Email method must be smtp, ses or console." ;;
esac

STORAGE_MODE="$(ask 'File storage (local, s3)' 'local')"
case "$STORAGE_MODE" in
  local) STORAGE_ENV="USE_S3=False" ;;
  s3)
    AWS_S3_ACCESS_KEY_ID="$(ask 'S3 access key ID')"
    read -r -s -p "S3 secret access key: " AWS_S3_SECRET_ACCESS_KEY; echo
    AWS_STORAGE_BUCKET_NAME="$(ask 'S3 bucket name')"
    AWS_S3_REGION_NAME="$(ask 'S3 region' 'ap-south-1')"
    STORAGE_ENV="USE_S3=True
AWS_S3_ACCESS_KEY_ID=$AWS_S3_ACCESS_KEY_ID
AWS_S3_SECRET_ACCESS_KEY=$AWS_S3_SECRET_ACCESS_KEY
AWS_STORAGE_BUCKET_NAME=$AWS_STORAGE_BUCKET_NAME
AWS_S3_REGION_NAME=$AWS_S3_REGION_NAME"
    ;;
  *) fail "Storage must be local or s3." ;;
esac
fi

write_log "INFO  Domain: $DOMAIN"
if [[ "$RESUME" == true ]]; then
  write_log "INFO  The existing email and storage settings were kept."
else
  write_log "INFO  Email method: $EMAIL_MODE"
  write_log "INFO  Storage method: $STORAGE_MODE"
fi
if ! getent ahostsv4 "$DOMAIN" >/dev/null; then
  fail "The domain does not resolve. Point its DNS A record to this server and run again."
fi
if [[ "$RESUME" == true ]]; then
  confirm "Continue and complete the installation?" || fail "Installation cancelled."
else
  confirm "Continue with the installation?" || fail "Installation cancelled."
fi

log "Copying the project to $INSTALL_DIR"
install -d -m 0755 "$INSTALL_DIR"
if [[ "$SOURCE_DIR" != "$INSTALL_DIR" ]]; then
  tar -C "$SOURCE_DIR" \
    --exclude='./.env' --exclude='./.venv' \
    --exclude='./frontend/node_modules' --exclude='./backups' \
    -cf - . | tar -C "$INSTALL_DIR" -xf -
fi
chmod 0755 "$INSTALL_DIR/deploy/"*.sh

log "Writing protected production configuration"
RELEASE_VERSION="$(git -C "$SOURCE_DIR" describe --tags --exact-match 2>/dev/null || echo local)"
if [[ "$RESUME" == true ]]; then
  if grep -q '^RELEASE_VERSION=' "$INSTALL_DIR/.env"; then
    sed -i "s/^RELEASE_VERSION=.*/RELEASE_VERSION=$RELEASE_VERSION/" "$INSTALL_DIR/.env"
  else
    printf 'RELEASE_VERSION=%s\n' "$RELEASE_VERSION" >> "$INSTALL_DIR/.env"
  fi
  if ! grep -q '^IMAGE_REGISTRY=' "$INSTALL_DIR/.env"; then
    printf 'IMAGE_REGISTRY=%s\n' "${ORGANLMS_REGISTRY:-ghcr.io/masolutionexpert/organlms}" >> "$INSTALL_DIR/.env"
  fi
else
SECRET_KEY="$(openssl rand -hex 48)"
DB_PASSWORD="$(openssl rand -hex 24)"
cat > "$INSTALL_DIR/.env" <<EOF
DOMAIN=$DOMAIN
ACME_EMAIL=$ACME_EMAIL
RELEASE_VERSION=$RELEASE_VERSION
IMAGE_REGISTRY=${ORGANLMS_REGISTRY:-ghcr.io/masolutionexpert/organlms}
SECRET_KEY=$SECRET_KEY
DEBUG=False
# 127.0.0.1 is required by the container health check; NUM_PROXIES=1 tells
# Django that Caddy is the only proxy in front of the application.
ALLOWED_HOSTS=$DOMAIN,localhost,127.0.0.1
NUM_PROXIES=1
FRONTEND_URL=https://$DOMAIN
BACKEND_PUBLIC_URL=https://$DOMAIN
CSRF_TRUSTED_ORIGINS=https://$DOMAIN
CORS_ALLOWED_ORIGINS=https://$DOMAIN
SECURE_SSL_REDIRECT=False
SESSION_COOKIE_SECURE=True
CSRF_COOKIE_SECURE=True
SECURE_HSTS_SECONDS=31536000
DB_NAME=lms_db
DB_USER=organlms
DB_PASSWORD=$DB_PASSWORD
$EMAIL_ENV
DEFAULT_FROM_EMAIL=$DEFAULT_FROM_EMAIL
$STORAGE_ENV
EOF
chmod 600 "$INSTALL_DIR/.env"
fi
chmod 600 "$INSTALL_DIR/.env"

cd "$INSTALL_DIR"
log "Downloading images and building the application"
compose=(docker compose --env-file "$INSTALL_DIR/.env" -f "$COMPOSE_FILE")
organlms_pull_image "postgres:16-alpine" || fail "Could not download postgres:16-alpine from Docker Hub or its mirrors."
organlms_pull_image "redis:7-alpine" || fail "Could not download redis:7-alpine from Docker Hub or its mirrors."
if organlms_pull_release_images "$RELEASE_VERSION" "$INSTALL_DIR/.env"; then
  log "Using the pre-built release images"
else
  log "Release images are unavailable; building the application locally"
  organlms_pull_base_images "$INSTALL_DIR" || fail "Could not download the base images needed to build the application."
  "${compose[@]}" build backend web
fi
"${compose[@]}" up -d db redis
"${compose[@]}" up -d --no-build backend celery beat web

log "Waiting for the API"
backend_id="$("${compose[@]}" ps -q backend)"
for _ in $(seq 1 60); do
  health="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$backend_id" 2>/dev/null || true)"
  [[ "$health" == "healthy" ]] && break
  [[ "$health" == "unhealthy" ]] && fail "The backend container is unhealthy. Check its logs."
  sleep 2
done
[[ "${health:-}" == "healthy" ]] || fail "The backend did not become healthy. Check its logs."
"${compose[@]}" exec -T backend python manage.py migrate --noinput

log "Creating the first organization and administrator"
if ! "${compose[@]}" exec -T \
  -e ORGANLMS_ADMIN_PASSWORD="$ADMIN_PASSWORD" \
  backend python manage.py create_initial_organization \
  --name "$ORG_NAME" --slug "$ORG_SLUG" --admin-email "$ADMIN_EMAIL" \
  --first-name "$ADMIN_FIRST_NAME" --last-name "$ADMIN_LAST_NAME"; then
  write_log "WARN the first organization was not created; it may already exist"
  log "The first organization was not created. It may already exist."
fi

unset ADMIN_PASSWORD DB_PASSWORD SECRET_KEY AWS_S3_SECRET_ACCESS_KEY AWS_SECRET_ACCESS_KEY EMAIL_PASSWORD
log "Waiting for the HTTPS certificate and application"
for _ in $(seq 1 30); do
  if curl -fsS --max-time 10 "https://$DOMAIN/api/schema/" >/dev/null; then
    write_log "INFO  Installation completed for domain $DOMAIN"
    printf '\n\033[1;32mInstallation completed.\033[0m\n'
    printf 'Application: https://%s\n' "$DOMAIN"
    printf 'Admin panel: https://%s/admin/\n' "$DOMAIN"
    printf 'Project path: %s\n' "$INSTALL_DIR"
    printf 'Backup command: cd %s && bash deploy/backup.sh\n' "$INSTALL_DIR"
    printf 'Log file: %s\n' "$LOG_FILE"
    exit 0
  fi
  sleep 10
done

write_log "ERROR the application started, but HTTPS did not become ready"
printf '\nThe application started, but HTTPS did not become ready.\n' >&2
printf 'Check DNS, ports 80/443 and logs: docker compose --env-file %s/.env -f %s logs web\n' "$INSTALL_DIR" "$COMPOSE_FILE" >&2
printf 'Installer log: %s\n' "$LOG_FILE" >&2
exit 1
