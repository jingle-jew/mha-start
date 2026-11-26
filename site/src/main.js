import {getState,getStorageError,initialize,subscribe} from './core/storage.js';
import {WIDGETS} from './core/model.js';
import {action,button,empty,guard,icon,iconButton,node,notice,report} from './ui/dom.js';
import {applyAppearance} from './ui/appearance.js';
import {renderFavorites} from './ui/favorites.js';
import {canUndo,columns,drawLayout,resetUndo,sort,sortKeys,undoEdit,widgetKeys,widgetPointer} from './ui/editing.js';
import {configureWidget,initSettings,openSettings,refreshSettings} from './ui/settings.js';
import {registry} from './widgets/registry.js';

const sections=document.querySelector('#sections');
const toolbar=document.querySelector('#edit-toolbar');
const mounted=new Map();
const pendingRemote=new WeakSet();
let editing=false, widgetGrid, previousColumns, deferredPage;
const SECTION_NAMES={favorites:'Favoris',widgets:'Widgets'};

function setEditing() {
  editing=!editing;
  if(!editing) resetUndo();
  renderPage();
  if(editing) toolbar.querySelector('button')?.focus();
}
function renderToolbar() {
  toolbar.replaceChildren(...editing?[node('div',{class:'edit-toolbar'},node('strong',{},'Modifier la disposition'),
    node('span',{},'Glissez les poignées ou utilisez les flèches.'),
    button('Annuler un déplacement',guard(undoEdit),{symbol:'undo-2',disabled:!canUndo()}),
    button('Terminé',setEditing,{kind:'primary',symbol:'check'}))]:[]);
}
function rememberFocus() {
  const target=document.activeElement;
  if(!target||!sections.contains(target)) return '';
  const card=target.closest('[data-widget],[data-favorite],[data-section]');
  if(!card) return '';
  const entry=Object.entries(card.dataset).find(([key])=>['widget','favorite','section'].includes(key));
  const label=target.getAttribute('aria-label');
  if(!entry||!label) return '';
  return () => {
    const restored=sections.querySelector('[data-'+entry[0]+'="'+entry[1]+'"]')?.querySelector('[aria-label="'+CSS.escape(label)+'"]');
    if(restored && !document.querySelector('dialog[open]')) restored.focus({preventScroll:true});
  };
}
function renderWidget(card,widget) {
  const definition=registry[widget.type];
  const label=widget.title||definition.name;
  const id='title-'+widget.id;
  const heading=node('header',{class:'widget-heading'},icon(definition.icon),node('h3',{id},label));
  const body=node('div',{class:'widget-body'});
  const result=definition.render(body,widget,{configure:configureWidget})??{};
  const actions=Array.isArray(result)?result:result.actions??[];
  const config=editing||widget.type!=='notes'?iconButton('settings','Configurer '+label,()=>configureWidget(widget)):null;
  heading.append(...[...actions,config].filter(Boolean));
  if(editing) heading.append(iconButton('grip-vertical','Déplacer '+label,undefined,{
    class:'icon-button drag-handle',events:{pointerdown:e=>widgetPointer(e,widget.id,false),keydown:e=>widgetKeys(e,widget.id)},
  }));
  const resize=editing?iconButton('move-up-right','Redimensionner '+label,undefined,{
    class:'icon-button resize-handle',events:{pointerdown:e=>widgetPointer(e,widget.id,true),keydown:e=>widgetKeys(e,widget.id,true)},
  }):null;
  card.setAttribute('aria-labelledby',id);
  card.replaceChildren(heading,body,...resize?[resize]:[]);
  mounted.set(widget.id,{refresh:result.refresh,update:result.update,type:widget.type,last:Date.now()});
}
function renderWidgets(state) {
  const actions=[action('Ajouter','plus',()=>openSettings('layout'))];
  widgetGrid=node('div',{class:'widget-grid'});
  for(const widget of state.widgets) {
    const card=node('article',{class:'glass widget','data-widget':widget.id,'data-widget-type':widget.type});
    renderWidget(card,widget);
    widgetGrid.append(card);
  }
  return [actions,state.widgets.length?widgetGrid:node('div',{class:'glass favorites'},empty('layers','Aucun widget','Ajoutez les widgets que vous voulez retrouver ici.'))];
}
function renderSection(detail,state) {
  const title=SECTION_NAMES[detail.id];
  const [actions,content]=detail.id==='favorites'?renderFavorites(state,editing,{sort,sortKeys}):renderWidgets(state);
  if(editing) actions.push(iconButton('grip-vertical','Déplacer '+title,undefined,{
    class:'icon-button drag-handle',events:{pointerdown:e=>sort(e,'section',detail.id),keydown:e=>sortKeys(e,'section',detail.id)},
  }));
  return node('section',{'data-section':detail.id,'data-placement':detail.placement,'aria-labelledby':'section-'+detail.id},
    node('header',{class:'section-title'},node('h2',{id:'section-'+detail.id},title),node('div',{class:'section-actions'},actions)),content);
}
function renderPage() {
  const focus=rememberFocus(), state=getState();
  widgetGrid=null;mounted.clear();
  renderToolbar();
  const visible=state.sections.filter(d=>d.visible);
  sections.replaceChildren(...visible.map(detail=>renderSection(detail,state)));
  if(!visible.length) sections.append(node('div',{class:'glass favorites'},empty('layers','Page libre',null,
    button('Afficher des sections',()=>openSettings('layout')))));
  layoutGrid(state);
  if(typeof focus==='function') focus();
}
function layoutGrid(state) {
  if(!widgetGrid?.isConnected) return;
  previousColumns=columns(widgetGrid);
  drawLayout(widgetGrid,state.widgets);
}
function updateSectionPlacement(state) {
  for(const section of state.sections) {
    const element=sections.querySelector('[data-section="'+section.id+'"]');
    if(Boolean(element)!==section.visible) {renderPage();return;}
  }
  const focus=rememberFocus();
  for(const section of state.sections.filter(s=>s.visible)) {
    const element=sections.querySelector('[data-section="'+section.id+'"]');
    element.dataset.placement=section.placement;
    if(sections.lastElementChild!==element)sections.append(element);
  }
  renderToolbar();
  layoutGrid(state);
  if(typeof focus==='function')focus();
}
function updateFavorites(state) {
  const current=sections.querySelector('[data-section="favorites"]');
  if(!current)return;
  const focus=rememberFocus();
  current.replaceWith(renderSection(state.sections.find(s=>s.id==='favorites'),state));
  renderToolbar();
  if(typeof focus==='function')focus();
}
function renderSome(predicate,change) {
  for(const widget of getState().widgets.filter(predicate)) {
    const card=sections.querySelector('[data-widget="'+widget.id+'"]');
    if(!card) continue;
    const update=mounted.get(widget.id)?.update;
    if(update&&change.part==='tasks') {update();continue;}
    const element=document.activeElement;
    if(change.remote&&card.contains(element)&&element.matches('input,textarea,select')) {
      if(!pendingRemote.has(element)) {
        pendingRemote.add(element);
        element.addEventListener('blur',()=>{
          pendingRemote.delete(element);
          const current=getState().widgets.find(w=>w.id===widget.id);
          if(card.isConnected&&current)renderWidget(card,current);
        },{once:true});
      }
      continue;
    }
    const focus=rememberFocus();
    renderWidget(card,widget);
    if(typeof focus==='function')focus();
  }
}
function subscribeUI(state,change) {
  if(change.part==='appearance'||change.part==='all'||!change.part) applyAppearance(state.appearance).catch(report);
  if(change.part==='widget') {
    if(change.repaint!==false||change.remote)renderSome(w=>w.id===change.id,change);
  } else if(change.part==='tasks') renderSome(w=>w.type==='tasks',change);
  else if(change.part==='favorites'||change.scope==='favorite') updateFavorites(state);
  else if(change.scope==='widget') {renderToolbar();layoutGrid(state);}
  else if(change.scope==='section') updateSectionPlacement(state);
  else if(change.part!=='appearance') {
    const focus=document.activeElement;
    if(change.remote&&!change.scope&&sections.contains(focus)&&focus.matches('input,textarea,select')) {
      if(deferredPage!==focus) {
        deferredPage=focus;
        focus.addEventListener('blur',()=>{
          if(deferredPage!==focus)return;
          deferredPage=null;
          setTimeout(renderPage,0);
        },{once:true});
      }
    } else renderPage();
  }
  refreshSettings(change);
}
function refreshWidgets(force=false) {
  if(document.hidden)return;
  const now=Date.now();
  for(const item of mounted.values()) {
    if(!item.refresh)continue;
    if(force||now-item.last>=WIDGETS[item.type].refresh) {
      item.last=now;
      Promise.resolve(item.refresh(false)).catch(report);
    }
  }
}
function monitor() {
  let requested=false;
  addEventListener('resize',()=>{
    if(requested)return;
    requested=true;
    requestAnimationFrame(()=>{
      requested=false;
      if(widgetGrid?.isConnected&&columns()!==previousColumns) {
        previousColumns=columns();
        drawLayout(widgetGrid,getState().widgets);
      }
    });
  },{passive:true});
  for(const event of ['online','offline']) addEventListener(event,()=>refreshWidgets(true));
  document.addEventListener('visibilitychange',()=>refreshWidgets(true));
  setInterval(refreshWidgets,1000);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&editing&&!document.querySelector('dialog[open]')) setEditing();
  });
}
async function launch() {
  initSettings({isEditing:()=>editing,toggleEditing:setEditing,clearUndo:()=>{resetUndo();renderToolbar();}});
  const state=await initialize();
  subscribe(subscribeUI);
  applyAppearance(state.appearance).catch(report);
  renderPage();
  monitor();
  if(getStorageError()) notice('Stockage local indisponible. Les changements ne peuvent pas être enregistrés.');
  if('serviceWorker' in navigator) {
    navigator.serviceWorker.register(new URL('../sw.js',import.meta.url),{updateViaCache:'none'}).catch(error=>console.warn('Cache hors ligne indisponible',error.name));
  }
}
launch().catch(report);
