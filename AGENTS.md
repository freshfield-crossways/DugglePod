# Project and conversation operating agreement

## Start every session

Use this task's existing isolated checkout; do not create a Git worktree unless requested. Resolve the current repository from its actual origin, not this template's examples.

Read `docs/NEXT_CHAT.md`, `docs/CURRENT_FOCUS.md`, `docs/BACKLOG.md`, `docs/HANDOFF.md`, `docs/PROJECT_BRIEF.md`, `docs/STATUS.md`, `docs/INFRASTRUCTURE.md` and relevant decisions/source before changing code or infrastructure. `docs/WORKING_AGREEMENT.md` contains the owner's communication and delivery expectations. Verify current main, working-tree changes, open PRs, CI and the relevant deployed state. Historical notes and chat recollections are context, not proof.

For a newly generated application, initialise its project brief, current focus, backlog and handoff from its own repository and the user's goal. Template/demo delivery evidence is reference material; it does not prove that the new app has deployed, has credentials or inherits access approvals.

## Own the authorised work

Carry the requested task through implementation, meaningful tests, PR review, CI fixes and authorised deployment/verification. Do not stop at a plan, successful installation or an opened PR. Resolve ordinary problems independently. Ask only for genuinely missing access/credentials, consequential product or spending decisions, or destructive actions outside the authorised scope. Complete independent work while blocked.

Keep the original objective while answering status questions or handling clarifications. Record newly requested future work rather than forgetting it or silently implementing unrelated features. A backlog entry is not permission to enable paid services or touch another application's production resources.

Use small auditable PRs for material changes. Inspect failed logs and partial side effects before retrying. Discover the actual deployment owner/path; this starter uses explicit dispatch/CLI deployment, not an inherited Wardrobe Git integration. Do not introduce a duplicate pipeline. Prefer a safe release once the authorised checks pass; do not invent extra confirmation or staging gates. A merge is not evidence of a live release.

## Keep durable project memory

- `CURRENT_FOCUS.md`: the current objective, active work IDs, success criteria and immediate next action.
- `BACKLOG.md`: the single detailed list of current/future work, stable IDs, priority, state, dependencies, acceptance and evidence. Preserve deferred ideas and unresolved bugs across chats.
- `ROADMAP.md`: milestones linking to backlog IDs, not another independent checklist.
- `STATUS.md`: what is actually implemented, tested, deployed and still unverified.
- `DECISIONS.md`: accepted decisions, reasons and superseded decisions.
- `INFRASTRUCTURE.md`: this application's resources, bindings, deployment owner and secret NAMES/presence evidence only.
- `NEXT_CHAT.md`: concise, current restart instructions and a ready-to-copy new-chat prompt.
- `HANDOFF.md`: current checkpoint and brief historical handoffs, including branch/SHA, PR/CI links, tests, deployment evidence, blockers and next actions.

Update the affected memory files in the SAME PR as the work: focus/backlog and handoff for progress; status for changed capability/evidence; infrastructure for CI/auth/provider/domain/binding/deployment changes; decisions for real decisions. Keep roadmap links current. Do not paste the same growing history into every file. Mark superseded evidence; never leave an old blocker as the current instruction.

Before ending or moving chats, write a concise handoff. After interruption/context loss, revalidate repository and runtime state and resume outstanding work. Do not ask the owner to reconstruct information already available in Git. Never claim access to conversations you have not read.

## Protect applications, originals and secrets

Every app owns distinct Worker/D1/private-R2 resources. Never copy another app's user data, photographs, domains, resource bindings or production credentials into a generated app. Keep originals byte-identical; optimisation and AI produce separate derivatives. Enforce account ownership on every private read/write. Preserve user assertions over AI suggestions and label uncertain AI output.

Preserve existing files, data, accounts and changes. Do not reset a populated database, delete originals in bulk, force-push, remove a repository, rotate owner credentials or change production routes without explicit scope and recovery planning. Use additive migrations and document rollback/recovery. Test-fixture deletion is limited to fixtures created by that test.

Before asking for a secret or resource, read the infrastructure register and inspect binding names/presence and the operation that needs them. Reuse working bindings. A CLI login prompt, inaccessible secret inventory or an unset token name does not prove missing authentication. Do not dump environments, credential files, secret values or recovery codes into Git/chat/logs. Use supported secure entry; never ask for keys in chat.

For AI, follow `docs/AI_SETUP.md`: check actual Worker configuration, provider/model compatibility, budget and secret/binding readiness. Keep AI disabled until activation and spending are authorised. A proxy-backed secret in Codex is not necessarily a raw key that can be copied into Cloudflare. Do not claim AI works until an authorised live request succeeds. Never copy Wardrobe/Maximalist keys.

## Validate and communicate

Run relevant existing tests, build and functional checks; normal code checks are `npm run check` and `npm run test:e2e`. For documentation-only work validate links/consistency and required CI; do not redeploy unchanged application code merely to update documentation. Distinguish passed, failed, skipped and unrun checks. Preserve TLS/signature/checksum verification. Never claim physical-phone or live-provider testing from mocks, local CI or browser file injection.

Use plain English and concise progress updates. When owner action is unavoidable, explain exactly what is missing, why, where to find it and the next click. Use screenshots the owner supplies; do not assume which controls are visible. Explain that Finish review prepares a draft and saving in environment settings requests a runtime update; recheck after the save. Do not repeatedly ask for already-saved values.

Finish implementation reports with a short **Need from you** (say Nothing if none) and **Next steps**, while answering the user's actual questions. Preserve the user's current preferences and instructions over this default format.
