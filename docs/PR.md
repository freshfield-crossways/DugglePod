# Reusable Cloudflare photo application foundation

Generated apps need their own private image storage, invitation-only accounts, deployment automation and verifiable recovery. This foundation serves a responsive offline-capable PWA through a Worker, stores relational metadata and revocable authentication in D1, and preserves camera originals byte-for-byte in private R2 with separate WebP previews.

Adds owner/admin/member invitations, password/recovery flows, retryable upload/deletion intents, exports, optional preview-only AI adapters with atomic budget reservations, a durable non-personal spend ledger, isolated provisioning, deployment/owner bootstrap automation and backup/restore tooling. No source-application infrastructure, personal data or credentials are included. Deployment refuses unowned existing resources.

Validation: eight local security/persistence/recovery tests and a Chromium journey against actual local workerd, D1 and R2. The journey covers invitation, login, synthetic capture input, original digest/retrieval after new login, previews, offline reload/queue/sync, recovery/session revocation, deletion/export and cross-account denial. Worker dry-run build passes. Fresh local derived application also passes. See docs/STATUS.md for evidence and limitations.

PR #1 is open and GitHub PR CI run 39754858909 passed. Enabling GitHub template mode and creating a fresh live demo require additional repository permissions; Cloudflare provisioning/deployment requires secure account/token injection. Neither live deployment nor physical-device camera testing is claimed. Live AI and cloud restore are also outstanding gates.
