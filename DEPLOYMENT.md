# DexScape releases

## Before merging

1. Confirm the existing Vercel project tracks DexScape with the repository root as its root directory. Keep PROXY_URL, SUPABASE_URL and the public SUPABASE_API_KEY in Vercel. The root vercel.json installs and builds only apps/web and serves its dist directory. Check the preview homepage and refresh a nested route. The proxy allows the production origin and localhost, so preview API calls can fail CORS.
2. Require the GitHub Actions verify check on main before merging. It runs on PRs and pushes to main and builds without production secrets. Vercel's Git integration deploys independently. Do not add a second Vercel deploy hook.
3. Leave existing backend deployments active until the new paths are on main. Record their current revisions, configuration and the Lambda image digest for rollback. No infrastructure is provisioned by this repo.

## Render

Confirm the proxy actually runs on Render. Reconnect the existing service to DexScape main after merge, preserving the hostname and environment. Use apps/proxy as Root Directory, Node 24, build command `npm ci --include=dev && npm run build` and start command `npm start`. Let Render supply PORT. Check the other keys against apps/proxy/.env.example. Select **After CI Checks Pass** in Render for native GitHub deployments. Leave RENDER_AUTO_DEPLOY unset in this mode.

### Alternative deploy hook

Disable native auto-deploy before using the hook below.

Add the complete existing [deploy hook](https://render.com/docs/deploy-hooks) URL including its key query parameter as RENDER_DEPLOY_HOOK in the GitHub production environment secrets. Run Actions → Dexscape → Run workflow on main with target proxy. The action requests the tested SHA. Check completion in Render, confirm /ping returns pong and check a manga and cover from the production site. Set the **repository** variable RENDER_AUTO_DEPLOY=true to request a deploy after every successful main push. Leave it unset for manual releases.

## AWS cleanup

Use the cleanup target only for an existing x86_64 container Lambda in the same region and account as its ECR repository. Confirm the schedule targets the intended function, S3_BUCKET_NAME points to a dedicated disposable cache bucket, and EXPIRATION_TIME is positive (default 1800 seconds). The handler deletes expired objects across the entire bucket. Updating code can affect the next scheduled run. Aliases pinned to published versions require separate promotion.

Configure GitHub's production environment with AWS_REGION, AWS_DEPLOY_ROLE_ARN, ECR_REPOSITORY (name only) and CLEANUP_FUNCTION as variables. Restrict deployments to main. Configure AWS OIDC trust for audience sts.amazonaws.com and subject `repo:JianHua-Deng/DexScape:environment:production`. Grant ECR authorization, push access only to that repository, and lambda:GetFunctionConfiguration and lambda:UpdateFunctionCode on that function. The execution role handles S3 access separately.

Run the workflow on main with target cleanup. It tests the image, pushes a unique tag, updates $LATEST and waits for Lambda. It never invokes the handler. Review logs after the next scheduled run. Remove unused images with an ECR lifecycle policy that retains rollback images. Check usage and billing before enabling releases.

## Rollback

Unset RENDER_AUTO_DEPLOY, restore the previous Render deployment and Vercel production deployment, and redeploy the prior Lambda image digest if needed. Revert the migration on main and restore any previous provider root directories and repository links. Keep the original repos available until cutover is verified.

## Creating the deployment role

Restrict the production environment to main first. Deploy [cleanup-role.yml](infra/cleanup-role.yml) in CloudFormation in the function region with the existing ECR repository name and Lambda function name. Select CreateGitHubProvider=yes only if IAM has no token.actions.githubusercontent.com provider. Use the DeployRoleArn output for AWS_DEPLOY_ROLE_ARN. The template assumes the standard GitHub production environment subject shown above. Check the repository OIDC subject format before deployment.
