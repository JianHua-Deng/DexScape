# MangaDex proxy

The Express server forwards requests to MangaDex, caches JSON in DynamoDB and serves cached S3 images through CloudFront.

Copy [.env.example](.env.example) to `.env` and configure the AWS region, credentials, table, bucket and CloudFront domain. `CACHE_TTL` controls JSON cache lifetime in seconds.

Run `npm ci` and `npm run dev` from this directory. For a compiled build, run `npm run build`, then `npm test` or `npm start`.

| Endpoint | Expected response |
| --- | --- |
| `GET /health` | `OK` when the proxy is running |
| `GET /ping` | `pong` when MangaDex responds |
