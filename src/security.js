export class HttpError extends Error {
  constructor(status, message) { super(message); this.name='HttpError'; this.status = status; }
}
export const assert = (condition, status, message) => { if (!condition) throw new HttpError(status, message); };
export const token = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
export const sha256 = async input => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', typeof input === 'string' ? new TextEncoder().encode(input) : input)), n => n.toString(16).padStart(2, '0')).join('');
export const now = () => Math.floor(Date.now() / 1000);
export const email = value => {
  assert(typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 400, 'Valid email required');
  return value.trim().toLowerCase();
};
export async function passwordHash(password, salt = token()) {
  assert(typeof password === 'string' && password.length >= 12 && password.length <= 256, 400, 'Password must contain 12–256 characters');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt:new TextEncoder().encode(salt), iterations:100000}, key, 256);
  return `pbkdf2:100000:${salt}:${Array.from(new Uint8Array(bits), n => n.toString(16).padStart(2,'0')).join('')}`;
}
export async function passwordMatches(password, stored) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 256) return false;
  const actual = await passwordHash(password, stored.split(':')[2]);
  let diff = actual.length ^ stored.length;
  for (let i=0; i<actual.length; i++) diff |= actual.charCodeAt(i) ^ stored.charCodeAt(i);
  return diff === 0;
}
export function cookie(value, maxAge = 604800) {
  return `__Host-session=${value}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${maxAge}`;
}
export async function auth(request, env) {
  const raw = /(?:^|;\s*)__Host-session=([a-f0-9]{64})(?:;|$)/.exec(request.headers.get('Cookie') || '')?.[1];
  assert(raw, 401, 'Sign in required');
  const user = await env.DB.prepare('SELECT u.id,u.email,u.role,s.hash FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=? AND s.expires_at>?').bind(await sha256(raw), now()).first();
  assert(user, 401, 'Sign in required');
  return user;
}
export function sameOrigin(request) {
  const url = new URL(request.url);
  assert(request.headers.get('Origin') === url.origin, 403, 'Same-origin request required');
}
export async function rateLimit(env, key, max=10, seconds=900) {
  const digest = await sha256(key);
  const row = await env.DB.prepare(`INSERT INTO rate_limits(key,count,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires_at<=? THEN 1 ELSE count+1 END, expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING count`).bind(digest,now()+seconds,now(),now()).first();
  assert(row.count<=max,429,'Too many attempts; try later');
}
export function imageType(bytes) {
  if (bytes.length>3 && bytes[0]===255 && bytes[1]===216 && bytes[2]===255) return 'image/jpeg';
  if (bytes.length>8 && [137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)) return 'image/png';
  if (bytes.length>12 && new TextDecoder().decode(bytes.slice(0,4))==='RIFF' && new TextDecoder().decode(bytes.slice(8,12))==='WEBP') return 'image/webp';
  return null;
}
