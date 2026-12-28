# NHRMS local development

Use Node 25 and Docker Desktop. From this directory run the following commands. Keep the generated .env private.

    npm ci
    docker compose -p nhrms up -d
    docker cp nhrms-db-1:/var/lib/mysql/ca.pem ca.pem
    npm start

On a fresh checkout create .env with separate random DB_PASSWORD, ADMIN_PASSWORD and HR_PASSWORD values before starting Compose. Wait for MySQL initialization before copying the CA. MySQL 8.4 listens on loopback port 3317. The named volume retains company data. The Node API listens on loopback port 3100. In ../frontend run pnpm install and pnpm dev. Open http://localhost:8443.

Use company NOVARA or INFINIT. The owner ID is OWN-001 with ADMIN_PASSWORD. HR uses HR-001 with HR_PASSWORD. Employees use the email and name/mobile password after HR requests details. Sessions expire after eight hours or a server restart.

GET /api/health checks MySQL. POST /api/login takes company, role, email and password. Use the returned bearer token for GET /api/workspace, PATCH /api/workspace and POST /api/logout. PATCH accepts revision and changes (module and row pairs). Reload after a 409. Run node --env-file=.env smoke.mjs for a temporary draft test.

Each company starts with sample records. Existing browser data stays in IndexedDB and is not automatically imported. Attachments use LONGBLOB columns. The API converts them to data URLs for the browser. The server limits requests to 48 MB. This development build uses shared administrator credentials and predictable employee passwords. Replace these with individual accounts and password setup before handling real employee data. Business validations remain partly client-side.


## Relational storage

schema.sql defines the active tables. On startup the API creates missing tables and seeds only new companies. model.mjs maps module fields to columns. Run node model.mjs --generate to regenerate the DDL after changing the model. Existing tables require explicit ALTER migrations.

For an original records database only, stop the old API, back up MySQL, apply schema.sql and run node --env-file=.env migrate.mjs once. This imports rows transactionally and checks them against the originals. Rename records to legacy_records_backup after verification. Never replay the old snapshot over live changes. The current local database has already been migrated.

The composite keys include company. Foreign keys link employees, candidates, onboarding, departments, jobs, projects and leave policies. Display labels remain for historical records with missing parents. Run node --env-file=.env relational-test.mjs for a rolled-back attachment and foreign key test.

## Google sign-in
Create a Web client in Google Cloud with http://localhost:8443 as an authorized JavaScript origin. Set GOOGLE_CLIENT_ID in backend/.env. Set GOOGLE_OWNER_NOVARA, GOOGLE_HR_NOVARA, GOOGLE_OWNER_INFINIT and GOOGLE_HR_INFINIT to the corresponding Google email addresses. An empty entry disables Google access for that privileged role. Employees use the email registered in onboarding. Restart the API after changing .env. No client secret is needed. The UI shows workspace names and keeps tenant keys internal.

## Camera verification and passkeys

Install Python 3.11 in addition to Node. From backend on Windows run:

    python -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt

The Node server calls the isolated Python worker using .venv or FACE_PYTHON. The YuNet and SFace models and licenses in models/ come from OpenCV Zoo. Camera check-in requires one clear face per image and a cosine similarity of at least 0.50. This is a project threshold, not a guaranteed accuracy level. It does not check liveness. Reference photos are copied when HR completes onboarding. Existing completed employees use their available photo at migration. Subsequent profile edits do not replace this reference. Attendance photos and reference data remain in MySQL. Set appropriate retention and access policies before handling real biometric data.

For local development use http://localhost:8443. On phones use a trusted HTTPS site with /api reverse proxied to the backend. Set WEB_ORIGIN to the exact web origin (no trailing slash), configure the same Google origin and restart the API. Use the same domain across devices before enrolling. WebAuthn requests user verification, which can include device PIN. Each account has one registered passkey. Use a synced passkey across devices. Without a registered key, non-mobile clients reporting no platform authenticator can still use the original login. Once enrolled a verified passkey is required. The first enrollment relies on primary login security.

Run node --env-file=.env attendance-test.mjs with TEST_FACE and TEST_OTHER set to paths of two different consenting test portraits for full face checks. Test transactions roll back.

## Isolated mobile test

The mobile instance uses its own MySQL volume, passkeys and passwords. Google OAuth is not configured on this origin. It serves the compiled frontend, so rebuild frontend after edits. Only use a trusted private network and a clean computer. Never accept a browser certificate warning or transfer a private key. If this PC is suspected of compromise, clean it first and generate fresh keys on a trusted machine.

From backend restart with:

    docker compose --env-file mobile-local/mobile.env -p nhrms-mobile -f mobile-compose.yaml up -d
    npm run mobile

Use the WEB_ORIGIN in mobile-local/mobile.env on the same Wi-Fi. No router forwarding is needed. If a phone cannot resolve the hostname check local DNS and wireless client isolation. The hostname includes the IP, so a change of IP creates a different passkey origin. Use a DHCP reservation. The credentials in mobile-local/mobile.env apply only to the test instance. Owner uses OWN-001 and HR uses HR-001. In Onboarding request personal details for a sample employee, sign in as that employee, submit a photo and details, then complete onboarding as HR. Sign in again as the employee for Attendance. Use test data only.

For a clean machine, generate a short-lived CA and leaf using the backend virtual environment with cryptography installed and mobile-cert.py. It requires an empty set of certificate filenames under mobile-local and uses MOBILE_BIND and WEB_ORIGIN from mobile.env. The CA signing key is never saved. Transfer only NHRMS-test-ca.crt over USB and verify its SHA-256 digest. Android settings vary by manufacturer. Search Settings for Install a certificate, choose CA certificate and select that file. Use Chrome and allow camera access. Remove the test CA from user credentials when done. Never install mobile.key or mysql.pem on a phone.

Stop the mobile server with Ctrl+C in its terminal and run:

    docker compose --env-file mobile-local/mobile.env -p nhrms-mobile -f mobile-compose.yaml stop
