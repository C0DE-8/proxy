# Jara Power

Workers sign in with local accounts and open Devices → Stations. Admins can also manage workers. Both roles see every station available to the configured HeyCharge account. The only station command available through the proxy is the standard single power bank release.

## Releases

- On Devices expand an online station to see available banks and charge levels. Use Show all slots to check empty and unavailable slots. Select a ready slot, check the account, battery and amount, then confirm when someone is present to collect it. This sends a real command to Site A.
- On Releases, workers see their own history and admins can filter by account, including deleted accounts with recorded activity. Totals sum the saved price of confirmed releases through this proxy. They do not represent payment collection or activity performed directly on Site A.
- Admins can set a new whole-naira price under Releases. The starting price is ₦700. If the price changes while a confirmation is open, reopen the station. The calculator previews the current rate without sending a command.
- The server rechecks the slot and reserves it before sending one command. A successful Site A response records a release. The same slot has a 60-second cooldown. An uncertain result holds the slot for admin review. Check the physical station and Site A before selecting Resolve. A pending record left by an interruption becomes reviewable after five minutes. Refresh the history to see changes. Manual decisions are final and never send another command.
- Run `npm run migrate` from backend when upgrading. The release tables are defined in `backend/sql/releases.sql`. The migration preserves past prices and records.

## Setup

Use Node 22.22 or newer and MySQL or MariaDB. Install packages with `npm ci` in each of `backend` and `frontend`.

For a new installation copy `backend/.env.example` to `backend/.env`. Set database credentials, a random SESSION_SECRET, and SITE_A_USERNAME and SITE_A_PASSWORD for an account scoped to the intended stations. Keep SITE_A_URL at https://admin.heycharge.global/. The backend contacts https://api.heycharge.global directly. Never put these secrets in Vite variables.

From `backend`, run `npm run migrate` and, if needed, `npm run create-admin`. Migrations preserve existing users. Change passwords on any accounts created by earlier demo migrations and invalidate old sessions before deployment.

## Run

- For development, use `npm run dev` in each directory. Vite forwards /api requests to the backend port.
- For a combined server, run `npm run build` in frontend and `npm start` in backend. Serve production traffic over HTTPS with NODE_ENV=production. Set TRUST_PROXY_HOPS=1 only when a single trusted reverse proxy terminates HTTPS and overwrites forwarded headers.
- Use `npm test` in backend and `npm run lint` in frontend for checks. Run `TEST_RELEASE_DB=1 npm test` in backend with a local MySQL or MariaDB connection to include the integration test. It uses temporary tables and simulated device commands.

The backend keeps the Site A token in memory and shares station results for 10 seconds. It retries a rejected station list session once. Release commands are never automatically retried. A failed or incomplete fetch shows a retry message. The reader caps each fetch at 100 pages of 100 stations. Times are displayed in the browser's local timezone for last-online activity.


## Live URLs

The public settings in `frontend/.env` configure https://jarapower.space and https://api.jarapower.space. Production builds append `/api` to the API origin. Set `FRONTEND_URL=https://jarapower.space` in the backend environment to allow credentialed browser requests from that origin. Rebuild the frontend after changes and restart the backend after updating its environment.

Serve the contents of `frontend/dist` at the site root and route the API subdomain to Express with the `/api` prefix intact. Both hosts need valid HTTPS certificates. Keep the backend environment file outside the public web root. For a single-origin build, set `VITE_API_URL=` in `frontend/.env.local` before building.

## Social previews

The sign-in banner and social cards use the original artwork in `frontend/public/jara-power.png`. Set `VITE_PUBLIC_SITE_URL` to the public HTTPS origin before building the frontend so social platforms receive an absolute image URL. On Vercel, the production hostname is used automatically when available. Local builds use the relative image path.

## License

Jara Power is licensed under the [MIT License](LICENSE).
