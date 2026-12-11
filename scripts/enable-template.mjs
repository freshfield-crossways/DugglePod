import {run} from './cloudflare.mjs';
// Repository creation and settings can require separate GitHub App permissions.
const repository=process.argv[2] || 'freshfield-crossways/Cloudflare_Application_Starter';
if(!/^[\w-]+\/[\w.-]+$/.test(repository))throw Error('owner/repository required');
run('gh',['api','--method','PATCH',`repos/${repository}`,'-F','is_template=true','--jq','{repository:.full_name,is_template:.is_template}']);
