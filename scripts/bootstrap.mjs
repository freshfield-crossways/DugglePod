// The token and owner credentials are never command-line arguments or logged.
const origin=process.env.APP_URL;
if(!origin?.startsWith('https://') || !process.env.OWNER_EMAIL || !process.env.OWNER_PASSWORD || !process.env.BOOTSTRAP_TOKEN)throw Error('APP_URL (HTTPS), OWNER_EMAIL, OWNER_PASSWORD and BOOTSTRAP_TOKEN required');
const r=await fetch(new URL('/api/auth/bootstrap',origin),{method:'POST',headers:{Origin:new URL(origin).origin,'Content-Type':'application/json'},body:JSON.stringify({email:process.env.OWNER_EMAIL,password:process.env.OWNER_PASSWORD,token:process.env.BOOTSTRAP_TOKEN})});
if(!r.ok)throw Error(`Owner bootstrap failed (${r.status}); check initialisation and secret binding`);
console.log('Owner created. Remove BOOTSTRAP_TOKEN from Worker secrets now.');
