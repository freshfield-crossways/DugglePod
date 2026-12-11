# DugglePod status

The studio runs locally with real two-voice preview audio. A signed-in Chromium session played and sought the private hosted preview. No full pilot recording was commissioned. Worker dry-run, Node, browser and renderer tests cover the local workflow. GPT provider responses in automated checks are fixtures.

## Inherited starter reference

# Verified delivery status

Updated 2026-10-22. The template-generated demonstration application is deployed and its automated photo workflow passes. Physical-phone camera/PWA checks and optional-provider/operational rehearsals remain separate from that result.

## Verified evidence

| Check | Result and evidence |
| --- | --- |
| GitHub template | `freshfield-crossways/Cloudflare_Application_Starter` has template mode enabled. |
| Fresh generated repository | GitHub reports `freshfield-crossways/photo-starter-demo-20261022` was generated from that template. Initial commit `39a17a8b0e8540c0f14613708343208c4cd46e19` has the same tracked tree as template commit `e3ded0d545352ae8dc76384289f0067e43377dc6`. |
| Generated-repository CI | [Run 39771561640](https://github.com/freshfield-crossways/photo-starter-demo-20261022/actions/runs/39771561640) passed dependency installation, 12 unit/persistence/recovery/automation tests, the Worker build and the local Chromium journey. |
| Deployment from generated checkout | Setup/migration refresh and deployment succeeded from `/workspace/photo-starter-demo-20261022`; Worker version `28afac80-5713-42ec-8514-ca0926648eb4`. |
| Live health/privacy | `/api/health` returns HTTP 200 with database/storage ready. Anonymous photo requests return HTTP 401. |
| Live generated-repo acceptance | Chromium test passed in 7.3 seconds: invitation registration, login, camera file-input affordance, image upload, direct D1 metadata/hash verification, original bytes retrieved through the private R2 API, sign-out, fresh sign-in and identical original retrieval. Metadata export and synthetic account deletion also passed. |
| Earlier wider live journey | Passed in 22.3 seconds, additionally covering cross-account denial, offline shell reload, queued upload sync, recovery/session revocation and photo deletion. |
| Setup safety | Owner initialisation was rerun against existing synthetic accounts: owner preserved, account count unchanged and temporary bootstrap secret removed. No source application resources or data were modified. |

Demo URL: https://photo-starter-demo-20261022.weedintweed.workers.dev

## Scope and reproducibility

The generated repository was deployed onto the same isolated demo resources created during this onboarding: `photo-starter-demo-20261022` Worker, `photo-starter-demo-20261022-db` D1 and `photo-starter-demo-20261022-media` private R2. Its existing non-secret ownership record was preserved in the generated checkout's ignored `wrangler.generated.json`. Setup reused those matching identities, applied no duplicate migrations and never reset data. Wardrobe-App and Maximalist remain unchanged; none of their photographs, databases, credentials or application-specific schemas were copied.

The latest live acceptance used a new, synthetic invited member and a generated 1-pixel PNG. It queried that photograph's actual D1 row, compared the SHA-256 and byte length, and downloaded identical original bytes after a new login. The test then deleted only its own synthetic account/photo. Earlier synthetic fixture accounts remain isolated in the demo. The temporary acceptance runner and results are in the generated checkout's ignored `.wrangler/` directory; normal reusable tests and the fresh-demo command are in the repository.

A browser file-input test proves the automated upload/capture path. It does not establish physical camera permissions, a real camera photograph or iOS/Android PWA installation. The synthetic owner is a test fixture; this URL is not a provisioned personal account for the repository owner. Use a new app's documented secure owner setup for a personal/device trial.

## Outstanding validation and configuration

- **Real device:** phone camera permission, capture and home-screen installation require a physical phone and a securely provisioned personal test account; the cloud browser cannot provide that hardware proof.
- **Live AI:** intentionally disabled with a zero budget. Provider calls need separate credentials/bindings and a reviewed cost reservation before activation. Budget concurrency/uncertain-failure behavior is tested locally.
- **Cloud backup/restore rehearsal:** scripts and offline integrity/corruption tests exist. A live account rehearsal needs separately scoped R2 S3 credentials and a new recovery namespace. No production backup schedule, retention enforcement or alert recipient is claimed configured.
- **GitHub Actions deployment:** CI passes; deployment here ran from Codex using its saved Cloudflare bindings. Those bindings are not automatically GitHub Actions secrets. Configure the target repo's credentials before using its dispatch workflow. Earlier workflow provisioning stopped for missing Actions-side credentials; that is distinct from the now-successful CLI deployment.

Cloudflare credentials, the demo network access and GitHub template-generation proof are resolved. No further token entry, network review or demo-repository creation is needed for the verified workflow above.

For the next application, follow [Create an app](CREATE-AN-APP.md), the complete [README](../README.md), and the [recovery runbook](RECOVERY.md).

## Project memory and optional AI clarification

GOV-001 documents project/conversation expectations, stable current/future work and restart handoffs. See NEXT_CHAT.md, WORKING_AGREEMENT.md, CURRENT_FOCUS.md and BACKLOG.md. This documentation change does not enable AI, alter application logic or add a secret wizard. Read-only Worker inspection confirms AI disabled, zero budget, no provider-key binding and no Workers AI binding. CAPABILITIES.md and AI_SETUP.md distinguish implemented adapters from live-enabled features and explain secure Worker secret entry.
