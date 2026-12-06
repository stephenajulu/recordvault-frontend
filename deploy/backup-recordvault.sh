#!/usr/bin/env bash
set -euo pipefail

TENANT_SLUG="${1:-}"
if [[ -z "$TENANT_SLUG" ]]; then
  echo "Usage: $0 <tenant-slug>" >&2
  exit 1
fi

TARGET_DIR="/opt/recordvault/${TENANT_SLUG}"
ENV_FILE="${TARGET_DIR}/.env"
COMPOSE_FILE="${TARGET_DIR}/compose.prod.yml"
COMPOSE_PROJECT="rv-${TENANT_SLUG}"

if [[ ! -f "$ENV_FILE" ]] || [[ ! -f "$COMPOSE_FILE" ]]; then
  echo "Error: tenant installation not found under ${TARGET_DIR}" >&2
  exit 1
fi

set -a
# shellcheck source=/dev/null
source "$ENV_FILE"
set +a

if [[ -z "${RESTIC_REPOSITORY:-}" ]] || [[ -z "${RESTIC_PASSWORD:-}" ]]; then
  echo "Error: RESTIC_REPOSITORY and RESTIC_PASSWORD must be configured in ${ENV_FILE}" >&2
  exit 1
fi

STAGING_DIR="$(mktemp -d)"
trap 'rm -rf "$STAGING_DIR"' EXIT

compose() {
  docker compose --project-name "$COMPOSE_PROJECT" --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"
}

echo "[1/4] Dumping PostgreSQL database..."
compose exec -T db pg_dump -U paperless -Fc paperless > "${STAGING_DIR}/paperless.pgdump"

echo "[2/4] Running Paperless document_exporter..."
compose exec -T paperless document_exporter /usr/src/paperless/export --no-progress-bar --compare-checksums --delete

echo "[3/4] Collecting Nginx HTTP read-access audit logs and volume paths..."
compose cp recordvault-frontend:/var/log/nginx/audit.log "${STAGING_DIR}/nginx-audit.log" 2>/dev/null || true

MEDIA_PATH="$(docker volume inspect -f '{{ .Mountpoint }}' "${COMPOSE_PROJECT}_paperless_media")"
DATA_PATH="$(docker volume inspect -f '{{ .Mountpoint }}' "${COMPOSE_PROJECT}_paperless_data")"
EXPORT_PATH="$(docker volume inspect -f '{{ .Mountpoint }}' "${COMPOSE_PROJECT}_paperless_export")"

echo "[4/4] Creating encrypted restic snapshot & applying retention policy..."
restic backup \
  --tag "tenant:${TENANT_SLUG}" \
  "${STAGING_DIR}" \
  "${MEDIA_PATH}" \
  "${DATA_PATH}" \
  "${EXPORT_PATH}"

restic forget \
  --tag "tenant:${TENANT_SLUG}" \
  --keep-daily 14 \
  --keep-weekly 8 \
  --keep-monthly 12 \
  --prune

if [[ -n "${HEALTHCHECK_URL:-}" ]]; then
  curl -fsS -m 10 --retry 3 "$HEALTHCHECK_URL" >/dev/null
fi

echo "Backup finished successfully for tenant '${TENANT_SLUG}'."
