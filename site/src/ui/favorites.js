import {STARTER_ICONS,moveItem,safeUrl,uid} from '../core/model.js';
import {download,exportBookmarks,readBookmarks} from '../core/backup.js';
import {optimizeImage} from '../core/images.js';
import {getState,readImage,update} from '../core/storage.js';
import {action,button,confirmation,empty,field,guard,icon,iconButton,input,node,notice,onSubmit,select,showModal,small} from './dom.js';

const change={part:'favorites'};
const imageUrls=new Map();
export function pruneFavoriteImages(favorites) {
  const active=new Set(favorites.map(f=>f.image));
  for(const [id,promise] of imageUrls) if(!active.has(id)) {
    imageUrls.delete(id);
    promise.then(url=>{if(url) URL.revokeObjectURL(url);},()=>{});
  }
}
function favoriteGlyph(favorite) {
  const fallback=favorite.icon?icon(favorite.icon):favorite.name.trim().slice(0,1).toLocaleUpperCase('fr-CA');
  const tile=node('span',{class:'favorite-icon','aria-hidden':'true'},fallback);
  if(favorite.image) {
    if(!imageUrls.has(favorite.image)) imageUrls.set(favorite.image,readImage(favorite.image).then(blob=>blob&&URL.createObjectURL(blob)));
    imageUrls.get(favorite.image).then(url=>{
      if(!url) return;
      const image=node('img',{alt:'',src:url,decoding:'async',events:{error:()=>tile.replaceChildren(fallback)}});
      tile.replaceChildren(image);
    }).catch(()=>{});
  }
  return tile;
}
const iconNames={github:'Git', 'book-open':'Livre','file-text':'Document',layers:'Couches',compass:'Boussole',film:'Vidéo','cloud-sun':'Météo',map:'Carte'};
export function editFavorite(favorite,group='') {
  showModal(favorite?'Modifier le favori':'Ajouter un favori',(body,close)=>{
    const name=input('text',{value:favorite?.name??'',required:true,maxLength:130,placeholder:'Nom du site',autofocus:true});
    const address=input('url',{value:favorite?.url??'',required:true,maxLength:4096,placeholder:'https://exemple.com'});
    const folder=select([['','Sans groupe'],...getState().groups.map(g=>[g.id,g.name])],favorite?.group??group);
    const initial=select([['','Initiale du nom'],...STARTER_ICONS.map(key=>[key,iconNames[key]])],favorite?.icon??'');
    const tab=input('checkbox',{checked:favorite?.newTab});
    const file=input('file',{accept:'image/png,image/jpeg,image/webp,image/gif,image/avif,.ico'});
    const remove=input('checkbox',{checked:false});
    const error=small('','small error');
    error.setAttribute('role','status');
    let custom,busy=false;
    const fetchIcon=button('Essayer le favicon du site',guard(async()=>{
      const url=safeUrl(address.value);
      if(!url||!url.startsWith('https:')) { error.textContent='Saisissez une adresse HTTPS valide.';return; }
      const site=new URL(url);
      if(site.port||!site.hostname.includes('.')||/^(\d|\[)|\.(local|localhost|internal)$/i.test(site.hostname)) {
        error.textContent='Choisissez un site Web public.';return;
      }
      error.textContent='Recherche du favicon…'; fetchIcon.disabled=true; busy=true;
      try {
        custom=await publicFavicon(site.origin);
        remove.checked=false; error.textContent='Favicon prêt à être enregistré.';
      } catch { custom=undefined; error.textContent='Favicon inaccessible. L’icône sélectionnée servira de remplacement.'; }
      finally { fetchIcon.disabled=false;busy=false; }
    }),{symbol:'link'});
    const submit=node('button',{type:'submit',class:'button primary'},'Enregistrer');
    const form=onSubmit(node('form',{class:'form-stack'},field('Nom',name),field('Adresse',address),field('Groupe',folder),
      field('Icône de remplacement',initial),field('Icône personnalisée',file),
      favorite?.image&&field('Enlever l’image actuelle',remove),
      fetchIcon,small('Cette recherche contacte uniquement le site saisi. Les sites favoris ne sont pas contactés au démarrage.'),error,
      field('Ouvrir dans un nouvel onglet',tab),node('div',{class:'form-actions'},
        favorite&&button('Supprimer',()=>{
          confirmation('Supprimer le favori ?','Ce raccourci sera retiré de MHA Start.',async()=>{
            await update(d=>{d.favorites=d.favorites.filter(f=>f.id!==favorite.id);},{change});
          },'Supprimer');
        },{kind:'danger'}),
        button('Annuler',close),submit)),async()=>{
      const url=safeUrl(address.value);
      if(!url||!name.value.trim()) { error.textContent='Indiquez un nom et une URL http ou https valide.';return; }
      if(busy) return;
      submit.disabled=true;
      try {
        const image=file.files[0]?await optimizeImage(file.files[0],144):custom;
        const entry={id:favorite?.id??uid(),name:name.value.trim(),url,group:folder.value,icon:initial.value,
          newTab:tab.checked,image:image?.id??(remove.checked?'':favorite?.image??'')};
        await update(d=>{
          const index=d.favorites.findIndex(f=>f.id===entry.id);
          if(index>=0) d.favorites[index]=entry;
          else if(!favorite) d.favorites.push(entry);
        },{change,images:image?[[image.id,image.blob]]:[]});
        close();
      } finally { submit.disabled=false; }
    });
    body.append(form);
  });
}
async function publicFavicon(origin) {
  const image=new Image();
  image.crossOrigin='anonymous';
  image.referrerPolicy='no-referrer';
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{image.removeAttribute('src');reject(new Error('Délai dépassé'));},4500);
    image.onload=()=>{clearTimeout(timer);resolve();};
    image.onerror=()=>{clearTimeout(timer);reject(new Error('Favicon inaccessible'));};
    image.src=origin+'/favicon.ico';
  });
  const canvas=document.createElement('canvas');
  canvas.width=144;canvas.height=144;
  const ratio=Math.min(1,136/Math.max(image.naturalWidth,image.naturalHeight));
  const w=image.naturalWidth*ratio,h=image.naturalHeight*ratio;
  canvas.getContext('2d').drawImage(image,(144-w)/2,(144-h)/2,w,h);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  return optimizeImage(blob,144);
}
function manageGroups() {
  showModal('Groupes de favoris',(body,close)=>{
    const show=()=>{
      const add=input('text',{required:true,placeholder:'Nom du groupe',maxLength:90,autofocus:true,'aria-label':'Nom du groupe'});
      const groups=getState().groups;
      body.replaceChildren(onSubmit(node('form',{class:'inline-form'},add,node('button',{type:'submit',class:'button primary'},'Créer')),async()=>{
        const name=add.value.trim();
        if(!name) return;
        await update(d=>{d.groups.push({id:uid(),name});},{change});show();
      }),...groups.map(group=>{
        const name=input('text',{value:group.name,maxLength:90,'aria-label':'Renommer '+group.name,events:{change:guard(async event=>{
          const value=event.target.value.trim();
          if(!value) {event.target.value=group.name;return;}
          await update(d=>{const g=d.groups.find(item=>item.id===group.id);if(g)g.name=value;},{change});
        })}});
        return node('div',{class:'manage-row'},name,iconButton('trash-2','Supprimer '+group.name,()=>{
          confirmation('Retirer le groupe ?','Ses favoris seront déplacés dans Sans groupe.',async()=>{
            await update(d=>{
              d.groups=d.groups.filter(item=>item.id!==group.id);
              for(const f of d.favorites) if(f.group===group.id) f.group='';
            },{change});
          },'Retirer le groupe');
        }));
      }),node('div',{class:'form-actions'},button('Terminé',close,{kind:'primary'})));
    };
    show();
  });
}
function favoriteTile(f,editing,controls) {
  const content=[favoriteGlyph(f),node('span',{class:'favorite-name'},f.name)];
  return node('div',{class:'favorite'+(editing?' editable':''),'data-favorite':f.id},editing?
    node('button',{type:'button',class:'favorite-drag drag-handle','aria-label':'Déplacer '+f.name,title:'Glisser ou utiliser les flèches',events:{
      pointerdown:event=>controls.sort(event,'favorite',f.id),
      keydown:event=>controls.sortKeys(event,'favorite',f.id),
      click:()=>editFavorite(f),
    }},content):
    node('a',{href:f.url,target:f.newTab?'_blank':'_self',rel:'noopener noreferrer',title:f.name},content),
    editing&&iconButton('pencil','Modifier '+f.name,()=>editFavorite(f),{class:'icon-button favorite-edit'}));
}
export function renderFavorites(state,editing,controls) {
  pruneFavoriteImages(state.favorites);
  const groups=[{id:'',name:'Sans groupe'},...state.groups];
  const cards=groups.map(group=>{
    const favorites=state.favorites.filter(f=>f.group===group.id);
    if(!favorites.length&&!editing) return null;
    return node('div',{class:'favorite-group','data-group':group.id},
      (state.groups.length>0||editing)&&node('h3',{},group.name),
      node('div',{class:'favorite-grid'},...favorites.map(f=>favoriteTile(f,editing,controls))),
      !favorites.length&&small('Glissez un favori ici.'));
  }).filter(Boolean);
  return [
    [action('Ajouter','plus',()=>editFavorite()),editing&&action('Groupes','layers',manageGroups)].filter(Boolean),
    node('div',{class:'glass favorites'},cards.length?cards:empty('book-open','Aucun favori','Ajoutez un raccourci vers un site.')
    ),
  ];
}
export function favoritesData(body) {
  const file=input('file',{accept:'.html,.htm,text/html',events:{change:guard(async event=>{
    const [selected]=event.target.files;
    if(!selected)return;
    let imported;
    try {imported=await readBookmarks(selected);} finally {event.target.value='';}
    if(!imported.favorites.length) {notice('Aucun lien HTTP ou HTTPS trouvé.');return;}
    showModal('Importer les signets',(content,close)=>{
      content.append(node('p',{},imported.favorites.length+' favoris et '+imported.groups.length+' groupes seront ajoutés.'),
        node('div',{class:'form-actions'},button('Annuler',close),button('Importer',guard(async()=>{
          await update(d=>{
            const groups=new Map(d.groups.map(item=>[item.name,item.id]));
            const lookup=new Map();
            for(const g of imported.groups) {
              if(!groups.has(g.name)) {d.groups.push(g);groups.set(g.name,g.id);}
              lookup.set(g.id,groups.get(g.name));
            }
            const keys=new Set(d.favorites.map(f=>f.url+'|'+f.group));
            for(const entry of imported.favorites) {
              const group=lookup.get(entry.group)??'';
              const key=entry.url+'|'+group;
              if(!keys.has(key)) {d.favorites.push({...entry,group});keys.add(key);}
            }
          },{change,checkpoint:true});close();notice('Signets importés.');
        }),{kind:'primary'})));
    });
  })}});
  body.append(field('Importer des signets HTML',file),button('Exporter les favoris',exportBookmarks,{symbol:'download'}));
}
