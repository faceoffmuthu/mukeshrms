# Backend only on a Hostinger VPS

This stack deploys the Node API, its MySQL database, and Caddy as an HTTPS reverse proxy. It does not build or serve the frontend. Set a DNS `A` record for the API hostname to the VPS IPv4 address, and allow inbound TCP ports 80 and 443 (plus SSH) in Hostinger's firewall. Keep database port 3306 and API port 3100 private.

## Configure on the VPS

Use the project files already prepared here, and create `backend/.env` on the VPS with fresh `DB_PASSWORD`, `ADMIN_PASSWORD`, and `HR_PASSWORD` values. Set `WEB_ORIGIN` to the exact HTTPS origin where the frontend will run if you use passkeys. The browser app currently sends relative `/api` requests, so when the frontend is hosted separately, configure its web server to proxy `/api/*` to this API or update its API URL and CORS configuration.

Set the API hostname as `DOMAIN` when running Compose. From the project root:

```sh
chmod 600 backend/.env
DOMAIN=api.your-domain.example docker compose --env-file backend/.env -f deploy/backend-only.compose.yaml up -d --build
DOMAIN=api.your-domain.example docker compose --env-file backend/.env -f deploy/backend-only.compose.yaml ps
DOMAIN=api.your-domain.example docker compose --env-file backend/.env -f deploy/backend-only.compose.yaml logs -f api proxy
```

Check `https://api.your-domain.example/api/health`; a healthy response is `{"ok":true}`. Database contents persist in the `mysql_data` named volume. The first start seeds sample workspaces; it does not import data from a development database. Back up and migrate existing data before starting the API if you need to preserve it.

Update by copying the new project source to the VPS and rerunning the first `docker compose ... up -d --build` command. Do not use `docker compose down -v` unless you intend to delete the database and Caddy data.
