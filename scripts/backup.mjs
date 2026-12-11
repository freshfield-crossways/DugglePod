import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {generated,run} from './cloudflare.mjs';
process.umask(0o077);
const config=await generated(),slug=process.argv[2];
if(config.name!==slug)throw Error('Supply exact app slug: npm run backup -- <slug>');
const directory=`backups/${slug}-${new Date().toISOString().replaceAll(':','-')}`;
await mkdir(directory,{recursive:true,mode:0o700});
run('npx',['--no-install','wrangler','d1','export','DB','--remote','--config','wrangler.generated.json','--output',`${directory}/database.sql`]);
const {S3Client,ListObjectsV2Command,GetObjectCommand}=await import('@aws-sdk/client-s3').catch(()=>{throw Error('R2 backup requires npm ci with @aws-sdk/client-s3 installed');});
if(!process.env.R2_ACCESS_KEY_ID||!process.env.R2_SECRET_ACCESS_KEY)throw Error('Scoped R2 S3 backup credentials required. SQL export is private in backups/; do not upload to CI artifacts.');
const client=new S3Client({region:'auto',endpoint:`https://${process.env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,credentials:{accessKeyId:process.env.R2_ACCESS_KEY_ID,secretAccessKey:process.env.R2_SECRET_ACCESS_KEY}});
const Bucket=config.r2_buckets[0].bucket_name;let ContinuationToken;const objects=[];
do{
 const page=await client.send(new ListObjectsV2Command({Bucket,ContinuationToken}));
 for(const item of page.Contents || []){
  const object=await client.send(new GetObjectCommand({Bucket,Key:item.Key}));
  const bytes=await object.Body.transformToByteArray();
  const {createHash}=await import('node:crypto');const digest=createHash('sha256').update(bytes).digest('hex');
  const file=`object-${objects.length}`;await writeFile(`${directory}/${file}`,bytes,{mode:0o600});
  objects.push({key:item.Key,file,sha256:digest,contentType:object.ContentType});
 }
 ContinuationToken=page.IsTruncated?page.NextContinuationToken:undefined;
}while(ContinuationToken);
await writeFile(`${directory}/manifest.json`,JSON.stringify({app:slug,databaseSha256:(await import('node:crypto')).createHash('sha256').update(await readFile(`${directory}/database.sql`)).digest('hex'),createdAt:new Date().toISOString(),objects},null,2),{mode:0o600});
console.log('Backup complete. Encrypt it and rehearse restoring into new, isolated resources before relying on it.');
