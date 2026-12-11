# Backup, restore and deletion runbook

Choose a retention window, RPO and RTO before launch. A reasonable starting policy is nightly encrypted backups retained 30 days, with quarterly restore rehearsals. This is a policy example, not an already-running backup service. D1 Time Travel is an additional account/plan-dependent tool, not a backup of R2.

## Backup

Quiesce writes (disable application access through Cloudflare access controls/maintenance) for a consistent D1+R2 snapshot. Do not represent a live, multi-resource export as atomic. Run from the target project with its generated config and exact slug:

```sh
npm run backup -- your-unique-app-slug
python3 scripts/verify-backup.py backups/EXACT-BACKUP-DIRECTORY
```

Requires the normal Cloudflare token/account and separate R2 S3 credentials `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` scoped to read this application's bucket. The S3 destination is `<account-id>.r2.cloudflarestorage.com`; permit that exact hostname in the environment network settings. The script exports D1 SQL and every paginated R2 object into an ignored, mode-restricted `backups/` directory, with a manifest and SHA-256 for SQL and all objects. It never uploads private data to CI artifacts or emits record/media contents. Encrypt the whole directory with your organisation's approved tooling and store outside the account with access controls and retention. Secrets are not in the backup: preserve them separately in a secure vault.

`verify-backup.py` imports SQL into in-memory SQLite, checks integrity/foreign keys and verifies every ready photo's size, object presence and digest. Run it after download/decryption and before restore. It rejects missing/corrupt originals. Synthetic backup verification is in the automated tests; live account backup remains a separate gate.

## Restore into new resources

Never overwrite a live database or bucket. Use an unused slug `<app>-recovery-<suffix>`. Supply R2 S3 credentials scoped to write the new recovery bucket (account-level scope may be needed to create a new bucket; review permissions).

```sh
node scripts/restore.mjs backups/EXACT-BACKUP-DIRECTORY yourapp-recovery-unique
npx wrangler deploy --config backups/EXACT-BACKUP-DIRECTORY/recovery-config.json
```

Restore verifies all checksums and SQL locally, creates a NEW D1 and private R2, uploads every object, imports SQL, and revokes sessions, unused recovery codes and invitations. A partial failure leaves resources and a recovery config for inspection; it never cleans up or retries destruction automatically. Confirm the resource identities and resume only verified incomplete steps. Keep the original app unchanged. Log in using the restored account password, compare original SHA-256s and test roles/export/deletion on synthetic records before considering DNS cutover. Issue fresh recovery codes through the owner account if needed. Missing owner credentials require a separately reviewed operator recovery; do not open registration or recreate the owner.

## Deletion and retained backups

Users can delete their own photos or their non-owner account after reauthentication. Retry interrupted tombstoned deletion; inspect D1 state and R2 existence without printing private bytes. Export first when requested. Keep a restricted deletion ledger outside the backup being restored so deletions after a snapshot can be reapplied before reopening access. Backups retain deleted data until the declared expiry; disclose that retention to users. No backup expiry automation is configured by this template.

## Monitoring and incidents

Worker structured logs carry request IDs, status, route and error type; API responses carry the same ID. Use `npx wrangler tail --config wrangler.generated.json` and Cloudflare observability to diagnose failures without logging request bodies, cookies, image bytes or provider keys. Monitor authenticated synthetic uploads, 5xx rate, auth 429s, pending/deleting photo age, R2 failures, AI reservations/uncertain calls and backup age. Alert destinations and an on-call owner must be configured by each application; the template does not claim alerts are already delivering. Scheduled cleanup of expired sessions/rate rows should use reviewed bounded D1 jobs; do not purge original-photo intents automatically.
