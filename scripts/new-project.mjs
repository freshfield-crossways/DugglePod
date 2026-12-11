import {spawnSync} from 'node:child_process';
const repository=process.argv[2];
if(!/^[\w-]+\/[\w.-]+$/.test(repository || ''))throw Error('Usage: node scripts/new-project.mjs owner/new-repository');
const result=spawnSync('gh',['repo','create',repository,'--template','freshfield-crossways/Cloudflare_Application_Starter','--private','--clone'],{stdio:'inherit'});
if(result.status!==0)throw Error('GitHub template generation failed. Verify API access and repository permissions.');
console.log('Fresh repository created. Enter it, npm ci, then npm run setup -- <globally-unique-slug>.');
