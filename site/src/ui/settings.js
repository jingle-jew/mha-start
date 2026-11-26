import {applyBackup,exportBackup,readBackup} from '../core/backup.js';
import {APPEARANCE,defaults,newWidget} from '../core/model.js';
import {getState,storageInfo,update} from '../core/storage.js';
import {registry} from '../widgets/registry.js';
import {appearancePanel} from './appearance.js';
import {bindOutside,button,confirmation,external,field,guard,icon,iconButton,input,node,notice,onSubmit,select,showModal,small} from './dom.js';
import {favoritesData} from './favorites.js';

const settings=document.querySelector('#settings');
const toggle=document.querySelector('#settings-toggle');
const PAGES=[['appearance','Apparence'],['layout','Disposition'],['integrations','Intégrations'],['data','Données'],['about','À propos']];
const SECTION_NAMES={favorites:'Favoris',widgets:'Widgets'};
let active='appearance';
let context;
const repoInfo=async()=>{
  try { const data=await (await fetch(new URL('../../release.json',import.meta.url))).json();return data; }
  catch {return {version:'1.0.0',repo:''};}
};
export function initSettings(api) {
  context=api;
  toggle.replaceChildren(icon('settings'));
  toggle.addEventListener('click',()=>openSettings());
  bindOutside(settings);
}
export function openSettings(page=active) {
  active=page;
  render();
  if(!settings.open) {toggle.focus({preventScroll:true});settings.showModal();}
}
const closeSettings=()=>settings.close();
async function addWidget(type) {
  await update(d=>{
    if(d.widgets.length>=40) throw new Error('La page peut accueillir jusqu’à 40 widgets.');
    d.widgets.push(newWidget(type));
    d.sections.find(s=>s.id==='widgets').visible=true;
  },{change:{part:'layout'}});
  notice(registry[type].name+' ajouté.');
}
export function configureWidget(widget) {
  const definition=registry[widget.type];
  showModal('Configurer · '+definition.name,(body,close)=>{
    const name=input('text',{value:widget.title,maxLength:90,placeholder:definition.name});
    const fields=node('div',{class:'form-stack'});
    const read=definition.configure?.(fields,widget.config)??(()=>widget.config);
    const form=onSubmit(node('form',{class:'form-stack'},field('Nom du widget',name),fields,
      node('div',{class:'form-actions'},button('Annuler',close),node('button',{type:'submit',class:'button primary'},'Enregistrer'))),async()=>{
      const config=read();
      await update(d=>{
        const target=d.widgets.find(w=>w.id===widget.id);
        if(target){target.title=name.value.trim();target.config=config;}
      },{change:{part:'widget',id:widget.id,repaint:true}});
      close();
      if(settings.open&&active!=='appearance') render();
    });
    body.append(form);
  });
}
function deleteWidget(widget) {
  const label=widget.title||registry[widget.type].name;
  confirmation('Retirer '+label+' ?',widget.type==='notes'?
    'Les notes liées à ce widget seront aussi retirées. Cette action peut être annulée.':'Le widget sera retiré de la disposition.',
    async()=>{
      let previous;
      await update(d=>{
        const index=d.widgets.findIndex(w=>w.id===widget.id);
        if(index<0)return;
        const [saved]=d.widgets.splice(index,1);
        const notes=d.notes.filter(note=>note.widget===widget.id);
        d.notes=d.notes.filter(note=>note.widget!==widget.id);
        previous={index,saved,notes};
      },{change:{part:'layout'}});
      if(settings.open)settings.close();
      if(previous)notice('Widget retiré.',()=>update(d=>{
        if(!d.widgets.some(w=>w.id===widget.id)) d.widgets.splice(previous.index,0,previous.saved);
        const ids=new Set(d.notes.map(n=>n.id));
        d.notes.push(...previous.notes.filter(n=>!ids.has(n.id)));
      },{change:{part:'layout'}}));
    },'Retirer');
}
function layoutPanel(body) {
  const state=getState();
  body.append(button(context.isEditing()?'Terminer la disposition':'Modifier la disposition',()=>{
    context.toggleEditing();closeSettings();
  },{kind:'primary',symbol:'pencil'}),node('h3',{},'Sections'));
  for(const section of state.sections) {
    body.append(field('Afficher '+SECTION_NAMES[section.id],input('checkbox',{checked:section.visible,'data-section-toggle':section.id,events:{
      change:guard(async event=>{
        const visible=event.target.checked;
        await update(d=>{const row=d.sections.find(s=>s.id===section.id);if(row)row.visible=visible;},{change:{part:'layout'}});
        render();
        settings.querySelector('[data-section-toggle="'+section.id+'"]')?.focus();
      }),
    }})));
    if(section.visible)body.append(field('Emplacement de '+SECTION_NAMES[section.id].toLowerCase(),select([
      ['full','Pleine largeur'],['left','Demi-largeur à gauche'],['right','Demi-largeur à droite'],
    ],section.placement,{events:{change:guard(event=>update(d=>{
      const row=d.sections.find(s=>s.id===section.id);if(row)row.placement=event.target.value;
    },{change:{part:'layout',scope:'section'}}))}})));
  }
  body.append(node('h3',{},'Ajouter un widget'));
  for(const type of Object.keys(registry)) {
    const def=registry[type];
    body.append(button(def.name,guard(async()=>{
      await addWidget(type);
      render();
      body.closest('dialog')?.querySelector('.panel-content')?.scrollTo(0,0);
    }),{symbol:def.icon,'aria-label':'Ajouter '+def.name}));
  }
  if(state.widgets.length) body.append(node('h3',{},'Widgets ajoutés'));
  for(const widget of state.widgets) {
    const name=widget.title||registry[widget.type].name;
    body.append(node('div',{class:'manage-row'},node('span',{},name),node('div',{},
      iconButton('pencil','Configurer '+name,()=>configureWidget(widget)),
      iconButton('trash-2','Retirer '+name,()=>deleteWidget(widget)))));
  }
  body.append(button('Rétablir la disposition',()=>{
    confirmation('Rétablir la disposition ?','Les favoris, notes et tâches sont conservés. Les widgets présents sont replacés dans la grille et les sections sont réaffichées.',async()=>{
      await update(d=>{
        const initial=defaults();
        d.sections=initial.sections;
        for(const widget of d.widgets) widget.layouts=initial.widgets.find(w=>w.id===widget.id)?.layouts??{};
      },{checkpoint:true,change:{part:'layout'}});
      context.clearUndo();
      if(settings.open)render();
      notice('Disposition rétablie.');
    },'Rétablir');
  },{symbol:'rotate-ccw'}));
}
function integrationsPanel(body) {
  const state=getState();
  for(const type of ['weather','github']) {
    const def=registry[type], widgets=state.widgets.filter(w=>w.type===type);
    body.append(node('h3',{},def.name));
    if(!widgets.length) {
      body.append(button('Ajouter '+def.name,guard(async()=>{await addWidget(type);render();}),{symbol:'plus'}));
      continue;
    }
    for(const widget of widgets) {
      body.append(button(widget.title||def.name,()=>configureWidget(widget),{symbol:def.icon}));
    }
  }
  body.append(small('La météo reste inactive jusqu’au choix d’une localisation. GitHub utilise uniquement ses ressources publiques.'));
}
function importDialog(backup) {
  showModal('Vérifier la sauvegarde',(body,close)=>{
    const d=backup.data;
    const full=backup.kind==='full';
    const report=full?
      [d.favorites.length+' favoris',d.groups.length+' groupes',d.widgets.length+' widgets',d.notes.length+' notes',
       d.lists.length+' listes',d.tasks.length+' tâches',backup.images.length+' images'].join(' · '):
      'Apparence et '+backup.images.length+' image'+(backup.images.length===1?'':'s');
    body.append(node('p',{},report),small(full?
      'La fusion conserve les contenus distincts et remplace les éléments qui portent le même identifiant. Un point de restauration sera créé.':
      'Cette importation remplacera l’apparence. Un point de restauration sera créé.'));
    const commit=replace=>guard(async()=>{
      await applyBackup(backup,replace);
      close();
      if(settings.open) settings.close();
      notice('Sauvegarde importée.');
    });
    body.append(node('div',{class:'form-actions'},button('Annuler',close),
      full&&button('Fusionner',commit(false)),
      button(full?'Remplacer mes données':'Importer l’apparence',commit(true),{kind:full?'danger':'primary'})));
  });
}
function dataPanel(body) {
  const file=input('file',{accept:'.json,application/json',events:{change:guard(async event=>{
    const [entry]=event.target.files;
    if(!entry)return;
    let backup;
    try {backup=await readBackup(entry);} finally {event.target.value='';}
    importDialog(backup);
  })}});
  body.append(node('h3',{},'Sauvegardes'),button('Exporter les préférences',guard(()=>exportBackup('preferences')),{symbol:'download'}),
    button('Sauvegarde intégrale',guard(()=>exportBackup('full')),{symbol:'download'}),field('Importer une sauvegarde JSON',file),
    button('Restaurer l’état précédent',()=>{
      confirmation('Restaurer l’état précédent ?','Les données actuelles seront échangées avec le dernier point de restauration.',async()=>{
        await update(undefined,{restore:true,change:{part:'all'}});
        settings.close();
        notice('État précédent restauré.');
      },'Restaurer');
    },{symbol:'undo-2'}),node('h3',{},'Favoris'));
  favoritesData(body);
  const storage=small('Stockage dans ce navigateur.');
  const renderStorage=async()=>{
    const info=await storageInfo();
    const usage=info.estimate?.usage;
    const number=new Intl.NumberFormat('fr-CA',{maximumFractionDigits:1});
    storage.textContent=[Number.isFinite(usage)?'Utilisation estimée sur cette origine : '+number.format(usage/1024/1024)+' Mo.':'',
      info.persistent?'Stockage persistant accordé.':'Le navigateur peut libérer son stockage local.'].filter(Boolean).join(' ');
  };
  renderStorage();
  body.append(node('h3',{},'Stockage'),storage,small('L’effacement des données de site et certains modes de navigation peuvent supprimer les données locales.'),
    typeof navigator.storage?.persist==='function'&&button('Demander le stockage persistant',guard(async()=>{
      const outcome=await navigator.storage.persist();
      storage.textContent=outcome?'Stockage persistant accordé.':'Le navigateur n’a pas accordé le stockage persistant.';
    })),
    button('Réinitialiser toutes les données',()=>{
      confirmation('Réinitialiser MHA Start ?','Les paramètres, favoris, notes et tâches seront rétablis aux valeurs initiales. Le dernier état pourra être restauré depuis Données.',async()=>{
        await update(()=>defaults(),{checkpoint:true,clearCache:true,change:{part:'all'}});
        settings.close();notice('Données réinitialisées.');
      },'Réinitialiser');
    },{kind:'danger',symbol:'trash-2'}));
}
function aboutPanel(body) {
  const details=node('div',{class:'about form-stack'},node('h3',{},'MHA Start'),
    small('Votre page de démarrage personnelle.'),small('Licence MIT. Icônes Lucide (ISC et MIT).'),
    small('Vos données restent dans le navigateur. GitHub Pages héberge les fichiers publics. Les widgets configurés contactent directement les fournisseurs indiqués.'));
  details.append(node('a',{href:new URL('../../mise-a-jour.html',import.meta.url).href},'Mettre à jour MHA Start'));
  body.append(details);
  repoInfo().then(({version,repo})=>{
    details.prepend(small('Version '+version));
    if(/^https:\/\/github\.com\/[a-z0-9-]+\/mha-start$/i.test(repo)) {
      details.append(external('Dépôt GitHub',repo),external('Issues',repo+'/issues'),external('Confidentialité',repo+'/blob/main/PRIVACY.md'));
    }
  });
}
const panels={appearance:appearancePanel,layout:layoutPanel,integrations:integrationsPanel,data:dataPanel,about:aboutPanel};
function render() {
  const content=node('div',{class:'panel-content'});
  const head=node('header',{class:'panel-head'},node('h2',{id:'settings-title'},'Réglages'),iconButton('x','Fermer les réglages',closeSettings));
  const nav=node('nav',{class:'panel-nav','aria-label':'Réglages'},PAGES.map(([id,label])=>node('button',{type:'button',
    'data-settings-tab':id,'aria-current':String(active===id),events:{click:()=>{
      active=id;render();settings.querySelector('[data-settings-tab="'+id+'"]')?.focus();
    }}},label)));
  settings.replaceChildren(head,nav,content);
  panels[active](content);
}
export function refreshSettings(change) {
  if(settings.open&&change.remote&&active!=='appearance'&&
    !settings.contains(document.activeElement)) render();
}
