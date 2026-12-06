# RecordVault Kenya — Records Workspace Frontend

Standalone, white-labeled React + TypeScript frontend for **RecordVault Kenya** (*"Your Records. Instantly Searchable."*), backed by a single-tenant Paperless-ngx REST API (`/api/`).

## Capabilities

- **Search & Archive (`/`):** Full-text search (`/` shortcut), recent search chips, collapsible filter drawer (multi-tag, correspondent, document type, created date range, sort order), Saved Views (`GET/POST/PATCH/DELETE /api/saved_views/`), virtualized document rows (`@tanstack/react-virtual`), server-side pagination, measured query latency, and configurable Reference ID badge (`Custom Field -> ASN-{n} -> DOC-{id}`).
- **Recent (`/recent`):** Recently added and recently modified feeds with multi-select bulk actions.
- **Document Workspace (`/documents/:id`):** Split-view `pdfjs-dist` canvas viewer (authenticated `fetch()` with bundled worker, zoom/page controls, `/thumb/` and original/archived downloads) paired with editable **Details**, **Notes**, searchable **OCR Content**, and **Permissions & History** (graceful `404`/`403` audit-log handling).
- **Bulk Operations:** Assign tags, correspondent, document type, rotate PDF pages, merge PDFs, download ZIP (`/api/documents/bulk_download/`), and confirmed delete.
- **Ingestion (`/upload`):** Drag-and-drop multi-file upload (`/api/documents/post_document/`) with optional batch classification defaults and live `/api/tasks/` polling.
- **Manage (`/manage`):** Full CRUD for Tags (color picker + matching algorithms), Correspondents, Document Types, Storage Paths, Custom Fields, Saved Views, and **Trash** (`/api/trash/` restore & purge).
- **Administration (`/administration`):** Workflows, IMAP Mail Accounts & Rules, Users & Groups/Permissions, and System Status (`/api/status/` + `/api/statistics/`).

## Local Development

1. Copy `.env.example` to `.env` and confirm `VITE_PAPERLESS_URL` (default `http://localhost:8000`).
2. Install dependencies and run the dev server:

```bash
npm install
npm run dev
```

Vite proxies `/api/` to `VITE_PAPERLESS_URL`, strips ambient `localhost` session cookies, and aligns `Origin`/`Referer` so stateless DRF `Token` auth works without Django CSRF origin errors.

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

## Production Docker & Security Controls

- **Upstream Isolation:** `docker/nginx.conf.template` proxies `/api/` to `PAPERLESS_API_URL`, sets `client_max_body_size 100M;`, strips `Cookie` / `Set-Cookie` headers (enforcing stateless `Token` auth), and returns `404` for `/admin/`, `/accounts/`, `/static/admin/`, `/api/schema/`, and `/api/docs/`.
- **HTTP Read-Access Audit Logs:** `docker/audit-log-format.conf` logs document preview, download, thumbnail, and ZIP export requests as structured JSON to `/var/log/nginx/audit.log` and `stdout` without logging `Authorization` headers.
- **Office Document Support (`.docx`, `.xlsx`, `.pptx`):** Requires `gotenberg` + `tika` enabled (`PAPERLESS_TIKA_ENABLED=1`) on the backend stack, preconfigured in `docker-compose.yml`.

## Verification

```bash
npm run typecheck
npm test
npm run build
E2E_BASE_URL=http://localhost:8080 E2E_USERNAME=admin E2E_PASSWORD=... npm run e2e
```
