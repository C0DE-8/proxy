# Site Proxy

Workers sign in with local accounts and open Devices → Stations. Admins can also manage workers. Both roles see every station available to the configured HeyCharge account. The proxy exposes a read-only list and details. It does not grant access to Site A's assignment, financial, or device controls.

## Setup

Use Node 22.22 or newer and MySQL or MariaDB. Install packages with `npm ci` in each of `backend` and `frontend`.

For a new installation copy `backend/.env.example` to `backend/.env`. Set database credentials, a random SESSION_SECRET, and SITE_A_USERNAME and SITE_A_PASSWORD for an account scoped to the intended stations. Keep SITE_A_URL at https://admin.heycharge.global/. The backend contacts https://api.heycharge.global directly. Never put these secrets in Vite variables.

From `backend`, run `npm run migrate` and, if needed, `npm run create-admin`. Migrations preserve existing users. Change passwords on any accounts created by earlier demo migrations and invalidate old sessions before deployment.

## Run

- For development, use `npm run dev` in each directory. Vite forwards /api requests to the backend port.
- For a combined server, run `npm run build` in frontend and `npm start` in backend. Serve production traffic over HTTPS with NODE_ENV=production. Set TRUST_PROXY_HOPS=1 only when a single trusted reverse proxy terminates HTTPS and overwrites forwarded headers.
- Use `npm test` in backend and `npm run lint` in frontend for checks.

The backend keeps the Site A token in memory and shares station results for 10 seconds. It retries a rejected session once. A failed or incomplete fetch shows a retry message. The reader caps each fetch at 100 pages of 100 stations. Times are displayed in the browser's local timezone for last-online activity.
