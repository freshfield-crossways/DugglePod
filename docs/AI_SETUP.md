# AI capability and secure setup

## Current facts

The demo is configured with `AI_PROVIDER=disabled` and a zero monthly budget. Read-only Worker inspection during this documentation task found neither `AI_API_KEY` nor an `AI` binding. No paid AI request was made. Adapters exist in `src/ai.js`, but successful mock/ledger tests are not evidence of a live provider response.

The existing feature is photo-to-text analysis. A signed-in owner of the photo explicitly consents, the Worker sends a stored optimised WebP preview (not the original/EXIF), receives a short description and records provider/model/usage/status. Other AI products need development; this does not inherit Wardrobe try-on or Maximalist research.

## Who configures what?

| Setting | OpenAI | Cloudflare Workers AI |
| --- | --- | --- |
| Provider | `AI_PROVIDER=openai` | `AI_PROVIDER=cloudflare` |
| Model | A compatible vision/chat model; current default string is `gpt-4.1-mini` | A supported image-to-text model matching the adapter's input/output contract; the OpenAI model default must be replaced |
| Credential/binding in the RUNNING Worker | Encrypted secret named `AI_API_KEY` | Cloudflare Workers AI binding named `AI`, with the account enabled for use/billing; no OpenAI key required |
| Spend controls | Positive `AI_MONTHLY_BUDGET_MICROS` and conservative `AI_CALL_RESERVE_MICROS`; provider-side cap | Same reservation controls plus account/provider limits |
| Proof | An authorised synthetic photo request, persisted usage and budget-rejection checks | The same, with the actual model/binding |

A coding assistant can prepare the non-secret configuration and deploy it once authorised. The owner must choose/approve the provider and spending policy and provide any missing secret through a secure supported route. Do not activate paid AI just to answer a capability question.

## OpenAI: simplest reliable secret entry

1. In the OpenAI API platform, create an API key for the intended project. Keep it private; do not copy an existing source app's production key. A ChatGPT subscription is not an API key or API usage credit.
2. Open Cloudflare dashboard → **Workers & Pages** → the NEW application's Worker → **Settings** → **Variables and Secrets**.
3. Add `AI_API_KEY` as a **Secret** (encrypted), paste the actual key there and save/deploy the change. Never paste it into Git, chat or a screenshot.
4. Ask the coding assistant to configure the provider, compatible model and approved budget in this application's generated configuration, deploy and verify a consented synthetic request. No need for the owner to edit source/config manually when the assistant has the required access.

Button labels may vary. If a screen differs, explain the visible next step using the owner's screenshot instead of guessing. Before asking for a key, inspect Worker binding names/presence and test the operation; a working existing binding should be reused.

## Why Codex, GitHub and Worker secrets are different

- **Codex environment bindings** are available to tools in that environment. A proxy-backed API secret may be a placeholder substituted only on HTTPS requests to its permitted destination. It is not necessarily a raw key available for uploading to Cloudflare, and must not be extracted or copied as though it were. A local provider test using that proxy does not configure the deployed Worker.
- **GitHub Actions secrets** are available only to the relevant workflow. The current deployment workflow uses Cloudflare and owner-bootstrap inputs; it does **not** forward an `AI_API_KEY` into the Worker. Adding that forwarding would be a separate reviewed automation change with names/presence checks and no value logging.
- **Cloudflare Worker secrets/bindings** are what `env.AI_API_KEY` / `env.AI` in the deployed app actually reads. Dashboard entry above is the reliable path when raw-key transfer through tools is unavailable. An assistant with a supported direct credential-delivery route may automate it, but must verify the deployed binding and a real call.

The project agreement requires the assistant to guide secure missing-input collection when possible; it does not create a secret wizard in the app or CLI. The current CLI will not spontaneously ask for an OpenAI key.

## Workers AI alternative

Enable the account's Workers AI service, add `ai: { binding: "AI" }` to the application's generated Wrangler configuration, select a compatible image-caption/vision model and set the provider to `cloudflare`. The assistant can prepare the binding/configuration. Account access and potential charges still require authorisation. The present adapter passes image bytes, a description prompt and a token limit, and reads description/response text; test the selected model's actual contract. No specific Workers AI model has been live-verified for this starter yet.

## Budget, refresh and verification

Budgets are app-wide monthly reservations in micro-USD: 1,000,000 is US$1. A reservation must conservatively exceed the selected model's maximum permitted request cost. Retain reservations on uncertain timeouts; do not auto-retry paid work. The ledger prevents spending resets through photo/account deletion, but does not reconcile invoices or guarantee future tariffs. Use provider-side limits and review real costs.

Run initial `npm run setup` BEFORE enabling optional AI. Current `scripts/setup.mjs` regenerates default vars, including AI disabled/zero budget, on refresh. Until CFG-001 is fixed, review/reapply the app's provider/model/budget after a setup refresh and before deployment. `keep_vars` alone does not prevent explicit config defaults from replacing optional settings. Preserve the resource-ownership record; never recreate resources to fix a missing AI setting.

After configuration, verify actual Worker binding names/presence (never values), authenticated photo ownership and consent, a synthetic preview request, provider output shape, D1 usage status/reservation and limit rejection. Recheck after deployment. Report provider errors separately from network, configuration, budget and account scope failures. Live AI remains unverified until this succeeds.
