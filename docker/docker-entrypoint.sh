#!/bin/sh
set -eu

escape_js() {
  printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'
}

APP_NAME_VAL="$(escape_js "${APP_NAME:-RecordVault Kenya}")"
APP_TAGLINE_VAL="$(escape_js "${APP_TAGLINE:-Your Records. Instantly Searchable.}")"
BRAND_PRIMARY_VAL="$(escape_js "${BRAND_PRIMARY_HEX:-#1D4ED8}")"
BRAND_PRIMARY_HOVER_VAL="$(escape_js "${BRAND_PRIMARY_HOVER_HEX:-}")"
LOGO_URL_VAL="$(escape_js "${LOGO_URL:-/images/logo.png}")"
REF_CUSTOM_FIELD_VAL="$(escape_js "${REF_CUSTOM_FIELD:-Reference ID}")"
API_VERSION_VAL="$(escape_js "${API_VERSION:-10}")"

cat <<EOF > /usr/share/nginx/html/config.js
window.__CONFIG__ = {
  APP_NAME: "${APP_NAME_VAL}",
  APP_TAGLINE: "${APP_TAGLINE_VAL}",
  BRAND_PRIMARY_HEX: "${BRAND_PRIMARY_VAL}",
  BRAND_PRIMARY_HOVER_HEX: "${BRAND_PRIMARY_HOVER_VAL}",
  LOGO_URL: "${LOGO_URL_VAL}",
  REF_CUSTOM_FIELD: "${REF_CUSTOM_FIELD_VAL}",
  API_VERSION: "${API_VERSION_VAL}"
};
EOF

export PAPERLESS_API_URL="${PAPERLESS_API_URL:-http://paperless:8000}"
envsubst '${PAPERLESS_API_URL}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf

exec nginx -g 'daemon off;'
