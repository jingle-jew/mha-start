import {execFileSync} from 'node:child_process';
import {readFile,readdir,stat} from 'node:fs/promises';
for(const directory of ['site','scripts','tests']) {
  const files=await readdir(directory,{recursive:true});
  for(const path of files.filter(p=>p.endsWith('.js'))) execFileSync(process.execPath,['--check',directory+'/'+path],{stdio:'inherit'});
}
await import('./build.js');
const abs=new URL('../dist/',import.meta.url);
const html=await readFile(new URL('index.html',abs),'utf8');
for(const match of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) await stat(new URL(match[1],abs));
if(/(?:src|href)="\//.test(html)) throw new Error('Une ressource suppose l’hébergement à la racine.');
if(!html.includes('Content-Security-Policy'))throw new Error('Politique CSP absente.');
const sw=await readFile(new URL('sw.js',abs),'utf8');
const match=/const FILES = (\[[^\n]+\]);/.exec(sw);
for(const file of JSON.parse(match[1])) await stat(new URL(file,abs));
const sizes=await Promise.all((await readdir(abs,{recursive:true,withFileTypes:true})).filter(item=>item.isFile()).map(item=>stat(item.parentPath+'/'+item.name)));
const bytes=sizes.reduce((n,item)=>n+item.size,0);
if(bytes>275_000)throw new Error('L’application statique dépasse le budget de 275 ko.');
console.log('Fichiers statiques vérifiés · '+Math.round(bytes/1024)+' Kio non compressés');
