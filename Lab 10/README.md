# Lab 10: Fitcheck with a PostgreSQL database

This lab builds on the Lab 9 Fitcheck store (NestJS with the full request pipeline). Products, reviews, carts and orders used to be kept in a JSON file. They are now stored in **PostgreSQL**, reached through **TypeORM**. The API routes, the request pipeline and the storefront page are unchanged.

```
request → middleware → guard → interceptor → pipes → controller → service → TypeORM repository → PostgreSQL
```

## Setup (in this order)

You need PostgreSQL running locally, with the user `postgres` and the password `admin123` (change `.env` if yours is different).

```bash
cd "Lab 10"
npm install          # install packages
npm run setup:env    # create .env from .env.example
npm run db:check     # test the connection and create the "fitcheck" database if it is missing
npm run db:migrate   # create the tables
npm run db:seed      # insert the 8 products and 3 reviews
npm run start:dev    # http://localhost:3005, restarts when files change
```

`npm test` runs the API against a separate `fitcheck_test` database. It is skipped if PostgreSQL can't be reached.

## What each script does

| Command | File | Does |
|---|---|---|
| `setup:env` | `scripts/setup-env.js` | Copies `.env.example` to `.env`. It never overwrites an existing `.env`. |
| `db:check` | `scripts/db-check.js` | Connects to the server, prints its version, creates the database if needed, and says whether migrations are pending. |
| `db:migrate` | `scripts/db-migrate.js` | Runs the migrations. TypeORM records each one in a `migrations` table, so a second run does nothing. |
| `db:seed` | `scripts/db-seed.js` | Empties the tables and inserts the original catalog from `Lab 7 Part 2/seed.json`. Running it again resets the data. |

## Database design

| Table | Columns | Notes |
|---|---|---|
| `products` | `id` serial, `n` name, `cat` category, `p` numeric price, `k` keywords | `CHECK (p >= 0)` |
| `reviews` | `id` varchar, `n` name, `t` text, `s` stars | `CHECK (s BETWEEN 1 AND 5)` |
| `carts` | `id` varchar (from the browser), `items` jsonb `{productId: qty}` | |
| `orders` | `id` uuid, `email`, `items` jsonb, `subtotal`, `shipping`, `total`, `date` | prices are worked out on the server |

## Files

| File | Purpose |
|---|---|
| `database/entities.js` | The four tables as TypeORM `EntitySchema`s. This works in plain JavaScript without decorators. |
| `database/migrations/…-CreateFitcheckTables.js` | The SQL that creates the tables (`up`) and drops them (`down`). |
| `database/data-source.js` | Connection settings read from `.env`. Shared by the app and the scripts. |
| `fitcheck.module.js` | `TypeOrmModule.forRoot()` opens the connection. `TypeOrmModule.forFeature()` makes a repository for each table available for injection. |
| `fitcheck.service.js` | Uses the injected repositories: `find`, `findOneBy({ id })`, `findBy({ id: In(ids) })`, `save`, `delete`. |
| `common/` | The Lab 9 pipeline: middleware, guard, interceptor, pipes and exception filter. |

**Transaction:** placing an order saves the order and deletes the cart inside one `dataSource.transaction()`. Either both happen or neither does.

**Product changes** still need the header `x-admin-key: fitcheck-admin` (from Lab 9).

## Verified

All of this was run against a real PostgreSQL server: the four `db:*` scripts in order (a second `db:migrate` reports nothing to do), `npm test` passes, and the storefront shows the products loaded from the `products` table. The test also restarts the app and checks that orders, products and reviews are still there.
