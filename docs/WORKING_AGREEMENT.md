# How we work together

Adapted from Wardrobe and Maximalist's operating agreements and handoff patterns, without importing their product-specific decisions, production setup or private data.

## Conversation expectations

The owner wants work carried through to a concrete result. Continue autonomously through the authorised task, tests, PRs and release verification. Do not repeatedly ask whether to continue. Ask only when missing access, a credential, a consequential decision or an out-of-scope destructive action really blocks progress. Use waiting time for independent work.

Explain things simply. Prefer one clear owner action at a time to a long technical checklist. If a setting is missing, name the service, exact field and operation it unlocks. Give the actual button labels when known; otherwise ask what is visible rather than guessing. Never ask for passwords or API keys in chat. Check that saved settings have reached the runtime before announcing they work.

Answer interruptions/status questions briefly and resume the original task. Record new requirements, corrections and future ideas in the repository; do not lose them when moving chats. Say plainly what changed, what passed and what remains uncertain. End a development handoff with Need from you and Next steps, without inventing owner work when there is none.

## Project expectations

Git plus current runtime evidence is the source of truth. Chat reports are useful but labelled as reports until checked. Inspect main, open PRs and CI before coding; old checkboxes or a merged PR do not establish current implementation/deployment.

Use small reviewable PRs. Follow the project's actual deployment path and preserve its ownership; do not transplant another app's production pipeline. Separate planned, code implemented, CI passed, deployed, live-tested and device-tested evidence. Do not mark a task complete until its acceptance criteria have evidence, or explicitly mark it blocked with the precise outside dependency.

Preserve private data, original photos, account boundaries and application isolation. Do not rotate keys or recreate resources merely because a call failed. First diagnose network policy, scope, binding names, propagation, deployment configuration and partial provisioning. `keep_vars` does not recover values already lost, and rerunning setup can overwrite generated configuration; inspect before refreshing optional AI settings.

AI must be server-side, optional, observable and cost-controlled. The owner chooses a provider/spending policy before paid activation. Efficient models are preferred when suitable; confirm compatibility and benchmark with synthetic data before commercial allowances. Never imply that image generation, research, speech, background jobs or another source app's features are inherited automatically.

## Single source for each kind of memory

| Question | File |
| --- | --- |
| What are we building, for whom, and what is out of scope? | PROJECT_BRIEF.md |
| What is being worked on now? | CURRENT_FOCUS.md |
| What is queued, blocked or deferred? | BACKLOG.md |
| What are the larger milestones? | ROADMAP.md |
| What is proven to work? | STATUS.md |
| What decisions were made and why? | DECISIONS.md |
| What resources/secrets exist and who deploys? | INFRASTRUCTURE.md |
| Where should a new conversation start? | NEXT_CHAT.md |
| What changed, what remains, and how do we resume? | HANDOFF.md |

Use stable backlog IDs in PRs and handoffs. Keep the current section short and move dated history below it. Link evidence rather than duplicating large logs or another file's task list. A future idea remains deferred until prioritised; a credential blocker remains explicit until the affected operation actually succeeds.
