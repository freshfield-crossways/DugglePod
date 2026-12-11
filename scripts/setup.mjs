import {readFile} from 'node:fs/promises';
import {cf,run,writeJSON} from './cloudflare.mjs';
const slug=process.argv[2];
if(!/^[a-z][a-z0-9-]{5,40}$/.test(slug||''))throw Error('Usage: npm run setup -- <unique-project-slug> (6–41 lowercase letters/digits/hyphens)');
// Require an application namespace; production app names are never accepted implicitly.
if(['wardrobe','wardrobe-api','maximalist','photo-starter-local'].includes(slug))throw Error('Reserved source application name');
let saved;try{saved=JSON.parse(await readFile('wrangler.generated.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
if(saved&&saved.name!==slug)throw Error('Existing generated configuration belongs to another app; use a fresh checkout');
const databaseName=`${slug}-db`,bucketName=`${slug}-media`;
const databases=[];
for(let page=1;;page++){const rows=await cf(`/d1/database?per_page=100&page=${page}`);databases.push(...rows);if(rows.length<100)break;}
let database=databases.find(d=>d.name===databaseName);
if(database && (!saved || saved.d1_databases[0].database_id!==database.uuid))throw Error('Database name already exists without matching local ownership record. Choose a new slug; no resource modified.');
if(!database){
 database=await cf('/d1/database','POST',{name:databaseName});
 // Persist immediately so a partial provisioning failure can be resumed safely.
 saved={name:slug,d1_databases:[{binding:'DB',database_name:databaseName,database_id:database.uuid,migrations_dir:'migrations'}]};
 await writeJSON('wrangler.generated.json',saved);
}
// Bucket listing paginates with a cursor. Existing unowned names fail closed.
const buckets=[];let cursor='';
do{const result=await cf(`/r2/buckets?per_page=1000${cursor?'&cursor='+encodeURIComponent(cursor):''}`);buckets.push(...(result.buckets||[]));cursor=result.cursor||'';}while(cursor);
const bucket=buckets.find(b=>b.name===bucketName);
if(bucket && !saved.r2_buckets?.some(b=>b.bucket_name===bucketName))throw Error('Bucket name already exists without ownership record. Inspect partial provisioning before retrying; nothing deleted.');
if(!bucket){
 // Record intended bucket before creation to permit recovery after interrupted HTTP responses.
 saved.r2_buckets=[{binding:'MEDIA',bucket_name:bucketName}];await writeJSON('wrangler.generated.json',saved);
 await cf('/r2/buckets','POST',{name:bucketName});
}
const config={...saved,build:{command:'node scripts/prepare-pdf.mjs'},main:'src/index.js',compatibility_date:'2026-10-01',workers_dev:true,keep_vars:true,
 assets:{directory:'public',binding:'ASSETS',run_worker_first:['/api/*']},observability:{enabled:true},
 vars:{APP_NAME:process.env.APP_NAME || slug,THEME_COLOR:'#245b49',AI_PROVIDER:'disabled',AI_MONTHLY_BUDGET_MICROS:'0',AI_CALL_RESERVE_MICROS:'100000',AI_MODEL:'gpt-4.1-mini'},
 r2_buckets:[{binding:'MEDIA',bucket_name:bucketName}]};
await writeJSON('wrangler.generated.json',config);
// Assert R2 is private, including on resumed setup. Does not change unrelated resources.
await cf(`/r2/buckets/${bucketName}/domains/managed`,'PUT',{enabled:false});
const custom=await cf(`/r2/buckets/${bucketName}/domains/custom`);
if(custom.domains?.length)throw Error('Bucket has custom domains; stop and investigate. Deployment refused.');
run('npx',['--no-install','wrangler','d1','migrations','apply','DB','--remote','--config','wrangler.generated.json']);
console.log(`Prepared isolated resources for ${slug}. Run npm run deploy -- ${slug}.`);
