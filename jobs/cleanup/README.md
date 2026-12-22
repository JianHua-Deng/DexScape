# S3 cache cleanup

From this folder run `npm ci`, `npm test` and `npm run build`. Tests mock S3. The production handler scans the whole configured bucket and deletes expired keys in batches of up to 1,000.

See [deployment](../../DEPLOYMENT.md) before enabling this job.
