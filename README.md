# DugglePod

A private family podcast studio with two presenters, GPT research, and a two-minute ElevenLabs audition before committing to a full recording. Start with the [studio setup and operations guide](docs/PODCAST_STUDIO.md). The inherited photo library and its account, recovery and Cloudflare provisioning instructions follow below.

## Inherited starter reference

# App-Starter

A private, photo-centric PWA on Cloudflare Workers, D1 and R2. Each generated application gets isolated resources. Camera originals are preserved byte-for-byte; separate WebP previews support the gallery and optional AI analysis.

Repository target: `freshfield-crossways/Cloudflare_Application_Starter` (the existing repository selected by the owner). Enable **Settings → General → Template repository** before using the template generation commands below; repository administration is required.

For a guided setup without command-line steps, see [Create an app](docs/CREATE-AN-APP.md).

For capabilities and AI requirements, see [What the app can do](docs/CAPABILITIES.md) and [AI setup](docs/AI_SETUP.md). For ongoing work or a new conversation, start with [NEXT_CHAT.md](docs/NEXT_CHAT.md); [WORKING_AGREEMENT.md](docs/WORKING_AGREEMENT.md) and AGENTS.md define delivery/communication expectations.

## Create the next application

Prerequisites: Node 24, Python 3 (recovery checks), GitHub CLI authenticated to an account allowed to create repositories, and a Cloudflare account with R2 and a workers.dev subdomain enabled. Keep application names globally unique.

```sh
gh repo create YOUR-OWNER/YOUR-APP --template freshfield-crossways/Cloudflare_Application_Starter --private --clone
cd YOUR-APP
npm ci
npm run check
npx playwright install --with-deps chromium
npm run test:e2e
```

For local development, run `npm run db:local`, create ignored `.dev.vars` with a newly generated `BOOTSTRAP_TOKEN`, then `npm run dev`. Bootstrap the first owner with a same-origin POST to `/api/auth/bootstrap` containing `token`, `email` and a password of at least 12 characters. This endpoint only works on an empty database. Local HTTP on localhost is a browser secure context; real deployments require HTTPS. Use the existing isolated checkout; do not create a Git worktree unless requested.

### Provision and deploy

Supply `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` through secure environment settings. In a proxy-based cloud environment using Node 24, set `NODE_USE_ENV_PROXY=1` before running setup/deployment, and allow the generated workers.dev hostname for subsequent HTTP tests. The token needs Workers Scripts Edit (including secrets/assets), D1 Edit and Workers R2 Storage Edit on the intended account. Provisioning and migrations may require a paid account/appropriate billing. Never use source-application resource bindings.

```sh
npm run setup -- your-unique-app-slug
npm run deploy -- your-unique-app-slug
node scripts/initialise.mjs your-unique-app-slug
```

`initialise.mjs` additionally reads `OWNER_EMAIL` and `OWNER_PASSWORD` securely from the process environment. It creates a temporary cryptographically random bootstrap secret through the Cloudflare API, waits for it to activate, creates the first owner, then removes the bootstrap secret. It preserves an existing owner. Never paste credentials into commands, Git, chat or CI logs.

Setup creates `<slug>-db`, `<slug>-media` and a Worker named `<slug>`, applies migrations, disables the R2 public managed domain and refuses custom R2 domains. `wrangler.generated.json` records non-secret ownership and is ignored. Preserve it securely after partial failures; never bypass ownership checks. To keep it in the generated application's repo, copy it to `infrastructure/app.json` and use a reviewed PR. Keep source/asset paths relative to the project root. Deploy checks health and anonymous access denial, then reports the workers.dev URL.

### GitHub Actions automation

The **Provision and deploy isolated application** workflow takes only a unique slug. Configure the target repository's `production` environment with secret `CLOUDFLARE_API_TOKEN`, variable `CLOUDFLARE_ACCOUNT_ID`, and first-run secrets `OWNER_EMAIL` / `OWNER_PASSWORD`. Enable Actions to open PRs in repository settings. Dispatch on the main branch. It tests, provisions, migrates, deploys, checks health/privacy, initialises the owner when credentials are supplied, preserves the resource identity as an artifact and opens an infrastructure PR. Merge that PR before the next run. If provisioning partially fails before a PR, recover its identity artifact into `infrastructure/app.json` before retrying. Never blindly recreate resources. Remove first-run owner secrets from GitHub after successful initialisation; normal app login uses the password hash in D1.

The **Starter checks** workflow runs the same unit, persistence, Worker build and browser tests as local development. Deployment is explicit, uses a production environment, serialises runs and never runs from a pull-request event. Worker rollback uses a previously verified deployment (`wrangler rollback --config wrangler.generated.json`); additive D1 migrations are not reversed automatically.

## Configure your application

Change `APP_NAME` and `THEME_COLOR` in the generated config, plus the title, CSS, icon and `public/manifest.webmanifest`. Redeploy after branding changes. Change the service-worker cache version when changing the shell. The template uses a dependency-light, accessible responsive UI; no source app's domain, account, photographs or production resource IDs are included.

Owners create private invitation codes for an exact email and role. Share codes through a secure channel after checking the recipient. Possession of an invitation authorises the recipient; this starter does **not** claim email verification or send email. Registration is closed otherwise. Recovery codes are one-use and expire after one hour; the owner must verify identity out of band. Password changes and recovery revoke sessions. The owner cannot delete their own account without a separately reviewed ownership-transfer migration.

## Optional AI

AI defaults to disabled and zero budget. The setup CLI does not prompt for AI secrets, and the current GitHub deployment workflow does not forward a provider key into the Worker. See [AI setup](docs/AI_SETUP.md) for secure entry and the separate Codex/GitHub/Worker configuration boundaries. Set `AI_PROVIDER=openai`, a supported `AI_MODEL` and Worker secret `AI_API_KEY`, or add the Cloudflare `AI` binding and use `AI_PROVIDER=cloudflare` with a compatible vision model. Providers live in `src/ai.js`. Only optimised previews are sent, after explicit consent. Server-side endpoints/models cannot be selected by clients. Set a monthly application-wide budget in micro-USD (`AI_MONTHLY_BUDGET_MICROS`) and a conservative per-call reservation (`AI_CALL_RESERVE_MICROS`). Each attempted provider call consumes a reservation, including uncertain failures; there are no automatic paid retries. Choose a reservation that exceeds the selected provider/model's maximum permitted request cost, monitor provider billing and apply a provider-side spending cap. The ledger limits reserved application spend; it is not an invoice reconciliation service or a guarantee about future provider tariffs. Usage includes user, photo, provider, model, month, response usage and status. Live provider calls need separate credentials and validation.

## Operations and limitations

See [architecture](docs/ARCHITECTURE.md), [backup/recovery](docs/RECOVERY.md), [infrastructure](docs/INFRASTRUCTURE.md), [test evidence and blockers](docs/STATUS.md), and [source pattern review](docs/PROVENANCE.md).

The browser keeps the public shell offline and queues originals in IndexedDB for the signed-in account, with explicit sync on reconnection. It never caches authenticated API responses or private photographs in the service worker. An already-open tab may reload offline using its non-secret tab identity to queue uploads; server authorisation is checked again before sync. Offline browsing of the whole private gallery, multi-device offline conflict resolution and background sync while the app is closed are not implemented. Sign-out clears pending local photos after confirmation. Device storage is not an encrypted backup: shared-device users should sign out, and device/browser storage may be evicted.

Maximum original upload: 20 MiB, JPEG/PNG/WebP. Preview: 1024px maximum side, 512 KiB maximum request. MIME signatures reject simple spoofing; this is not malware scanning or full server-side image decoding. The gallery currently lists up to 1,000 newest photos. Exports download metadata and originals separately; browsers may require permission for multiple downloads. Cloud backup/restore and real camera permissions must be rehearsed in the target account/devices before a production launch. Configure Worker CPU allowance for password hashing on the selected plan, abuse controls, alerting, backup schedule and retention appropriate to the application.

## Prove a fresh live demo

After the GitHub repository is available as a template and the Cloudflare credentials are configured, run `node scripts/demo.mjs YOUR-OWNER/NEW-DEMO-REPO unique-demo-slug` from the template checkout. It generates a fresh private GitHub repository using template functionality, installs and tests it, provisions isolated resources, deploys, installs a temporary bootstrap secret, runs the browser journey against the live HTTPS app and removes that secret. The journey creates synthetic accounts and a generated PNG; the demo must start with an empty D1 database. Reusing an initialised app deliberately fails the fresh-app test. Review the demo repository's **Starter checks** run separately with `gh run list -R YOUR-OWNER/NEW-DEMO-REPO`; local success does not establish GitHub CI. For a proxy-based cloud environment, export `NODE_USE_ENV_PROXY=1`; live browser tests also use the supplied HTTPS proxy and require its existing certificate authority to be trusted by Chromium. Keep TLS verification enabled. Finally verify capture and PWA installation on your actual phone.
