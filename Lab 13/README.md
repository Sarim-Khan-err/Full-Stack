# Lab 13: Fitcheck store with Docker and a CI/CD pipeline

The Lab 12 store, packed into Docker images and deployed with one command. A GitHub Actions pipeline tests, builds, publishes and deploys every change.

## The containers

```
browser -> localhost:8080 -> [frontend: nginx] -> /api -> [backend: NestJS] -> [db: PostgreSQL] -> volume
```

| Container | Image | Job |
|---|---|---|
| `frontend` | Built from `frontend/Dockerfile` | Serves the page and forwards `/api` to the backend |
| `backend` | Built from `backend/Dockerfile` | The API. Creates the tables and adds the catalog on the first start |
| `db` | `postgres:17-alpine` | The database. Its data is in a volume, so it survives a new deployment |

Only port 8080 is open. The backend and database can be reached only by the other containers.

## Deploy it

You need Docker Desktop running. In this folder:

```bash
cp .env.example .env      # first time only, then change the two values inside
docker compose up -d --build --wait
```

Open http://localhost:8080.

| Command | What it does |
|---|---|
| `docker compose ps` | Shows the containers and whether they are healthy |
| `docker compose logs backend` | Shows the backend's output |
| `node smoke-test.mjs` | Checks that the store works |
| `docker compose down` | Stops the store and keeps the data |
| `docker compose down -v` | Stops the store and **deletes** the data |

## The pipeline

File: [.github/workflows/lab13-store.yml](../.github/workflows/lab13-store.yml)

```
            CI (is the code good?)                     CD (deliver it)
push -> 1. test -> 2. build images -> check -> publish -> 3. deploy -> check -> mark as "latest"
            |            |               |                     |
            any failure stops the pipeline, so broken code is never deployed
```

| Job | Steps |
|---|---|
| **1. Test** | Checks the frontend syntax, then tests the API with a real PostgreSQL |
| **2. Build** | Builds both images, starts the whole store and places a test order. On `main` it then publishes those same images to GitHub Container Registry |
| **3. Deploy** | On a clean machine, downloads the published images, starts the store and checks it again |

- A pull request runs CI only. A push to `main` runs everything.
- Each image is tagged with its commit ID, so it is always clear which code is running. To go back to an older version, set `TAG` to its commit ID and run `docker compose up -d --no-build`.
- Passwords in the workflow belong to temporary databases. The login for the registry is the `GITHUB_TOKEN` that GitHub creates for each run.

**Limit:** job 3 is a *staging* deployment. GitHub deletes that machine when the job ends, so it proves the published images deploy correctly but gives no permanent public address. That needs a rented server, where the same `docker compose` commands would run.

## Words to know

| Word | Meaning |
|---|---|
| Image | A packed copy of the app with everything it needs |
| Container | A running image |
| Dockerfile | The recipe for building an image |
| Compose | Starts several containers together from one file |
| Volume | Storage that stays when a container is replaced |
| Registry | A website that stores images, like GitHub does for code |
| CI | Continuous Integration: every change is tested automatically |
| CD | Continuous Deployment: every change that passes is deployed automatically |

## Changes to the Lab 12 code

- The backend can listen on `0.0.0.0` (`HOST`). With `127.0.0.1`, other containers could not reach it.
- `api.js` calls `/api` instead of `http://localhost:3005/api`, so the same image works at any address.
- `db-seed.js --if-empty` adds the catalog only once, so a new deployment never deletes orders.
- With `REQUIRE_DB=true` the test fails without a database. Before, it was skipped, and the pipeline would have passed without testing.

## Product pages

Click a product to open its page: description, colours (the photo changes), sizes, quantity and a size guide in cm or inches.

- The details are in a new `d` column (`jsonb`) in the `products` table. The migration `AddProductDetails` adds it on the next deployment and keeps existing orders.
- A cart line is saved as `productId|size|colour`, for example `1|M|Olive`, so two sizes of one product are two lines.
- The backend checks every size and colour against the table and refuses one that is not sold.
- The extra colour photos (`*-olive.jpg` and so on) are recoloured copies of the original product photos.
