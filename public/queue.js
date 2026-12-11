const open=()=>new Promise((resolve,reject)=>{const r=indexedDB.open('private-photo-queue',1);r.onupgradeneeded=()=>r.result.createObjectStore('uploads',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
async function transaction(mode,operation){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('uploads',mode),req=operation(tx.objectStore('uploads'));let result;req.onsuccess=()=>{result=req.result};tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
export const enqueue=entry=>transaction('readwrite',store=>store.put(entry));
export const pending=()=>transaction('readonly',store=>store.getAll());
export const remove=id=>transaction('readwrite',store=>store.delete(id));
export const clear=()=>transaction('readwrite',store=>store.clear());
