import {cf} from './cloudflare.mjs';
export async function bootstrapSecret(slug,value){
 if(!/^[a-z][a-z0-9-]{5,40}$/.test(slug))throw Error('Valid application slug required');
 const path=`/workers/scripts/${slug}/secrets`;
 return value===undefined?cf(`${path}/BOOTSTRAP_TOKEN`,'DELETE'):cf(path,'PUT',{name:'BOOTSTRAP_TOKEN',text:value,type:'secret_text'});
}
// A rejected email cannot create an account. HTTP 400 proves the setup key has
// reached that edge; 403 means its secret deployment has not propagated yet.
export async function waitForBootstrap(origin,token,{fetchFn=fetch,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),attempts=10}={}){
 const url=new URL(origin);
 if(url.protocol!=='https:')throw Error('HTTPS application origin required');
 for(let i=0;i<attempts;i++){
  const r=await fetchFn(new URL('/api/auth/bootstrap',url),{method:'POST',headers:{Origin:url.origin,'Content-Type':'application/json'},body:JSON.stringify({token,email:'invalid',password:'short'})});
  if(r.status===400){await wait(4000);return;}
  if(r.status!==403)throw Error(`Bootstrap readiness failed (HTTP ${r.status})`);
  if(i+1<attempts)await wait(3000);
 }
 throw Error('Bootstrap key has not propagated; retry after checking deployment status');
}
