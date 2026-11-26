import {safeUrl,uid} from '../core/model.js';
import {getState,update} from '../core/storage.js';
import {button,empty,field,guard,iconButton,input,node,notice,showModal,small} from '../ui/dom.js';

const ui=new Map();
const scriptPattern=/(!?\[[^\]\n]{1,150}\]\([^)\n]{1,4096}\)|\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*)/g;
export function markdown(text) {
  const block=node('div',{class:'markdown'});
  for(const line of text.split('\n')) {
    const heading=/^(#{1,3}) (.*)$/.exec(line);
    const body=heading?heading[2]:line.replace(/^[-*] /,'• ');
    const row=node(heading?'h'+(heading[1].length+2):'p');
    for(const piece of body.split(scriptPattern)) {
      if(piece.startsWith('[')&&piece.includes('](')) {
        const split=piece.indexOf('](');
        const href=safeUrl(piece.slice(split+2,-1));
        row.append(href?node('a',{href,target:'_blank',rel:'noopener noreferrer'},piece.slice(1,split)):piece);
      } else if(piece.startsWith('**')&&piece.endsWith('**')&&piece.length>4) row.append(node('strong',{},piece.slice(2,-2)));
      else if(piece.startsWith('*')&&piece.endsWith('*')&&piece.length>2) row.append(node('em',{},piece.slice(1,-1)));
      else if(piece.startsWith('`')&&piece.endsWith('`')&&piece.length>2) row.append(node('code',{},piece.slice(1,-1)));
      else row.append(piece);
    }
    block.append(row);
  }
  return block;
}
const change=(id,repaint=true)=>({part:'widget',id,repaint});
function saveNote(id,key,value,widget) {
  return update(d=>{
    const note=d.notes.find(n=>n.id===id);
    if(note) { note[key]=value;note.updated=Date.now(); }
  },{change:change(widget,false)});
}
function formatted(timestamp) {
  return new Intl.DateTimeFormat('fr-CA',{dateStyle:'medium',timeStyle:'short'}).format(timestamp||new Date());
}
function editor(note,widget,large=false) {
  const updated=small(formatted(note.updated));
  const save=key=>guard(async event=>{
    const value=event.target.value;
    await saveNote(note.id,key,value,widget);
    updated.textContent=formatted(Date.now());
  });
  const name=input('text',{value:note.title,maxLength:160,placeholder:'Titre facultatif','aria-label':'Titre de la note',events:{input:save('title')}});
  const body=node('textarea',{rows:large?13:3,value:note.body,maxLength:80000,placeholder:'Écrire une note…','aria-label':'Contenu de la note',events:{input:save('body')}});
  const toggle=iconButton('eye','Aperçu Markdown',()=>{
    const preview=container.querySelector('.markdown');
    if(preview) {preview.remove();body.hidden=false;body.focus();toggle.title='Aperçu Markdown';toggle.setAttribute('aria-label','Aperçu Markdown');}
    else {
      body.hidden=true;body.after(markdown(body.value));toggle.title='Modifier la note';toggle.setAttribute('aria-label','Modifier la note');
    }
  });
  const container=node('div',{class:'note-editor'},name,body,node('div',{class:'note-meta'},updated,toggle));
  return container;
}
export function openNote(id,widget) {
  const note=getState().notes.find(n=>n.id===id);
  if(!note)return;
  showModal(note.title||'Note',(body,close)=>{
    body.append(editor(note,widget,true),small('Markdown léger · titres, gras, italique, code et liens.'),
      node('div',{class:'form-actions'},button('Terminé',()=>{close();refreshCurrent(widget);},{kind:'primary'})));
  },{wide:true});
}
const repaint=new Map();
function refreshCurrent(id){repaint.get(id)?.();}
export function notesWidget(container,widget) {
  const key=widget.id;
  if(!ui.has(key)) ui.set(key,{selected:'',query:'',search:false});
  const state=ui.get(key);
  const list=node('div',{class:'notes-content'});
  const draw=()=>{
    const all=getState().notes.filter(note=>note.widget===key).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.updated-a.updated);
    const query=state.query.trim().toLocaleLowerCase('fr-CA');
    const matches=query?all.filter(n=>(n.title+' '+n.body).toLocaleLowerCase('fr-CA').includes(query)):all;
    const selected=matches.find(n=>n.id===state.selected)??matches[0];
    if(!selected) {
      list.replaceChildren(empty('notebook-pen',query?'Aucun résultat':'Espace libre',query?'Essayez une autre recherche.':'Une idée à garder sous la main ?'));
      return;
    }
    state.selected=selected.id;
    const picker=node('select',{'aria-label':'Choisir une note',events:{change:event=>{state.selected=event.target.value;draw();}}});
    for(const item of matches) picker.append(node('option',{value:item.id},(item.pinned?'★ ':'')+(item.title||item.body.split('\n')[0].slice(0,44)||'Sans titre')));
    picker.value=selected.id;
    const controls=node('div',{class:'note-controls'},picker,
      iconButton(selected.pinned?'pin-off':'pin',selected.pinned?'Désépingler':'Épingler',guard(async()=>{
        await update(d=>{const current=d.notes.find(n=>n.id===selected.id);if(current)current.pinned=!current.pinned;},{change:change(key)});
      })),
      iconButton('maximize-2','Agrandir la note',()=>openNote(selected.id,key)),
      iconButton('trash-2','Supprimer la note',guard(async()=>{
        const current=getState().notes.find(n=>n.id===selected.id)??selected;
        await update(d=>{d.notes=d.notes.filter(n=>n.id!==current.id);},{change:change(key)});
        notice('Note supprimée.',()=>update(d=>{if(!d.notes.some(n=>n.id===current.id))d.notes.push(current);},{change:change(key)}));
      })));
    list.replaceChildren(controls,editor(selected,key));
  };
  repaint.set(key,draw);
  const search=input('search',{hidden:!state.search,value:state.query,placeholder:'Rechercher une note','aria-label':'Rechercher dans les notes',
    events:{input:event=>{state.query=event.target.value;draw();}}});
  const add=guard(async()=>{
    const id=uid();state.selected=id;state.query='';search.value='';
    await update(d=>{d.notes.push({id,widget:key,title:'',body:'',pinned:false,updated:Date.now()});},{change:change(key)});
    document.querySelector('[data-widget="'+key+'"] [aria-label="Titre de la note"]')?.focus();
  });
  container.append(search,list);
  draw();
  return [iconButton('search','Rechercher une note',()=>{state.search=!state.search;search.hidden=!state.search;if(state.search)search.focus();}),
    iconButton('plus','Nouvelle note',add)];
}
