# RecordVault Kenya — Records Workspace Frontend

Standalone, white-labeled React + TypeScript frontend for **RecordVault Kenya** (*"Your Records. Instantly Searchable."*), backed by a single-tenant Paperless-ngx REST API (`/api/`).

Repository: `https://github.com/stephenajulu/recordvault-frontend.git`

## Stack

- **UI & Routing:** React 19, TypeScript (`strict`), React Router v7, Tailwind CSS, `lucide-react`
- **Data & Virtualization:** TanStack Query v5, `@tanstack/react-virtual`
- **PDF Viewing:** `pdfjs-dist` (bundled worker, authenticated binary fetch)
- **Build & Test:** Vite 6, Vitest, Docker + Nginx (`docker/nginx.conf.template`)

## Capabilities

- **Search & Archive (`/`):** Full-text search (`/` keyboard shortcut), recent search chips, collapsible filter drawer (multi-tag, correspondent, document type, created date range, sort order), Saved Views (`GET/POST/PATCH/DELETE /api/saved_views/`), virtualized document rows, server-side pagination, measured query latency, and configurable Reference ID badge (`Custom Field -> ASN-{n} -> DOC-{id}`).
- **Recent (`/recent`):** Recently added and recently modified feeds with multi-select bulk actions.
- **Document Workspace (`/documents/:id`):** Split-view `pdfjs-dist` canvas viewer (zoom/page controls, `/thumb/`, original and archived downloads) paired with editable **Details**, **Notes**, searchable **OCR Content**, and **Permissions & History** (graceful `404`/`403` audit-log handling).
- **Bulk Operations:** Assign tags, correspondent, document type, rotate PDF pages, merge PDFs, download ZIP (`/api/documents/bulk_download/`), and confirmed delete via `/api/documents/bulk_edit/`.
- **Ingestion (`/upload`):** Drag-and-drop multi-file upload (`/api/documents/post_document/`) with optional batch classification defaults and live `/api/tasks/` polling.
- **Manage (`/manage`):** Full CRUD for Tags (color picker + matching algorithms), Correspondents, Document Types, Storage Paths, Custom Fields, Saved Views, and **Trash** (`/api/trash/` restore & purge).
- **Administration (`/administration`):** Workflows, IMAP Mail Accounts & Rules, Users & Groups/Permissions, and System Status (`/api/status/` + `/api/statistics/`).

## Repository Layout

```text
.
├── Dockerfile                  # Multi-stage Vite build -> Nginx runtime
├── docker-compose.yml          # Frontend + Paperless + Gotenberg + Tika + Postgres + Redis
├── docker/
│   ├── audit-log-format.conf   # Structured JSON HTTP read-access log format
│   ├── docker-entrypoint.sh    # Generates runtime /config.js and Nginx proxy config
│   └── nginx.conf.template     # /api/ proxy, /admin/ 404 blocks, cookie stripping
├── e2e/
│   └── recordvault.e2e.mjs     # Headless browser smoke & flow verification script
└── src/
    ├── api/                    # HTTP client, v10 types, and endpoint modules
    ├── components/             # admin, detail, documents, layout, manage, search, ui, viewer
    ├── config/                 # Runtime config loader (/config.js + Vite env fallback)
    ├── hooks/                  # Shared taxonomy queries
    ├── pages/                  # Route-level pages (lazy-loaded workspace views)
    ├── state/                  # Stateless DRF Token auth & React Query store
    └── styles/                 # Light/dark WCAG 2.2 AA design tokens
```

## Quick Start

### 1. Clone

```bash
git clone https://github.com/stephenajulu/recordvault-frontend.git
cd recordvault-frontend
```

### 2. Local Development

1. Copy `.env.example` to `.env` and set `VITE_PAPERLESS_URL` (default `http://localhost:8000`).
2. Install dependencies and start the dev server:

```bash
npm install
npm run dev
```

Vite proxies `/api/` to `VITE_PAPERLESS_URL`, strips ambient `localhost` session cookies, and aligns `Origin`/`Referer` so stateless DRF `Token` authentication (`POST /api/token/`) works without Django CSRF origin errors. All API requests send `Accept: application/json; version=10`.

### 3. Local Docker Compose Stack

For a local development/staging stack (frontend on port `8080`, plus Paperless-ngx, Gotenberg, Tika, PostgreSQL 16, and Redis 7):

```bash
docker compose up -d --build
```

### 4. Production Client Deployment (`deploy/`)

Container images are published to GitHub Container Registry (`ghcr.io/stephenajulu/recordvault-frontend`) by `.github/workflows/publish-ghcr.yml`.

For isolated single-tenant client servers (RecordVault VPS, Kenyan data centers, on-premise Linux hosts, or global cloud), use the automated provisioning bundle in [deploy/README.md](deploy/README.md):

- [deploy/compose.prod.yml](deploy/compose.prod.yml) — Caddy TLS proxy + frontend + Paperless-ngx + Gotenberg + Tika + Postgres + Redis
- [deploy/install-recordvault.sh](deploy/install-recordvault.sh) — One-command installer (`letsencrypt`, `internal`, or `external` tunnel TLS, auto-generated secrets, `Reference ID` seeding, UFW rules, and systemd backup setup)
- [deploy/backup-recordvault.sh](deploy/backup-recordvault.sh) — Encrypted daily `restic` snapshots (`pg_dump` + `document_exporter` + Nginx `audit.log` + Paperless volumes) via `deploy/systemd/recordvault-backup@.timer`

## Runtime White-Label Configuration

A single Docker image serves any RecordVault client organisation. On container start, `docker/docker-entrypoint.sh` writes environment variables into `/usr/share/nginx/html/config.js` (served with `Cache-Control: no-store`):

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PAPERLESS_API_URL` | `http://paperless:8000` | Upstream API origin proxied at `/api/` |
| `APP_NAME` | `RecordVault Kenya` | Header, sign-in title, and page title |
| `APP_TAGLINE` | `Your Records. Instantly Searchable.` | Workspace subtitle |
| `BRAND_PRIMARY_HEX` | `#1D4ED8` | Primary brand accent color |
| `BRAND_PRIMARY_HOVER_HEX` | *(auto-darkened)* | Hover shade (`#1E40AF` for default blue) |
| `LOGO_URL` | `/images/logo.png` | Navbar/login logo image URL |
| `REF_CUSTOM_FIELD` | `Reference ID` | Custom field name for right-aligned row pill |
| `API_VERSION` | `10` | `Accept: application/json; version=...` header |

Local `vite dev` reads the corresponding `VITE_*` variables from `.env` (see `.env.example`).

## Production Security & Operational Controls

- **Upstream Isolation:** `docker/nginx.conf.template` proxies `/api/` to `PAPERLESS_API_URL`, sets `client_max_body_size 100M;`, strips incoming `Cookie` headers and hides upstream `Set-Cookie` headers (enforcing stateless `Token` auth), and returns `404` for `/admin/`, `/accounts/`, `/static/admin/`, `/api/schema/`, and `/api/docs/`.
- **HTTP Read-Access Audit Logs:** `docker/audit-log-format.conf` logs document preview, download, thumbnail, and bulk ZIP export requests as structured JSON to `/var/log/nginx/audit.log` and `stdout` without logging `Authorization` headers.
- **Office Document Support (`.docx`, `.xlsx`, `.pptx`):** Requires `gotenberg` and `tika` enabled (`PAPERLESS_TIKA_ENABLED=1`) on the backend stack, preconfigured in `docker-compose.yml`. A standalone Paperless-ngx container without Tika/Gotenberg rejects `.docx` uploads at `/api/documents/post_document/`.

## Verification

```bash
npm run typecheck
npm test
npm run build
```

Optional end-to-end verification (requires Playwright installed separately and a running instance):

```bash
E2E_BASE_URL=http://localhost:8080 E2E_USERNAME=admin E2E_PASSWORD=your-password npm run e2e
```
