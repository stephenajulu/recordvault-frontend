#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE=""

usage() {
  cat <<EOF
Usage: sudo $0 [--env-file /path/to/tenant.env]

Provisions an isolated single-tenant RecordVault Kenya + Paperless-ngx stack
(Caddy HTTPS + Frontend + Paperless + Gotenberg + Tika + Postgres + Redis)
and optionally configures automated daily encrypted restic backups.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file)
      ENV_FILE="${2:-}"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

if [[ "${EUID}" -ne 0 ]]; then
  echo "Error: run this script with sudo or as root." >&2
  exit 1
fi

if [[ -z "$ENV_FILE" ]]; then
  if [[ -f "$SCRIPT_DIR/tenant.env" ]]; then
    ENV_FILE="$SCRIPT_DIR/tenant.env"
  else
    echo "Error: provide --env-file <tenant.env> or create $SCRIPT_DIR/tenant.env from tenant.env.example." >&2
    exit 1
  fi
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Error: env file not found: $ENV_FILE" >&2
  exit 1
fi

set -a
# shellcheck source=/dev/null
source "$ENV_FILE"
set +a

TENANT_SLUG="${TENANT_SLUG:-}"
RECORDVAULT_DOMAIN="${RECORDVAULT_DOMAIN:-}"
TLS_MODE="${TLS_MODE:-letsencrypt}"

if [[ ! "$TENANT_SLUG" =~ ^[a-z0-9][a-z0-9_-]{1,31}$ ]]; then
  echo "Error: TENANT_SLUG must be 2-32 lowercase alphanumeric, '-' or '_' characters (got '$TENANT_SLUG')." >&2
  exit 1
fi

if [[ -z "$RECORDVAULT_DOMAIN" ]]; then
  echo "Error: RECORDVAULT_DOMAIN is required." >&2
  exit 1
fi

case "$TLS_MODE" in
  letsencrypt|internal|external) ;;
  *)
    echo "Error: TLS_MODE must be one of letsencrypt, internal, external (got '$TLS_MODE')." >&2
    exit 1
    ;;
esac

if ! command -v openssl >/dev/null 2>&1; then
  apt-get update -qq && apt-get install -y -qq openssl curl ca-certificates
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "[1/7] Installing Docker Engine + Compose plugin..."
  curl -fsSL https://get.docker.com | sh
  systemctl enable --now docker
else
  echo "[1/7] Docker already installed."
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Error: Docker Compose v2 plugin is required." >&2
  exit 1
fi

# Ensure swap on small VPS instances so OCR/Tika does not OOM
MEM_MB="$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)"
if [[ "$MEM_MB" -lt 3500 ]] && [[ -z "$(swapon --show --noheadings)" ]] && [[ ! -f /swapfile ]]; then
  echo "[2/7] Host has ${MEM_MB} MB RAM; creating 2 GB swapfile for OCR stability..."
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  if ! grep -q '^/swapfile ' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi
else
  echo "[2/7] Memory and swap checks complete (${MEM_MB} MB RAM)."
fi

TARGET_DIR="/opt/recordvault/${TENANT_SLUG}"
COMPOSE_PROJECT="rv-${TENANT_SLUG}"
mkdir -p "${TARGET_DIR}/assets"

cp "$SCRIPT_DIR/compose.prod.yml" "${TARGET_DIR}/compose.prod.yml"
cp "$SCRIPT_DIR/backup-recordvault.sh" "${TARGET_DIR}/backup-recordvault.sh"
chmod +x "${TARGET_DIR}/backup-recordvault.sh"

if [[ -d "$SCRIPT_DIR/assets" ]] && [[ -n "$(ls -A "$SCRIPT_DIR/assets" 2>/dev/null || true)" ]]; then
  cp -r "$SCRIPT_DIR/assets/." "${TARGET_DIR}/assets/"
fi

TARGET_ENV="${TARGET_DIR}/.env"
cp "$ENV_FILE" "$TARGET_ENV"
chmod 600 "$TARGET_ENV"

set_env_if_empty() {
  local key="$1"
  local val="$2"
  if grep -q "^${key}=" "$TARGET_ENV"; then
    local current
    current="$(grep "^${key}=" "$TARGET_ENV" | tail -n1 | cut -d= -f2-)"
    if [[ -z "$current" ]]; then
      sed -i "s|^${key}=.*|${key}=${val}|" "$TARGET_ENV"
    fi
  else
    printf '%s=%s\n' "$key" "$val" >> "$TARGET_ENV"
  fi
}

POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-$(openssl rand -hex 24)}"
PAPERLESS_SECRET_KEY="${PAPERLESS_SECRET_KEY:-$(openssl rand -hex 32)}"
PAPERLESS_ADMIN_PASSWORD="${PAPERLESS_ADMIN_PASSWORD:-$(openssl rand -hex 16)}"
PAPERLESS_ADMIN_USER="${PAPERLESS_ADMIN_USER:-admin}"
REF_CUSTOM_FIELD="${REF_CUSTOM_FIELD:-Reference ID}"

set_env_if_empty "POSTGRES_PASSWORD" "$POSTGRES_PASSWORD"
set_env_if_empty "PAPERLESS_SECRET_KEY" "$PAPERLESS_SECRET_KEY"
set_env_if_empty "PAPERLESS_ADMIN_PASSWORD" "$PAPERLESS_ADMIN_PASSWORD"
set_env_if_empty "PAPERLESS_ADMIN_USER" "$PAPERLESS_ADMIN_USER"
set_env_if_empty "REF_CUSTOM_FIELD" "$REF_CUSTOM_FIELD"

set -a
# shellcheck source=/dev/null
source "$TARGET_ENV"
set +a

echo "[3/7] Writing Caddyfile (${TLS_MODE})..."
CADDY_SITE_BLOCK="${RECORDVAULT_DOMAIN}"
EXTRA_TLS_DIRECTIVE=""
if [[ "$TLS_MODE" == "internal" ]]; then
  CADDY_SITE_BLOCK="https://${RECORDVAULT_DOMAIN}"
  EXTRA_TLS_DIRECTIVE="  tls internal"
elif [[ "$TLS_MODE" == "external" ]]; then
  CADDY_SITE_BLOCK=":80"
fi

cat <<EOF > "${TARGET_DIR}/Caddyfile"
${CADDY_SITE_BLOCK} {
${EXTRA_TLS_DIRECTIVE}
  encode gzip zstd

  header {
    Strict-Transport-Security "max-age=31536000; includeSubDomains"
    X-Content-Type-Options "nosniff"
    X-Frame-Options "SAMEORIGIN"
    Referrer-Policy "strict-origin-when-cross-origin"
    -Server
  }

  reverse_proxy recordvault-frontend:80
}
EOF

if command -v ufw >/dev/null 2>&1; then
  echo "[4/7] Configuring UFW firewall rules..."
  ufw allow 22/tcp >/dev/null || true
  if [[ "$TLS_MODE" != "external" ]]; then
    ufw allow 80/tcp >/dev/null || true
    ufw allow 443/tcp >/dev/null || true
  fi
else
  echo "[4/7] Skipping UFW (not installed)."
fi

echo "[5/7] Pulling images and starting services..."
docker compose --project-name "$COMPOSE_PROJECT" --env-file "$TARGET_ENV" -f "${TARGET_DIR}/compose.prod.yml" pull
docker compose --project-name "$COMPOSE_PROJECT" --env-file "$TARGET_ENV" -f "${TARGET_DIR}/compose.prod.yml" up -d --remove-orphans

echo "[6/7] Waiting for backend readiness and seeding Reference ID field..."
docker compose --project-name "$COMPOSE_PROJECT" --env-file "$TARGET_ENV" -f "${TARGET_DIR}/compose.prod.yml" exec -T \
  -e RV_USER="$PAPERLESS_ADMIN_USER" \
  -e RV_PASS="$PAPERLESS_ADMIN_PASSWORD" \
  -e RV_FIELD="$REF_CUSTOM_FIELD" \
  paperless python3 - <<'PY'
import json, os, time, urllib.error, urllib.request

base = "http://127.0.0.1:8000"
deadline = time.time() + 180
token = None

while time.time() < deadline:
    try:
        req = urllib.request.Request(
            f"{base}/api/token/",
            data=json.dumps({
                "username": os.environ["RV_USER"],
                "password": os.environ["RV_PASS"],
            }).encode(),
            headers={"Content-Type": "application/json", "Accept": "application/json; version=10"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            token = json.loads(resp.read().decode())["token"]
            break
    except Exception:
        time.sleep(3)

if not token:
    raise SystemExit("Timed out waiting for Paperless API /api/token/")

headers = {
    "Authorization": f"Token {token}",
    "Content-Type": "application/json",
    "Accept": "application/json; version=10",
}

field_name = os.environ.get("RV_FIELD", "Reference ID").strip() or "Reference ID"
req = urllib.request.Request(f"{base}/api/custom_fields/", headers=headers)
with urllib.request.urlopen(req, timeout=10) as resp:
    data = json.loads(resp.read().decode())
    existing = [item.get("name") for item in data.get("results", [])]

if field_name not in existing:
    create_req = urllib.request.Request(
        f"{base}/api/custom_fields/",
        data=json.dumps({"name": field_name, "data_type": "string"}).encode(),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(create_req, timeout=10) as resp:
        if resp.status not in (200, 201):
            raise SystemExit(f"Failed creating custom field: HTTP {resp.status}")
    print(f"Created custom field: {field_name}")
else:
    print(f"Custom field already exists: {field_name}")
PY

# Verify frontend proxy & /admin/ isolation
ADMIN_STATUS="$(docker compose --project-name "$COMPOSE_PROJECT" --env-file "$TARGET_ENV" -f "${TARGET_DIR}/compose.prod.yml" exec -T recordvault-frontend sh -c "wget -S --spider http://127.0.0.1/admin/ 2>&1 | awk '/HTTP\// {code=\$2} END {print code}'" || true)"
if [[ "$ADMIN_STATUS" != "404" ]]; then
  echo "Warning: expected /admin/ to return 404 from frontend container, got '${ADMIN_STATUS:-unknown}'." >&2
fi

if [[ -n "${RESTIC_REPOSITORY:-}" ]]; then
  echo "[7/7] Configuring encrypted restic backup service & systemd timer..."
  if ! command -v restic >/dev/null 2>&1; then
    apt-get update -qq && apt-get install -y -qq restic
  fi
  if [[ -z "${RESTIC_PASSWORD:-}" ]]; then
    RESTIC_PASSWORD="$(openssl rand -hex 24)"
    set_env_if_empty "RESTIC_PASSWORD" "$RESTIC_PASSWORD"
    export RESTIC_PASSWORD
  fi

  restic snapshots >/dev/null 2>&1 || restic init
  cp "$SCRIPT_DIR/systemd/recordvault-backup@.service" /etc/systemd/system/recordvault-backup@.service
  cp "$SCRIPT_DIR/systemd/recordvault-backup@.timer" /etc/systemd/system/recordvault-backup@.timer
  systemctl daemon-reload
  systemctl enable --now "recordvault-backup@${TENANT_SLUG}.timer"
else
  echo "[7/7] RESTIC_REPOSITORY not set; skipped automated backup timer setup."
fi

PUBLIC_URL="${RECORDVAULT_PUBLIC_URL:-https://${RECORDVAULT_DOMAIN}}"
cat <<EOF > "${TARGET_DIR}/HANDOVER.txt"
RecordVault Tenant Deployment Summary
=====================================
Tenant Slug     : ${TENANT_SLUG}
Workspace URL   : ${PUBLIC_URL}
App Name        : ${APP_NAME:-RecordVault Kenya}
TLS Mode        : ${TLS_MODE}
Install Path    : ${TARGET_DIR}
Compose Project : ${COMPOSE_PROJECT}

Admin Username  : ${PAPERLESS_ADMIN_USER}
Admin Password  : ${PAPERLESS_ADMIN_PASSWORD}
Reference Field : ${REF_CUSTOM_FIELD}
Backup Repo     : ${RESTIC_REPOSITORY:-Not configured}
Restic Password : ${RESTIC_PASSWORD:-Not configured}

Useful Commands:
  docker compose --project-name ${COMPOSE_PROJECT} --env-file ${TARGET_ENV} -f ${TARGET_DIR}/compose.prod.yml ps
  docker compose --project-name ${COMPOSE_PROJECT} --env-file ${TARGET_ENV} -f ${TARGET_DIR}/compose.prod.yml logs -f recordvault-frontend paperless
  sudo ${TARGET_DIR}/backup-recordvault.sh ${TENANT_SLUG}
EOF
chmod 600 "${TARGET_DIR}/HANDOVER.txt"

echo ""
echo "Deployment complete. Handover summary saved at ${TARGET_DIR}/HANDOVER.txt (chmod 600)."
