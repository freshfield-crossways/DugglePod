# DugglePod backlog

- POD-001 — Implement and locally exercise commissioning, replay, preview reuse and family access.
- POD-002 — Bind OpenAI access, exercise web research with a real brief and verify its citations before final narration.
- POD-003 — Provision isolated family hosting and a persistent renderer; verify first-owner access and private playback from a second account.

## Inherited starter reference

# Current and future work

This is the single detailed work queue. Preserve entries across chats; add IDs rather than rewriting history. Priority orders candidate work, not permission to spend money or change production. CURRENT_FOCUS.md selects the active authorised item; ROADMAP.md groups milestones.

State: queued / active / blocked / deferred / done. Track source, CI, deployment and live/device verification as separate evidence. A blocker needs the specific outside action and a next step; "done" needs acceptance evidence. Move superseded work to history with a reason rather than silently dropping it.

| ID | Priority/state | Work and acceptance | Dependency / next action |
| --- | --- | --- | --- |
| GOV-001 | P1 / done in this checkpoint | Project/conversation agreement, work tracking, restart prompt, handoff and honest capability/AI guide are provided by this revision; 21 relative documentation links validated in each repository. | On a review branch verify PR/CI before calling it merged. Once on main, retain this completed entry and select the next authorised item. |
| DEVICE-001 | P1 / blocked | Physical phone camera permission/capture, fresh-login original retrieval and home-screen PWA trial. Record device/browser and actual outcome. | Requires a physical phone and a securely provisioned personal test account; cloud file-input tests do not satisfy it. |
| OPS-001 | P1 / blocked | Rehearse a full D1/R2 backup and restore to unused recovery resources, verify original digests and revoked sessions. | Separately scoped R2 S3 credentials are not available in this machine. Follow RECOVERY.md; never restore over live data. |
| OPS-002 | P2 / queued | Choose and implement backup schedule/retention, alert destinations and expired-session/rate-row maintenance. Acceptance includes observed delivery/rehearsal, not just config. | Owner-specific operational requirements needed; inspect existing infrastructure before requesting setup. |
| AI-001 | P2 / deferred | Activate one compatible image-description provider and run a consented synthetic live request; verify metering, limit rejection and server-side credential binding. | Owner must request activation and approve provider/model/budget. AI is currently disabled; follow AI_SETUP.md. |
| CFG-001 | P1 / queued | Preserve reviewed optional-provider configuration when refreshing setup. Current setup regenerates its default vars (AI disabled, zero budget) even when a saved generated config exists. | Reproduce safely with an isolated fixture before changing scripts; add a meaningful regression test. Until fixed, reapply/review AI config after setup and before deploy. |
| DX-001 | P2 / deferred | An optional setup wizard/preflight that detects missing provider configuration and guides secure collection. | Current CLI has no interactive AI-secret wizard. Design delivery into the actual Worker; a Codex proxy secret is not a transferable raw key. |
| PRODUCT-001 | Future / deferred | App-specific product features: decide problem/users/acceptance before adding specialist AI, collections, search, image generation, voice, sharing or billing. | Populate PROJECT_BRIEF.md for the new app and prioritise deliberately. |

## New work item template

ID; date; user request/problem; priority; state; acceptance criteria; current evidence (SHA/PR/run/deployment/device); dependencies; next action; decision links. Keep credentials, personal contact details and private media out of this file.
