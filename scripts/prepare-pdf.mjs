import {copyFile,mkdir} from 'node:fs/promises';
const target=new URL('../public/pdfjs/',import.meta.url);
await mkdir(target,{recursive:true});
for(const name of ['pdf.min.mjs','pdf.worker.min.mjs']){
  await copyFile(new URL('../node_modules/pdfjs-dist/build/'+name,import.meta.url),new URL(name,target));
}
await copyFile(new URL('../node_modules/pdfjs-dist/LICENSE',import.meta.url),new URL('LICENSE.txt',target));
