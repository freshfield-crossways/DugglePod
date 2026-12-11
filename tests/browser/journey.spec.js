import {checkStudio} from './studio-journey.js';
import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {randomBytes,createHash} from 'node:crypto';
const png=await readFile(new URL('../fixtures/camera.png',import.meta.url));
test('fresh app: owner, invitation, capture, original integrity, fresh login, offline queue and privacy',async({page,request,baseURL,browser})=>{
 const suffix=randomBytes(6).toString('hex'),owner=`owner-${suffix}@example.test`,member=`member-${suffix}@example.test`,password=randomBytes(20).toString('hex');
 const origin=new URL(baseURL).origin;
 const post=(path,data,context=request)=>context.post(path,{headers:{Origin:origin},data});
 let bootstrap=process.env.BOOTSTRAP_TOKEN;
 if(!process.env.APP_URL)bootstrap=(await readFile('.wrangler/test.vars','utf8')).match(/"([a-f0-9]+)"/)[1];
 expect(bootstrap,'Bootstrap token must be securely supplied for a fresh demo').toBeTruthy();
 let created;
 for(let attempt=0;attempt<(process.env.APP_URL?6:1);attempt++){
  created=await post('/api/auth/bootstrap',{token:bootstrap,email:owner,password});
  if(created.status()!==403)break;
  if(process.env.APP_URL)await new Promise(resolve=>setTimeout(resolve,3000));
 }
 expect(created.status()).toBe(201);
 expect((await post('/api/auth/bootstrap',{token:bootstrap,email:'other@example.test',password})).status()).toBe(409);
 await page.goto('/photos.html');
 await page.locator('#login input[name=email]').fill(owner);await page.locator('#login input[name=password]').fill(password);await page.locator('#login button').click();
 await expect(page.locator('#library')).toBeVisible();
 const adminContext=page.request;
 const invite=await post('/api/admin/invitations',{email:member,role:'member'},adminContext);expect(invite.status()).toBe(201);
 const invitation=(await invite.json()).invitation;
 expect((await post('/api/auth/register',{email:member,password,invitation})).status()).toBe(201);
 expect((await post('/api/auth/register',{email:`attacker-${suffix}@example.test`,password,invitation})).status()).toBe(403);
 // Synthetic fixture only: no source-application photographs.
 await page.locator('#capture').setInputFiles({name:'camera-test.png',mimeType:'image/png',buffer:png});
 await expect(page.locator('.photo')).toHaveCount(1);
 const listing=await adminContext.get('/api/photos');const photo=(await listing.json()).photos[0];
 const duplicate=await adminContext.post('/api/photos',{headers:{Origin:origin,'Content-Type':'image/png','Idempotency-Key':photo.id},data:png});expect(duplicate.status()).toBe(200);
 const invalid=await adminContext.post('/api/photos',{headers:{Origin:origin,'Content-Type':'image/jpeg','Idempotency-Key':crypto.randomUUID()},data:Buffer.from('<html>not an image</html>')});expect(invalid.status()).toBe(415);
 const original=await adminContext.get(`/api/photos/${photo.id}/original`);expect(original.status()).toBe(200);expect(await original.body()).toEqual(png);expect(photo.sha256).toBe(createHash('sha256').update(png).digest('hex'));
 await expect(page.locator('.photo img')).toHaveJSProperty('naturalWidth',1);
 const thumb=await adminContext.get(`/api/photos/${photo.id}/thumbnail`);expect(thumb.headers()['content-type']).toBe('image/webp');
 expect((await adminContext.post('/api/admin/invitations',{headers:{Origin:'https://evil.test'},data:{email:'evil@example.test'}})).status()).toBe(403);
 const other=await browser.newContext({baseURL});
 expect((await other.request.get(`/api/photos/${photo.id}/original`)).status()).toBe(401);
 expect((await post('/api/auth/login',{email:member,password},other.request)).status()).toBe(200);
 expect((await other.request.get(`/api/photos/${photo.id}/original`)).status()).toBe(404);
 expect((await post('/api/admin/invitations',{email:'forbidden@example.test'},other.request)).status()).toBe(403);
 if(!process.env.APP_URL) await test.step('Private studio, preview approval, duplicate submissions and family playback',async()=>{
   const studio=await page.context().newPage();
   await checkStudio(studio,other.request,origin);
   await studio.close();
 });
 expect((await post(`/api/photos/${photo.id}/analysis`,{consent:true},adminContext)).status()).toBe(503); // AI fail-closed by default.
 await page.locator('#logout').click();await expect(page.locator('#auth')).toBeVisible();
 expect((await adminContext.get(`/api/photos/${photo.id}/original`)).status()).toBe(401);
 await page.locator('#login input[name=email]').fill(owner);await page.locator('#login input[name=password]').fill(password);await page.locator('#login button').click();await expect(page.locator('.photo img')).toHaveJSProperty('naturalWidth',1);
 // Offline capture queues original bytes under the signed-in user. Shell reload works offline.
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
 await page.reload();await expect(page.locator('#library')).toBeVisible();
 await page.context().setOffline(true);
 await page.reload();await expect(page.locator('#library')).toBeVisible();
 await page.locator('#capture').setInputFiles({name:'offline.png',mimeType:'image/png',buffer:png});
 await expect(page.locator('#pending')).toContainText('1 pending');
 await page.context().setOffline(false);await page.locator('#sync').click();await expect(page.locator('.photo')).toHaveCount(2);
 // Recovery revokes preexisting member sessions and cannot be reused.
 const recovery=await post('/api/admin/recovery',{email:member},adminContext);expect(recovery.status()).toBe(200);const token=(await recovery.json()).token;
 expect((await post('/api/auth/recover',{token,password:password+'new'},request)).status()).toBe(200);
 expect((await other.request.get('/api/auth/me')).status()).toBe(401);
 expect((await post('/api/auth/recover',{token,password:password+'again'},request)).status()).toBe(403);
 await other.close();
 const owned=(await (await adminContext.get('/api/photos')).json()).photos;
 const deleted=await adminContext.delete(`/api/photos/${owned[1].id}`,{headers:{Origin:origin,'Content-Type':'application/json'},data:{}});expect(deleted.status()).toBe(200);
 expect((await adminContext.get(`/api/photos/${owned[1].id}/original`)).status()).toBe(404);
 const exported=await adminContext.get('/api/account/export');expect((await exported.json()).photos).toHaveLength(1);
 // Confirm no private API response is cached by service worker.
 expect(await page.evaluate(async()=>{const urls=[];for(const key of await caches.keys())for(const req of await (await caches.open(key)).keys())urls.push(new URL(req.url).pathname);return urls.filter(p=>p.startsWith('/api/'));})).toEqual([]);
});
