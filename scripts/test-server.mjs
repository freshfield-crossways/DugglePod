import {mkdir,writeFile,rm} from 'node:fs/promises';
import {spawn,spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
// Dedicated local state prevents a test run from touching developer accounts.
const state='.wrangler/test-state';
await rm(state,{recursive:true,force:true});
await mkdir('.wrangler',{recursive:true});
await writeFile('.wrangler/test.vars',`BOOTSTRAP_TOKEN="${randomBytes(32).toString('hex')}"\nPODCAST_RUNNER_TOKEN="${randomBytes(32).toString('hex')}"\n`);
const args=['--no-install','wrangler'];
const migration=spawnSync('npx',[...args,'d1','migrations','apply','DB','--local','--persist-to',state],{stdio:'inherit'});
if(migration.status!==0)process.exit(migration.status||1);
const child=spawn('npx',[...args,'dev','--local','--port','8787','--persist-to',state,'--env-file','.wrangler/test.vars'],{stdio:'inherit'});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>process.exit(code||0));
