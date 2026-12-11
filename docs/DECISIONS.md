# DugglePod recording decisions

Keep previews and full recordings separate. Cache privately by text, voice, model and settings, require an explicit full-generation action, and preserve the approved takes on a persistent renderer disk. Keep live episode material and audio outside the source repository.

## Inherited starter reference

# Decisions and reasons

Record accepted, proposed and superseded decisions with date, rationale and consequences. Do not turn a proposal or a recovered chat recollection into an accepted implementation claim.

## ADR-001 — Separate applications and preserve evidence (accepted)

Each app owns its Worker/D1/private-R2 resources. Original images remain byte-identical; optimisation and AI use derivatives. This follows the reusable privacy/original-preservation patterns without inheriting source-app data or Wardrobe's garment-specific deletion policy. See ARCHITECTURE.md.

## ADR-002 — Repository memory survives conversations (accepted 2026-10-22)

Adapt Wardrobe's concise NEXT_CHAT/HANDOFF and Maximalist's current-focus/backlog/decision patterns. Give each file one purpose and link instead of copying long histories into multiple boards. Every meaningful change updates affected handoff/work/evidence records in the same PR. New sessions recheck main, CI and runtime before continuing.

## ADR-003 — Evidence is layered (accepted 2026-10-22)

Planned, implemented, merged, CI-passed, deployed, live-tested and physical-device-tested are separate statements. STATUS.md is the current verification register. Historical notes are labelled and superseded explicitly. A failure to inspect credentials is unknown state, not proof they are absent.

## ADR-004 — Plain language and authorised autonomy (accepted 2026-10-22)

Carry authorised work through ordinary implementation, tests and release verification without routine confirmation. Ask only for real missing access/credentials, material decisions or destructive scope. Give simple exact UI steps when owner action is needed. Preserve uncompleted work across interruptions and changed chats.

## ADR-005 — AI is an optional, explicit capability (accepted 2026-10-22)

The starter ships disabled/zero-budget with OpenAI and Workers AI image-description adapters. Provider/model/budget choice and usable server-side secret/binding are prerequisites to activation. No source app key is copied, and written adapters/mocked tests are not live-provider evidence. AI_SETUP.md records the secure delivery boundary between Codex, GitHub Actions and the running Worker.

## ADR-006 — Respect the actual deployment path (accepted 2026-10-22)

The starter uses explicit CLI/dispatch deployment. Do not inherit Wardrobe's Git-integrated production owner or add a duplicate pipeline. Generated apps record their actual deployment owner and resources in INFRASTRUCTURE.md.
