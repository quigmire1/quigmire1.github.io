# Card RAG Lab live server

The published `/card-rag-lab/` GitHub Pages site remains a **mock demo**. GitHub Pages cannot execute this Node server or hold DB/OpenAI secrets. Deploy this folder as a separate HTTPS Node service, with its root directory set to `card-rag-lab-server`, build command `npm run build`, and start command `npm start` (Node 22+). The service serves both the UI and API on the same origin, so no CORS or browser-side DB credentials are needed.

## Server-only environment variables

- `HOST=0.0.0.0` and `PORT` as assigned by the host.
- `APP_USERNAME` and `APP_PASSWORD`: required by `server.mjs` on non-loopback interfaces. Protect these values and share the login only with intended users.
- `NEO4J_URI`, `NEO4J_DATABASE`, `NEO4J_USERNAME`, `NEO4J_PASSWORD`: use a dedicated read-only **database** principal; Aura console login is not a database password.
- `NEON_DATABASE_URL`: a dedicated SQL-created read-only role with `SELECT`, not the Neon owner. Current PoC uses `public.node` and `public.edge`.
- `OPENAI_API_KEY` and optional `OPENAI_MODEL`: required only when the user triggers comparison in API mode. This uses the OpenAI API, not a Codex/ChatGPT subscription. Never put an API key in the browser.

Store all secrets in the hosting provider's secret/environment-variable manager, never in Git, logs, or client JavaScript. `.env` is ignored locally. Do not expose the service without access control: each comparison makes two paid OpenAI requests. The in-process rate limit is a backstop, not a substitute for provider-level abuse controls.

## Current behavior and limits

- `GET /api/connection` checks the two DB connections.
- `GET /api/schema` reads metadata.
- `GET /api/data` reads actual `public.node` / `public.edge` rows from Neon and bounded nodes/relationships from Neo4j; each section is capped at 100 rows. The Data Explorer refreshes this on opening Live DB and on button press. It never substitutes mock records on failure.
- `POST /api/compare` runs **only after** both DBs and `OPENAI_API_KEY` are configured. It sends at most the first 20 nodes and 20 edges from each DB to OpenAI and shows an exploratory answer. It is **not** full semantic retrieval/RAG and does not prove answer quality; no arbitrary SQL/Cypher is accepted.
- Both databases currently have no card product data. Loading rows will make them visible in Live DB after refresh; no migration or copy is required for the existing Neon `node` / `edge` schema. The bundled `public/schema.sql` proposes a *different* card schema and must not be applied to this PoC without reconciling the model.

Before claiming production-ready RAG, implement question-dependent search, data mapping, evidence/citation validation, pagination, robust per-user quotas, and a dataset synchronization policy between Neo4j and Neon.
