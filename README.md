# Aemenersol Dashboard

A two-module app — **Sign In** and **Dashboard** — built with Angular 14,
shipped as both a website and an Electron desktop app from the same
codebase. Authentication is online-first against the Aemenersol API, with
an offline fallback validated through a local PouchDB cache.

## Tech stack

- Angular 14 + Angular CLI
- Electron, packaged with `electron-builder`
- PouchDB (`pouchdb-browser`) for the offline credential cache
- Bootstrap 4 (base CSS framework) with a custom Sass design system on top
- Chart.js via `ng2-charts` for the donut and bar charts
- RxJS, TypeScript strict mode
- NPM for package management

## Project structure

```
electron/
├── main.js              Creates the BrowserWindow, loads the Angular app
└── preload.js            contextBridge — exposes window.electronAPI only

src/app/
├── core/
│   ├── guards/           AuthGuard (protects /dashboard), NoAuthGuard (protects /sign-in)
│   ├── interceptors/     AuthInterceptor — attaches Bearer token, handles 401
│   ├── models/           TypeScript interfaces for the API contracts
│   ├── services/
│   │   ├── auth.service.ts        Online login + offline fallback orchestration
│   │   ├── pouch-auth.service.ts  PouchDB credential cache (hashed, never plaintext)
│   │   ├── dashboard.service.ts   GET /dashboard
│   │   └── platform.service.ts    Reads window.electronAPI — web vs. desktop
│   └── utils/
│       └── crypto.util.ts         SHA-256 hashing via the Web Crypto API
├── features/
│   ├── sign-in/          Sign In module (lazy-loaded)
│   └── dashboard/        Dashboard module (lazy-loaded, route-guarded)
├── app-routing.module.ts  Uses HashLocationStrategy (required for file:// in Electron)
└── app.module.ts
```

## Getting started — web

```bash
npm install
npm start          # ng serve, http://localhost:4200
```

```bash
npm run build       # production web build → dist/aem-dashboard
npm test            # unit tests (Karma + Jasmine)
```

## Getting started — Electron desktop app

**Run in development** (Angular dev server + Electron together, with live reload):
```bash
npm run electron:dev
```
This starts `ng serve` on port 4200, waits for it to come up, then launches
Electron pointed at it (`ELECTRON_START_URL=http://localhost:4200`), with
DevTools open.

**Build a runnable unpacked app** (fastest way to test a real production
build without generating an installer):
```bash
npm run electron:pack
```
The runnable app lands in `release/<platform-unpacked>/`.

**Build a distributable installer** for your current OS (`.exe`/NSIS on
Windows, `.dmg` on macOS, `AppImage` on Linux):
```bash
npm run electron:dist
```
Output lands in `release/`.

Both `electron:pack` and `electron:dist` first run `electron:build`, which
runs `ng build --configuration production --base-href ./` — the packaged
app loads `dist/aem-dashboard/index.html` directly off disk via a `file://`
URL (see `electron/main.js`), so asset paths must be relative and routing
must not depend on a server. That's also why `app-routing.module.ts` uses
`HashLocationStrategy` instead of Angular's default — routes look like
`index.html#/dashboard` instead of `/dashboard`, which still works with no
server involved at all.

## How authentication works

**Sign In** (`/sign-in`) calls `AuthService.login({ username, password })`,
which runs this sequence:

1. **Try the real API first** — `POST http://test-demo.aemenersol.com/api/account/login`.
2. **API succeeds** → store the Bearer token, and cache the credential in
   PouchDB for offline use later (see below). User is signed in.
3. **API actively rejects the credentials** (400/401) → that error is shown
   as-is. The server is always the source of truth — there is no fallback
   for a credential the server has explicitly rejected.
4. **API is unreachable** (network error, `status === 0` — no internet,
   server down, etc.) → fall back to **`PouchAuthService.verifyOffline()`**,
   which checks the entered username/password against whatever was cached
   from the last successful *online* login on this device. If it matches,
   the user is signed in using the cached Bearer token, with `source:
   'offline'` flagged on the result. If it doesn't match (wrong password,
   or this user has never logged in successfully on this device before),
   login fails with a clear "you appear to be offline" message.

This is the core PouchDB integration the Electron test asks for: real
credential validation against a local PouchDB database, used specifically
as the offline path when the login API can't be reached — not a permanent
substitute for the API, and never consulted when the API is reachable and
says "no."

**Once signed in:**
- **`AuthInterceptor`** automatically attaches `Authorization: Bearer <token>`
  to every outgoing HTTP request.
- **`AuthGuard`** blocks direct/typed navigation to `/dashboard` without a
  token, redirecting to `/sign-in`. **`NoAuthGuard`** does the reverse.
- If the API ever responds `401` later (token expired/rejected), the
  interceptor clears the token and redirects to `/sign-in?sessionExpired=true`.
- If a user signed in via the offline cache, the Dashboard's topbar shows a
  "Signed in offline" indicator instead of "Live data," and if the
  dashboard's own API call also fails, the error message explains that
  live data needs a connection rather than showing a generic error.

### Credential storage — what PouchDB actually stores

`PouchAuthService` never stores a plaintext password. On a successful
online login it stores, per username: a SHA-256 hash of the password
(salted with the normalized username), the Bearer token returned by the
API, and a timestamp. `verifyOffline()` re-hashes whatever the user just
typed and compares hashes — it never compares plaintext, and the cached
Bearer token is only returned on a hash match.

### Test credentials

| Field    | Value                 |
|----------|------------------------|
| Email    | `user@aemenersol.com` |
| Password | `Test@123`             |

A "Use test credentials" button on the Sign In screen fills these in. Note
that the *offline* path only works once these credentials have been
validated online at least once on that machine — PouchDB has nothing to
check against on a completely fresh install with no network ever reached.

## API contracts implemented

**Sign In**
```
POST /api/account/login
Body: { "username": string, "password": string }
Response: Bearer token (string, or wrapped as { token } / { access_token })
```

**Dashboard**
```
GET /api/dashboard
Response: { "chartDonut": Array, "chartbar": Array, "tableUsers": Array }
```

`chartDonut` and `chartbar` entries are read flexibly — each item's `label`
(or `name`) becomes the chart label, and `value` becomes its numeric value.
`tableUsers` is rendered as a data table with columns derived automatically
from the keys of the first row, so it adapts to whatever fields the API
actually returns.

## Form validation

The Sign In form uses Angular Reactive Forms:
- Email is required and must be a valid email format.
- Password is required, minimum 6 characters.
- The submit button is disabled while a request is in flight, and submission
  is blocked entirely (with inline field errors shown) if the form is invalid.

## Electron security notes

`electron/main.js` follows Electron's current security guidance:
`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`. The
renderer (the Angular app) never gets direct Node.js access. `preload.js`
exposes exactly one thing via `contextBridge` — `window.electronAPI =
{ isElectron, appVersion }` — which `PlatformService` reads to show a small
"Desktop" badge in the UI; there is no IPC channel exposed for anything
else, since PouchDB (via `pouchdb-browser`, IndexedDB-backed) and the login
API call both run directly and safely in the renderer with no need for
main-process mediation. Links opened with `target="_blank"` are routed to
the user's default browser instead of opening inside the app.

## Notes

- `environment.ts` / `environment.prod.ts` hold `apiBaseUrl` — update this in
  one place if the API host ever changes.
- Network requests in this environment could not be live-tested against
  `test-demo.aemenersol.com` while building (no outbound network access in
  the build sandbox), so double-check the exact shape of the login response
  against the real API. `AuthService`'s token-extraction logic already
  handles a raw string token or a token wrapped in `token` / `access_token`
  / `bearerToken` — adjust there if the real response uses a different
  field name.
- `electron-builder`'s packaging step (`electron:pack` / `electron:dist`)
  was not run end-to-end in this build environment either, for the same
  reason (no network access to download per-platform Electron binaries
  during packaging). The configuration in `package.json`'s `build` block
  follows electron-builder's standard schema, but it's worth running
  `npm run electron:pack` once locally to confirm it produces a working
  app before relying on `electron:dist` for a final installer.
