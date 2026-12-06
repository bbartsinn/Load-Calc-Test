import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root=path.dirname(fileURLToPath(import.meta.url));
const destination=path.join(root,'dist');
await rm(destination,{recursive:true,force:true});
await mkdir(destination,{recursive:true});
for (const file of ['index.html','viewer3d.css','viewer3d.js','engine-model.js','cooling-systems.js','vendor','photos.html','styles.css','app.js','data.js','favicon.svg','assets']) {
  await cp(path.join(root,file),path.join(destination,file),{recursive:true});
}
console.log('Static site built in dist/');
