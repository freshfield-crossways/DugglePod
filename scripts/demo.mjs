import {randomBytes} from 'node:crypto';
import {bootstrapSecret,waitForBootstrap} from './bootstrap-secret.mjs';
import {cf,run} from './cloudflare.mjs';
const [repository,slug]=process.argv.slice(2);
if(!/^[\w-]+\/[\w.-]+$/.test(repository||'')||!/^[a-z][a-z0-9-]{5,40}$/.test(slug||''))throw Error('Usage: node scripts/demo.mjs owner/new-demo-repo globally-unique-demo-slug');
run('node',['scripts/new-project.mjs',repository]);
const directory=repository.split('/')[1];
run('npm',['ci'],{cwd:directory});
run('npm',['run','check'],{cwd:directory});
if(!process.env.CHROMIUM_PATH)run('npx',['--no-install','playwright','install','chromium'],{cwd:directory});
run('npm',['run','setup','--',slug],{cwd:directory});
run('npm',['run','deploy','--',slug],{cwd:directory});
const {subdomain}=await cf('/workers/subdomain');
const bootstrap=randomBytes(32).toString('hex');
await bootstrapSecret(slug,bootstrap);
try{
 await waitForBootstrap(`https://${slug}.${subdomain}.workers.dev`,bootstrap);
 run('npm',['run','test:e2e'],{cwd:directory,env:{...process.env,APP_URL:`https://${slug}.${subdomain}.workers.dev`,BOOTSTRAP_TOKEN:bootstrap}});
 console.log('Fresh live demo browser journey passed. Synthetic test accounts/photos remain isolated in the demo resources. Physical-device camera verification is still required.');
}finally{await bootstrapSecret(slug);}
