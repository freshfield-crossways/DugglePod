import {assert,auth,imageType,now,passwordMatches,sha256} from './security.js';
import {readBoundedUpload,UploadTooLargeError} from './bounded-upload.js';
import {audit} from './auth.js';
export async function handleMedia(request,env,path,body,requestId) {
 const user=await auth(request,env), db=env.DB;
 if(path==='/api/photos' && request.method==='POST') {
  const id=request.headers.get('Idempotency-Key');
  assert(typeof id==='string' && /^[a-f0-9-]{36}$/.test(id),400,'UUID Idempotency-Key required');
  let bytes;
  try{bytes=await readBoundedUpload(request,20*1024*1024);}catch(e){assert(false,e instanceof UploadTooLargeError?413:400,'Invalid image or exceeds 20 MiB');}
  const mime=imageType(bytes); assert(mime && request.headers.get('Content-Type')===mime,415,'JPEG, PNG or WebP required');
  const digest=await sha256(bytes), key=`users/${user.id}/originals/${id}`;
  const existing=await db.prepare('SELECT * FROM photos WHERE id=?').bind(id).first();
  if(existing){
   assert(existing.user_id===user.id && existing.sha256===digest && existing.state!=='deleting',409,'Upload ID conflict');
   if(existing.state==='ready')return Response.json({id,sha256:digest},{status:200});
  }else{
   const title=(request.headers.get('X-Photo-Title') || 'Photograph').slice(0,200);
   await db.prepare("INSERT INTO photos(id,user_id,storage_key,sha256,mime,byte_size,title,state,created_at) VALUES(?,?,?,?,?,?,?,'pending',?)").bind(id,user.id,key,digest,mime,bytes.byteLength,title,now()).run();
  }
  // Intent persists before R2. Retrying the same ID+digest repairs partial failure.
  await env.MEDIA.put(key,bytes,{httpMetadata:{contentType:mime},customMetadata:{sha256:digest}});
  await db.prepare("UPDATE photos SET state='ready' WHERE id=? AND user_id=? AND state='pending'").bind(id,user.id).run();
  await audit(env,'photo.uploaded',user.id,requestId);
  return Response.json({id,sha256:digest},{status:201});
 }
 if(path==='/api/photos' && request.method==='GET') {
  const rows=await db.prepare("SELECT id,title,mime,byte_size,sha256,created_at FROM photos WHERE user_id=? AND state='ready' ORDER BY created_at DESC LIMIT 1000").bind(user.id).all();
  return Response.json({photos:rows.results});
 }
 const match=/^\/api\/photos\/([a-f0-9-]{36})(?:\/(original|thumbnail|analysis))?$/.exec(path);
 if(match){
  const photo=await db.prepare('SELECT * FROM photos WHERE id=? AND user_id=?').bind(match[1],user.id).first();
  assert(photo,404,'Photograph not found');
  if(request.method==='DELETE' && !match[2]) {
   // Tombstone then delete: interrupted deletion is safely retryable.
   await db.prepare("UPDATE photos SET state='deleting' WHERE id=? AND user_id=?").bind(photo.id,user.id).run();
   await env.MEDIA.delete([photo.storage_key,`users/${user.id}/previews/${photo.id}`]);
   await db.batch([db.prepare('DELETE FROM ai_usage WHERE photo_id=? AND user_id=?').bind(photo.id,user.id),db.prepare('DELETE FROM photos WHERE id=? AND user_id=?').bind(photo.id,user.id)]);
   await audit(env,'photo.deleted',user.id,requestId);
   return Response.json({deleted:true});
  }
  assert(photo.state==='ready',409,'Photograph operation incomplete; retry upload or deletion');
  if(request.method==='GET' && ['original','thumbnail'].includes(match[2])) {
   const preview=match[2]==='thumbnail'?await env.MEDIA.get(`users/${user.id}/previews/${photo.id}`):null;
   const object=preview || await env.MEDIA.get(photo.storage_key);
   assert(object,503,'Stored image unavailable; contact operator with request ID');
   return new Response(object.body,{headers:{'Content-Type':preview?'image/webp':photo.mime,'Cache-Control':'private, no-store','Content-Disposition':'inline'}});
  }
  if(request.method==='PUT' && match[2]==='thumbnail') {
   let bytes;try{bytes=await readBoundedUpload(request,512*1024);}catch(e){assert(false,e instanceof UploadTooLargeError?413:400,'Invalid preview or exceeds 512 KiB');}
   assert(imageType(bytes)==='image/webp',415,'WebP preview required');
   await env.MEDIA.put(`users/${user.id}/previews/${photo.id}`,bytes,{httpMetadata:{contentType:'image/webp'}});
   return Response.json({saved:true});
  }
 }
 if(path==='/api/account/export' && request.method==='GET') {
  const photos=await db.prepare('SELECT id,title,sha256,mime,byte_size,state,created_at FROM photos WHERE user_id=?').bind(user.id).all();
  const usage=await db.prepare('SELECT id,photo_id,provider,model,reserved_micros,status,result,created_at FROM ai_usage WHERE user_id=?').bind(user.id).all();
  return Response.json({version:1,account:{id:user.id,email:user.email,role:user.role},photos:photos.results,ai:usage.results},{headers:{'Content-Disposition':'attachment; filename="account.json"'}});
 }
 if(path==='/api/account' && request.method==='DELETE') {
  assert(user.role!=='owner',409,'Owner account cannot be deleted; transfer ownership through a reviewed operator migration first');
  const account=await db.prepare('SELECT password FROM users WHERE id=?').bind(user.id).first();
  assert(await passwordMatches(body.password,account.password),403,'Current password required');
  // Lock idle episodes before deleting audio so a renderer cannot claim them mid-deletion.
  await db.prepare("UPDATE podcasts SET status='deleting',family=0 WHERE owner=? AND NOT EXISTS(SELECT 1 FROM podcasts WHERE owner=? AND status LIKE 'running_%')").bind(user.id,user.id).run();
  const episodes=await db.prepare('SELECT id,status FROM podcasts WHERE owner=?').bind(user.id).all();
  assert(episodes.results.every(p=>!p.status.startsWith('running_')),409,'Wait for active podcast jobs to finish before deleting the account');
  for(const episode of episodes.results)await env.MEDIA.delete(['podcasts/'+episode.id+'/preview.mp3','podcasts/'+episode.id+'/full.mp3']);
  const photos=await db.prepare('SELECT storage_key,id FROM photos WHERE user_id=?').bind(user.id).all();
  await db.prepare("UPDATE photos SET state='deleting' WHERE user_id=?").bind(user.id).run();
  for(const photo of photos.results)await env.MEDIA.delete([photo.storage_key,`users/${user.id}/previews/${photo.id}`]);
  await db.batch([
   db.prepare('DELETE FROM ai_usage WHERE user_id=?').bind(user.id),
   db.prepare('DELETE FROM photos WHERE user_id=?').bind(user.id),
   db.prepare('DELETE FROM users WHERE id=?').bind(user.id)
  ]);
  await audit(env,'account.deleted',user.id,requestId);
  return Response.json({deleted:true});
 }
 return null;
}
