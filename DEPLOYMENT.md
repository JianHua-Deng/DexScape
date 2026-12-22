# DexScape releases

## Before merging

1. Confirm the existing Vercel project tracks DexScape with the repository root as its root directory. Keep PROXY_URL, SUPABASE_URL and the public SUPABASE_API_KEY in Vercel. The root vercel.json installs and builds only apps/web and serves its dist directory. Check the preview homepage and refresh a nested route. The proxy allows the production origin and localhost, so preview API calls can fail CORS.
2. Require the GitHub Actions verify check on main before merging. It runs on PRs and pushes to main and builds without production secrets. Vercel's Git integration deploys independently. Do not add a second Vercel deploy hook.
3. Leave existing backend deployments active until the new paths are on main. Record their current revisions, configuration and the Lambda image digest for rollback. No infrastructure is provisioned by this repo.

## Heroku

The production proxy is [manga-site-proxy](https://dashboard.heroku.com/apps/manga-site-proxy/deploy/github). Preserve the existing app, config vars and URL. Check the Node.js classic buildpack and compare variable names with apps/proxy/.env.example. Heroku supplies PORT.

On the Deploy tab connect GitHub to JianHua-Deng/DexScape, branch main. Select **Wait for CI to pass before deploy** and enable automatic deploys. For the first release, verify the main workflow passed and deploy that branch. No Heroku API key is needed in GitHub.

The classic buildpack runs the root heroku-postbuild script in place of the normal all-component build. It installs the proxy lockfile with TypeScript, compiles and prunes dev dependencies. The Procfile starts the compiled server. Vercel uses its own explicit build command.

Verify [local service health](https://manga-site-proxy-0d3a4b4e0149.herokuapp.com/healthz) returns OK and [upstream health](https://manga-site-proxy-0d3a4b4e0149.herokuapp.com/ping) returns pong. Check a manga and cover in production.

## AWS cleanup

Use the cleanup target only for an existing x86_64 container Lambda in the same region and account as its ECR repository. Confirm the schedule targets the intended function, S3_BUCKET_NAME points to a dedicated disposable cache bucket, and EXPIRATION_TIME is positive (default 1800 seconds). The handler deletes expired objects across the entire bucket. Updating code can affect the next scheduled run. Aliases pinned to published versions require separate promotion.

Configure GitHub's production environment with AWS_REGION, AWS_DEPLOY_ROLE_ARN, ECR_REPOSITORY (name only) and CLEANUP_FUNCTION as variables. Restrict deployments to main. Configure AWS OIDC trust for audience sts.amazonaws.com and subject `repo:JianHua-Deng/DexScape:environment:production`. Grant ECR authorization, push access only to that repository, and lambda:GetFunctionConfiguration and lambda:UpdateFunctionCode on that function. The execution role handles S3 access separately.

Run the workflow on main with target cleanup. It tests the image, pushes a unique tag, updates $LATEST and waits for Lambda. It never invokes the handler. Review logs after the next scheduled run. Remove unused images with an ECR lifecycle policy that retains rollback images. Check usage and billing before enabling releases.

## Rollback

Disable automatic deploys in Heroku, restore the previous Heroku release and Vercel production deployment, and redeploy the prior Lambda image digest if needed. Revert the migration on main and restore any previous provider root directories and repository links. Keep the original repos available until cutover is verified.

## Creating the deployment role

Restrict the production environment to main first. Deploy [cleanup-role.yml](infra/cleanup-role.yml) in CloudFormation in the function region with the existing ECR repository name and Lambda function name. Select CreateGitHubProvider=yes only if IAM has no token.actions.githubusercontent.com provider. Use the DeployRoleArn output for AWS_DEPLOY_ROLE_ARN. The template assumes the standard GitHub production environment subject shown above. Check the repository OIDC subject format before deployment.
