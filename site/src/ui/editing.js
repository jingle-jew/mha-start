import {arrange,assignLayout,bottom} from '../core/layout.js';
import {moveItem,WIDGETS} from '../core/model.js';
import {getState,update} from '../core/storage.js';
import {guard,node,notice} from './dom.js';

export function columns(grid=document.querySelector('.widget-grid')) {
  const parent=getComputedStyle(document.documentElement);
  return Number((grid?.isConnected?getComputedStyle(grid):parent).getPropertyValue('--columns'))||12;
}
function snapshot(state,part) {
  if(part==='widget') return state.widgets.map(w=>({id:w.id,layouts:structuredClone(w.layouts)}));
  return structuredClone(state[part==='favorite'?'favorites':'sections']);
}
let undoStack=[];
export const canUndo=()=>undoStack.length>0;
export function resetUndo(){undoStack=[];}
async function edit(part,mutator) {
  let prev;
  undoStack.push({part,previous:()=>prev});
  try {
    await update(d=>{prev=snapshot(d,part);mutator(d);},{change:{part:'layout',scope:part}});
  } catch(error) {undoStack.pop();throw error;}
}
export async function undoEdit() {
  const entry=undoStack.pop();
  if(!entry) return;
  const prev=entry.previous();
  try {
    await update(d=>{
      if(entry.part==='widget') {
        for(const w of d.widgets) {const saved=prev.find(item=>item.id===w.id);if(saved)w.layouts=saved.layouts;}
        return;
      }
      const key=entry.part==='favorite'?'favorites':'sections';
      const current=new Map(d[key].map(item=>[item.id,item]));
      d[key]=prev.filter(item=>current.has(item.id)).map(item=>{
        const next={...current.get(item.id)};
        if(key==='favorites') next.group=item.group;
        if(key==='sections') next.placement=item.placement;
        current.delete(item.id);
        return next;
      }).concat([...current.values()]);
    },{change:{part:'layout',scope:entry.part}});
  } catch(error) {undoStack.push(entry);throw error;}
  notice('Dernière modification annulée.');
}
const rectStyle=(element,rect)=> {
  element.style.setProperty('--grid-column',(rect.x+1)+' / span '+rect.w);
  element.style.setProperty('--grid-row',(rect.y+1)+' / span '+rect.h);
};
export function drawLayout(grid,widgets) {
  const size=columns(grid);
  const layout=arrange(widgets,size);
  grid.dataset.columns=size;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(const card of grid.querySelectorAll(':scope > [data-widget]')) {
    const before=card.getBoundingClientRect();
    rectStyle(card,layout[card.dataset.widget]);
    if(reduced||!card.isConnected||!before.width||!card.animate)continue;
    const after=card.getBoundingClientRect();
    if(before.x!==after.x||before.y!==after.y) card.animate(
      [{transform:'translate('+(before.x-after.x)+'px,'+(before.y-after.y)+'px)'},{transform:'translate(0,0)'}],
      {duration:160,easing:'ease-out'});
  }
  return layout;
}
function listenPointer(event,move,finish,cleanup) {
  if(event.button!==0||!event.isPrimary) return;
  const control=event.currentTarget;
  const start={x:event.clientX,y:event.clientY};
  let active=false;
  const pointerId=event.pointerId;
  control.setPointerCapture(pointerId);
  const blockClick=click=>{click.stopImmediatePropagation();click.preventDefault();};
  const track=e=>{
    if(e.pointerId!==pointerId)return;
    if(!active && Math.hypot(e.clientX-start.x,e.clientY-start.y)<6) return;
    active=true; move(e,start);
  };
  const end=e=>{
    if(e.pointerId!==pointerId)return;
    control.removeEventListener('pointermove',track);
    control.removeEventListener('pointerup',end);
    control.removeEventListener('pointercancel',end);
    control.removeEventListener('lostpointercapture',end);
    if(control.hasPointerCapture(pointerId)) control.releasePointerCapture(pointerId);
    if(active&&e.type==='pointerup') {
      control.addEventListener('click',blockClick,{once:true,capture:true});
      setTimeout(()=>control.removeEventListener('click',blockClick,true),0);
      guard(finish)();
    }
    cleanup();
  };
  control.addEventListener('pointermove',track);
  control.addEventListener('pointerup',end);
  control.addEventListener('pointercancel',end);
  control.addEventListener('lostpointercapture',end);
}
export function widgetPointer(event,id,resize) {
  const grid=event.currentTarget.closest('.widget-grid');
  const card=event.currentTarget.closest('[data-widget]');
  const cols=columns(grid);
  const state=getState();
  const previous=arrange(state.widgets,cols)[id];
  const define=WIDGETS[state.widgets.find(w=>w.id===id).type];
  const style=getComputedStyle(grid);
  const gap=parseFloat(style.columnGap)||0;
  const stepX=(grid.getBoundingClientRect().width+gap)/cols;
  const stepY=(parseFloat(style.gridAutoRows)||84)+(parseFloat(style.rowGap)||0);
  let desired;
  const preview=node('div',{class:'drop-preview','aria-hidden':'true'});
  let scrollStart=window.scrollY;
  listenPointer(event,(e,start)=>{
    if(e.clientY>innerHeight-45) window.scrollBy(0,12);
    if(e.clientY<45) window.scrollBy(0,-12);
    const dx=Math.round((e.clientX-start.x)/stepX);
    const dy=Math.round((e.clientY-start.y+window.scrollY-scrollStart)/stepY);
    desired=resize?{...previous,w:Math.min(cols-previous.x,Math.max(define.min[0],previous.w+dx)),h:previous.h+dy}:
      {...previous,x:previous.x+dx,y:Math.min(bottom(arrange(state.widgets,cols)),previous.y+dy)};
    desired=arrange(state.widgets,cols,id,desired)[id];
    const x=desired.x*stepX, y=desired.y*stepY;
    Object.assign(preview.style,{left:x+'px',top:y+'px',width:(desired.w*stepX-gap)+'px',height:(desired.h*stepY-gap)+'px'});
    if(!preview.isConnected) {grid.append(preview);card.classList.add('is-dragging');}
  },()=>desired&&edit('widget',draft=>assignLayout(draft.widgets,cols,id,desired)),()=>{
    preview.remove();card.classList.remove('is-dragging');
  });
}
const arrow={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
export function widgetKeys(event,id,resize=false) {
  const delta=arrow[event.key];
  if(!delta) return;
  event.preventDefault();
  const cols=columns(), state=getState(), rect=arrange(state.widgets,cols)[id];
  const [x,y]=delta;
  const next=resize?{...rect,w:Math.min(cols-rect.x,rect.w+x),h:rect.h+y}:{...rect,x:rect.x+x,y:rect.y+y};
  guard(edit)('widget',draft=>assignLayout(draft.widgets,cols,id,next));
}
function placeSection(id,placement) {
  return edit('section',draft=>{
    const section=draft.sections.find(s=>s.id===id);
    if(section)section.placement=placement;
  });
}
function sortTo(part,id,target,group,after=false) {
  return edit(part,d=>{
    const array=part==='favorite'?d.favorites:d.sections;
    const item=array.find(entry=>entry.id===id);
    if(!item) return;
    if(part==='favorite'&&typeof group==='string') item.group=group;
    const to=target&&after?array[array.findIndex(entry=>entry.id===target)+1]?.id:target;
    moveItem(array,id,to);
  });
}
export function sort(event,part,id) {
  const selector=part==='favorite'?'[data-favorite]':'[data-section]';
  const key=part==='favorite'?'favorite':'section';
  const current=event.currentTarget.closest(selector);
  let marker,target,after=false,group,placement;
  const boundary=current.parentElement.getBoundingClientRect();
  listenPointer(event,(e,start)=>{
    placement=part==='section'&&innerWidth>920&&Math.abs(e.clientX-start.x)>106&&Math.abs(e.clientY-start.y)<70?
      (e.clientX<boundary.x+boundary.width*.57?'left':'right'):undefined;
    if(placement)current.dataset.previewPlacement=placement;
    else delete current.dataset.previewPlacement;
    if(e.clientY>innerHeight-45) window.scrollBy(0,12);
    if(e.clientY<45) window.scrollBy(0,-12);
    const hit=document.elementFromPoint(e.clientX,e.clientY);
    const other=hit?.closest(selector);
    const wrapper=part==='favorite'?hit?.closest('[data-group]'):null;
    marker?.classList.remove('drop-target');
    marker=other!==current?(other??wrapper):null;
    marker?.classList.add('drop-target');
    target=other!==current?other?.dataset[key]:undefined;
    group=wrapper?.dataset.group;
    if(other) {
      const r=other.getBoundingClientRect();
      after=part==='favorite'?e.clientX>r.left+r.width/2:e.clientY>r.top+r.height/2;
    }
    current.classList.add('is-dragging');
  },()=>placement?placeSection(id,placement):marker&&sortTo(part,id,target,group,after),()=>{
    delete current.dataset.previewPlacement;
    current.classList.remove('is-dragging');marker?.classList.remove('drop-target');
  });
}
export function sortKeys(event,part,id) {
  const delta=arrow[event.key];
  if(!delta)return;
  event.preventDefault();
  const state=getState();
  if(part==='section'&&delta[0]&&innerWidth>920) {
    const now=state.sections.find(s=>s.id===id)?.placement;
    const left=delta[0]<0;
    const next=left?(now==='right'?'full':'left'):(now==='left'?'full':'right');
    if(next!==now)guard(placeSection)(id,next);
    return;
  }
  const items=part==='favorite'?state.favorites:state.sections.filter(item=>item.visible);
  const index=items.findIndex(item=>item.id===id);
  const forward=delta[0]+delta[1]>0;
  const next=items[index+(forward?1:-1)];
  if(next) guard(sortTo)(part,id,next.id,next.group,forward);
}
