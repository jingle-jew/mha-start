import {moveItem,uid} from '../core/model.js';
import {getState,update} from '../core/storage.js';
import {button,confirmation,empty,field,guard,iconButton,input,node,notice,onSubmit,select,showModal} from '../ui/dom.js';

const selection=new Map();
const change={part:'tasks'};
const PRIORITIES=[['','Aucune'],['low','Basse'],['medium','Moyenne'],['high','Haute']];
const dateLabel=day=>new Intl.DateTimeFormat('fr-CA',{month:'short',day:'numeric'}).format(new Date(day+'T12:00:00'));
function details(task,listId) {
  showModal('Modifier la tâche',(body,close)=>{
    const text=input('text',{required:true,value:task.text,maxLength:1500});
    const due=input('date',{value:task.due});
    const priority=select(PRIORITIES,task.priority);
    const lists=select(getState().lists.map(l=>[l.id,l.name]),task.list);
    const run=delta=>guard(async()=>{
      await update(d=>{
        const neighbors=d.tasks.filter(t=>t.list===listId);
        const index=neighbors.findIndex(t=>t.id===task.id);
        const other=neighbors[index+delta];
        if(index<0||!other)return;
        const before=delta<0?other.id:d.tasks[d.tasks.findIndex(t=>t.id===other.id)+1]?.id;
        moveItem(d.tasks,task.id,before);
      },{change});
      close();notice('Tâche déplacée.');
    });
    body.append(onSubmit(node('form',{class:'form-stack'},field('Tâche',text),field('Échéance',due),field('Priorité',priority),field('Liste',lists),
      node('div',{class:'form-actions'},button('Monter',run(-1),{symbol:'arrow-up'}),button('Descendre',run(1),{symbol:'arrow-down'})),
      node('div',{class:'form-actions'},button('Supprimer',guard(async()=>{
        const state=getState(), index=state.tasks.findIndex(t=>t.id===task.id), old=state.tasks[index];
        if(!old){close();return;}
        await update(d=>{d.tasks=d.tasks.filter(t=>t.id!==task.id);},{change});
        close();
        notice('Tâche supprimée.',()=>update(d=>{if(!d.tasks.some(t=>t.id===old.id))d.tasks.splice(index,0,old);},{change}));
      }),{kind:'danger'}),button('Annuler',close),node('button',{type:'submit',class:'button primary'},'Enregistrer'))),async()=>{
      if(!text.value.trim()) return;
      await update(d=>{
        const current=d.tasks.find(t=>t.id===task.id);
        if(current) Object.assign(current,{text:text.value.trim(),due:due.value,priority:priority.value,list:lists.value,updated:Date.now()});
      },{change});close();
    }));
  });
}
function manageLists(widget) {
  showModal('Listes de tâches',(body,close)=>{
    function display() {
      const lists=getState().lists;
      const name=input('text',{required:true,maxLength:90,placeholder:'Nom de la liste','aria-label':'Nouvelle liste',autofocus:true});
      body.replaceChildren(onSubmit(node('form',{class:'inline-form'},name,node('button',{type:'submit',class:'button primary'},'Créer')),async()=>{
        if(!name.value.trim())return;
        const id=uid();
        selection.set(widget,id);
        await update(d=>{d.lists.push({id,name:name.value.trim()});},{change}); display();
      }),...lists.map(item=>node('div',{class:'manage-row'},
        input('text',{value:item.name,maxLength:90,'aria-label':'Renommer '+item.name,events:{change:guard(async event=>{
          const value=event.target.value.trim();
          if(!value){event.target.value=item.name;return;}
          await update(d=>{const live=d.lists.find(l=>l.id===item.id);if(live)live.name=value;},{change});
        })}}),
        iconButton('trash-2','Supprimer '+item.name,()=>{
          confirmation('Retirer cette liste ?','Les tâches sont déplacées dans la première liste restante.',async()=>{
            await update(d=>{
              if(d.lists.length<2)return;
              d.lists=d.lists.filter(l=>l.id!==item.id);
              for(const task of d.tasks) if(task.list===item.id) task.list=d.lists[0].id;
            },{change});
          },'Retirer');
        },{disabled:lists.length<2}))),
      node('div',{class:'form-actions'},button('Terminé',close,{kind:'primary'})));
    }
    display();
  });
}
function taskRow(task,list) {
  const check=input('checkbox',{checked:task.done,'aria-label':task.text,events:{change:guard(async event=>{
    const checked=event.target.checked;
    await update(d=>{const current=d.tasks.find(t=>t.id===task.id);if(current){current.done=checked;current.updated=Date.now();}},{change});
    document.querySelector('[data-task="'+task.id+'"] input')?.focus();
  })}});
  const priority=PRIORITIES.find(p=>p[0]===task.priority)?.[1];
  return node('li',{class:'task-row'+(task.done?' done':''),'data-task':task.id},
    node('label',{class:'task-label'},check,node('span',{},task.text,
      (task.due||task.priority)&&node('small',{},[task.due&&dateLabel(task.due),task.priority&&priority].filter(Boolean).join(' · ')))),
    iconButton('ellipsis','Modifier '+task.text,()=>details(task,list)));
}
export function tasksWidget(container,widget) {
  const id=widget.id;
  const lists=select([],undefined,{'aria-label':'Liste de tâches',events:{change:event=>{
    selection.set(id,event.target.value);
    paint();
  }}});
  const rows=node('div',{class:'task-content'});
  const name=input('text',{required:true,placeholder:'Ajouter une tâche…',maxLength:1500,'aria-label':'Nouvelle tâche'});
  let current;
  function paint() {
    const state=getState();
    current=state.lists.find(l=>l.id===selection.get(id))??state.lists[0];
    lists.replaceChildren(...state.lists.map(item=>node('option',{value:item.id},item.name)));
    lists.value=current.id;
    const focused=rows.contains(document.activeElement)?document.activeElement.closest('[data-task]')?.dataset.task:null;
    const visible=state.tasks.filter(task=>task.list===current.id&&(widget.config.showDone||!task.done));
    const content=visible.length?node('ul',{class:'task-list'},visible.map(item=>taskRow(item,current.id))):
      empty('list-checks','Rien à faire','Ajoutez une tâche à cette liste.');
    rows.replaceChildren(content);
    if(focused) rows.querySelector('[data-task="'+focused+'"] input')?.focus({preventScroll:true});
  }
  const add=onSubmit(node('form',{class:'inline-form'},name,
    iconButton('plus','Ajouter la tâche',undefined,{type:'submit'})),async()=>{
    const text=name.value.trim();
    if(!text)return;
    const list=current.id;
    await update(d=>{d.tasks.push({id:uid(),list,text,done:false,due:'',priority:'',updated:Date.now()});},{change});
    if(name.value.trim()===text)name.value='';
    name.focus({preventScroll:true});
  });
  container.append(node('div',{class:'tasks-top'},lists),add,rows);
  paint();
  return {actions:[iconButton('ellipsis','Gérer les listes',()=>manageLists(id))],update:paint};
}
