# Escapeora Backend

Escapeora is a TypeScript/Express modular backend built around a modular-monolith structure, shared clean architecture infrastructure, and explicit module composition boundaries.

## Technology

- Node.js ES modules
- Express 5
- TypeScript strict mode
- MongoDB and Mongoose
- Zod request and environment validation
- JWT authentication
- Vitest and Supertest

## Structure

```text
src/
  app.ts
  server.ts
  config/
  routes/
  modules/
    auth/
      presentation/routes/
      auth.module.ts
  shared/
    constants/
    database/
    errors/
    http/
    middleware/
    types/
    validators/
tests/
```

Only modules with real current functionality are created. The auth module owns the existing auth route surface. Add domain, application, infrastructure, and presentation folders only when a module needs those responsibilities.

## Request flow

```text
helmet -> CORS -> rate limiter -> request ID -> parsers
-> HTTP logger -> Mongo sanitizer -> routes
-> 404 handler -> centralized error handler
```

## API response contract

Success responses include `success`, `statusCode`, `message`, and optional `data`/`meta`.

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Operation successful",
  "data": {},
  "meta": null
}
```

Paginated collections use:

```json
{
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 10,
      "totalItems": 100,
      "totalPages": 10,
      "hasNextPage": true,
      "hasPreviousPage": false
    }
  }
}
```

Errors include `success`, `statusCode`, `status`, `message`, `code`, optional structured `errors`, and a `requestId`.

```json
{
  "success": false,
  "statusCode": 400,
  "status": "fail",
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "errors": [
    {
      "field": "email",
      "message": "Please enter a valid email address",
      "code": "invalid_format"
    }
  ],
  "requestId": "trace-id"
}
```

HTTP 204 responses have no body.

## Error handling

`AppError` represents expected operational failures. Zod, Mongoose validation/cast/duplicate-key, JWT, malformed JSON, and MongoDB connection failures are normalized in the shared error mapper. Production hides unexpected programming-error details. Stable frontend-facing codes are exported from `shared/constants/error-codes.ts`.

## Authentication

The bearer-token middleware verifies access JWTs and attaches only `id`, `email`, and `role` to `req.user`. Protected routes must perform resource ownership and role checks. Passwords or tokens must not be written to logs or responses. Refresh-token implementation should use revocation and rotation when the auth module gains account features.

## Environment

Copy `.env.example` to `.env`. JWT secrets must contain at least 32 characters. `MONGODB_URI` is optional for development/test scaffolding but required for production startup.

## Commands

```powershell
npm install
npm run dev
npm run typecheck
npm run build
npm test
```

Tests use an isolated in-memory MongoDB instance and must not connect to a production database.

## Current API surface

- `GET /` - service status
- `GET /health` - health metadata
- `GET /api/v1/auth/*` - auth router placeholder; no endpoints are currently implemented

Unknown routes return the standardized 404 error contract.
