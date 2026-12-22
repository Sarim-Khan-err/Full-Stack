# Lab 12: Linking the Fitcheck frontend and backend with axios

The store is now two separate applications. The **frontend** (HTML, Bootstrap, JavaScript) runs on port 5500 and the **backend** (NestJS + PostgreSQL, from Lab 10) on port 3005. They talk only through **axios**.

```
button click -> js/app.js -> js/api.js (axios) -> HTTP -> NestJS -> PostgreSQL
page updates <- js/app.js <- response.data     <- JSON <- NestJS <- PostgreSQL
```

## Run it

Use three terminals. Start each one in the `Lab 12` folder.

**1. Database** (skip this if PostgreSQL is already running with user `postgres` and password `admin123`)

```bash
cd backend
npm install
npm run setup:env
npm run db:start
```

**2. Backend**

```bash
cd backend
npm install
npm run setup:env
npm run db:check
npm run db:migrate
npm run db:seed
npm run start:dev
```

**3. Frontend**

```bash
cd frontend
npm install
npm start
```

Open http://localhost:5500. `npm test` in `backend` runs the API test.

## Where axios is used

Everything is in [frontend/js/api.js](frontend/js/api.js):

| Part | What it does |
|---|---|
| `axios.create({ baseURL, timeout })` | One instance with the backend address, so it is written once |
| `interceptors.response` | Returns only the data, and turns every failure into one readable message |
| `api.getProducts()`, ... | One function per endpoint |

| Action in the store | axios call |
|---|---|
| Open the page | `GET /products`, `GET /reviews`, `GET /carts/:id` (together, with `Promise.all`) |
| Add, remove, change quantity | `PUT /carts/:id` |
| Clear cart | `DELETE /carts/:id` |
| Place order | `POST /orders` |
| Post review | `POST /reviews` |

## axios compared with fetch

| | fetch (before) | axios (now) |
|---|---|---|
| Sending JSON | `JSON.stringify` and a `Content-Type` header by hand | Pass the object |
| Reading JSON | `await response.json()` | `response.data` |
| 400 or 500 reply | Not an error, `response.ok` must be checked | Goes to `catch` by itself |
| Shared address and timeout | Repeated or hand-written | `axios.create` |

## CORS

A page on port 5500 calling port 3005 is calling another *origin*, which browsers block by default. `app.enableCors()` in [backend/fitcheck.module.js](backend/fitcheck.module.js) allows the frontend's address, set by `FRONTEND_URL` in `.env`.

Login and sign-up are still the browser-only demo from Lab 7. They do not use the backend.
