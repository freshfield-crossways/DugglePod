import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
test('offline recovery rehearsal imports schema and checks original integrity; corruption fails closed',async t=>{
 const root=await mkdtemp(join(tmpdir(),'starter-backup-test-'));t.after(()=>rm(root,{recursive:true,force:true}));
 let schema='';for(const name of (await readdir(new URL('../migrations/',import.meta.url))).filter(x=>x.endsWith('.sql')).sort())schema+=await readFile(new URL('../migrations/'+name,import.meta.url),'utf8');
 const bytes=await readFile(new URL('fixtures/camera.png',import.meta.url));const hash=data=>createHash('sha256').update(data).digest('hex');
 const key='users/synthetic/originals/synthetic';
 const sql=schema+`\nINSERT INTO users VALUES('synthetic','fixture@example.test','unused','owner',0);\nINSERT INTO photos VALUES('synthetic','synthetic','${key}','${hash(bytes)}','image/png',${bytes.length},'Synthetic','ready',0);\n`;
 await writeFile(join(root,'database.sql'),sql);await writeFile(join(root,'object-0'),bytes);
 await writeFile(join(root,'manifest.json'),JSON.stringify({databaseSha256:hash(sql),objects:[{key,file:'object-0',sha256:hash(bytes)}]}));
 const good=spawnSync('python3',['scripts/verify-backup.py',root],{encoding:'utf8'});assert.equal(good.status,0,good.stderr);
 await writeFile(join(root,'object-0'),'corrupted');const bad=spawnSync('python3',['scripts/verify-backup.py',root],{encoding:'utf8'});assert.notEqual(bad.status,0);assert.match(bad.stderr,/checksum mismatch/);
});
