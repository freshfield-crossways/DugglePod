import {handlePodcasts} from './podcasts.js';
import {assert,HttpError,sameOrigin} from './security.js';
import {readBoundedUpload} from './bounded-upload.js';
import {handleAuth} from './auth.js';
import {handleMedia} from './media.js';
import {handleAI} from './ai.js';
export default {
 async fetch(request,env){
  const requestId=crypto.randomUUID(),path=new URL(request.url).pathname;
  let response;
  try{
   const url=new URL(request.url);
   assert(url.protocol==='https:' || ['localhost','127.0.0.1'].includes(url.hostname),426,'HTTPS required');
   if(path==='/api/health'){
    let database=false,storage=false;
    try{await env.DB.prepare('SELECT id FROM users LIMIT 1').all();database=true;}catch{}
    try{await env.MEDIA.head('__health_nonexistent__');storage=true;}catch{}
    response=Response.json({status:database&&storage?'ok':'not_ready',database,storage},{status:database&&storage?200:503});
   }else if(path==='/api/config')response=Response.json({name:env.APP_NAME || 'Photo Library',color:/^#[a-f0-9]{6}$/i.test(env.THEME_COLOR || '')?env.THEME_COLOR:'#245b49',aiProvider:env.AI_PROVIDER || 'disabled'});
   else if(path.startsWith('/api/')){
    let body={};
    if(!['GET','HEAD'].includes(request.method)){
     const runner = path.startsWith('/api/podcasts/runner/');
     if(!runner) sameOrigin(request);
     const binary=path==='/api/photos' || path.endsWith('/thumbnail') || (runner && path.endsWith('/done') && request.headers.get('Content-Type')==='audio/mpeg');
     if(!binary){
      assert(request.headers.get('Content-Type')?.startsWith('application/json'),415,'JSON required');
      try{body=JSON.parse(new TextDecoder().decode(await readBoundedUpload(request,path.startsWith('/api/podcasts')?250000:8192)));}catch{throw new HttpError(400,'Invalid JSON or body too large');}
      assert(body && typeof body==='object' && !Array.isArray(body),400,'JSON object required');
     }
    }
    response=path.startsWith('/api/podcasts')?await handlePodcasts(request,env,path,body):await handleAuth(request,env,path,body,requestId);
    if(!response && (path.startsWith('/api/ai/') || path.endsWith('/analysis')))response=await handleAI(request,env,path,body);
    if(!response && (path.startsWith('/api/photos') || path.startsWith('/api/account')))response=await handleMedia(request,env,path,body,requestId);
    if(!response)throw new HttpError(404,'Endpoint not found');
   }else response=await env.ASSETS.fetch(request);
  }catch(error){
   const status=error instanceof HttpError?error.status:503;
   if(status>=500)console.error(JSON.stringify({requestId,event:'request.failed',path,status,errorType:error.name}));
   response=Response.json({error:status>=500?'Service temporarily unavailable':error.message,requestId},{status});
  }
  const headers=new Headers(response.headers);
  if(new URL(request.url).protocol==='https:')headers.set('Strict-Transport-Security','max-age=31536000');
  headers.set('X-Request-ID',requestId);
  headers.set('X-Content-Type-Options','nosniff');
  headers.set('Referrer-Policy','no-referrer');
  headers.set('X-Frame-Options','DENY');
  headers.set('Permissions-Policy','camera=(self), microphone=(self), geolocation=()');
  headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  if(path.startsWith('/api/'))headers.set('Cache-Control','private, no-store');
  return new Response(response.body,{status:response.status,headers});
 }
};
