import {test,expect} from '@playwright/test';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {once} from 'node:events';
import {tab,widget} from './helpers.js';

test('the update page replaces a waiting worker while the old tab stays open',async({page,context})=>{
  const root=new URL('../dist/',import.meta.url);
  const prefix='/mha-start/';
  const mime={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
  let legacy=true;
  const server=createServer(async(req,res)=>{
    try {
      const pathname=new URL(req.url,'http://localhost').pathname;
      if(!pathname.startsWith(prefix)) {res.writeHead(404).end();return;}
      const path=pathname.slice(prefix.length)||'index.html';
      let body=await readFile(new URL(path,root));
      if(legacy&&path==='index.html')body=body.toString().replace('<title>MHA Start</title>','<title>Ancienne version</title>');
      if(legacy&&path==='sw.js')body=body.toString().replace(/pathname \+ ':[a-f0-9]+'/, "pathname + ':legacy'");
      res.writeHead(200,{'Content-Type':mime[path.split('.').at(-1)]??'application/octet-stream','Cache-Control':'no-store'});
      res.end(body);
    } catch {res.writeHead(404).end();}
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url='http://127.0.0.1:'+server.address().port+prefix;
  try {
    await page.goto(url);
    await expect(page).toHaveTitle('Ancienne version');
    await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
    const note=widget(page,'notes');
    await note.getByRole('button',{name:'Nouvelle note'}).click();
    await note.getByRole('textbox',{name:'Titre de la note'}).fill('Note à conserver');
    await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mha-start:change')??'{}').revision)).toBe(2);

    legacy=false;
    await page.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});
    await expect.poll(()=>page.evaluate(async()=>Boolean((await navigator.serviceWorker.getRegistration()).waiting))).toBe(true);
    await page.reload();
    await expect(page).toHaveTitle('Ancienne version');

    const update=await context.newPage();
    await update.goto(url+'mise-a-jour.html');
    await expect(update).toHaveURL(url);
    await expect(update).toHaveTitle('MHA Start');
    await expect(page).toHaveTitle('Ancienne version');
    await expect(widget(update,'notes').getByRole('textbox',{name:'Titre de la note'})).toHaveValue('Note à conserver');
    await (await tab(update,'Disposition')).getByRole('button',{name:'Modifier la disposition'}).click();
    await widget(update,'weather').getByRole('button',{name:'Déplacer Météo',exact:true}).press('ArrowRight');
    await expect(widget(update,'weather')).toHaveCSS('grid-column-start','2');
    await update.reload();
    await expect(widget(update,'weather')).toHaveCSS('grid-column-start','2');
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
