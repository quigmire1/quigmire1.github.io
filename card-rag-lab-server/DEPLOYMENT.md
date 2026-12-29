# Card RAG Lab live server

The published `/card-rag-lab/` GitHub Pages site remains a **mock demo**. GitHub Pages cannot execute this Node server or hold DB/OpenAI secrets. Deploy this folder as a separate HTTPS service, with its root directory set to `card-rag-lab-server`. The service serves both the UI and API on the same origin, so no CORS or browser-side DB credentials are needed.

### Vercel

Import the existing GitHub repository, set the Vercel project **Root Directory** to `card-rag-lab-server`, **Framework Preset** to Other, and add the environment variables below in Vercel Project Settings. The files in `public/` are static assets; `api/*.mjs` are Vercel Node Functions. The `vercel.json` in this folder intentionally does not rewrite routes. Deploy a preview first and verify `/api/connection` and `/api/data` with HTTP Basic authentication before opening broader access. Vercel function instances are ephemeral, so provider-level rate limits and spending controls are needed before sharing a paid AI endpoint widely.

The current deployment is at `https://card-rag-lab-server.vercel.app/`. It was deployed with the Vercel CLI from this folder; the GitHub login connection was unavailable, so Git pushes **do not automatically redeploy it**. After changing code, run the tests and redeploy from this folder with `vercel deploy --prod`. Playground, Live Data Explorer and browser-local Benchmark are public. Settings requires the site login. Refresh the Data Explorer to read newly inserted rows.

### Long-running Node host

Use build command `npm run build` and start command `npm start` (Node 22+). Set `HOST=0.0.0.0` and `PORT` as assigned by the host. The local Node server has a simple in-memory comparison limit, but this is not a durable per-user quota.

## Server-only environment variables

- `APP_USERNAME` and `APP_PASSWORD`: required for the Settings login and `/api/connection`. Question, raw data and schema APIs are public. Protect these values and share the login only with intended administrators.
- `NEO4J_URI`, `NEO4J_DATABASE`, `NEO4J_USERNAME`, `NEO4J_PASSWORD`: prefer a dedicated read-only **database** principal; Aura console login is not a database password. The current Aura Free instance does not permit creating that principal, so its generated write-capable database credential is used only as a Vercel secret behind fixed read-only queries. The data/schema API is now public; this is a residual risk, so do not add arbitrary Cypher endpoints.
- `NEON_DATABASE_URL`: a dedicated SQL-created read-only role with `SELECT`, not the Neon owner. Current PoC uses `public.nodes` and `public.edges`; the earlier singular tables are legacy and remain empty.
- `OPENAI_API_KEY` and optional `OPENAI_MODEL`: optional. The public question endpoint returns a data-backed keyword-search summary without them. Adding a key alone does not enable paid model calls; `PUBLIC_AI_ENABLED=true` is also required, and must not be set until provider-level abuse protection and spending caps are in place. This uses the OpenAI API, not a Codex/ChatGPT subscription. Never put an API key in the browser.

Store all secrets in the hosting provider's secret/environment-variable manager, never in Git, logs, or client JavaScript. `.env` is ignored locally. Public endpoints have input bounds and a best-effort per-instance rate limit, **not** a durable per-user quota. Keep paid AI disabled until provider-level abuse protection is configured. Live Data Explorer exposes the full paginated Neo4j/Neon records and schema to anyone; put only data intended for public release in these databases.

## Current behavior and limits

- `GET /api/connection` checks the two DB connections; this endpoint remains authenticated for Settings login.
- `GET /api/schema` publicly reads metadata.
- `GET /api/data?offset=0&pageSize=50` publicly reads actual `public.nodes` / `public.edges` rows from Neon and nodes/relationships from Neo4j. The Data Explorer paginates across the entire dataset, up to 100 rows per request. It never substitutes mock records on failure.
- Benchmark is public but its experiment history is stored in each visitor's browser; it is not a shared server-side benchmark dataset.
- `POST /api/compare` is public and searches all nodes in each database for question keywords. By default it summarizes up to 50 matching rows per DB without AI. Paid AI synthesis requires both `OPENAI_API_KEY` and explicit `PUBLIC_AI_ENABLED=true` after abuse protections are established. This is **not** semantic/vector retrieval or exhaustive reasoning over all rows, and does not prove answer quality; no arbitrary SQL/Cypher is accepted.
- Both databases currently have no card product data. Loading rows will make them visible in Live DB after refresh; no migration or copy is required for the existing Neon `node` / `edge` schema. The bundled `public/schema.sql` proposes a *different* card schema and must not be applied to this PoC without reconciling the model.

Before claiming production-ready RAG, implement ontology-specific relationship traversal, semantic/vector retrieval, ranking, evidence/citation validation, robust per-user quotas, and a dataset synchronization policy between Neo4j and Neon. The current keyword search scans the full dataset but only returns bounded matches, so synonyms or records without overlapping words may be missed.
