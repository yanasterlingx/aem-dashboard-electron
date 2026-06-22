# Aemenersol Dashboard

A two-module Angular 14 application: **Sign In** and **Dashboard**, built against the Aemenersol test API.

## Tech stack

- Angular 14 + Angular CLI
- Bootstrap 4 (base CSS framework) with a custom Sass design system on top
- Chart.js via `ng2-charts` for the donut and bar charts
- RxJS, TypeScript strict mode
- NPM for package management

## Project structure

```
src/app/
├── core/
│   ├── guards/          AuthGuard (protects /dashboard), NoAuthGuard (protects /sign-in)
│   ├── interceptors/    AuthInterceptor — attaches Bearer token, handles 401
│   ├── models/          TypeScript interfaces for the API contracts
│   └── services/        AuthService, DashboardService
├── features/
│   ├── sign-in/         Sign In module (lazy-loaded)
│   └── dashboard/       Dashboard module (lazy-loaded, route-guarded)
├── app-routing.module.ts
└── app.module.ts
```

## Getting started

```bash
npm install
npm start          # ng serve, runs on http://localhost:4200
```

To build for production:

```bash
npm run build
```

To run unit tests:

```bash
npm test
```

## How authentication works

1. **Sign In** (`/sign-in`) posts `{ username, password }` to
   `POST http://test-demo.aemenersol.com/api/account/login`.
2. On success, the API's Bearer token is stored in `localStorage` and the user
   is routed to `/dashboard`.
3. **`AuthInterceptor`** automatically attaches `Authorization: Bearer <token>`
   to every outgoing HTTP request — no API call needs to set the header manually.
4. **`AuthGuard`** blocks direct/typed navigation to `/dashboard` when no token
   exists, redirecting to `/sign-in`. **`NoAuthGuard`** does the reverse: a
   signed-in user can't navigate back to `/sign-in`.
5. If the API ever responds `401` (token missing/expired/rejected), the
   interceptor clears the token and redirects to `/sign-in?sessionExpired=true`.

### Test credentials

| Field    | Value               |
|----------|----------------------|
| Email    | `user@aemenersol.com` |
| Password | `Test@123`            |

A "Use test credentials" button on the Sign In screen fills these in for convenience.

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

## Notes

- `environment.ts` / `environment.prod.ts` hold `apiBaseUrl` — update this in
  one place if the API host ever changes.
- Network requests in this environment could not be live-tested against
  `test-demo.aemenersol.com` while building (no outbound network access in the
  build sandbox), so double-check the exact shape of the login response
  against the real API. `AuthService.extractToken()` already handles a raw
  string token or a token wrapped in `token` / `access_token` / `bearerToken` —
  adjust there if the real response uses a different field name.
