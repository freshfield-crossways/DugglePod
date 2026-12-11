const $=id=>document.getElementById(id);
let account=null, current=null, poll=null;
const voices=[['Xb7hH8MSUJpSbSDYk0k2','Alice · clear and engaging'],['JBFqnCBsd6RMkjVDRZzb','George · warm storyteller'],['onwK4e9ZLuTAKqWW03F9','Daniel · steady broadcaster'],['pFZP5JQG7iQjIQuC4Bku','Lily · expressive']];
for(const id of ['kitVoice','alexVoice','edit-kit','edit-alex']) for(const [value,label] of voices) $(id).add(new Option(label,value));
$('alexVoice').selectedIndex=1;
async function api(path,body){
  const options=body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
  const response=await fetch('/api/'+path,options);
  const data=await response.json();
  if(!response.ok) throw Error(data.error || 'Request failed');
  return data;
}
function on(id,event,fn){
  $(id).addEventListener(event,async e=>{
    e.preventDefault();
    const control=e.submitter || e.currentTarget;
    if(control.disabled) return;
    control.disabled=true;
    $('notice').textContent='';
    try{await fn(e);}catch(error){$('notice').textContent=error.message;}finally{control.disabled=false;}
  });
}
function stopPoll(){clearTimeout(poll);}
async function library(){
  const list=await api('podcasts');
  $('list').replaceChildren();
  if(!list.length) $('list').textContent='Your episodes will appear here.';
  for(const item of list){
    const button=document.createElement('button'),state=document.createElement('span');
    button.className='episode-link';
    button.textContent=item.title;
    state.textContent=(item.mine?'':'Family · ')+item.status.replaceAll('_',' ');
    button.append(state);
    button.onclick=()=>openEpisode(item.id).catch(e=>{$('notice').textContent=e.message;});
    $('list').append(button);
  }
}
async function session(){
  account=await api('auth/me').catch(()=>null);
  for(const id of ['workspace','logout','nav-library','nav-account']) $(id).hidden=!account;
  $('auth').hidden=!!account;
  if(account){
    $('identity').textContent=account.email;
    $('compose').hidden=account.role==='member';$('invites').hidden=account.role==='member';
    $('invite-role').querySelector('[value="admin"]').disabled=account.role!=='owner';
    await library();
  }
}
function cast(){return {Kit:$('kitVoice').value,Alex:$('alexVoice').value};}
function showAudio(id,label){
  const heading=document.createElement('h3'),audio=document.createElement('audio');
  heading.textContent=label;audio.controls=true;audio.preload='metadata';
  audio.src='/api/podcasts/'+current.id+'/audio-'+id;
  $('playback').append(heading,audio);
}
async function openEpisode(id,scroll=true){
  stopPoll();
  current=await api('podcasts/'+id);
  const {status,mine}=current;
  $('episode').hidden=false;
  $('episode-title').textContent=current.title;
  $('stage').textContent=status.replaceAll('_',' ');
  const active=/^(queued|running)_/.test(status), editable=mine && status==='draft';
  $('job-note').textContent=current.failure || (active?'This job is in the recording queue. You can leave and reopen it.':status==='draft'?'Check the script, then generate a two-minute opening using ElevenLabs credits.':status==='preview_ready'?'Listen before approving. Recording the rest reuses the saved opening.':'');
  $('script').value=current.script.map(t=>t.speaker+': '+t.text).join('\n');
  $('script').readOnly=!editable;
  const words=current.script.map(t=>t.text.replace(/\[[^\]]+\]/g,'')).join(' ').trim().split(/\s+/).filter(Boolean).length;
  const minutesAt=wpm=>Math.max(1,Math.round(words/wpm));
  const runtime=current.previewWpm
    ? minutesAt(current.previewWpm)+' min estimated at the preview pace ('+current.previewWpm+' words/min)'
    : minutesAt(160)+'–'+minutesAt(120)+' min estimated before recording';
  const target=current.brief?.minutes?current.brief.minutes+' min requested':null;
  $('description').textContent=[current.brief?.topic,target,words?runtime:null].filter(Boolean).join(' · ');
  $('edit-cast').hidden=!editable;
  $('edit-kit').value=current.voices.Kit;$('edit-alex').value=current.voices.Alex;
  $('cast-summary').textContent=['Kit','Alex'].map(name=>name+' · '+(voices.find(v=>v[0]===current.voices[name])?.[1].split(' · ')[0] || 'Selected voice')).join('  /  ');
  $('save-script').hidden=!editable;
  $('preview').hidden=!editable || account.role==='member';
  $('full').hidden=!mine || status!=='preview_ready' || account.role==='member';
  $('revise').hidden=!mine || !current.script.length || active;
  $('share').hidden=!mine || !['preview_ready','complete'].includes(status);
  $('share').textContent=current.family?'Make private':'Share with family';
  const preview=['preview_ready','queued_full','running_full','failed_full','complete'].includes(status);
  const playbackKey=[id,preview,status==='complete'].join('/');
  if($('playback').dataset.key!==playbackKey){
    $('playback').dataset.key=playbackKey;$('playback').replaceChildren();
    if(preview) showAudio('preview','Opening preview');
    if(status==='complete') showAudio('full','Full episode');
  }
  $('sources').replaceChildren();
  for(const ref of current.sources){
    const a=document.createElement('a'),li=document.createElement('li');
    a.href=ref.url;a.textContent=ref.title;a.rel='noreferrer';a.target='_blank';li.append(a);$('sources').append(li);
  }
  if(scroll) $('episode').scrollIntoView({block:'start'});
  if(active) poll=setTimeout(async()=>{
    try{await openEpisode(id,false);if(!/^(queued|running)_/.test(current.status)) await library();}
    catch(e){$('notice').textContent=e.message;}
  },3000);
}
let pendingCreate=null;
async function create(data){
  const fingerprint=JSON.stringify(data);
  if(pendingCreate?.fingerprint!==fingerprint) pendingCreate={fingerprint,id:crypto.randomUUID()};
  const {id}=await api('podcasts',{...data,requestId:pendingCreate.id});
  await library();await openEpisode(id);
  pendingCreate=null;
}
on('login','submit',async e=>{await api('auth/login',Object.fromEntries(new FormData(e.target)));e.target.reset();await session();});
on('register','submit',async e=>{
  await api('auth/register',Object.fromEntries(new FormData(e.target)));
  e.target.reset();$('notice').textContent='Your invitation was accepted. Sign in above.';
});
on('invite','submit',async e=>{
  const result=await api('admin/invitations',Object.fromEntries(new FormData(e.target)));
  $('invite-code').textContent='Share this code privately with the invited listener: '+result.invitation;
});
on('manual','click',async()=>{
  const form=$('brief');
  if(!form.reportValidity())return;
  const brief=Object.fromEntries(new FormData(form));
  const script=parseScript($('manual-script').value);
  if(!script.length)throw Error('Enter at least one presenter turn.');
  await create({brief,voices:cast(),script});
});
on('logout','click',async()=>{await api('auth/logout',{});location.reload();});
on('brief','submit',async e=>{
  const brief=Object.fromEntries(new FormData(e.target));
  if(brief.sourceMode==='supplied' && !brief.materials.trim()) throw Error('Attach or paste your source material first.');
  await create({brief,voices:cast(),action:'research'});
});
on('pilot','click',async()=>{
  const pilot=await api('podcasts/pilot');
  await create({brief:{topic:pilot.brief,minutes:25},title:pilot.title,voices:cast(),script:pilot.turns});
});
async function sourceText(file){
  if(!/\.pdf$/i.test(file.name)) return file.text();
  const pdfjs=await import('/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.min.mjs';
  const task=pdfjs.getDocument({data:await file.arrayBuffer(),isEvalSupported:false});
  const pdf=await task.promise;
  const pages=[];
  let count=0;
  try{
    for(let i=1;i<=pdf.numPages;i++){
      const page=await pdf.getPage(i);
      const content=await page.getTextContent();
      const text=content.items.map(item=>item.str || '').join(' ').trim();
      if(text) pages.push('Page '+i+' — '+text);
      count+=text.length;
      if(count>40000) throw Error('This PDF exceeds the source limit. Paste the relevant pages instead.');
    }
  }finally{await task.destroy();}
  if(!pages.length) throw Error('This PDF has no selectable text. Paste an excerpt or use a text PDF.');
  return pages.join('\n');
}
on('attachment','change',async e=>{
  const files=[...e.target.files];
  if(files.some(f=>!(/\.(md|txt|pdf)$/i.test(f.name))) || files.reduce((n,f)=>n+f.size,0)>12000000) throw Error('Choose PDF, text or Markdown files up to 12 MB combined.');
  const parts=await Promise.all(files.map(async file=>file.name+'\n'+await sourceText(file)));
  const notes=[$('materials').value,...parts].filter(Boolean).join('\n\n');
  if(notes.length>40000) throw Error('Keep source material under 40,000 characters.');
  $('materials').value=notes;
});
function parseScript(value=$('script').value){
  return value.split(/\n+/).filter(s=>s.trim()).map(line=>{
    const m=line.match(/^(Kit|Alex):\s*(.+)$/i);
    if(!m) throw Error('Start each turn with Kit: or Alex:');
    return {speaker:m[1].toLowerCase()==='kit'?'Kit':'Alex',text:m[2].trim()};
  });
}
on('save-script','click',async()=>{await api('podcasts/'+current.id+'/edit',{script:parseScript(),previous:current.script,previousVoices:current.voices,voices:{Kit:$('edit-kit').value,Alex:$('edit-alex').value}});await openEpisode(current.id,false);$('notice').textContent='Script saved.';});
on('revise','click',async()=>{const copy=await api('podcasts/'+current.id+'/revise',{});await library();await openEpisode(copy.id);});
for(const stage of ['preview','full']) on(stage,'click',async()=>{
  if(stage==='preview' && (JSON.stringify(parseScript())!==JSON.stringify(current.script) || $('edit-kit').value!==current.voices.Kit || $('edit-alex').value!==current.voices.Alex)) throw Error('Save your script edits before recording.');
  await api('podcasts/'+current.id+'/'+stage,{confirm:true});await openEpisode(current.id,false);await library();
});
on('share','click',async()=>{await api('podcasts/'+current.id+'/share',{family:!current.family});await openEpisode(current.id,false);await library();});
on('close','click',()=>{stopPoll();current=null;$('episode').hidden=true;});
const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;
if(Recognition){
  $('dictate').hidden=false;
  const mic=new Recognition();mic.lang=navigator.language;mic.continuous=false;
  mic.onresult=e=>{$('topic').value=[$('topic').value,e.results[0][0].transcript].filter(Boolean).join(' ');};
  mic.onend=()=>{$('dictate').textContent='Dictate brief';};
  mic.onerror=()=>{$('notice').textContent='Dictation is unavailable. You can type your brief.';};
  on('dictate','click',()=>{mic.start();$('dictate').textContent='Listening…';});
}
await session();
