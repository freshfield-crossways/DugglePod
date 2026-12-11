import {cf,generated,run} from './cloudflare.mjs';
const config=await generated(),slug=process.argv[2];
if(!slug||config.name!==slug||config.d1_databases?.[0]?.database_name!==`${slug}-db`||config.r2_buckets?.[0]?.bucket_name!==`${slug}-media`||config.routes?.length)throw Error('Explicit slug must match isolated generated resources, without custom routes');
run('npx',['--no-install','wrangler','d1','migrations','apply','DB','--remote','--config','wrangler.generated.json']);
run('npx',['--no-install','wrangler','deploy','--config','wrangler.generated.json']);
console.log('Deployment uploaded. Verify /api/health and run the live smoke test; command success alone does not prove application behaviour.');

const {subdomain}=await cf('/workers/subdomain');
if(!subdomain)throw Error('workers.dev subdomain unavailable');
const origin=`https://${slug}.${subdomain}.workers.dev`;
let ready=false;
for(let attempt=0;attempt<10;attempt++){
 try{const health=await fetch(`${origin}/api/health`);const privacy=await fetch(`${origin}/api/photos`);if(health.ok&&(await health.json()).status==='ok'&&privacy.status===401){ready=true;break;}}catch{}
 await new Promise(resolve=>setTimeout(resolve,2000));
}
if(!ready)throw Error('Deployment uploaded but health/privacy smoke failed. Diagnose Worker logs before retrying.');
console.log(`Health and unauthenticated privacy gate passed at ${origin}`);
