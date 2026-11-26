import {cleanAppearance,cleanState,defaults} from './model.js';

const NAME = 'mha-start';
export const PREF_KEY = NAME+':appearance';
const SYNC_KEY = NAME+':change';
const DB_VERSION = 1;
let database, opening, channel, storageError;
let state = defaults();
const listeners = new Set();
const request = req => new Promise((resolve,reject)=>{
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
});
const completed = tx => new Promise((resolve,reject)=>{
  tx.oncomplete=resolve;
  tx.onabort=()=>reject(tx.error||new Error('Transaction annulée.'));
});
function open() {
  return new Promise((resolve,reject)=>{
    const req = indexedDB.open(NAME,DB_VERSION);
    req.onupgradeneeded = ({oldVersion})=>{
      if (oldVersion<1) for (const name of ['data','images','cache']) req.result.createObjectStore(name);
    };
    req.onblocked=()=>reject(new Error('Fermez les anciens onglets de MHA Start pour mettre à jour le stockage.'));
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
async function connection() {
  if(database)return database;
  if(!opening) {
    opening=open().then(db=>{
      database=db;
      db.onclose=()=>{if(database===db)database=null;};
      db.onversionchange=()=>{
        db.close();
        if(database===db)database=null;
      };
      return db;
    }).finally(()=>{opening=null;});
  }
  return opening;
}
async function transaction(stores,mode) {
  const db=await connection();
  try {return db.transaction(stores,mode);}
  catch(error) {
    if(error.name!=='InvalidStateError')throw error;
    // Safari can invalidate a live connection when the tab resumes.
    if(database===db)database=null;
    db.close();
    return (await connection()).transaction(stores,mode);
  }
}
export const getState=()=>state;
export const getStorageError=()=>storageError;
export function subscribe(listener) { listeners.add(listener); return ()=>listeners.delete(listener); }
function publish(next,change={}) {
  if (next.revision<state.revision) return;
  state=next;
  try { localStorage.setItem(PREF_KEY,JSON.stringify(next.appearance)); } catch { /* IndexedDB remains canonical. */ }
  for (const listener of listeners) listener(state,change);
}
async function readState() {
  const tx=await transaction('data','readonly');
  return request(tx.objectStore('data').get('state'));
}
async function receive(change) {
  if(storageError)return;
  try {
    const raw=await readState();
    if(raw&&raw.revision>state.revision) {
      const cause=raw.revision===change?.revision?change:{part:'all'};
      publish(cleanState(raw),{...cause,remote:true});
    }
  } catch { /* Retry on the next sync signal or write. */ }
}
export async function initialize() {
  try {
    const saved=await readState();
    if (saved) publish(cleanState(saved));
    if ('BroadcastChannel' in globalThis) {
      channel=new BroadcastChannel(NAME);
      channel.onmessage=event=>receive(event.data);
    }
    addEventListener('storage',event=>{
      if(event.key!==SYNC_KEY||!event.newValue)return;
      try {receive(JSON.parse(event.newValue));} catch {receive({});}
    });
    document.addEventListener('visibilitychange',()=>{if(!document.hidden) receive({});});
  } catch (error) {
    storageError=error;
    try {
      const local=localStorage.getItem(PREF_KEY);
      if(local)state.appearance=cleanAppearance(JSON.parse(local));
    } catch { /* Preserve the initial defaults. */ }
  }
  return state;
}
export async function update(mutator,options={}) {
  const {change={},images=[],checkpoint=false,restore=false,clearCache=false}=options;
  if(storageError)throw storageError;
  const encoded=await Promise.all(images.map(async ([id,blob])=>[id,{type:blob.type,bytes:await blob.arrayBuffer()}]));
  const pruneImages=Boolean(images.length||checkpoint||restore||change.part==='favorites'||change.removedImage);
  const stores=['data'];
  if (pruneImages) stores.push('images');
  if (clearCache) stores.push('cache');
  const tx=await transaction(stores,'readwrite');
  const done=completed(tx);
  const store=tx.objectStore('data');
  let next;
  try {
    const raw=await request(store.get('state'));
    const current=raw ? cleanState(raw) : defaults();
    let draft=structuredClone(current);
    if (restore) {
      const saved=await request(store.get('checkpoint'));
      if (!saved) throw new Error('Aucune restauration disponible.');
      draft=cleanState(saved);
    }
    const result=mutator?.(draft);
    next=cleanState({...result??draft,revision:current.revision+1});
    if (checkpoint||restore) store.put(current,'checkpoint');
    store.put(next,'state');
    if (pruneImages) {
      const imageStore=tx.objectStore('images');
      for (const [id,record] of encoded) imageStore.put(record,id);
      const saved=checkpoint||restore?current:await request(store.get('checkpoint'));
      const used=new Set([next,saved].filter(Boolean).flatMap(record=>[
        record.appearance.wallpaper,...record.favorites.map(f=>f.image),
      ]));
      for(const id of await request(imageStore.getAllKeys())) if(!used.has(id))imageStore.delete(id);
    }
    if (clearCache) tx.objectStore('cache').clear();
  } catch (error) {
    try { tx.abort(); } catch { /* Already inactive. */ }
    await done.catch(()=>{});
    throw error;
  }
  await done;
  publish(next,change);
  const event={...change,revision:next.revision};
  channel?.postMessage(event);
  try { localStorage.setItem(SYNC_KEY,JSON.stringify(event)); } catch { /* BroadcastChannel covers supported browsers. */ }
  return next;
}
export async function readImage(id) {
  if(storageError||!id)return undefined;
  const tx=await transaction('images','readonly');
  const record=await request(tx.objectStore('images').get(id));
  return record instanceof Blob?record:record?.bytes?new Blob([record.bytes],{type:record.type}):undefined;
}
export async function getCache(key) {
  if(storageError)return undefined;
  try {
    const tx=await transaction('cache','readonly');
    return await request(tx.objectStore('cache').get(key));
  } catch {return undefined;}
}
export async function putCache(key,value) {
  if(storageError)return;
  const tx=await transaction('cache','readwrite');
  const done=completed(tx);
  const store=tx.objectStore('cache');
  store.put(value,key);
  const records=await request(store.getAllKeys());
  if(records.length>120) {
    const entries=await Promise.all(records.map(async id=>[id,(await request(store.get(id)))?.at??0]));
    entries.sort((a,b)=>a[1]-b[1]);
    for(const [id] of entries.slice(0,records.length-100)) store.delete(id);
  }
  await done;
}
export async function storageInfo() {
  try { return { estimate:await navigator.storage?.estimate?.(), persistent:await navigator.storage?.persisted?.() }; }
  catch { return {}; }
}
