import {assert,auth,now,sha256,rateLimit} from './security.js';

const voices = new Set(['Xb7hH8MSUJpSbSDYk0k2','JBFqnCBsd6RMkjVDRZzb','onwK4e9ZLuTAKqWW03F9','pFZP5JQG7iQjIQuC4Bku']);
const phases = {research:'draft', preview:'preview_ready', full:'complete'};
const maxBytes = {preview:3_000_000,full:80_000_000};
const json = value => Response.json(value);

function validCast(cast) {
  assert(voices.has(cast?.Kit) && voices.has(cast?.Alex) && cast.Kit!==cast.Alex,400,'Choose two different presenter voices');
}

function validScript(script) {
  assert(Array.isArray(script) && script.length > 0 && script.length <= 500,400,'Use 1–500 presenter turns');
  for (const turn of script) {
    assert(['Kit','Alex'].includes(turn?.speaker) && typeof turn.text==='string' && turn.text.trim() && turn.text.length<=2000,400,'Each Kit or Alex turn must have 1–2,000 characters');
  }
  assert(JSON.stringify(script).length<=90000,400,'Script too long');
}

function unpack(row) {
  const {claim,owner,...pod}=row;
  for(const key of ['script','brief','voices','sources']) pod[key]=JSON.parse(pod[key]);
  return pod;
}

async function broker(request,env,path,body) {
  const supplied=request.headers.get('Authorization') || '';
  assert(env.PODCAST_RUNNER_TOKEN && await sha256(supplied)===await sha256('Bearer '+env.PODCAST_RUNNER_TOKEN),403,'Renderer access required');
  if(path==='/api/podcasts/runner/pilot' && request.method==='POST'){
    validScript(body.turns);
    assert(typeof body.title==='string' && typeof body.brief==='string',400,'Pilot title and brief required');
    await env.MEDIA.put('studio/pilot.json', JSON.stringify({title:body.title,brief:body.brief,turns:body.turns}));
    return json({saved:true});
  }
  if(path==='/api/podcasts/runner/claim' && request.method==='POST') {
    const claim=body.ticket || crypto.randomUUID();
    assert(typeof claim==='string' && /^[a-f0-9-]{36}$/.test(claim),400,'Invalid renderer ticket');
    const row=await env.DB.prepare(`UPDATE podcasts SET claim=?,updated=?,status=replace(status,'queued_','running_')
      WHERE NOT EXISTS(SELECT 1 FROM podcasts WHERE claim=?) AND id=(SELECT id FROM podcasts WHERE status IN ('queued_research','queued_preview','queued_full') ORDER BY updated LIMIT 1)
      RETURNING *`).bind(claim,now(),claim).first();
    const job=row || await env.DB.prepare('SELECT * FROM podcasts WHERE claim=?').bind(claim).first();
    return json(job?{...unpack(job),claim}:null);
  }
  const m=path.match(/^\/api\/podcasts\/runner\/([a-f0-9-]{36})\/(done|fail)$/);
  assert(m && request.method==='POST',404,'Unknown renderer route');
  const claim=request.headers.get('X-Job-Claim') || '';
  const row=await env.DB.prepare("SELECT * FROM podcasts WHERE id=? AND claim=? AND status LIKE 'running_%'").bind(m[1],claim).first();
  assert(row,409,'Job has already closed');
  const stage=row.status.slice(8);
  let script=row.script,sources=row.sources,title=row.title;
  if(m[2]==='fail'){
    const failure=String(body.reason||'Generation interrupted').slice(0,250);
    await env.DB.prepare('UPDATE podcasts SET status=?,failure=?,claim=NULL,updated=? WHERE id=? AND claim=?').bind('failed_'+stage,failure,now(),row.id,claim).run();
    return json({saved:true});
  }
  if(stage==='research') {
    validScript(body.script);
    assert(typeof body.title==='string' && body.title.trim() && body.title.length<=180,400,'Invalid title');
    assert(Array.isArray(body.sources) && body.sources.length<=100 && body.sources.every(s=>typeof s.url==='string' && /^https:\/\//i.test(s.url) && typeof s.title==='string'),400,'Invalid sources');
    title=body.title;script=JSON.stringify(body.script);sources=JSON.stringify(body.sources);
  }else{
    const size=Number(request.headers.get('Content-Length'));
    assert(request.headers.get('Content-Type')==='audio/mpeg' && size>0 && size<=maxBytes[stage],400,'Invalid recording length');
    const words=Number(request.headers.get('X-Take-Words'));
    const milliseconds=Number(request.headers.get('X-Take-Milliseconds'));
    const measured=Number.isSafeInteger(words) && words>0 && Number.isSafeInteger(milliseconds) && milliseconds>0;
    const customMetadata=measured?{words:String(words),milliseconds:String(milliseconds)}:{};
    await env.MEDIA.put('podcasts/'+row.id+'/'+stage+'.mp3',request.body,{httpMetadata:{contentType:'audio/mpeg'},customMetadata});
  }
  await env.DB.prepare('UPDATE podcasts SET status=?,title=?,script=?,sources=?,failure=NULL,claim=NULL,updated=? WHERE id=? AND claim=?').bind(phases[stage],title,script,sources,now(),row.id,claim).run();
  return json({saved:true});
}

export async function handlePodcasts(request,env,path,body){
  if(path.startsWith('/api/podcasts/runner/')) return broker(request,env,path,body);
  const user=await auth(request,env);
  if(path==='/api/podcasts/pilot' && request.method==='GET'){
    assert(['owner','admin'].includes(user.role),403,'Administrator required');
    const pilot=await env.MEDIA.get('studio/pilot.json');
    assert(pilot,404,'Import a pilot script in the renderer setup first');
    return json(await pilot.json());
  }
  if(path==='/api/podcasts' && request.method==='GET'){
    const rows=await env.DB.prepare('SELECT id,title,status,family,created,owner=? AS mine FROM podcasts WHERE owner=? OR family=1 ORDER BY created DESC').bind(user.id,user.id).all();
    return json(rows.results);
  }
  if(path==='/api/podcasts' && request.method==='POST'){
    const {brief,script=[],voices:cast}=body;
    const title=String(body.title||brief?.topic||'').trim().slice(0,180);
    assert(title && brief && typeof brief.topic==='string' && brief.topic.trim() && JSON.stringify(brief).length<=48000,400,'Add a topic and keep notes under 48,000 characters');
    validCast(cast);
    const research=body.action==='research';
    if(research){
      assert(['owner','admin'].includes(user.role),403,'An administrator can commission research');
      assert(env.PODCAST_RUNNER_TOKEN,409,'Podcast renderer needs configuration');
      await rateLimit(env,'pod-research:'+user.id,8,86400);
    }else validScript(script);
    const id=body.requestId || crypto.randomUUID();
    assert(typeof id==='string' && /^[a-f0-9-]{36}$/.test(id),400,'Invalid request identifier');
    const insert=await env.DB.prepare('INSERT INTO podcasts(id,owner,title,brief,script,voices,status,created,updated) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(id,user.id,title,JSON.stringify(brief),JSON.stringify(research?[]:script),JSON.stringify(cast),research?'queued_research':'draft',now(),now()).run();
    if(!insert.meta.changes) assert(await env.DB.prepare('SELECT 1 FROM podcasts WHERE owner=? AND id=?').bind(user.id,id).first(),409,'Request identifier in use');
    return json({id});
  }
  const m=path.match(/^\/api\/podcasts\/([a-f0-9-]{36})(?:\/(preview|full|share|audio-preview|audio-full|edit|revise))?$/);
  assert(m,404,'Episode not found');
  const row=await env.DB.prepare('SELECT * FROM podcasts WHERE id=? AND (owner=? OR family=1)').bind(m[1],user.id).first();
  assert(row,404,'Episode not found');
  const mine=row.owner===user.id;
  if(request.method==='GET' && !m[2]){
    const result=unpack(row);
    if(!mine) delete result.brief;
    if(['preview_ready','queued_full','running_full','failed_full','complete'].includes(row.status)){
      const preview=await env.MEDIA.head('podcasts/'+row.id+'/preview.mp3');
      const timing=preview?.customMetadata;
      if(Number(timing?.milliseconds)>0 && Number(timing?.words)>0){
        result.previewWpm=Math.round(60000*Number(timing.words)/Number(timing.milliseconds));
      }
    }
    return json({...result,mine});
  }
  if(request.method==='GET' && m[2]?.startsWith('audio-')){
    const stage=m[2].slice(6);
    const playable=stage==='full'?row.status==='complete':['preview_ready','queued_full','running_full','failed_full','complete'].includes(row.status);
    assert(playable,404,'Audio is not ready');
    const key='podcasts/'+row.id+'/'+stage+'.mp3';
    const object=await env.MEDIA.get(key,{range:request.headers});
    assert(object,404,'Audio not found');
    const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes'};
    if(request.headers.has('Range') && object.range?.length){
      const {offset,length}=object.range;
      headers['Content-Range']=`bytes ${offset}-${offset+length-1}/${object.size}`;
      headers['Content-Length']=String(length);
      return new Response(object.body,{status:206,headers});
    }
    headers['Content-Length']=String(object.size);
    return new Response(object.body,{headers});
  }
  assert(mine && request.method==='POST',403,'Episode owner required');
  if(m[2]==='revise'){
    assert(JSON.parse(row.script).length,409,'A written script is required first');
    const copy=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO podcasts(id,owner,title,brief,script,voices,sources,status,created,updated) SELECT ?,owner,substr(title,1,165)||' · revised',brief,script,voices,sources,'draft',?,? FROM podcasts WHERE id=? AND owner=?").bind(copy,now(),now(),row.id,user.id).run();
    return json({id:copy});
  }
  if(m[2]==='share'){
    assert(['complete','preview_ready'].includes(row.status),409,'Finish a recording first');
    await env.DB.prepare('UPDATE podcasts SET family=? WHERE id=?').bind(body.family===true?1:0,row.id).run();
  }else if(m[2]==='edit'){
    validScript(body.script);
    validCast(body.voices);
    const change=await env.DB.prepare("UPDATE podcasts SET script=?,voices=?,updated=? WHERE id=? AND status='draft' AND script=? AND voices=?").bind(JSON.stringify(body.script),JSON.stringify(body.voices),now(),row.id,JSON.stringify(body.previous),JSON.stringify(body.previousVoices)).run();
    assert(change.meta.changes,409,'The draft changed. Reopen it before editing');
  }else{
    assert(['preview','full'].includes(m[2]),404,'Unknown action');
    assert(['owner','admin'].includes(user.role),403,'An administrator can commission audio');
    assert(env.PODCAST_RUNNER_TOKEN,409,'Podcast renderer needs configuration');
    const before=m[2]==='preview'?'draft':'preview_ready';
    assert(body.confirm===true,400,'Confirm generation');
    if(row.status==='queued_'+m[2] || row.status==='running_'+m[2] || row.status===phases[m[2]]) return json({saved:true});
    const change=await env.DB.prepare('UPDATE podcasts SET status=?,updated=? WHERE id=? AND status=?').bind('queued_'+m[2],now(),row.id,before).run();
    assert(change.meta.changes,409,'Listen to the preview before commissioning the full episode');
  }
  return json({saved:true});
}
