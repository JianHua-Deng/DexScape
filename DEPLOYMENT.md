# Deployments

GitHub Actions builds, audits and tests all components. Production releases use the [deployment filters](scripts/unchanged.sh). Markdown, example environment files and `*.test.cjs` files are excluded.

| Service | Inputs | Release |
| --- | --- | --- |
| Vercel | `apps/web`, `vercel.json`, deployment filter | Automatic on main |
| Heroku | `apps/proxy`, root npm files, Procfile, buildpack and slug settings | Automatic after CI |
| Lambda | `jobs/cleanup` | Automatic after CI |

Do not commit directly to `heroku-production` or `cleanup-production`. Actions advances these branches without force pushes. Vercel ignores both branches. Run `sh scripts/test-deploys.sh` from the repository root to test the filters.

## Web

Vercel builds from the repository root using `vercel.json`. Set `PROXY_URL`, `SUPABASE_URL` and the public `SUPABASE_API_KEY` in Vercel. The ignore command compares against the last successful deployment on the branch. If the previous commit is unavailable, Vercel builds to avoid missing changes.

## Proxy

Heroku tracks `heroku-production`. After verification, Actions advances this branch when the proxy inputs differ. The branch records what was sent to Heroku. Check the Heroku activity feed for the release result and retry a failed build there.

The Node.js classic buildpack runs `heroku-postbuild` and starts the compiled server using the Procfile. Heroku supplies `PORT`. Configure the other values from [the proxy example](apps/proxy/.env.example). Verify `/health` and `/ping` after deployment.

## Cleanup

After a push to main, if the cleanup inputs differ from `cleanup-production`, the workflow tests the container, pushes it to ECR, updates the existing x86_64 function and waits for success before advancing the branch. Publishing an image does not invoke the handler. EventBridge controls execution. To retry a failed release, select **Dexscape → Run workflow → main → cleanup** in GitHub Actions. An unchanged image is skipped.

The GitHub production environment allows only main and supplies `AWS_REGION`, `AWS_DEPLOY_ROLE_ARN`, `ECR_REPOSITORY` and `CLEANUP_FUNCTION`. GitHub uses OpenID Connect for temporary AWS credentials. The deployment role can publish to one ECR repository and update one function. The Lambda execution role handles S3 access. The [CloudFormation template](infra/cleanup-role.yml) is for a new setup. The current role was created directly in IAM.

## Rollback

Restore the previous Vercel deployment or Heroku release, or update Lambda to the previous ECR image digest. Revert the affected code on main and verify the live revision before resuming releases.
