const NS='http://www.w3.org/2000/svg';
export function node(tag,props={},...children) {
  const target=document.createElement(tag);
  for(const [key,value] of Object.entries(props)) {
    if(value===undefined||value===null||value===false) continue;
    if(key==='class') target.className=value;
    else if(key==='events') {
      for(const [event,listener] of Object.entries(value)) if(typeof listener==='function') target.addEventListener(event,listener);
    }
    else if(key==='style') for(const [property,setting] of Object.entries(value)) target.style.setProperty(property,setting);
    else if(key in target && !key.includes('-') && key!=='list' && key!=='role') target[key]=value;
    else target.setAttribute(key,value===true?'':String(value));
  }
  target.append(...children.flat(Infinity).filter(value=>value!==undefined&&value!==null&&value!==false));
  return target;
}
export function icon(name) {
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('class','icon');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('viewBox','0 0 24 24');
  const use=document.createElementNS(NS,'use');
  use.setAttribute('href','#mha-icon-'+name);
  svg.append(use);
  return svg;
}
export function iconButton(name,label,action,props={}) {
  return node('button',{type:'button',class:'icon-button','aria-label':label,title:label,
    ...props,events:{click:action,...props.events}},icon(name));
}
export function button(label,action,{symbol,kind='',...props}={}) {
  return node('button',{type:'button',class:'button '+kind,...props,events:{click:action,...props.events}},symbol&&icon(symbol),label);
}
export function action(label,symbol,onClick) {
  return node('button',{type:'button',class:'section-action',events:{click:onClick}},icon(symbol),label);
}
let fieldId=0;
export function field(label,control) {
  const caption=node('span',{id:'field-'+(++fieldId)},label);
  if(!control.hasAttribute('aria-label'))control.setAttribute('aria-labelledby',caption.id);
  return node('label',{class:'field'},caption,control);
}
export const input=(type,props={})=>node('input',{type,...props});
export function select(entries,value,props={}) {
  const control=node('select',props,entries.map(([key,label])=>node('option',{value:key},label)));
  control.value=value;
  return control;
}
export const empty=(symbol,title,description,control)=>node('div',{class:'empty'},icon(symbol),title&&node('strong',{},title),description&&node('span',{},description),control);
export const small=(text,className='small')=>node('p',{class:className},text);
export function external(text,url) {
  return node('a',{href:url,target:'_blank',rel:'noopener noreferrer'},text);
}
export function bindOutside(dialog) {
  let outside=false;
  const test=event=>{
    const r=dialog.getBoundingClientRect();
    return event.target===dialog && (event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom);
  };
  dialog.addEventListener('pointerdown',event=>{outside=test(event);});
  dialog.addEventListener('click',event=>{if(outside&&test(event)) dialog.close();outside=false;});
}
const modal=document.querySelector('#modal');
export function showModal(title,construct,{wide=false}={}) {
  if(modal.open) modal.close();
  modal.classList.toggle('wide',wide);
  const content=node('div',{class:'modal-content'});
  const close=()=>modal.close();
  modal.replaceChildren(node('header',{class:'panel-head'},node('h2',{id:'modal-title'},title),iconButton('x','Fermer',close)),content);
  construct(content,close);
  modal.showModal();
  return close;
}
const toast=document.querySelector('#toast');
let timer;
export function notice(message,undo) {
  toast.querySelector('span').textContent=message;
  const control=toast.querySelector('button');
  control.hidden=!undo;
  control.onclick=undo?async()=>{
    toast.hidden=true;
    try { await undo(); } catch(error) { report(error); }
  }:null;
  toast.hidden=false;
  clearTimeout(timer);
  timer=setTimeout(()=>{toast.hidden=true;},undo?11_000:4700);
}
export function report(error) {
  const message=error?.name==='QuotaExceededError'?'Espace local insuffisant. La modification a été annulée.':error?.message||'Une erreur est survenue.';
  const active=[...document.querySelectorAll('dialog[open]')].at(-1);
  if(!active) {notice(message);return;}
  let alert=active.querySelector('[data-error]');
  if(!alert) {
    alert=node('p',{role:'alert',class:'dialog-error','data-error':''});
    active.querySelector('.modal-content,.panel-content')?.prepend(alert);
  }
  alert.textContent=message;
  alert.scrollIntoView({block:'nearest'});

}
export const guard=fn=>async(...args)=>{try {return await fn(...args);} catch(error){report(error);}};
export function onSubmit(form,submit) {
  form.addEventListener('submit',event=>{event.preventDefault();guard(submit)(event);});
  return form;
}
export function confirmation(title,message,commit,label='Confirmer') {
  showModal(title,(body,close)=>{
    body.append(node('p',{},message),node('div',{class:'form-actions'},
      button('Annuler',close),button(label,guard(async()=>{await commit();close();}),{kind:'danger'})));
  });
}
if(modal) bindOutside(modal);
