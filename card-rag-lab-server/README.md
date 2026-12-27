# Card RAG Lab live server

This is a separate Node 22+ package for hosting the Card RAG Lab UI and read-only API on one HTTPS origin. The GitHub Pages `/card-rag-lab/` site remains a mock demo. It cannot run this server or store credentials.

## Local run

Copy `.env.example` to `.env` and configure server-only credentials. Do not commit `.env`.

```sh
npm run build
npm test
npm start
```

Open `http://127.0.0.1:3000` locally. `npm install` is not required.

## Deployment and limitations

See [DEPLOYMENT.md](DEPLOYMENT.md) for the host settings, required read-only DB credentials, optional OpenAI API key, API behavior, and known limits. No real DB password or API key is included in this repository.
