# RecordVault Single-Tenant Client Deployment Kit

Drop this directory onto any Ubuntu or Debian host (RecordVault VPS, Kenyan cloud provider, on-premise office server, or global cloud) to launch an isolated, HTTPS-secured RecordVault workspace backed by Paperless-ngx, Gotenberg, Tika, PostgreSQL, Redis, and encrypted `restic` backups.

## Files

- `compose.prod.yml` — Production stack exposing only Caddy (`80`/`443`); Paperless (`8000`) stays strictly on the private Docker network.
- `tenant.env.example` — Per-client branding, domain/TLS mode, OCR, secret, and `restic` backup configuration.
- `install-recordvault.sh` — Idempotent provisioning script (Docker install, swap safety on <= 3.5 GB RAM VPS, random secret generation, Caddyfile + `ufw`, Paperless `Reference ID` seeding, `/admin/` 404 probe, and systemd backup timer setup).
- `backup-recordvault.sh` — Performs `pg_dump -Fc`, `document_exporter --compare-checksums`, collects Nginx read-access audit logs + Paperless volumes, pushes an encrypted `restic` snapshot, prunes old snapshots, and pings `HEALTHCHECK_URL`.
- `systemd/recordvault-backup@.service` & `.timer` — Daily `02:30` backup schedule (`Persistent=true`).

## Quick Provisioning

1. Copy `tenant.env.example` to a private file (for example `/root/acme-law.env`) and set `TENANT_SLUG`, `RECORDVAULT_DOMAIN`, `TLS_MODE`, `APP_NAME`, and `BRAND_PRIMARY_HEX`. Leave password/secret fields empty to auto-generate 32-byte secrets.
2. Optional: place a custom client logo at `deploy/assets/logo.png` and set `LOGO_URL=/custom-assets/logo.png`.
3. Run the installer on the server:

```bash
chmod +x deploy/install-recordvault.sh deploy/backup-recordvault.sh
sudo ./deploy/install-recordvault.sh --env-file /root/acme-law.env
```

4. Review the generated handover sheet at `/opt/recordvault/<TENANT_SLUG>/HANDOVER.txt` (`chmod 600`).

## Hosting Modes (`TLS_MODE`)

- `letsencrypt`: Public VPS or Kenyan DC with DNS `A` record pointed at the server and ports `80`/`443` open.
- `internal`: On-premise office Linux server without public DNS; Caddy issues internal TLS certificates (`tls internal`).
- `external`: Office host behind CGNAT using Cloudflare Tunnel or an external reverse proxy; Caddy serves HTTP `:80` locally while UFW keeps `80`/`443` closed externally.

## Encrypted Restore Verification Drill

Run a periodic restore check on a separate test directory or staging host:

```bash
set -a && source /opt/recordvault/<TENANT_SLUG>/.env && set +a
restic snapshots
restic restore latest --target /tmp/rv-restore-check
```
