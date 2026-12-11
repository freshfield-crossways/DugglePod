import test from 'node:test';
import assert from 'node:assert/strict';
import {passwordHash,passwordMatches,imageType,sameOrigin} from '../src/security.js';
import {readBoundedUpload,UploadTooLargeError} from '../src/bounded-upload.js';
test('password hashes are salted and verify only correct passwords',async()=>{
 const a=await passwordHash('correct horse battery staple'),b=await passwordHash('correct horse battery staple');
 assert.notEqual(a,b);assert(await passwordMatches('correct horse battery staple',a));assert.equal(await passwordMatches('incorrect password',a),false);
 await assert.rejects(passwordHash('short'));
});
test('streaming reader rejects chunked oversize and cancels immediately',async()=>{
 let cancelled=false,pulls=0;const request={body:new ReadableStream({pull(c){pulls++;c.enqueue(new Uint8Array(9));},cancel(){cancelled=true;}},{highWaterMark:0})};
 await assert.rejects(readBoundedUpload(request,8),UploadTooLargeError);assert(cancelled);assert.equal(pulls,1);
});
test('reader preserves exact binary bytes',async()=>{
 const bytes=new Uint8Array([0,1,255,2]);assert.deepEqual(await readBoundedUpload(new Request('https://app.test',{method:'POST',body:bytes}),4),bytes);
});
test('same-origin rejects cross-site and absent origins',()=>{
 assert.throws(()=>sameOrigin(new Request('https://app.test/api')));
 assert.throws(()=>sameOrigin(new Request('https://app.test/api',{headers:{Origin:'https://attacker.test'}})));
 sameOrigin(new Request('https://app.test/api',{headers:{Origin:'https://app.test'}}));
});
test('image magic rejects MIME-only spoofing',()=>{assert.equal(imageType(new TextEncoder().encode('<script>bad</script>')),null);assert.equal(imageType(new Uint8Array([255,216,255,1])),'image/jpeg');});
