import {APPEARANCE,cleanState,defaults,safeUrl,uid,validId,VERSION} from './model.js';
import {optimizeImage} from './images.js';
import {getState,readImage,update} from './storage.js';

const FORMAT='mha-start';
const LIMIT=28*1024*1024;
const dataUrl=blob=>new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result); reader.onerror=()=>reject(reader.error);
  reader.readAsDataURL(blob);
});
export function download(text,name,type) {
  const url=URL.createObjectURL(new Blob([text],{type}));
  const anchor=document.createElement('a');
  anchor.href=url; anchor.download=name;
  document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30_000);
}
const imageIds=data=>new Set([data.appearance?.wallpaper,...(data.favorites??[]).map(item=>item.image)].filter(Boolean));
export async function exportBackup(kind) {
  const state=getState();
  const data=kind==='preferences'?{appearance:state.appearance}:state;
  const images={};
  for (const id of imageIds(data)) {
    const image=await readImage(id);
    if (image) images[id]=await dataUrl(image);
  }
  const payload=JSON.stringify({format:FORMAT,version:VERSION,kind,data,images});
  if (new Blob([payload]).size>LIMIT) throw new Error('Sauvegarde supérieure à 28 Mo. Réduisez la taille des images de favoris.');
  download(payload,'mha-start-'+kind+'.mha-start.json','application/json');
}
export async function readBackup(file) {
  if (file.size>LIMIT) throw new Error('Le fichier dépasse 28 Mo.');
  const raw=JSON.parse(await file.text());
  if(raw?.format!==FORMAT||raw.version!==VERSION||!['full','preferences'].includes(raw.kind)||!raw.data||typeof raw.images!=='object') {
    throw new Error('Ce fichier ne correspond pas au format MHA Start v1.');
  }
  const isFull=raw.kind==='full';
  if (isFull && ['favorites','groups','widgets','sections','notes','lists','tasks'].some(k=>!Array.isArray(raw.data[k]))) {
    throw new Error('Sauvegarde intégrale incomplète.');
  }
  if(!raw.data.appearance || typeof raw.data.appearance!=='object') throw new Error('Préférences visuelles absentes.');
  const data=cleanState(isFull?raw.data:{...defaults(),appearance:raw.data.appearance});
  const images=[];
  const remap=new Map();
  for(const id of imageIds(isFull?data:{appearance:data.appearance})) {
    const value=Object.hasOwn(raw.images??{},id)?raw.images[id]:undefined;
    const match=typeof value==='string' && /^data:(image\/(?:png|jpeg|webp|avif));base64,([A-Za-z0-9+/=]+)$/.exec(value);
    if(!validId(id)||!match||match[2].length>9*1024*1024) throw new Error('Image de sauvegarde absente ou invalide.');
    const bytes=Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0));
    const optimized=await optimizeImage(new Blob([bytes],{type:match[1]}),data.appearance.wallpaper===id?1920:144);
    remap.set(id,optimized.id);
    images.push([optimized.id,optimized.blob]);
    if (data.appearance.wallpaper===id) data.appearance.dominant=optimized.dominant;
  }
  data.appearance.wallpaper=remap.get(data.appearance.wallpaper)??'';
  if (!data.appearance.wallpaper) data.appearance.dominant='';
  for(const favorite of data.favorites) favorite.image=remap.get(favorite.image)??'';
  return {kind:raw.kind,data,images};
}
const mergeItems=(current,incoming)=>{
  const result=new Map(current.map(item=>[item.id,item]));
  for(const item of incoming) result.set(item.id,item);
  return [...result.values()];
};
export function applyBackup(backup,replace) {
  return update(draft=>{
    if(backup.kind==='preferences') { draft.appearance=backup.data.appearance; return; }
    if(replace) return backup.data;
    for(const key of ['favorites','groups','widgets','notes','lists','tasks']) draft[key]=mergeItems(draft[key],backup.data[key]);
    const different=Object.keys(APPEARANCE).filter(k=>backup.data.appearance[k]!==APPEARANCE[k]);
    for (const key of different) draft.appearance[key]=backup.data.appearance[key];
  },{images:backup.images,checkpoint:true,change:{part:'all'}});
}
const escapeHtml=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function exportBookmarks() {
  const {favorites,groups}=getState();
  const links=group=>favorites.filter(item=>item.group===group).map(item=>
    '<DT><A HREF="'+escapeHtml(item.url)+'">'+escapeHtml(item.name)+'</A>').join('\n');
  const folders=groups.map(g=>'<DT><H3>'+escapeHtml(g.name)+'</H3>\n<DL><p>\n'+links(g.id)+'\n</DL><p>').join('\n');
  download('<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<meta charset="utf-8">\n<TITLE>MHA Start</TITLE>\n<H1>Signets</H1>\n<DL><p>\n'+links('')+'\n'+folders+'\n</DL><p>','mha-start-favoris.html','text/html');
}
export async function readBookmarks(file) {
  if (file.size>5*1024*1024) throw new Error('Le fichier de signets dépasse 5 Mo.');
  // A template parses markup without loading resources or running scripts.
  const template=document.createElement('template');
  template.innerHTML=await file.text();
  const favorites=[], groupNames=new Map();
  for(const link of [...template.content.querySelectorAll('a[href]')].slice(0,1000)) {
    const url=safeUrl(link.getAttribute('href'));
    if(!url) continue;
    const name=link.textContent.trim().slice(0,130)||new URL(url).hostname;
    const list=link.closest('dl');
    const heading=list?.previousElementSibling;
    const folder=(heading?.matches('h3')?heading:heading?.querySelector(':scope > h3'))??list?.parentElement?.querySelector(':scope > h3');
    const groupLabel=folder?.textContent.trim().slice(0,90)??'';
    if(groupLabel&&!groupNames.has(groupLabel)&&groupNames.size<100) groupNames.set(groupLabel,uid());
    favorites.push({id:uid(),name,url,newTab:false,icon:'',image:'',group:groupNames.get(groupLabel)??''});
  }
  return {favorites,groups:[...groupNames].map(([name,id])=>({id,name}))};
}
