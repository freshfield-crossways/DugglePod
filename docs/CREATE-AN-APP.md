# Create the next application

## With Codex handling setup

1. Open [the GitHub template form](https://github.com/freshfield-crossways/Cloudflare_Application_Starter/generate).
2. Choose a new repository name, select **Private**, then click **Create repository**.
3. Give Codex the new repository name and ask it to configure and deploy it using this starter. Include the app's display name; let Codex choose an unused infrastructure slug.
4. In a secure setup review, supply the new app owner's email/password when asked. Do not put passwords or tokens into chat. Saved Cloudflare access in this Codex environment can be reused without copying any other application's data or credentials.
5. If the environment requests access to the new app's web address, review/save that exact address in environment settings. Finish review prepares a draft; saving it applies the requested update.
6. After Codex verifies deployment and the automated photo journey, sign into your new app on your phone. Take a photo, sign out, sign in again and check that the photo remains. Test home-screen installation too.

Every new app must receive a new Worker, D1 database and private R2 bucket. Its own owner credentials and infrastructure record belong to that app. Do not copy the demonstration app's bindings or test accounts.

## If using GitHub's deployment button instead

In the NEW repository, open **Settings → Secrets and variables → Actions**. Add repository secrets `CLOUDFLARE_API_TOKEN`, `OWNER_EMAIL` and `OWNER_PASSWORD`, plus repository variable `CLOUDFLARE_ACCOUNT_ID`. See README.md for the token's account-scoped permissions. These settings are separate from values saved in Codex. Use the new owner's own password; do not reuse a source application's credentials.

Open **Actions → Provision and deploy isolated application → Run workflow**. Select `main`, enter a globally unique slug such as `your-app-name-unique`, and run it. The workflow tests, provisions separate resources, applies migrations, deploys and initialises the owner when first-run credentials are supplied. Enable the repository setting that allows GitHub Actions to create pull requests if needed for its infrastructure-record PR. Review and merge that PR before running setup again. Preserve its identity artifact after a partial failure; do not recreate resources blindly.

After successful owner initialisation, remove the first-run owner secrets from GitHub settings. Keep the Cloudflare deployment bindings securely configured. The full command-line path, branding, optional AI and recovery instructions are in [README.md](../README.md).

## What the existing demo proves

The generated demo repository and its CI are [here](https://github.com/freshfield-crossways/photo-starter-demo-20261022). Its live automated test verifies invitation, sign-in, upload, actual D1 metadata, original R2 bytes and retrieval after a fresh login. It uses synthetic accounts/images. This does not replace your phone/device check or the operational backup/alert setup described in the recovery runbook.
