import {getState,readImage,update} from '../core/storage.js';
import {APPEARANCE,THEME_NAMES} from '../core/model.js';
import {contrast,mix,optimizeImage,readableAccent} from '../core/images.js';
import {button,field,guard,input,node,select,small} from './dom.js';

const root=document.documentElement;
const system=matchMedia('(prefers-color-scheme: dark)');
const wallpaper=document.querySelector('#wallpaper-image');
let shownId, objectUrl, pendingId;
export async function applyAppearance(a) {
  const dark=a.mode==='dark'||(a.mode==='auto'&&system.matches);
  root.dataset.theme=a.theme;
  root.dataset.mode=a.mode;
  root.dataset.resolved=dark?'dark':'light';
  root.style.setProperty('--mha-blur-primary',a.blur+'px');
  root.classList.toggle('custom-wallpaper',Boolean(a.wallpaper));
  root.style.setProperty('--mha-tint-strength',a.strength+'%');
  root.style.setProperty('--wallpaper-x',a.x+'%');
  root.style.setProperty('--wallpaper-y',a.y+'%');
  root.style.setProperty('--wallpaper-zoom',a.zoom/100);
  root.style.setProperty('--wallpaper-light',a.brightness/100);
  root.style.setProperty('--wallpaper-saturation',a.saturation/100);
  root.style.setProperty('--wallpaper-veil',a.wallpaper && a.veil ? 'rgb('+(a.veil>0?'255 255 255':'0 0 0')+' / '+Math.abs(a.veil)+'%)':'transparent');
  const palette=getComputedStyle(root);
  const paper=palette.getPropertyValue('--paper').trim();
  const base=palette.getPropertyValue('--accent').trim();
  const dim=palette.getPropertyValue('--muted').trim();
  const fallbackTint=palette.getPropertyValue('--tint').trim();
  let tint=a.tint||(a.wallpaper&&a.dominant)||fallbackTint;
  const backdrop=a.wallpaper?(dark?'#ffffff':'#000000'):palette.getPropertyValue('--ridge-d').trim();
  let opacity=Math.max(a.wallpaper?73:57,a.opacity)/100;
  let material=mix(paper,tint,a.strength/100);
  for(let step=0;step<42&&contrast(dim,mix(backdrop,material,opacity))<4.5;step++) {
    if(opacity<.96)opacity=Math.min(.99,opacity+.02);
    else {tint=mix(tint,paper,.14);material=mix(paper,tint,a.strength/100);}
  }
  const surface=mix(backdrop,material,opacity);
  const calculated=a.accent||(a.wallpaper&&a.dominant?mix(base,a.dominant,.56):base);
  const accent=readableAccent(calculated,surface,dark);
  const accentInk=contrast(accent,'#ffffff')>contrast(accent,'#101018')?'#ffffff':'#101018';
  root.style.setProperty('--mha-glass-opacity',Math.round(opacity*100)+'%');
  root.style.setProperty('--mha-accent',accent);
  root.style.setProperty('--accent-ink',accentInk);
  root.style.setProperty('--mha-glass-tint',tint);
  if(!a.wallpaper) root.style.removeProperty('--wallpaper-placeholder');
  if(a.wallpaper===shownId) {pendingId=undefined;return;}
  if(a.wallpaper===pendingId)return;
  pendingId=a.wallpaper;
  try {
    const blob=await readImage(a.wallpaper);
    if(a.wallpaper!==pendingId) return;
    if(objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl=blob?URL.createObjectURL(blob):null;
    wallpaper.style.backgroundImage=objectUrl?'url("'+objectUrl+'")':'none';
    shownId=a.wallpaper;
  } finally { if(a.wallpaper===pendingId) pendingId=undefined; }
}
const respond=()=>guard(()=>applyAppearance(getState().appearance))();
if(system.addEventListener) system.addEventListener('change',respond);
else system.addListener(respond);
const save=(key,value)=>update(d=>{d.appearance[key]=value;},{change:{part:'appearance'}});
function range(label,key,min,max,step=1,suffix='%') {
  const a=getState().appearance;
  const display=node('output',{},a[key]+suffix);
  const control=input('range',{min,max,step,value:a[key],events:{
    input:event=>{
      const value=Number(event.target.value);
      display.value=value+suffix;
      guard(()=>applyAppearance({...getState().appearance,[key]:value}))();
    },
    change:guard(event=>save(key,Number(event.target.value))),
  }});
  return field(node('span',{},label,' · ',display),control);
}
function colorControl(label,key) {
  const manual=getState().appearance[key];
  const container=node('div',{class:'form-stack'});
  const prop=key==='accent'?'--mha-accent':'--mha-glass-tint';
  const sample=getComputedStyle(root).getPropertyValue(prop).trim();
  const fallback=getComputedStyle(root).getPropertyValue('--tint').trim();
  const picker=input('color',{value:manual||(/^#\w{6}$/.test(sample)?sample:fallback),disabled:!manual,
    events:{input:event=>guard(()=>applyAppearance({...getState().appearance,[key]:event.target.value}))(),change:guard(event=>save(key,event.target.value))}});
  const auto=input('checkbox',{checked:!manual,events:{change:guard(event=>{
    picker.disabled=event.target.checked;
    return save(key,event.target.checked?'':picker.value);
  })}});
  container.append(field(label+' automatique',auto),field(label+' personnalisé',picker));
  return container;
}
export function appearancePanel(body) {
  const a=getState().appearance;
  const themes=node('div',{class:'theme-options',role:'group','aria-label':'Palette'});
  for(const [id,[name,light,dark]] of Object.entries(THEME_NAMES)) {
    const option=node('button',{type:'button',class:'theme-option','aria-pressed':String(a.theme===id),events:{click:guard(async()=>{
      await save('theme',id);
      for(const sibling of themes.children) sibling.setAttribute('aria-pressed',String(sibling===option));
    })}},node('span',{class:'theme-preview',style:{'--preview-light':light,'--preview-dark':dark},'aria-hidden':'true'}),name);
    themes.append(option);
  }
  const bgControls=node('div',{class:'form-stack'});
  const syncWallpaper=()=>{
    bgControls.replaceChildren();
    if(!getState().appearance.wallpaper) return;
    bgControls.append(range('Position horizontale','x',0,100),range('Position verticale','y',0,100),
      range('Zoom','zoom',100,220),range('Luminosité','brightness',35,140),range('Saturation','saturation',0,170),
      range('Voile sombre à lumineux','veil',-65,65),
      button('Rétablir le fond du thème',guard(async()=>{
        await update(d=>{for(const key of ['wallpaper','dominant','x','y','zoom','brightness','saturation','veil']) d.appearance[key]=APPEARANCE[key];},{change:{part:'appearance',removedImage:true}});
        syncWallpaper();
      }),{symbol:'undo-2'}));
  };
  syncWallpaper();
  const photo=input('file',{accept:'image/png,image/jpeg,image/webp,image/gif,image/avif',
    events:{change:guard(async event=>{
      const [file]=event.target.files;
      if(!file) return;
      let image;
      try {image=await optimizeImage(file);} finally {event.target.value='';}
      const {id,blob,dominant}=image;
      await update(d=>{d.appearance={...d.appearance,wallpaper:id,dominant,x:50,y:50,zoom:100,brightness:100,saturation:100,veil:0};},
        {images:[[id,blob]],change:{part:'appearance'}});
      syncWallpaper();
    })}});
  body.append(node('h3',{},'Palette'),themes,field('Mode',select([['auto','Automatique'],['light','Clair'],['dark','Sombre']],a.mode,{
    events:{change:guard(event=>save('mode',event.target.value))}})),
    node('details',{},node('summary',{},'Couleurs et matériaux'),
      node('div',{class:'form-stack'},colorControl('Accent','accent'),colorControl('Verre','tint'),
        range('Intensité de la teinte','strength',0,32),range('Flou','blur',0,36,1,' px'),range('Opacité','opacity',57,97))),
    node('details',{open:Boolean(a.wallpaper)},node('summary',{},'Arrière-plan'),
      node('div',{class:'form-stack'},field('Importer une image',photo),small('L’image est optimisée et conservée dans ce navigateur.'),bgControls)),
    button('Rétablir l’apparence',guard(async()=>{
      await update(d=>{d.appearance={...APPEARANCE};},{change:{part:'appearance',removedImage:true}});
      body.replaceChildren(); appearancePanel(body);
    }),{symbol:'rotate-ccw'}));
}
