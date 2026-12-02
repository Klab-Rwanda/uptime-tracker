# UpTime Tracker

UpTime Tracker is a frontend application for monitoring service uptime. This repository contains the frontend application, built with **React**, **TypeScript**, and **Vite**.

## Tech stack

- [React 18](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/)
- [ESLint](https://eslint.org/) (flat config) with TypeScript and React rules

## Prerequisites

- Node.js >= 20
- npm >= 10

## Installation

1. Clone the repository:

   ```sh
   git clone git@github.com:Lessly0/UpTimeTracker.git
   cd UpTimeTracker
   ```

2. Install dependencies:

   ```sh
   npm install
   ```

3. Configure environment variables:

   ```sh
   cp .env.example .env
   ```

   The default `VITE_API_URL=/api` uses the Vite development/preview proxy to reach the hosted
   PulseMonitor API without browser CORS errors. In production either set `VITE_API_URL` to
   `https://uptime-tracker-api.onrender.com` and `VITE_WS_URL` to
   `wss://uptime-tracker-api.onrender.com`, or keep `/api` and configure your host to reverse-proxy
   `/api/*` to the API. `VITE_*` values are baked into the build, so redeploy after changing them.
   The backend must allow your deployed frontend origin. The public landing page is available at
   `/`, and the authenticated monitoring dashboard is at `/dashboard`.

## Available scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start the Vite development server with hot reload |
| `npm run build` | Type-check and build the app for production (`dist/`) |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint against the project |

## Development instructions

1. Create a branch off `main` using the naming convention described in [docs/BRANCHING_STRATEGY.md](./docs/BRANCHING_STRATEGY.md).
2. Run `npm run dev` and open the local URL shown by Vite.
3. Make your changes, run `npm run lint` and `npm run build` to verify.
4. Commit using conventional commit messages and open a pull request against `main`.

## Project structure

See [docs/PROJECT_STRUCTURE.md](./docs/PROJECT_STRUCTURE.md) for a detailed explanation of the folder organization.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines on how to contribute to this project.

## API Integration Status

The frontend consumes the hosted PulseMonitor API at `https://uptime-tracker-api.onrender.com`,
proxied through Vite at `/api/*` during development. Below is the current integration status
for each feature area.

| Feature | Endpoint(s) | Status | Notes |
|---------|------------|--------|-------|
| Platforms (Monitors) | `GET/POST/PATCH/DELETE /v1/monitors/*` | ✅ Implemented | `src/features/platform/services/platformService.ts` |
| Incidents | `GET/POST/PATCH/DELETE /v1/incidents/*`, `POST /v1/incidents/{id}/resolve` | ✅ Implemented | `src/features/logs-incidents/services/logsIncidentsService.ts` |
| Clients | `GET/POST/PATCH/DELETE /v1/clients/*` | ✅ Frontend ready | Falls back to `/v1/projects/*` while the backend spec has no clients resource |
| Logs | `GET /v1/logs` | ✅ Frontend ready | Falls back to monitor heartbeats while the backend spec has no logs resource |
| Notification Channels | `GET/POST/PATCH/DELETE /v1/notification-channels/*` | ✅ Implemented | `src/features/notifications/services/notificationsService.ts` |
| Notifications feed | `GET /v1/notifications`, `POST /v1/notifications/{id}/read`, `POST /v1/notifications/read-all` | ✅ Frontend ready | Falls back to incidents with device-local read state while the backend spec has no notifications resource |
| Notification Preferences | `GET/PATCH /v1/notification-preferences` | ✅ Frontend ready | Falls back to local defaults while the backend spec has no preferences resource |

### Adding missing backend endpoints

The backend OpenAPI spec does not yet publish clients, logs, notifications or notification-preference
resources. Each feature service calls the intended endpoint first and falls back on `404`/`405` to the
closest documented resource (clients → projects, logs → heartbeats, notifications → incidents,
preferences → local defaults). Add the endpoints to the backend and the frontend will use them
automatically without a code change.

## License

MIT
# Admin dashboard

The admin workspace is available at `/admin/login`. It shares the app theme and
uses real API authentication unless local test mode is explicitly enabled. Data
is aggregated from organizations returned by `GET /v1/organizations` and is
labelled as accessible organizations only.

Use `VITE_API_URL=/api` in `.env` for the existing Vite proxy, or set it to the
API origin (`https://uptime-tracker-api.onrender.com`) where browser CORS is
configured. The API routes and response envelopes are defined in the service layer at
`src/features/admin/adminService.ts`.

Set `VITE_ADMIN_TEST_LOGIN=true` in a local `.env.local` to enable the local
development-only login. It is disabled by default, cannot run in production,
and has no API token. The admin API facade is in
`src/features/admin/auth/adminAuthService.ts`; remove
`src/features/admin/auth/adminTestAuth.local.ts` when backend login is ready.

The API spec has no `/v1/admin` routes or platform-wide organization listing.
The admin therefore displays only organizations the signed-in account can
access. A super-admin backend role and cross-organization permissions are still
needed for platform-wide administration.
