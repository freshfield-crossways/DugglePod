import {assert,auth,cookie,email,now,passwordHash,passwordMatches,rateLimit,sha256,token} from './security.js';
export async function handleAuth(request,env,path,body,requestId) {
  const db=env.DB;
  if (path==='/api/auth/me' && request.method==='GET') {
    const {id,email,role}=await auth(request,env); return Response.json({id,email,role});
  }
  const ip=request.headers.get('CF-Connecting-IP') || 'local';
  if(path==='/api/auth/bootstrap')await rateLimit(env,`bootstrap:${ip}`,20);
  if (['/api/auth/login','/api/auth/register','/api/auth/recover'].includes(path)) {
    await rateLimit(env,`auth:${ip}`);
  }
  if (path==='/api/auth/bootstrap' && request.method==='POST') {
    assert(env.BOOTSTRAP_TOKEN && typeof body.token==='string' && await sha256(body.token)===await sha256(env.BOOTSTRAP_TOKEN),403,'Bootstrap unavailable');
    const id=crypto.randomUUID();
    const result=await db.prepare(`INSERT INTO users(id,email,password,role,created_at) SELECT ?,?,?,'owner',? WHERE NOT EXISTS(SELECT 1 FROM users)`).bind(id,email(body.email),await passwordHash(body.password),now()).run();
    assert(result.meta.changes===1,409,'Already initialised');
    await audit(env,'owner.created',id,requestId);
    return Response.json({created:true},{status:201});
  }
  if (path==='/api/auth/register' && request.method==='POST') {
    assert(typeof body.invitation==='string' && /^[a-f0-9]{64}$/.test(body.invitation),400,'Invitation required');
    const id=crypto.randomUUID(), address=email(body.email), hash=await sha256(body.invitation), password=await passwordHash(body.password);
    // D1 batch is transactional: claim first, then insert from that exact claim.
    const results=await db.batch([
      db.prepare('UPDATE invitations SET used_by=? WHERE hash=? AND email=? AND used_by IS NULL AND expires_at>?').bind(id,hash,address,now()),
      db.prepare('INSERT INTO users(id,email,password,role,created_at) SELECT ?,email,?,role,? FROM invitations WHERE hash=? AND used_by=?').bind(id,password,now(),hash,id)
    ]);
    assert(results[1].meta.changes===1,403,'Invitation invalid or expired');
    return Response.json({created:true},{status:201});
  }
  if (path==='/api/auth/login' && request.method==='POST') {
    const user=await db.prepare('SELECT * FROM users WHERE email=?').bind(email(body.email)).first();
    // Perform the same KDF for nonexistent users to reduce account timing disclosure.
    const dummy='pbkdf2:100000:0000000000000000000000000000000000000000000000000000000000000000:'+'0'.repeat(64);
    const valid=await passwordMatches(body.password,user?.password || dummy);
    assert(user && valid,401,'Invalid email or password');
    const raw=token();
    await db.prepare('INSERT INTO sessions(hash,user_id,expires_at) VALUES(?,?,?)').bind(await sha256(raw),user.id,now()+604800).run();
    return Response.json({authenticated:true},{headers:{'Set-Cookie':cookie(raw)}});
  }
  if (path==='/api/auth/recover' && request.method==='POST') {
    assert(typeof body.token==='string' && /^[a-f0-9]{64}$/.test(body.token),400,'Recovery token required');
    const hash=await sha256(body.token), password=await passwordHash(body.password);
    const recovery=await db.prepare('SELECT user_id FROM recovery_tokens WHERE hash=? AND used=0 AND expires_at>?').bind(hash,now()).first();
    assert(recovery,403,'Recovery token invalid or expired');
    const claim=crypto.randomUUID();
    const results=await db.batch([
      db.prepare('UPDATE recovery_tokens SET used=1,claim_id=? WHERE hash=? AND used=0 AND expires_at>?').bind(claim,hash,now()),
      db.prepare('UPDATE users SET password=? WHERE id=? AND EXISTS(SELECT 1 FROM recovery_tokens WHERE hash=? AND claim_id=?)').bind(password,recovery.user_id,hash,claim),
      db.prepare('DELETE FROM sessions WHERE user_id=? AND EXISTS(SELECT 1 FROM recovery_tokens WHERE hash=? AND claim_id=?)').bind(recovery.user_id,hash,claim)
    ]);
    assert(results[0].meta.changes===1 && results[1].meta.changes===1,403,'Recovery token already redeemed');
    await audit(env,'account.recovered',recovery.user_id,requestId);
    return Response.json({recovered:true});
  }
  if (path==='/api/auth/logout' && request.method==='POST') {
    const user=await auth(request,env);
    await db.prepare('DELETE FROM sessions WHERE hash=?').bind(user.hash).run();
    return Response.json({authenticated:false},{headers:{'Set-Cookie':cookie('',0)}});
  }
  if (path==='/api/account/password' && request.method==='POST') {
    const user=await auth(request,env);
    const stored=await db.prepare('SELECT password FROM users WHERE id=?').bind(user.id).first();
    assert(await passwordMatches(body.currentPassword,stored.password),403,'Current password incorrect');
    await db.batch([
      db.prepare('UPDATE users SET password=? WHERE id=?').bind(await passwordHash(body.password),user.id),
      db.prepare('DELETE FROM sessions WHERE user_id=?').bind(user.id)
    ]);
    return Response.json({changed:true},{headers:{'Set-Cookie':cookie('',0)}});
  }
  if (path==='/api/admin/invitations' && request.method==='POST') {
    const user=await auth(request,env);
    assert(['owner','admin'].includes(user.role),403,'Administrator required');
    const role=body.role || 'member'; assert(['admin','member'].includes(role) && (role!=='admin' || user.role==='owner'),403,'Role forbidden');
    const raw=token();
    await db.prepare('INSERT INTO invitations(hash,email,role,expires_at) VALUES(?,?,?,?)').bind(await sha256(raw),email(body.email),role,now()+7*86400).run();
    await audit(env,'invitation.created',user.id,requestId);
    return Response.json({invitation:raw,expiresIn:604800},{status:201});
  }
  if (path==='/api/admin/recovery' && request.method==='POST') {
    const user=await auth(request,env);
    assert(user.role==='owner',403,'Owner required');
    const target=await db.prepare('SELECT id FROM users WHERE email=?').bind(email(body.email)).first();
    assert(target,404,'Account not found');
    const raw=token();
    await db.prepare('INSERT INTO recovery_tokens(hash,user_id,expires_at) VALUES(?,?,?)').bind(await sha256(raw),target.id,now()+3600).run();
    await audit(env,'recovery.issued',user.id,requestId);
    return Response.json({token:raw,expiresIn:3600});
  }
  return null;
}
export async function audit(env,event,actorId,requestId) {
  await env.DB.prepare('INSERT INTO audit_events(id,event,actor_id,request_id,created_at) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),event,actorId,requestId,now()).run();
}
