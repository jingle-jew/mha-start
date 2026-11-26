import {ownerName,repoName,WIDGETS,string} from '../core/model.js';
import {button,empty,external,field,guard,icon,iconButton,input,node,select,small} from '../ui/dom.js';
import {cachedFetch,getJSON,timeLabel} from './network.js';

const endpoint='https://api.github.com';
const publicRepo=repo=>typeof repo?.private==='boolean'&&repo.private===false&&repoName(repo.full_name);
const slug=repo=>repo.split('/').map(encodeURIComponent).join('/');
function cleanIssue(item,repo) {
  if(!Number.isSafeInteger(item?.number)||item.number<1||typeof item.title!=='string') return null;
  const pull=Boolean(item.pull_request);
  const updated=Date.parse(item.updated_at);
  return {
    title:string(item.title,300),pull,repo,number:item.number,updated:Number.isFinite(updated)?updated:0,
    labels:(Array.isArray(item.labels)?item.labels:[]).slice(0,12).map(l=>string(l?.name,60)).filter(Boolean),
    url:'https://github.com/'+slug(repo)+'/'+(pull?'pull':'issues')+'/'+item.number,
  };
}
async function publicActivity(repos) {
  // Bound request volume and expose partial failures while keeping public rate limits in mind.
  const results=await Promise.allSettled(repos.map(async repo=>{
    const data=await getJSON(endpoint+'/repos/'+slug(repo)+'/issues?state=open&sort=updated&direction=desc&per_page=30');
    if(!Array.isArray(data)) throw new Error('Réponse GitHub illisible.');
    return data.slice(0,30).map(item=>cleanIssue(item,repo)).filter(Boolean);
  }));
  const failed=results.flatMap((result,index)=>result.status==='rejected'?[repos[index]]:[]);
  if(failed.length===repos.length) throw results[0].reason;
  return {items:results.flatMap(result=>result.status==='fulfilled'?result.value:[]).sort((a,b)=>b.updated-a.updated),failed};
}
function draw(container,widget,data,status,retry) {
  if(status.loading) {container.replaceChildren(node('div',{class:'skeleton'},node('span'),node('span'),node('span')),small('Chargement de GitHub…'));return;}
  if(!data) {container.replaceChildren(empty('circle-alert','GitHub indisponible',status.error,button('Réessayer',retry)));return;}
  const {type,label}=widget.config;
  const target=label.trim().toLowerCase();
  const visible=data.items.filter(item=>(type==='all'||(type==='pulls')===item.pull)&&(!target||item.labels.some(l=>l.toLowerCase()===target))).slice(0,30);
  const list=node('ul',{class:'github-list'},visible.map(item=>{
    const link=external(item.title,item.url);
    const date=item.updated?new Intl.DateTimeFormat('fr-CA',{month:'short',day:'numeric'}).format(item.updated):'';
    return node('li',{},icon(item.pull?'git-pull-request':'circle-dot'),node('div',{},link,
      small(item.repo+' #'+item.number+(date?' · '+date:'')),item.labels.length&&node('div',{class:'labels'},item.labels.map(l=>node('span',{},l)))));
  }));
  const statusText=[status.stale?'Données en cache':'',status.at?'Actualisé à '+timeLabel(status.at):'',status.error,
    data.failed.length?'Dépôts indisponibles : '+data.failed.join(', '):''].filter(Boolean).join(' · ');
  container.replaceChildren(visible.length?list:empty('git-pull-request','Aucun résultat','Vérifiez les filtres ou ajoutez un autre dépôt.'),
    small(statusText,'status-line'));
}
export function githubWidget(container,widget,context) {
  const c=widget.config;
  if(!c.connected||!c.repos.length) {
    container.append(empty('git-pull-request','Activité GitHub','Suivez les issues et les pull requests de dépôts publics.',
      button('Sélectionner des dépôts',()=>context.configure(widget),{symbol:'link'})));
    return {};
  }
  const repos=[...c.repos].sort();
  const refresh=(force=false)=>cachedFetch({key:'github:'+repos.join(','),ttl:WIDGETS.github.refresh,force,
    fetcher:()=>publicActivity(repos),render:(data,status)=>{if(container.isConnected)draw(container,widget,data,status,()=>refresh(true));}});
  queueMicrotask(()=>refresh());
  return {actions:[iconButton('rotate-ccw','Actualiser GitHub',()=>refresh(true))],refresh};
}
export function githubConfig(body,c) {
  const owner=input('text',{value:c.owner,placeholder:'Utilisateur ou organisation',maxLength:39,'aria-label':'Utilisateur ou organisation GitHub'});
  const manual=input('text',{placeholder:'propriétaire/dépôt',maxLength:140,'aria-label':'Ajouter un dépôt'});
  const items=node('div',{class:'form-stack'});
  const results=node('div',{class:'repo-results'});
  const message=small('');
  message.setAttribute('role','status');
  const selected=new Set(c.repos);
  const connect=input('checkbox',{checked:c.connected});
  const paint=()=>items.replaceChildren(...[...selected].map(repo=>node('div',{class:'manage-row'},node('span',{},repo),
    iconButton('x','Retirer '+repo,()=>{selected.delete(repo);paint();}))));
  const add=(name)=>{
    const repo=repoName(name.trim());
    if(!repo){message.textContent='Utilisez le format propriétaire/dépôt.';return;}
    if(selected.size>=5&&!selected.has(repo)) {message.textContent='Cinq dépôts maximum par widget.';return;}
    selected.add(repo);connect.checked=true;message.textContent='';manual.value='';paint();
  };
  let generation=0;
  const search=guard(async()=>{
    const name=ownerName(owner.value.trim());
    if(!name){message.textContent='Indiquez un nom GitHub valide.';return;}
    const tag=++generation;
    results.replaceChildren();message.textContent='Recherche…';
    try {
      const suffix=encodeURIComponent(name)+'/repos?type=public&sort=updated&per_page=30';
      let value;
      try { value=await getJSON(endpoint+'/users/'+suffix); }
      catch(error) { if(!error.message.includes('introuvable'))throw error;value=await getJSON(endpoint+'/orgs/'+suffix); }
      if(tag!==generation)return;
      if(!Array.isArray(value)) throw new Error('Réponse GitHub illisible.');
      const repos=value.filter(publicRepo);
      message.textContent=repos.length?'Sélectionnez des dépôts publics.':'Aucun dépôt public trouvé.';
      results.replaceChildren(...repos.map(repo=>button(repo.full_name,()=>add(repo.full_name),{symbol:'plus'})));
    } catch(error) {if(tag===generation)message.textContent=error.message;}
  });
  for(const [control,action] of [[owner,search],[manual,()=>add(manual.value)]]) {
    control.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();action();}});
  }
  paint();
  const filter=select([['all','Issues et pull requests'],['issues','Issues'],['pulls','Pull requests']],c.type);
  const label=input('text',{value:c.label,placeholder:'Tous les labels',maxLength:60});
  body.append(field('Connexion publique à GitHub',connect),small('Les requêtes publiques nomment les dépôts suivis. Aucun compte GitHub ni token requis.'),
    node('div',{class:'inline-form'},owner,iconButton('search','Lister les dépôts publics',search)),results,
    node('div',{class:'inline-form'},manual,iconButton('plus','Ajouter ce dépôt',()=>add(manual.value))),items,message,
    field('Afficher',filter),field('Filtrer par label exact',label));
  return ()=>({connected:connect.checked,owner:ownerName(owner.value.trim()),repos:[...selected],type:filter.value,label:label.value.trim()});
}
