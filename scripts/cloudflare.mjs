import {spawnSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
export async function cf(path,method='GET',body){
 const key=process.env.CLOUDFLARE_API_TOKEN,account=process.env.CLOUDFLARE_ACCOUNT_ID;
 if(!key||!account)throw Error('CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID required; supply through secure environment settings');
 const r=await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}${path}`,{method,headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 const data=await r.json();
 if(!r.ok||!data.success)throw Error(`Cloudflare ${method} ${path.split('?')[0]} failed (HTTP ${r.status}; codes ${data.errors?.map(x=>x.code).join(',') || 'unknown'}). Check scope and network access.`);
 return data.result;
}
export function run(command,args,options={}){
 const result=spawnSync(command,args,{stdio:'inherit',...options});
 if(result.status!==0)throw Error(`${command} failed (${result.status ?? result.error?.code})`);
}
export const generated=async()=>JSON.parse(await readFile('wrangler.generated.json','utf8'));
export async function writeJSON(path,value){await writeFile(path,JSON.stringify(value,null,2)+'\n',{mode:0o600});}
