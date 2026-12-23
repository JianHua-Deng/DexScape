# DexScape

DexScape is a React reader for browsing, searching and reading manga from MangaDex. Supabase stores accounts, favorites and reading history.

- [Web app](apps/web) — React and Vite
- [Proxy](apps/proxy) — Express API and AWS cache
- [Cleanup](jobs/cleanup) — scheduled Lambda for expired images

## Local development

1. Install Node.js 24 and run `npm run setup` from the repository root.
2. Copy `.env.example` to `.env` in both `apps/web` and `apps/proxy`. Configure Supabase and the proxy URL in the web app. Keep AWS credentials in the proxy only.
3. Run `npm run dev:server` and `npm run dev` in separate terminals.
4. Open [localhost:5173](http://localhost:5173). The example proxy listens on port 8000.

Run `npm run check` to build all three components and run the proxy and cleanup tests.

See [deployment and rollback](DEPLOYMENT.md) for production releases.
