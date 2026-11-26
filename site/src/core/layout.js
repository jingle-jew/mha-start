import {WIDGETS} from './model.js';

export const overlaps=(a,b)=>a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y;
export const bottom=rects=>Math.max(0,...Object.values(rects).map(rect=>rect.y+rect.h));
const fit=(item,wanted,cols)=>{
  const {min,max,size}=WIDGETS[item.type];
  const w=Math.max(min[0],Math.min(cols,max[0],wanted?.w??size[0]));
  const h=Math.max(min[1],Math.min(max[1],wanted?.h??size[1]));
  return {x:Math.max(0,Math.min(cols-w,wanted?.x??0)),y:Math.max(0,Math.min(500,wanted?.y??0)),w,h};
};
function firstAvailable(shape,placed,cols) {
  const inner=Object.values(placed);
  const end=bottom(placed);
  for(let y=0;y<=end;y++) for(let x=0;x<=cols-shape.w;x++) {
    const rect={...shape,x,y};
    if(!inner.some(other=>overlaps(rect,other))) return rect;
  }
  return {...shape,x:0,y:end};
}
export function arrange(widgets,cols,selected,desired) {
  const placed=Object.create(null);
  const valid=widgets.find(widget=>widget.id===selected);
  if(valid) placed[selected]=fit(valid,desired,cols);
  for (const widget of widgets) {
    if(widget.id===selected) continue;
    const existing=widget.layouts[cols];
    const candidate=fit(widget,existing,cols);
    if(!existing) { placed[widget.id]=firstAvailable(candidate,placed,cols); continue; }
    while(Object.values(placed).some(other=>overlaps(candidate,other))) candidate.y++;
    placed[widget.id]=candidate;
  }
  return placed;
}
export function assignLayout(widgets,cols,id,rect) {
  const result=arrange(widgets,cols,id,rect);
  for(const widget of widgets) widget.layouts[cols]=result[widget.id];
}
