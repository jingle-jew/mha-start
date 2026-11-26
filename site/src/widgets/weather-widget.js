import {WIDGETS,string} from '../core/model.js';
import {button,empty,external,field,guard,icon,iconButton,input,node,onSubmit,select,small} from '../ui/dom.js';
import {cachedFetch,getJSON,timeLabel} from './network.js';

function condition(code,day=true) {
  if(!Number.isFinite(code))return ['cloud','Conditions inconnues'];
  if(code===0)return [day?'sun':'moon','Dégagé'];
  if(code<=3)return [code===3?'cloud':'cloud-sun',code===3?'Couvert':'Partiellement nuageux'];
  if(code<=48)return ['cloud-fog','Brouillard'];
  if(code<=57)return ['cloud-rain','Bruine'];
  if(code<=67)return ['cloud-rain','Pluie'];
  if(code<=77)return ['cloud-snow','Neige'];
  if(code<=82)return ['cloud-rain','Averses'];
  if(code<=86)return ['cloud-snow','Averses de neige'];
  return ['cloud-lightning','Orage'];
}
const temp=n=>Number.isFinite(n)?Math.round(n)+'°':'—';
function numberAt(array,i){return Number.isFinite(array?.[i])?array[i]:null;}
function forecastURL(c) {
  const url=new URL('https://api.open-meteo.com/v1/forecast');
  url.search=new URLSearchParams({latitude:c.lat,longitude:c.lon,temperature_unit:c.units,timezone:'auto',forecast_days:5,
    current:'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day',
    hourly:'temperature_2m,precipitation_probability,weather_code',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'}).toString();
  return url;
}
async function fetchWeather(c) {
  const data=await getJSON(forecastURL(c));
  if(!Number.isFinite(data?.current?.temperature_2m)||typeof data.current.time!=='string') throw new Error('Données météo illisibles.');
  const {current,hourly,daily}=data;
  const start=Math.max(0,(Array.isArray(hourly?.time)?hourly.time:[]).findIndex(t=>typeof t==='string'&&t>=current.time.slice(0,13)+':00'));
  return {
    now:{temp:current.temperature_2m,feels:current.apparent_temperature,code:current.weather_code,day:current.is_day,wind:current.wind_speed_10m},
    hours:(Array.isArray(hourly?.time)?hourly.time:[]).slice(start,start+8).flatMap((time,index)=>
      typeof time==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(time)?[{
        time:time.slice(11,16),temp:numberAt(hourly.temperature_2m,start+index),
        rain:numberAt(hourly.precipitation_probability,start+index),code:numberAt(hourly.weather_code,start+index),
      }]:[]),
    days:(Array.isArray(daily?.time)?daily.time:[]).slice(0,5).flatMap((date,index)=>
      typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(new Date(date+'T12:00').getTime())?[{
        date,code:numberAt(daily.weather_code,index),high:numberAt(daily.temperature_2m_max,index),
        low:numberAt(daily.temperature_2m_min,index),rain:numberAt(daily.precipitation_probability_max,index),
      }]:[]),
  };
}
function renderWeather(container,c,data,status,config) {
  if(status.loading) {
    container.replaceChildren(node('div',{class:'skeleton','aria-hidden':'true'},node('span'),node('span'),node('span')),small('Actualisation météo…'));
    return;
  }
  if(!data) {
    container.replaceChildren(empty('circle-alert','Météo indisponible',status.error,button('Réessayer',()=>config(true))));
    return;
  }
  const [symbol,label]=condition(data.now.code,Boolean(data.now.day));
  const city=node('span',{class:'weather-city'},icon('map-pin'),c.city||'Position actuelle');
  const low=data.days[0]?.low, high=data.days[0]?.high;
  const conditions=node('div',{class:'weather-current'},node('div',{},city,node('div',{class:'temperature'},temp(data.now.temp),
    node('span',{},c.units==='fahrenheit'?'F':'C'))),node('div',{class:'weather-condition'},icon(symbol),node('span',{},label)));
  const extra=[Number.isFinite(high)&&'Max. '+temp(high),Number.isFinite(low)&&'Min. '+temp(low),
    c.feels&&Number.isFinite(data.now.feels)&&'Ressenti '+temp(data.now.feels),
    c.wind&&Number.isFinite(data.now.wind)&&'Vent '+Math.round(data.now.wind)+' km/h'].filter(Boolean);
  const precip=Number.isFinite(data.hours[0]?.rain)?data.hours[0].rain:null;
  if(precip!==null)extra.push('Précip. '+precip+' %');
  const forecast=node('div',{class:'forecast'},
    c.hourly&&data.hours.length>0&&node('div',{class:'weather-hours','aria-label':'Prévisions horaires'},data.hours.map(hour=>
      node('div',{class:'weather-hour'},hour.time,icon(condition(hour.code)[0]),node('strong',{},temp(hour.temp)),hour.rain!==null&&node('small',{},hour.rain+' %')))),
    c.daily&&data.days.length>0&&node('div',{class:'weather-days','aria-label':'Prévisions sur cinq jours'},data.days.map(day=>{
      const date=new Intl.DateTimeFormat('fr-CA',{weekday:'short'}).format(new Date(day.date+'T12:00'));
      return node('div',{class:'weather-day'},node('span',{},date),icon(condition(day.code)[0]),
        node('span',{},day.rain===null?'—':day.rain+' %'),node('span',{},temp(day.low)+' / '+temp(day.high)));
    })));
  const footer=node('p',{class:'status-line'},status.stale?'Données en cache · ':'',status.at?timeLabel(status.at)+' · ':'',external('Open-Meteo','https://open-meteo.com/'),
    status.error&&node('span',{class:'error'},' · '+status.error));
  container.replaceChildren(conditions,small(extra.join('  ·  ')),footer,forecast);
}
export function weatherWidget(container,widget,context) {
  const c=widget.config;
  if(c.lat===null||c.lon===null) {
    container.append(empty('cloud-sun','Votre météo','Choisissez une ville pour voir les prévisions.',
      button('Choisir une ville',()=>context.configure(widget),{symbol:'map-pin'})));
    return {};
  }
  const refresh=(force=false)=>cachedFetch({key:'weather:'+c.lat+':'+c.lon+':'+c.units,ttl:WIDGETS.weather.refresh,force,
    fetcher:()=>fetchWeather(c),render:(data,status)=>{if(container.isConnected) renderWeather(container,c,data,status,refresh);}});
  queueMicrotask(()=>refresh());
  return {actions:[iconButton('rotate-ccw','Actualiser la météo',()=>refresh(true))],refresh};
}
export function weatherConfig(body,c) {
  const fields=node('div',{class:'form-stack'});
  const query=input('search',{placeholder:'Rechercher une ville…','aria-label':'Rechercher une ville',maxLength:120});
  const results=node('div',{class:'form-stack'});
  const chosen=small(c.city||'Aucune ville sélectionnée.');
  chosen.setAttribute('role','status');
  let place={city:c.city,lat:c.lat,lon:c.lon};
  let generation=0;
  const set=next=>{generation++;place=next;chosen.textContent=next.city;results.replaceChildren();};
  const search=guard(async()=>{
    const value=query.value.trim();
    if(value.length<2){chosen.textContent='Saisissez au moins deux caractères.';return;}
    const tag=++generation;
    results.replaceChildren(small('Recherche…'));
    const url=new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.search=new URLSearchParams({name:value,count:'7',language:'fr'}).toString();
    try {
      const data=await getJSON(url);
      if(tag!==generation)return;
      const cities=(Array.isArray(data?.results)?data.results:[]).slice(0,7).filter(row=>Number.isFinite(row.latitude)&&Number.isFinite(row.longitude));
      results.replaceChildren(...cities.map(city=>{
        const name=[city.name,city.admin1,city.country].filter(v=>typeof v==='string'&&v).join(', ');
        return button(name,()=>set({city:string(name),lat:city.latitude,lon:city.longitude}),{symbol:'map-pin'});
      }));
      if(!cities.length)results.append(small('Aucune ville trouvée.'));
    } catch(error) {if(tag===generation)results.replaceChildren(small(error.message,'small error'));}
  });
  query.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();search();}});
  const geo=button('Utiliser ma position',()=>{
    if(!navigator.geolocation) {results.replaceChildren(small('Géolocalisation indisponible. Recherchez une ville.'));return;}
    const tag=++generation;
    results.replaceChildren(small('Demande de position au navigateur…'));
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(tag===generation)set({city:'Position actuelle',lat:Number(coords.latitude.toFixed(2)),lon:Number(coords.longitude.toFixed(2))});
    },error=>{if(tag===generation)results.replaceChildren(small(error.code===1?'Position refusée. Recherchez une ville.':'Position indisponible. Recherchez une ville.'));},
    {timeout:10_000,maximumAge:300_000});
  },{symbol:'locate-fixed'});
  const units=select([['celsius','Celsius (°C)'],['fahrenheit','Fahrenheit (°F)']],c.units);
  const settings=[['feels','Ressenti'],['wind','Vent'],['hourly','Prévisions horaires'],['daily','Prévisions sur cinq jours']];
  const controls=settings.map(([key,label])=>[key,label,input('checkbox',{checked:c[key]})]);
  fields.append(node('div',{class:'inline-form'},query,iconButton('search','Chercher',search)),geo,results,chosen,
    field('Unité de température',units),...controls.map(([,label,control])=>field(label,control)));
  body.append(fields);
  return ()=>({...place,units:units.value,...Object.fromEntries(controls.map(([key,,control])=>[key,control.checked]))});
}
