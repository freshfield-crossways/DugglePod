# What the starter can do

This is a reusable foundation, not a copy of every feature in Wardrobe or Maximalist. Current delivery proof is in STATUS.md; each generated app must validate its own deployment.

| Capability | Current behaviour |
| --- | --- |
| Website and API | Responsive Cloudflare Worker-served photo app; configurable name/colour, icon and PWA manifest. |
| Accounts | Invitation-only registration, password sign-in, owner/admin/member roles, revocable sessions, password change, administrator-assisted recovery and non-owner account deletion. Invitations/recovery codes are shared securely; email sending and proof of email ownership are not built in. |
| Private photographs | User-owned JPEG/PNG/WebP originals up to 20 MiB in private R2; metadata in D1. Originals are preserved byte-for-byte, with separate WebP previews up to 1024px. Authenticated retrieval and per-account isolation. |
| Camera and PWA | Mobile capture/file chooser, installable shell, offline shell and local upload queue with explicit sync. Full private-gallery browsing offline and background sync while the app is closed are not implemented. Actual phone permission/install checks are still needed. |
| AI image analysis | Written adapters for OpenAI and Cloudflare Workers AI, using a compatible selected model. They return a text description of an optimised photo after explicit consent. The demo is disabled/zero-budget and has not made a live provider call. See AI_SETUP.md. |
| AI controls | Server-side key/binding; configured model; usage records; atomic app-wide monthly reservations; no automatic paid retries; uncertain provider outcomes keep their reservation. Invoice-level/provider-side limits remain separate. |
| Export and deletion | Metadata export and original downloads; photo deletion; account deletion for a non-owner after password confirmation. The owner requires a reviewed transfer before deletion. |
| Delivery | New Worker/D1/private-R2 per app, numbered migrations, setup/deploy scripts, GitHub CI and explicit dispatch deployment. Existing resource identities are checked before reuse. GitHub Actions credentials are separate from Codex's saved environment bindings. |
| Operations | Structured errors/request IDs, Worker observability, audit records, backup/restore tooling and offline backup verification. Live recovery rehearsal, backup schedules/retention and alert recipients still need app-specific setup. |
| Project memory | Project brief, operating agreement, current focus, persistent backlog, roadmap, decisions, status and next-chat handoffs; required by AGENTS.md for future work. |

## What AI does not include yet

No image generation/editing, virtual try-on, automatic detailed object taxonomy, product research, conversational assistant, speech/transcription, background AI job queue or push notifications. The adapter boundary allows development of these features, but they are not implemented merely because they exist in a source app.

AI suggestions are untrusted text. No claim is made that the model can identify a person or establish provenance/valuation. New product-specific analysis schemas and reviewed user corrections need explicit implementation.

## Will setup ask for keys?

The setup CLI is noninteractive. It reads configured Cloudflare access and creates infrastructure; it does not offer an AI-provider/key wizard. The app itself does not ask ordinary users for provider keys.

The project instructions require a coding assistant to inspect existing bindings, identify missing prerequisites and guide the owner through supported secure entry when AI activation is requested. The assistant can prepare provider/model/budget/binding configuration. Actual secret delivery to the deployed Worker must use a supported route; an entry saved only in Codex or GitHub does not automatically become a Worker secret. See AI_SETUP.md for exact steps and limitations.
