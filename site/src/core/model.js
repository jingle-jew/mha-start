export const VERSION = 1;
export const THEME_NAMES = {
  lavande: ['Lavande','#dbcae8','#59456d'], foret: ['Forêt','#b0c9b5','#385843'],
  bleu: ['Bleu','#b5d1e7','#334e67'], neutre: ['Neutre','#c1cbd2','#3a454f'],
  kaki: ['Jaune / Kaki','#d1c99c','#565638'], orange: ['Orangé','#e6b9a1','#644038'],
  rose: ['Rouge / Rosé','#e2b4c9','#5d374d'], sable: ['Sable / Brun','#d8c2ae','#59443a'],
};
export const WIDGETS = {
  weather: { name:'Météo', icon:'cloud-sun', min:[4,2], max:[12,5], size:[4,3], refresh:20*60_000,
    config:{ city:'', lat:null, lon:null, units:'celsius', hourly:true, daily:true, wind:true, feels:true } },
  notes: { name:'Notes', icon:'notebook-pen', min:[3,2], max:[12,7], size:[4,3], config:{} },
  tasks: { name:'À faire', icon:'list-checks', min:[3,2], max:[12,7], size:[4,3], config:{ showDone:true } },
  github: { name:'GitHub', icon:'git-pull-request', min:[4,2], max:[12,7], size:[4,3], refresh:15*60_000,
    config:{ owner:'', repos:[], type:'all', label:'', connected:false } },
  clock: { name:'Horloge', icon:'clock-3', min:[3,2], max:[12,4], size:[4,2], refresh:1_000, config:{ seconds:false, date:true } },
};
export const APPEARANCE = {
  theme:'bleu', mode:'auto', accent:'', tint:'', blur:22, opacity:67, strength:13,
  wallpaper:'', dominant:'', x:50, y:50, zoom:100, brightness:100, saturation:100, veil:0,
};
export const SECTIONS = ['favorites','widgets'];
export const STARTER_ICONS = ['github','book-open','file-text','layers','compass','film','cloud-sun','map'];
export const DEFAULT_LIST = { id:'inbox', name:'Ma liste' };
export const uid = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), v=>v.toString(16).padStart(2,'0')).join('');
const starter = [
  ['GitHub','https://github.com/','github'], ['Wikipédia','https://fr.wikipedia.org/','book-open'],
  ['Apple','https://www.apple.com/ca/fr/','compass'], ['MDN','https://developer.mozilla.org/fr/','file-text'],
  ['YouTube','https://www.youtube.com/','film'], ['Cartes','https://www.openstreetmap.org/','map'],
  ['Radio-Canada','https://ici.radio-canada.ca/','layers'], ['MétéoCAN','https://meteo.gc.ca/','cloud-sun'],
];
const makeWidget = (type,index) => ({
  id:'initial-'+type, type, title:'', config: structuredClone(WIDGETS[type].config),
  layouts:{12:{x:index*4,y:0,w:4,h:3},8:{x:index%2*4,y:Math.floor(index/2)*3,w:4,h:3},4:{x:0,y:index*3,w:4,h:3}},
});
export function defaults() {
  return {
    version:VERSION, revision:0, appearance:{...APPEARANCE},
    favorites:starter.map(([name,url,icon],i)=>({id:'starter-'+i,name,url,icon,image:'',group:'',newTab:false})),
    groups:[], widgets:['weather','notes','tasks'].map(makeWidget),
    sections:SECTIONS.map(id=>({id,visible:true,placement:'full'})), notes:[], lists:[{...DEFAULT_LIST}], tasks:[],
  };
}
export const string = (v,n=200) => typeof v==='string' ? v.slice(0,n) : '';
export const number = (v,min,max,def) => Number.isFinite(v) ? Math.min(max,Math.max(min,v)) : def;
const integer = (v,min,max,def) => Math.round(number(v,min,max,def));
export const hex = v => typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v) ? v : '';
export const validId = v => typeof v==='string' && /^[a-z0-9][a-z0-9_-]{0,99}$/i.test(v) ? v : '';
const object = v => v && typeof v==='object' && !Array.isArray(v) ? v : {};
const oneOf = (arr,v,def) => arr.includes(v) ? v : def;
export function safeUrl(v) {
  try {
    const url = new URL(string(v,4096).trim());
    if (['http:','https:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch { /* Invalid URL. */ }
  return '';
}
export const repoName = v => typeof v==='string' && /^[a-z0-9-]{1,39}\/[a-z0-9_.-]{1,100}$/i.test(v) && !/\/\.{1,2}$/.test(v) ? v : '';
export const ownerName = v => typeof v==='string' && /^[a-z0-9-]{1,39}$/i.test(v) ? v : '';
function date(v) {
  if(typeof v!=='string'||!/^\d{4}-\d\d-\d\d$/.test(v))return '';
  const time=new Date(v+'T00:00:00.000Z');
  return Number.isFinite(time.getTime())&&time.toISOString().startsWith(v+'T')?v:'';
}
const bool = (v,def=false) => typeof v==='boolean' ? v : def;
const timestamp = v => number(v,0,8.64e15,0);
function rows(values, mapper, max=1000) {
  const result = [], seen = new Set();
  if (!Array.isArray(values)) return result;
  for (const value of values.slice(0,max)) {
    const raw = object(value);
    const id = validId(raw.id);
    if (!id || seen.has(id)) continue;
    const output = mapper(raw,{id});
    if (output) { result.push(output); seen.add(id); }
  }
  return result;
}
export function cleanAppearance(raw) {
  const a = object(raw);
  return {
    theme:Object.hasOwn(THEME_NAMES,a.theme) ? a.theme : APPEARANCE.theme,
    mode:oneOf(['auto','light','dark'],a.mode,'auto'), accent:hex(a.accent), tint:hex(a.tint),
    blur:number(a.blur,0,36,22), opacity:number(a.opacity,57,97,67), strength:number(a.strength,0,32,13),
    wallpaper:validId(a.wallpaper), dominant:hex(a.dominant),
    x:number(a.x,0,100,50), y:number(a.y,0,100,50), zoom:number(a.zoom,100,220,100),
    brightness:number(a.brightness,35,140,100), saturation:number(a.saturation,0,170,100), veil:number(a.veil,-65,65,0),
  };
}
function widgetConfig(type,raw) {
  const c = object(raw);
  if (type==='weather') return {
    city:string(c.city), lat:number(c.lat,-90,90,null), lon:number(c.lon,-180,180,null),
    units:oneOf(['celsius','fahrenheit'],c.units,'celsius'), hourly:bool(c.hourly,true), daily:bool(c.daily,true),
    wind:bool(c.wind,true), feels:bool(c.feels,true),
  };
  if (type==='github') return {
    owner:ownerName(c.owner), repos:[...new Set(Array.isArray(c.repos) ? c.repos.map(repoName).filter(Boolean).slice(0,5) : [])],
    type:oneOf(['all','issues','pulls'],c.type,'all'), label:string(c.label,60), connected:bool(c.connected),
  };
  if (type==='tasks') return {showDone:bool(c.showDone,true)};
  if (type==='clock') return {seconds:bool(c.seconds),date:bool(c.date,true)};
  return {};
}
function cleanWidget(w,out) {
  if (!Object.hasOwn(WIDGETS,w.type)) return null;
  const {size,min,max} = WIDGETS[w.type];
  const layouts = {};
  for (const cols of [4,8,12]) {
    const raw = object(w.layouts?.[cols]);
    if (!Object.keys(raw).length) continue;
    const width = integer(raw.w,min[0],Math.min(max[0],cols),Math.min(size[0],cols));
    layouts[cols] = {x:integer(raw.x,0,cols-width,0),y:integer(raw.y,0,500,0),w:width,h:integer(raw.h,min[1],max[1],size[1])};
  }
  return {...out,type:w.type,title:string(w.title,90),layouts,config:widgetConfig(w.type,w.config)};
}
export function cleanState(raw) {
  if (!raw || raw.version !== VERSION) throw new Error('Version de données incompatible.');
  const groups = rows(raw.groups,(v,o)=>({...o,name:string(v.name,90)}),100);
  const favorites = rows(raw.favorites,(v,o)=>{
    const url=safeUrl(v.url), name=string(v.name,130);
    if (!url || !name) return null;
    return {...o,url,name,group:groups.some(g=>g.id===v.group)?v.group:'',icon:oneOf(STARTER_ICONS,v.icon,''),image:validId(v.image),newTab:bool(v.newTab)};
  });
  const widgets = rows(raw.widgets,cleanWidget,40);
  const lists = rows(raw.lists,(v,o)=>({...o,name:string(v.name,90)||'Liste'}),100);
  if (!lists.length) lists.push({...DEFAULT_LIST});
  const notes = rows(raw.notes,(v,o)=>({...o,widget:validId(v.widget),title:string(v.title,160),body:string(v.body,80_000),pinned:bool(v.pinned),updated:timestamp(v.updated)}));
  const tasks = rows(raw.tasks,(v,o)=>({
    ...o,list:lists.some(l=>l.id===v.list)?v.list:lists[0].id,text:string(v.text,1500),done:bool(v.done),
    due:date(v.due),priority:oneOf(['','low','medium','high'],v.priority,''),updated:timestamp(v.updated),
  }),3000);
  const sections = rows(raw.sections,(v,o)=>SECTIONS.includes(v.id)?{...o,visible:bool(v.visible,true),placement:oneOf(['full','left','right'],v.placement,'full')}:null,2);
  for (const id of SECTIONS) if (!sections.some(s=>s.id===id)) sections.push({id,visible:true,placement:'full'});
  return {version:VERSION,revision:integer(raw.revision,0,Number.MAX_SAFE_INTEGER,0),appearance:cleanAppearance(raw.appearance),groups,favorites,widgets,notes,lists,tasks,sections};
}
export function moveItem(array,id,beforeId) {
  const from = array.findIndex(item=>item.id===id);
  if (from<0 || id===beforeId) return;
  const [item] = array.splice(from,1);
  const index = array.findIndex(value=>value.id===beforeId);
  array.splice(index<0?array.length:index,0,item);
}
export function newWidget(type) {
  const definition=WIDGETS[type];
  return {id:uid(),type,title:'',layouts:{},config:structuredClone(definition.config)};
}
