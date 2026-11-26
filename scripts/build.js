import {createHash} from 'node:crypto';
import {cp,mkdir,readdir,readFile,rm,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const base=new URL('../',import.meta.url);
const target=new URL('../dist/',import.meta.url);
await rm(target,{recursive:true,force:true});
await mkdir(target,{recursive:true});
await cp(new URL('site/',base),target,{recursive:true,filter:path=>!path.endsWith('sw-template.js')&&!path.endsWith('icons.svg')});
const index=new URL('index.html',target);
const html=await readFile(index,'utf8');
const sprite=await readFile(new URL('site/assets/icons.svg',base),'utf8');
await writeFile(index,html.replace('<!-- @ICONS -->',sprite.replace('<svg ','<svg hidden aria-hidden="true" ')
  .replaceAll('<symbol id="','<symbol id="mha-icon-')));
const manifest=JSON.parse(await readFile(new URL('package.json',base),'utf8'));
const repository=/^[a-z0-9-]+\/mha-start$/i.test(process.env.GITHUB_REPOSITORY??'')?'https://github.com/'+process.env.GITHUB_REPOSITORY:'';
await writeFile(new URL('release.json',target),JSON.stringify({version:manifest.version,repo:repository})+'\n');
await writeFile(new URL('.nojekyll',target),'');
const files=(await readdir(target,{recursive:true,withFileTypes:true})).filter(item=>item.isFile()&&!item.name.startsWith('.')&&!item.name.endsWith('.txt'))
  .map(item=>resolve(item.parentPath,item.name).slice(decodeURIComponent(target.pathname).length)).sort();
const hash=createHash('sha256');
for(const path of files) hash.update(path).update(await readFile(new URL(path,target)));
const template=await readFile(new URL('site/sw-template.js',base),'utf8');
const digest=hash.update(template).digest('hex').slice(0,16);
const sw=template.replace("/* @CACHE */ ''","'mha-start:' + new URL(self.registration.scope).pathname + ':"+digest+"'")
  .replace('/* @FILES */ []',JSON.stringify(files.filter(path=>!['mise-a-jour.html','mise-a-jour.js'].includes(path))));
await writeFile(new URL('sw.js',target),sw);
console.log('Version '+manifest.version+' · '+files.length+' ressources · '+digest);
