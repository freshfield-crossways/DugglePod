# DugglePod infrastructure

Local Wrangler serves the family studio on port 8788. D1 owns jobs and access, private R2 holds media and a separate Python renderer runs the official ElevenLabs MCP server. ELEVENLABS_API_KEY worked on the development runner. OPENAI_API_KEY is needed for live script research. Production resource IDs and deployment remain unverified. See [operations](PODCAST_STUDIO.md).

## Inherited starter reference

# Infrastructure register

> **Current checkpoint:** Cloudflare access and demo network access work; the GitHub template and generated demo are verified. The demo AI provider remains disabled/zero-budget, with no provider-key or Workers AI binding. STATUS.md is the current verification register and AI_SETUP.md covers optional-provider delivery. Dated onboarding failures below are historical; do not request the already-working Cloudflare credentials or network changes again.

## Dated infrastructure history

2026-10-22 — Target template: existing `freshfield-crossways/Cloudflare_Application_Starter`, as directed by the user after creation of App-Starter was blocked (status in STATUS.md). Source applications are read-only references; none of their resources, secrets or routes may be reused by this template.

Local development bindings: Worker `photo-starter-local`, D1 `DB` with all-zero local placeholder ID, R2 `MEDIA` as `photo-starter-local-media`; all executed with local workerd. Browser tests have separate disposable `.wrangler/test-state` with synthetic users/media. No actual Cloudflare resource is represented by the placeholder.

Generated applications use exact `<slug>` Worker, `<slug>-db` D1 and `<slug>-media` private R2. No custom domains/routes or shared application data. `wrangler.generated.json` and `infrastructure/app.json` are the per-application non-secret register. Setup refuses unowned existing resources and never overwrites a different saved app identity.

Required deployment binding names: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Neither was present in this cloud machine at initial inspection. Source GitHub Actions secret values are neither read nor copied. Optional provider secret: `AI_API_KEY`. First-run owner environment inputs: `OWNER_EMAIL`, `OWNER_PASSWORD`; temporary Worker secret `BOOTSTRAP_TOKEN` is generated and removed by initialise.mjs. R2 backup has separate scoped S3 credential names; no values belong in Git or logs.

GitHub authentication was provided by the platform. Git reads succeeded. API initially returned a proxy CONNECT 403; custom allowed domains `api.github.com` and `api.cloudflare.com` were saved in the cloud environment draft. Subsequent GitHub API calls succeeded for the authenticated account. This does not prove GitHub Actions or Cloudflare permission. Live Cloudflare remains blocked until the required account/token are supplied securely.

Deployment owner: this new app's explicit GitHub Actions workflow or the same local setup/deploy scripts. No source application's production pipeline was modified or dispatched. The cloud environment draft is separate from GitHub repository settings, Cloudflare Worker variables/secrets and publication of the development environment.

GitHub repository administration PATCH and Actions secret/variable inventory returned integration-scope HTTP 403 despite account admin=true. Template flag remains unconfirmed/disabled; owner must enable it in repository settings. Existing Actions credential metadata is unavailable, not proven absent.

Implementation delivery: PR #1, commit 6a47bdc, GitHub PR CI run 39754858909 passed. Deployment automation is workflow_dispatch on main only; merging does not provision or deploy any Cloudflare resource. GitHub template flag update is blocked by integration permission. Local Worker startup and DB/R2 readiness have been exercised; no live app deployment is claimed.

## Verified after secure settings were saved

Cloudflare account/token bindings are present and Cloudflare API access works through the supplied HTTPS proxy (`NODE_USE_ENV_PROXY=1`). GitHub template mode is now true. The integration still cannot generate a new repository (HTTP 403). Source application credentials, data and resources remain untouched.

Isolated demo: Worker `photo-starter-demo-20261022`, D1 `photo-starter-demo-20261022-db`, private R2 `photo-starter-demo-20261022-media`. All three migrations applied. Managed R2 public access is disabled; no custom R2 domains exist. Worker version `52a23771-1f6a-4147-bac3-64849a8e0c3a` deployed at `https://photo-starter-demo-20261022.weedintweed.workers.dev`. Runtime functional checks are blocked by this development environment's egress policy for the new hostname; its addition is saved in the network draft. No live login/upload success is claimed.

Resource ownership is recorded in ignored `/workspace/Photo-Starter-Demo/wrangler.generated.json`, outside the reusable template bindings. Preserve that record before retrying setup. The template's default all-zero local D1 ID and generic local R2 names remain unchanged; generated applications do not inherit demo bindings.

## Live test result

The new hostname is reachable after the network save. Full live Chromium journey passed (22.3s), including authenticated original upload, D1 metadata, R2 byte-integrity retrieval after fresh login, private account boundaries and offline queue sync. Temporary BOOTSTRAP_TOKEN binding was removed after the run; verification uses synthetic data only. Generic secret setup/cleanup now uses the Cloudflare API and waits for propagation, with separate bootstrap rate limiting. No source production application changed. Physical-camera and template-generated GitHub repository proof remain separate gates.

## Template-generated repository verified

GitHub now confirms `freshfield-crossways/photo-starter-demo-20261022` was generated from this template. Its initial CI run 39771561640 passed. The app was deployed from that Git checkout as Worker version `28afac80-5713-42ec-8514-ca0926648eb4`; it preserves the same isolated demo Worker/D1/R2 identities and ownership record rather than resetting data. Latest live acceptance passed in 7.3s, including direct D1 metadata checks, R2 original integrity after fresh login and deletion of only its own synthetic test account/photo. Template-generation and network blockers are resolved; docs/STATUS.md is the current summary.

## Optional provider configuration audit — 2026-10-22

Read-only inspection of the demo Worker found AI_PROVIDER disabled, zero AI budget, no AI_API_KEY secret binding and no AI binding. No provider request or configuration change was made. The current GitHub workflow does not install a provider key; Codex proxy secrets are not assumed transferable raw Worker secrets. AI_SETUP.md records the actual delivery paths, required names and setup-refresh limitation; BACKLOG.md tracks future activation and configuration preservation. Existing Cloudflare access/network settings remain working and must not be requested again merely to finish governance documentation.
