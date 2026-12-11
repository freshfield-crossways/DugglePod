# DugglePod project brief

Build an invitation-only family podcast studio. Accept a simple spoken or typed topic and optional detailed direction. Support researched scripts, two configurable presenters, source review, a two-minute audition, explicit full generation and private hosting.

## Inherited starter reference

# Project brief

## Current purpose

This repository supplies a reusable, private photo-application foundation on Cloudflare. The starter template and generated demonstration app prove infrastructure isolation, invitation-only accounts, original-photo storage, previews, offline queueing and a deployed photo journey. Their evidence is in STATUS.md.

For a new application, replace this brief during its first session with its actual name, audience, problem, core workflows, success criteria, branding and constraints. Discover the repository identity from origin. Do not treat the source demo's accounts, bindings or live verification as the new application's setup.

## Baseline scope

Private user-owned photographs and metadata; owner/admin/member invitation controls; password/session/account recovery; browser camera/file capture; preserved originals and separate previews; a responsive installable shell with limited offline capture; optional modular AI image-description adapters; isolated provisioning, migrations, CI, export/deletion and recovery tooling.

## Acceptance

A generated app must deploy, register/sign in an authorised user, upload an image, persist metadata in its own D1 and original bytes in its own private R2, then retrieve the same image after fresh login. Its meaningful automated tests and GitHub CI must pass. Record physical-camera/PWA checks separately. Keep external blockers and untested operations explicit.

## Decisions still specific to each application

Product features and branding; owner identity; provider/model and spending budget; whether email delivery or verified email identity is needed; phone/browser targets; backup retention/RPO/RTO and alert owner; deployment environment and domain. These are not inherited from Wardrobe or Maximalist.

The current demo has AI disabled. Choosing a provider and paid budget is a future decision, not authorisation inferred from having an AI adapter.

## Exclusions from this foundation

Wardrobe outfit styling/try-on, generated studio images, Maximalist museum/collection/research features, speech/transcription, public sharing, subscription billing, background AI queues and push notifications. They can be separate backlog items; none is claimed implemented by the generic starter.
