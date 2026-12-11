# Pattern review

Reviewed 2026-10-22: the root AGENTS.md files, manifests, Worker entry points, auth/session/cookie helpers, upload reader/media intent flow, deployment configuration, infrastructure registers, and relevant camera/offline/AI usage source in freshfield-crossways/Maximalist and freshfield-crossways/Wardrobe-App. Source repositories were read only and remained unchanged.

Adapted Maximalist's generic `src/bounded-upload.js` stream reader, and its patterns of fail-closed ownership, private R2 retrieval, durable upload intent, bounded request bodies and revocable auth. The rest of the starter is new generic implementation. Tests validate the adapted reader plus actual D1/R2 failure/retry behavior. Source source-specific schemas, gallery objects, domains, bindings, addresses and account flows were not copied.

Wardrobe supplied design lessons for camera-first capture, separate optimisation, account boundaries, optional AI adapters, usage recording, retained Worker variables and isolated deployments. Its application-specific UI, wardrobe schema, deletion policy, production credentials and photographs were not reused. In particular, this starter preserves originals rather than inheriting Wardrobe's garment-photo policy.

Authentication deliberately uses invitation bearer codes and passwords without an email dependency. It does not claim verification of email ownership. Production adoption should review security and evaluate WebAuthn/OIDC requirements. AI reservations use atomic D1 writes instead of best-effort storage counters.

Reviewed current origin/main operating instructions and NEXT_CHAT/current-focus/backlog/handoff/roadmap/decision/delivery patterns again on 2026-10-22 for GOV-001. Reused plain-language authorised autonomy, infrastructure memory, layered evidence and chat continuity. The generic template keeps each board authoritative rather than duplicating long historical logs. Source checkouts/application files were not edited, and no source-specific feature backlog or private owner details were copied.
