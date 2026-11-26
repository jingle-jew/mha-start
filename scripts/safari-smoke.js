import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';

const url=process.argv[2]??'http://127.0.0.1:4760/mha-start/';
const driverUrl=process.env.MHA_SAFARI_DRIVER??'http://127.0.0.1:4762';
const driver=process.env.MHA_SAFARI_DRIVER?null:spawn('/usr/bin/safaridriver',['--port',new URL(driverUrl).port],{stdio:'ignore'});
const origin=new URL(url);
if(!['127.0.0.1','localhost'].includes(origin.hostname)&&origin.protocol!=='https:') {
  driver?.kill();
  throw new Error('Utilisez une adresse locale ou HTTPS.');
}

async function call(path,{method='GET',body}={}) {
  const response=await fetch(driverUrl+path,{method,headers:{'Content-Type':'application/json'},
    body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(28_000)});
  const {value}=await response.json();
  if(!response.ok||value?.error)throw new Error(value?.message??'WebDriver · HTTP '+response.status);
  return value;
}
let session;
try {
  for(let i=0;i<40;i++) {
    try {await call('/status');break;} catch(error){if(i===39)throw error;await delay(100);}
  }
  session=await call('/session',{method:'POST',body:{capabilities:{alwaysMatch:{browserName:'Safari'}}}});
  const path='/session/'+session.sessionId;
  const post=(suffix,body)=>call(path+suffix,{method:'POST',body});
  const evaluate=(script,...args)=>post('/execute/sync',{script,args});
  const select=selector=>post('/element',{using:'css selector',value:selector}).then(result=>result['element-6066-11e4-a52e-4f735466cecf']);
  const click=async selector=>post('/element/'+await select(selector)+'/click',{});
  const poll=async(script,description)=>{
    for(let i=0;i<36;i++) {
      if(await evaluate(script))return;
      await delay(250);
    }
    throw new Error(description);
  };
  await post('/url',{url});
  await poll("return document.querySelectorAll('[data-widget]').length>0",'La grille a échoué au chargement.');
  const basic=await evaluate("return {title:document.title, grid:getComputedStyle(document.querySelector('.widget-grid')).display, icons:document.querySelectorAll('symbol').length, controls:CSS.supports('backdrop-filter','blur(3px)'), idb:!!indexedDB, cache:!!navigator.serviceWorker, channel:!!window.BroadcastChannel};");
  assert.equal(basic.title,'MHA Start');
  assert.equal(basic.grid,'grid');
  assert.ok(basic.icons>30&&basic.controls&&basic.idb&&basic.cache);
  await click('#settings-toggle');
  await click('[data-settings-tab=appearance]');
  await click('.theme-option:nth-child(1)');
  await poll("return document.documentElement.dataset.theme==='lavande'",'Le thème n’a pas changé.');
  await click('#settings .panel-head button');
  await click('[aria-label="Nouvelle note"]');
  const note='Essai local Safari '+Date.now();
  await evaluate("const field=document.querySelector('[aria-label=\"Contenu de la note\"]'); field.value=arguments[0];field.dispatchEvent(new Event('input',{bubbles:true}));return true;",note);
  await poll("return JSON.parse(localStorage.getItem('mha-start:change')||'{}').revision>=3",'La note n’a pas été enregistrée.');
  await post('/refresh',{});
  await poll('return document.querySelector(\'[aria-label="Contenu de la note"]\')?.value?.startsWith("Essai local Safari");','La note a disparu au rechargement.');
  await poll('return !!navigator.serviceWorker.controller;','Le Service Worker ne contrôle pas la page.');
  if(process.env.MHA_SAFARI_SCREENSHOT) {
    const {writeFile}=await import('node:fs/promises');
    await writeFile(process.env.MHA_SAFARI_SCREENSHOT,Buffer.from(await call(path+'/screenshot'),'base64'));
  }
  console.log('Safari '+session.capabilities.browserVersion+' · verre, grille, icônes, thèmes, note persistée et Service Worker vérifiés.');
} catch(error) {
  console.error(error.message);
  process.exitCode=1;
} finally {
  if(session) await call('/session/'+session.sessionId,{method:'DELETE'}).catch(()=>{});
  driver?.kill();
}
