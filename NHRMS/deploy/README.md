# Hostinger VPS deployment

This deployment runs the web app and API behind Caddy, which obtains HTTPS certificates for the domain. MySQL stays on the private Docker network and its data is kept in a named volume.

This starts an empty database and seeds the app's sample workspaces. It does not copy data from the current development machine. If you need existing employee or attendance data, export and restore the database before the API's first start; otherwise the app will seed initial records on its own.

## 1. Prepare the VPS and domain

Use a supported Ubuntu VPS image. Point an `A` record for the domain you want to use to the VPS public IPv4 address. If you publish an `AAAA` record, it must point to a working VPS IPv6 address. Allow inbound TCP ports 22, 80 and 443 in Hostinger's firewall and the VPS firewall. Do not expose MySQL or port 3100 publicly.

Install Docker Engine and the Docker Compose plugin using [Docker's official Ubuntu instructions](https://docs.docker.com/engine/install/ubuntu/), then connect to the VPS over SSH. Copy this project to the server, for example into `/opt/nhrms`.

## 2. Set production secrets

Create `backend/.env` on the VPS. Start from the required keys in the backend README, use newly generated long random values for `DB_PASSWORD`, `ADMIN_PASSWORD` and `HR_PASSWORD`, and set `DOMAIN` to your public domain. Keep the file private (`chmod 600 backend/.env`) and out of source control. Use the same `DB_PASSWORD` in this file; Compose reads it for MySQL and the API.

For Google sign-in, set `GOOGLE_CLIENT_ID` and the four `GOOGLE_OWNER_*` / `GOOGLE_HR_*` addresses as needed. Add `https://your-domain.example` as an authorized JavaScript origin in the Google OAuth client. The passkey RP ID and origin use `WEB_ORIGIN`, which Compose sets to this same HTTPS origin.

Before production use, replace the shared/predictable starter credentials with strong unique values. The backend README describes current account and employee password behavior; review those limitations before putting real employee records into this system.

## 3. Start the stack

From the project root on the VPS:

```sh
docker compose --env-file backend/.env -f deploy/compose.yaml up -d --build
docker compose --env-file backend/.env -f deploy/compose.yaml ps
docker compose --env-file backend/.env -f deploy/compose.yaml logs -f api web
```

Open `https://your-domain.example/api/health`; a healthy response is `{"ok":true}`. Then open the domain to load the app. Caddy may need a short time to issue its first certificate. Check DNS and firewall access to ports 80 and 443 if HTTPS does not come up.

## Update the deployment

After copying the new source to the VPS, run:

```sh
docker compose --env-file backend/.env -f deploy/compose.yaml up -d --build
```

Database data survives container rebuilds in the `mysql_data` volume. Back up that volume or use a regular MySQL dump before upgrades. Do not run `docker compose down -v` unless you intend to delete the database and Caddy certificate data.
