# Image cache cleanup

This scheduled Lambda deletes expired objects from the entire bucket named by `S3_BUCKET_NAME`. Use a dedicated cache bucket. `EXPIRATION_TIME` is the maximum age in seconds and defaults to 1800.

Run `npm ci`, `npm test` and `npm run build` from this directory. The tests use a mock S3 client.

See [deployment](../../DEPLOYMENT.md) for release instructions.
