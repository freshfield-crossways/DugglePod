import test from 'node:test';
import assert from 'node:assert/strict';
import {waitForBootstrap} from '../scripts/bootstrap-secret.mjs';
test('bootstrap waits for secret propagation without creating an account',async()=>{
 let calls=0;const waits=[];
 await waitForBootstrap('https://demo.example.test','synthetic-test-token',{wait:async ms=>waits.push(ms),fetchFn:async(url,options)=>{
  assert.equal(new URL(url).pathname,'/api/auth/bootstrap');assert.equal(options.headers.Origin,'https://demo.example.test');
  assert.equal(JSON.parse(options.body).email,'invalid');return {status:++calls<3?403:400};
 }});
 assert.equal(calls,3);assert.deepEqual(waits,[3000,3000,4000]);
});
test('bootstrap readiness stops on rate limits and unexpected server errors',async()=>{
 for(const status of [429,503])await assert.rejects(waitForBootstrap('https://demo.example.test','synthetic-test-token',{fetchFn:async()=>({status}),wait:async()=>{}}),new RegExp(`HTTP ${status}`));
});
test('bootstrap readiness expires instead of retrying indefinitely',async()=>{
 let calls=0;await assert.rejects(waitForBootstrap('https://demo.example.test','synthetic-test-token',{attempts:3,fetchFn:async()=>{calls++;return {status:403};},wait:async()=>{}}),/not propagated/);assert.equal(calls,3);
});
