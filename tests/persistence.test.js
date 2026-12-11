import test from 'node:test';
import assert from 'node:assert/strict';
import {Miniflare} from 'miniflare';
import {readFile,readdir} from 'node:fs/promises';
import {handleAI,providers} from '../src/ai.js';
import {handleMedia} from '../src/media.js';
import {sha256,now,token} from '../src/security.js';
async function fixture(t){
 const mf=new Miniflare({workers:[{config:{name:'test',compatibilityDate:'2026-10-01',manifest:{mainModule:'index.js',modules:{'index.js':{type:'esm',contents:'export default {fetch(){return new Response("ok")}}'}}},env:{DB:{type:'d1',id:'test-db'},MEDIA:{type:'r2',name:'test-media'}}}}]});
 t.after(()=>mf.dispose());const DB=await mf.getD1Database('DB'),MEDIA=await mf.getR2Bucket('MEDIA');
 for(const name of (await readdir(new URL('../migrations/',import.meta.url))).filter(x=>x.endsWith('.sql')).sort()){for(const sql of (await readFile(new URL('../migrations/'+name,import.meta.url),'utf8')).split(';').filter(x=>x.trim()))await DB.prepare(sql).run();}
 const id=crypto.randomUUID(),raw=token();
 await DB.prepare("INSERT INTO users(id,email,password,role,created_at) VALUES(?,?,?,'owner',?)").bind(id,'fixture@example.test','not-used',now()).run();
 await DB.prepare('INSERT INTO sessions(hash,user_id,expires_at) VALUES(?,?,?)').bind(await sha256(raw),id,now()+3600).run();
 return {env:{DB,MEDIA},id,raw};
}
const request=(path,raw,method='GET',bytes,headers={})=>new Request(`https://app.test${path}`,{method,headers:{Cookie:`__Host-session=${raw}`,Origin:'https://app.test',...headers},body:bytes});
test('partial R2 upload retains intent; retry repairs it; deletion failures remain retryable',async t=>{
 const {env,id,raw}=await fixture(t),photoId=crypto.randomUUID(),bytes=await readFile(new URL('fixtures/camera.png',import.meta.url));
 const make=()=>request('/api/photos',raw,'POST',bytes,{'Content-Type':'image/png','Idempotency-Key':photoId});
 const real=env.MEDIA;let fail=true;
 env.MEDIA={put:async(...args)=>{if(fail)throw Error('synthetic storage outage');return real.put(...args);},delete:(...args)=>real.delete(...args)};
 await assert.rejects(handleMedia(make(),env,'/api/photos',{},'test-request'));
 assert.equal((await env.DB.prepare('SELECT state FROM photos WHERE id=?').bind(photoId).first()).state,'pending');
 fail=false;assert.equal((await handleMedia(make(),env,'/api/photos',{},'test-request')).status,201);
 assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM photos').first()).n,1);
 const original=await real.get(`users/${id}/originals/${photoId}`);assert.deepEqual(new Uint8Array(await original.arrayBuffer()),new Uint8Array(bytes));
 env.MEDIA.delete=async()=>{throw Error('synthetic delete outage');};
 await assert.rejects(handleMedia(request(`/api/photos/${photoId}`,raw,'DELETE'),env,`/api/photos/${photoId}`,{},'test-request'));
 assert.equal((await env.DB.prepare('SELECT state FROM photos WHERE id=?').bind(photoId).first()).state,'deleting');
 env.MEDIA=real;assert.equal((await handleMedia(request(`/api/photos/${photoId}`,raw,'DELETE'),env,`/api/photos/${photoId}`,{},'test-request')).status,200);
 assert.equal(await real.get(`users/${id}/originals/${photoId}`),null);
});
test('atomic AI reservations enforce budget under concurrent calls; failed provider stays charged',async t=>{
 const {env,id,raw}=await fixture(t),photoId=crypto.randomUUID();
 await env.DB.prepare("INSERT INTO photos(id,user_id,storage_key,sha256,mime,byte_size,title,state,created_at) VALUES(?,?,?,?,?,1,'test','ready',?)").bind(photoId,id,'test-original','digest','image/png',now()).run();
 await env.MEDIA.put(`users/${id}/previews/${photoId}`,new Uint8Array([1]));
 Object.assign(env,{AI_PROVIDER:'fixture',AI_MODEL:'fixture-model',AI_MONTHLY_BUDGET_MICROS:'300',AI_CALL_RESERVE_MICROS:'100'});
 let calls=0;providers.fixture=async()=>{calls++;return {text:'Synthetic test analysis',usage:{}};};t.after(()=>delete providers.fixture);
 const path=`/api/photos/${photoId}/analysis`;
 const results=await Promise.allSettled(Array.from({length:8},()=>handleAI(request(path,raw,'POST'),env,path,{consent:true})));
 assert.equal(results.filter(x=>x.status==='fulfilled').length,3);assert.equal(calls,3);
 for(const result of results.filter(x=>x.status==='rejected'))assert.equal(result.reason.status,429);
 assert.equal((await env.DB.prepare('SELECT SUM(reserved_micros) AS total FROM ai_usage').first()).total,300);
 env.AI_MONTHLY_BUDGET_MICROS='400';providers.fixture=async()=>{throw Error('synthetic ambiguous timeout');};
 await assert.rejects(handleAI(request(path,raw,'POST'),env,path,{consent:true}));
 assert.equal((await env.DB.prepare("SELECT COUNT(*) AS n FROM ai_usage WHERE status='uncertain'").first()).n,1);
 await assert.rejects(handleAI(request(path,raw,'POST'),env,path,{consent:true}),e=>e.status===429);
 assert.equal((await env.DB.prepare('SELECT SUM(reserved_micros) AS total FROM ai_usage').first()).total,400);
 await env.DB.prepare('DELETE FROM ai_usage').run();
 await env.DB.prepare('DELETE FROM rate_limits').run();
 await assert.rejects(handleAI(request(path,raw,'POST'),env,path,{consent:true}),e=>e.status===429);
 assert.equal((await env.DB.prepare('SELECT SUM(reserved_micros) AS total FROM ai_spend').first()).total,400);
});
test('operator bootstrap attempts do not consume the user login rate limit',async t=>{
 const {env,raw}=await fixture(t);
 const {handleAuth}=await import('../src/auth.js');env.BOOTSTRAP_TOKEN=token();
 for(let i=0;i<12;i++)await assert.rejects(handleAuth(request('/api/auth/bootstrap',raw,'POST'),env,'/api/auth/bootstrap',{token:'wrong'},'test'),e=>e.status===403);
 await assert.rejects(handleAuth(request('/api/auth/login',raw,'POST'),env,'/api/auth/login',{email:'missing@example.test',password:'a valid synthetic password'},'test'),e=>e.status===401);
});
