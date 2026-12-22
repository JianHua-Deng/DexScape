# DexScape

DexScape is a web client that allows you to browse, search, and read Manga and Webtoons by utilizing the Mangadex API. It provides a clean and intuitive interface to explore and enjoy your favorite series.

## Features

- **Browse Manga and Webtoons:** Explore a wide range of popular and trending titles.
- **Search Capabilities:** Find specific manga or authors quickly and easily.
- **Reader Interface:** Enjoy chapters with a responsive and user-friendly reading experience.
- **Bookmarking:** Save your favorite series for easy access later.
- **Latest Updates:** Stay informed about new chapter releases and updates.

## Screenshot

![DexScape Demo](https://i.imgur.com/OFt8KZO.png)

## Technology Stack

DexScape is built with the following tools:

- **React:** A JavaScript library for building dynamic user interfaces.
- **Supabase:** Handles authentication and backend operations using PostgreSQL, ensuring secure data management.
- **Mangadex API:** The source and backbone for fetching manga and webtoon data.
- **MUI Library:** A comprehensive React component library that provides a modern and customizable UI, ensuring a sleek and responsive user experience.
- **Vite:** A fast frontend tooling system with Hot Module Replacement (HMR).
## Repository layout

| Path | Purpose | Imported revision |
| --- | --- | --- |
| [apps/web](apps/web) | Vite and React frontend | DexScape 7b4c763 |
| [apps/proxy](apps/proxy) | MangaDex proxy with DynamoDB, S3 and CloudFront | Dexscape-Cache-Service 5787af4 |
| [jobs/cleanup](jobs/cleanup) | Scheduled S3 cleanup Lambda | dexscape-s3-cleanup-lambda 894a2b1 |

## Local development

Use Node 24 and npm. Run `npm run setup` at the root to install each component from its own lockfile. Copy the web and proxy .env.example files to .env in their respective directories. When upgrading an existing checkout, move the previous root .env to apps/web/.env and server/.env to apps/proxy/.env. Only public values belong in the frontend.

Run `npm run dev` and `npm run dev:server` in separate terminals. Visit http://localhost:5173. Use the example proxy port 8000 in both files.

Run `npm run check` to build all three components and run the proxy and cleanup tests. Use `npm run start:server` for the compiled proxy. Install new dependencies inside the component that uses them.

See [deployment and rollback](DEPLOYMENT.md) for Vercel, Render and AWS configuration.

## Credit & Disclaimer

This project is built completely based on MangaDex's API and is intended solely for learning purposes. All content is sourced from Mangadex, and DexScape does not host any manga or webtoon data itself.
