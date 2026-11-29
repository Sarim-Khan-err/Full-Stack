# Lab 9: Fitcheck with the complete NestJS request pipeline

This lab builds on the Lab 8 Fitcheck e-commerce store (NestJS, CommonJS, with decorators applied by hand). Every request now passes through the full NestJS request pipeline. Response bodies are unchanged, so the Fitcheck frontend from Lab 7 Part 2 still works.

```
request
  → 1. Middleware      RequestLoggerMiddleware   request ID, logging
  → 2. Guard           AdminGuard                product changes need the admin key
  → 3. Interceptor     TimingInterceptor (before)
  → 4. Pipes           JsonBodyPipe (global) + ProductIdPipe / RecordIdPipe + body pipes
  → Controller → Service
  → 3. Interceptor     TimingInterceptor (after) adds the X-Response-Time header
response
  (5. Exception filter HttpExceptionFilter handles any error thrown along the way)
```

| Stage | File | What it does |
|---|---|---|
| Middleware | `common/request-logger.middleware.js` | Gives each request a UUID, returned in the `X-Request-Id` header. Logs method, path, status and duration when the response finishes, errors included. |
| Guard | `common/admin.guard.js` | Global guard. Routes marked `AdminOnly()` (POST, PUT and DELETE on products) need the header `x-admin-key: fitcheck-admin`, which can be changed with the `ADMIN_KEY` env var. Without it the response is 401. Shopper routes stay public. |
| Interceptor | `common/timing.interceptor.js` | Global interceptor. Measures the time spent in the handler and sets `X-Response-Time`. It does not change the JSON body. |
| Pipes | `common/pipes.js` | `JsonBodyPipe` (global): the body must be a JSON object. `ProductIdPipe`: product ID must be a positive whole number. `RecordIdPipe`: cart, order and review IDs. `ProductBodyPipe`, `ReviewBodyPipe`, `CartBodyPipe`, `OrderBodyPipe`: check types, trim text, reject unknown fields, validate email and quantities. |
| Exception filter | `common/http-exception.filter.js` | Global filter. Every error has the shape `{ statusCode, error, path, method, requestId, timestamp }`. Unexpected errors become a 500 with no stack trace. |

All of these are registered in `fitcheck.module.js` with `APP_GUARD`, `APP_INTERCEPTOR`, `APP_PIPE` and `APP_FILTER`. The middleware is registered in `configure(consumer)`. Rules that compare records, such as whether a product exists and how an order is priced, stay in `fitcheck.service.js`.

## Run

```bash
cd "Lab 9"
npm install
npm start          # http://localhost:3005
npm test
```

Each stage prints a `[pipeline]` line, which you can turn off with `TRACE=false`. Data is saved to `Lab 7 Part 2/data/lab9-fitcheck.json`.

## Observed pipeline

```
GET /api/products (success)
[pipeline] [5ba05867] middleware: request received - GET /api/products
[pipeline] [5ba05867] guard: AdminGuard - public route, allowed
[pipeline] [5ba05867] interceptor: before - ProductsController.list
[pipeline] [5ba05867] controller - products.list
[pipeline] [5ba05867] service - list products
[pipeline] [5ba05867] interceptor: after - ProductsController.list finished in 58ms
[pipeline] [5ba05867] middleware: response sent - GET /api/products 200 69ms

POST /api/products without admin key (guard rejects: interceptor, pipes and controller are skipped)
[pipeline] [5dba6595] middleware: request received - POST /api/products
[pipeline] [5dba6595] guard: AdminGuard - missing or wrong admin key, rejected
[pipeline] [5dba6595] filter: HttpExceptionFilter - 401 Admin key required to change products
[pipeline] [5dba6595] middleware: response sent - POST /api/products 401 4ms

POST /api/reviews with s = 9 (pipe rejects: controller and service are skipped)
[pipeline] [d1f18d64] middleware: request received - POST /api/reviews
[pipeline] [d1f18d64] guard: AdminGuard - public route, allowed
[pipeline] [d1f18d64] interceptor: before - ReviewsController.create
[pipeline] [d1f18d64] pipe: JsonBodyPipe - body is a JSON object
[pipeline] [d1f18d64] interceptor: error - ReviewsController.create threw 400
[pipeline] [d1f18d64] filter: HttpExceptionFilter - 400 Review requires n, t and s from 1 to 5
[pipeline] [d1f18d64] middleware: response sent - POST /api/reviews 400 4ms
```

## Example requests

```bash
# Admin-only product create
curl -X POST http://localhost:3005/api/products -H "Content-Type: application/json" \
     -H "x-admin-key: fitcheck-admin" -d '{"n":"Tee","cat":"Tees","p":2200}'

# Rejected by ProductIdPipe → 400
curl http://localhost:3005/api/products/abc
```
