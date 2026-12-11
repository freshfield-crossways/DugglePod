import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {S3Client,PutObjectCommand} from '@aws-sdk/client-s3';
import {cf,writeJSON,run} from './cloudflare.mjs';
// Recovery always creates new resources. Never restores over an existing app.
const [directory,slug]=process.argv.slice(2);
if(!directory||!/^[a-z][a-z0-9-]{3,24}-recovery-[a-z0-9-]{3,12}$/.test(slug||''))throw Error('Usage: node scripts/restore.mjs backups/<backup> <app>-recovery-<unique-suffix>');
if(!process.env.R2_ACCESS_KEY_ID||!process.env.R2_SECRET_ACCESS_KEY)throw Error('R2 S3 credentials scoped to the NEW recovery bucket are required');
const manifest=JSON.parse(await readFile(`${directory}/manifest.json`,'utf8'));
if(!Array.isArray(manifest.objects))throw Error('Invalid backup manifest');
for(const object of manifest.objects){
 if(!/^object-[0-9]+$/.test(object.file)||typeof object.key!=='string')throw Error('Invalid object record');
 const bytes=await readFile(`${directory}/${object.file}`);
 if(createHash('sha256').update(bytes).digest('hex')!==object.sha256)throw Error('Backup checksum mismatch; no resources changed');
}
const sql=await readFile(`${directory}/database.sql`);
if(createHash('sha256').update(sql).digest('hex')!==manifest.databaseSha256)throw Error('SQL checksum mismatch; no resources changed');
// Test SQL syntax, constraints and photo hashes locally before making network mutations.
run('python3',['scripts/verify-backup.py',directory]);
const name=`${slug}-db`,bucket=`${slug}-media`;
// Cloudflare creation conflicts fail; no update, reset or delete of an existing resource.
const db=await cf('/d1/database','POST',{name});
const config={name:slug,main:'src/index.js',compatibility_date:'2026-10-01',workers_dev:true,keep_vars:true,assets:{directory:'public',binding:'ASSETS',run_worker_first:['/api/*']},observability:{enabled:true},vars:{APP_NAME:slug,AI_PROVIDER:'disabled',AI_MONTHLY_BUDGET_MICROS:'0'},d1_databases:[{binding:'DB',database_name:name,database_id:db.uuid,migrations_dir:'migrations'}],r2_buckets:[{binding:'MEDIA',bucket_name:bucket}]};
const configPath=`${directory}/recovery-config.json`;await writeJSON(configPath,config);
await cf('/r2/buckets','POST',{name:bucket});
await cf(`/r2/buckets/${bucket}/domains/managed`,'PUT',{enabled:false});
const client=new S3Client({region:'auto',endpoint:`https://${process.env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,credentials:{accessKeyId:process.env.R2_ACCESS_KEY_ID,secretAccessKey:process.env.R2_SECRET_ACCESS_KEY}});
for(const object of manifest.objects)await client.send(new PutObjectCommand({Bucket:bucket,Key:object.key,Body:await readFile(`${directory}/${object.file}`),ContentType:object.contentType}));
// An absolute main/assets/migrations path is necessary for config stored in a backup directory.
config.main=`${process.cwd()}/src/index.js`;config.assets.directory=`${process.cwd()}/public`;config.d1_databases[0].migrations_dir=`${process.cwd()}/migrations`;await writeJSON(configPath,config);
run('npx',['--no-install','wrangler','d1','execute','DB','--remote','--config',configPath,'--file',`${directory}/database.sql`]);
run('npx',['--no-install','wrangler','d1','execute','DB','--remote','--config',configPath,'--command','DELETE FROM sessions; DELETE FROM recovery_tokens; DELETE FROM invitations;']);
console.log('Restored to new isolated resources; sessions and unused access codes revoked. Deploy explicitly with the recovery config, verify authenticated originals, and review before any DNS change.');
