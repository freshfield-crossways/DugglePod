import {randomBytes} from 'node:crypto';
import {bootstrapSecret,waitForBootstrap} from './bootstrap-secret.mjs';
import {cf,generated} from './cloudflare.mjs';
if(!process.env.OWNER_EMAIL||!process.env.OWNER_PASSWORD)throw Error('Supply OWNER_EMAIL and OWNER_PASSWORD securely to initialise the new owner');
const config=await generated(),slug=process.argv[2];
if(config.name!==slug)throw Error('Exact app slug required');
const {subdomain}=await cf('/workers/subdomain');
if(!subdomain)throw Error('Account workers.dev subdomain must be enabled in Cloudflare first');
const origin=`https://${slug}.${subdomain}.workers.dev`;
const raw=randomBytes(32).toString('hex');
await bootstrapSecret(slug,raw);
try{
 await waitForBootstrap(origin,raw);
 let r;
 for(let i=0;i<10;i++){
  r=await fetch(new URL('/api/auth/bootstrap',origin),{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({token:raw,email:process.env.OWNER_EMAIL,password:process.env.OWNER_PASSWORD})});
  if(r.status!==403)break;
  await new Promise(resolve=>setTimeout(resolve,2000));
 }
 if(r.status!==201&&r.status!==409)throw Error(`Owner initialisation failed (HTTP ${r.status})`);
 console.log(r.status===201?'Owner account created.':'App already initialised; existing owner preserved.');
}finally{await bootstrapSecret(slug);}
