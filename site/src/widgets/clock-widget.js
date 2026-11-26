import {field,input,node,small} from '../ui/dom.js';

export function clockWidget(container,widget) {
  const output=node('time',{class:'clock-time'});
  const date=small('');
  const time=new Intl.DateTimeFormat('fr-CA',{hour:'2-digit',minute:'2-digit',...(widget.config.seconds?{second:'2-digit'}:{})});
  const fmt=new Intl.DateTimeFormat('fr-CA',{dateStyle:'full'});
  const refresh=()=>{
    if(document.hidden)return;
    const now=new Date();
    output.dateTime=now.toISOString();
    output.textContent=time.format(now);
    date.textContent=fmt.format(now);
  };
  refresh();
  container.append(node('div',{class:'clock-face'},output,widget.config.date&&date));
  return {refresh};
}
export function clockConfig(body,c) {
  const seconds=input('checkbox',{checked:c.seconds});
  const date=input('checkbox',{checked:c.date});
  body.append(field('Afficher les secondes',seconds),field('Afficher la date',date));
  return ()=>({seconds:seconds.checked,date:date.checked});
}
