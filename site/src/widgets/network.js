import {getCache,putCache} from '../core/storage.js';

const pending=new Map();
const recent=new Map();
export async function getJSON(url) {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),8500);
  try {
    const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,headers:{Accept:'application/json'}});
    if(!response.ok) {
      if(response.status===403||response.status===429) throw new Error('Limite de requêtes atteinte. Réessayez plus tard.');
      if(response.status===404) throw new Error('Ressource publique introuvable.');
      throw new Error('Service temporairement indisponible ('+response.status+').');
    }
    return await response.json();
  } finally { clearTimeout(timer); }
}
export async function cachedFetch({key,ttl,force,fetcher,render}) {
  const stored=recent.get(key)??await getCache(key);
  if(stored) render(stored.value,{at:stored.at,stale:!navigator.onLine||Date.now()-stored.at>ttl});
  if(document.hidden) return;
  if(!navigator.onLine) {
    if(!stored) render(undefined,{error:'Connexion indisponible.'});
    return;
  }
  if(!force&&stored&&Date.now()-stored.at<ttl)return;
  if(!stored) render(undefined,{loading:true});
  try {
    if(!pending.has(key)) {
      const job=fetcher().then(value=>{
        const next={at:Date.now(),value};
        recent.set(key,next);
        if(recent.size>120)recent.delete(recent.keys().next().value);
        putCache(key,next).catch(()=>{});
        return next;
      }).finally(()=>pending.delete(key));
      pending.set(key,job);
    }
    const fresh=await pending.get(key);
    render(fresh.value,{at:fresh.at});
  } catch(error) {
    render(stored?.value,{at:stored?.at,stale:Boolean(stored),error:error.name==='AbortError'?'Le service ne répond pas.':error.message});
  }
}
export const timeLabel=at=>new Intl.DateTimeFormat('fr-CA',{hour:'2-digit',minute:'2-digit'}).format(at);
