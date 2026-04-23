# Pact learning (JavaScript)

## Step 1 — Project shell (done)

**In simple terms:** Contract testing checks that the **app that calls an API** (consumer) and the **API server** (provider) still agree on requests and responses. **Pact** records that agreement in a JSON file (the **pact**) when you run consumer tests; later, the provider proves it can honor that file.

This folder is a **mini lab**: same language as Cypress (JavaScript), but Pact runs in **Node**, not in the browser.

- `package.json` — Pact + Mocha + Axios + Express (Express is for Step 3).
- `.gitignore` — ignores `node_modules`.

```bash
cd Pact
npm install
```

## Step 2 — Consumer test (done)

**What happens:** You describe **one** interaction: “if someone sends `GET /users/1` with `Accept: application/json`, respond `200` with JSON like `{ id, name }`.” Pact spins up a **mock** that only allows that. Your test calls the mock with **Axios**. If everything lines up, Pact **merges** that interaction into `pacts/WebApp-UserService.json`.

**Why `MatchersV3.like(...)`:** Example values (`1`, `"Ada"`) plus `like` mean “types must match; values can differ” so the contract is not brittle.

```bash
cd Pact
npm run pact:consumer
```

- `consumer/get-user.pact.test.js` — consumer pact test.

## Step 3 — Provider verification (done)

**What happens:** The **provider** is a real Express app (`provider/server.js`). **Verification** (`provider/verify.js`) starts that app, then Pact **replays** each interaction from the pact against it. **`stateHandlers`** map each `given "…"` from the consumer test to setup code (seed DB, flip feature flags). Ours is empty because user `1` is always “there.”

**Run (after a successful Step 2 so the pact file exists):**

```bash
cd Pact
npm run pact:provider
```

Pact’s verifier uses a local proxy to your API. If you see **403** / wrong `Content-Type` in a restricted environment (e.g. some sandboxes), run the same command on your machine’s normal terminal so `127.0.0.1` traffic works.

**Try breaking it:** Change `name` to a number in `server.js` or return `404` — verification should fail with a clear mismatch.

- `provider/server.js` — minimal `GET /users/1`.
- `provider/verify.js` — verifies from **local pact files** *or* from a **broker** (Step 4).

## Step 4 — Pact Broker + CI (sharing contracts)

**In simple terms:** A **Pact Broker** is a shared registry. The **consumer** pipeline uploads pact files after tests; the **provider** pipeline (or the same monorepo job) asks the broker for the latest pacts and runs verification. Teams see **who** published **what**, and whether the provider **passed** verification — without emailing JSON files around.

**Local broker (Docker):**

```bash
cd Pact
docker compose up -d --wait   # or: npm run broker:up
# UI: http://localhost:9292
npm run pact:consumer
PACT_BROKER_BASE_URL=http://127.0.0.1:9292 npm run pact:publish
PACT_BROKER_BASE_URL=http://127.0.0.1:9292 npm run pact:provider
```

**Environment variables:**

| Variable | Purpose |
|----------|---------|
| `PACT_BROKER_BASE_URL` | Broker URL (enables broker mode in `verify.js`; required for `pact:publish` if not using default `http://127.0.0.1:9292` in the publish script). |
| `PACT_BROKER_TOKEN` | Bearer token (e.g. **PactFlow** or secured broker). |
| `PACT_BROKER_USERNAME` / `PACT_BROKER_PASSWORD` | Basic auth for self-hosted broker. |
| `CONSUMER_VERSION` / `PACT_CONSUMER_TAG` | Local publish version/tag (defaults: `local-dev`, `dev`). In GitHub Actions the publish script uses `--auto-detect-version-properties` and tag `ci`. |
| `PROVIDER_VERSION` | Provider build version sent when publishing verification results (defaults: `GITHUB_SHA` or `local-dev`). |
| `PACT_PUBLISH_VERIFICATION_RESULTS` | Set to `true` to record verification success/failure on the broker (useful in CI). |

**Hosted PactFlow:** Set `PACT_BROKER_BASE_URL` to your PactFlow URL and `PACT_BROKER_TOKEN` from the UI; skip Docker Compose. Same `npm run pact:publish` and broker-based `npm run pact:provider`.

**CI:** [`.github/workflows/pact.yml`](../.github/workflows/pact.yml) starts the Compose broker, runs consumer tests, publishes pacts, then verifies the provider and publishes verification results. For PactFlow, store secrets and remove the Docker broker step.

**New files:** `docker-compose.yml`, `scripts/broker-publish.js`, devDependency `@pact-foundation/pact-cli`.
