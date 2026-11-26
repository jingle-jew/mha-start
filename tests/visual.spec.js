import {test,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {closeSettings,configureWeather,mockNetwork,photo,ready,tab,widget} from './helpers.js';

test.skip(({browserName})=>browserName!=='webkit','Les captures de référence ciblent WebKit.');
test.use({reducedMotion:'reduce',timezoneId:'America/Toronto',locale:'fr-CA'});

const variants=[['Lavande','lavande'],['Forêt','foret'],['Bleu','bleu'],['Neutre','neutre'],['Jaune / Kaki','kaki'],
  ['Orangé','orange'],['Rouge / Rosé','rose'],['Sable / Brun','sable']];
async function capture(page,info,name) {
  const buffer=await page.screenshot({animations:'disabled',type:'jpeg',quality:83,fullPage:false,scale:'css'});
  const path=info.outputPath(name+'.jpg');
  await writeFile(path,buffer);
  if(process.env.MHA_REFERENCE_DIR) {
    await mkdir(process.env.MHA_REFERENCE_DIR,{recursive:true});
    await writeFile(process.env.MHA_REFERENCE_DIR+'/'+name+'.jpg',buffer);
  }
  if(process.env.MHA_COMPARE_REFERENCE==='1') expect(buffer).toMatchSnapshot(name+'.jpg',{maxDiffPixelRatio:.015});
  await info.attach(name,{path,contentType:'image/jpeg'});
  return {name,data:'data:image/jpeg;base64,'+buffer.toString('base64')};
}
test('visual reference for every palette and material fallback', async({page,context},info)=>{
  test.setTimeout(120_000);
  await page.clock.setFixedTime(new Date('2026-11-25T15:45:00Z'));
  await ready(page);
  const frames=[];
  for (const [label,id] of variants) {
    for (const mode of ['light','dark']) {
      const panel=await tab(page,'Apparence');
      await panel.getByRole('button',{name:label,exact:true}).click();
      await panel.getByLabel('Mode',{exact:true}).selectOption(mode);
      await expect(page.locator('html')).toHaveAttribute('data-theme',id);
      await expect(page.locator('html')).toHaveAttribute('data-resolved',mode);
      await closeSettings(page);
      const inks=await page.evaluate(async()=>{
        const {contrast}=await import('./src/core/images.js');
        const css=getComputedStyle(document.documentElement);
        const get=k=>css.getPropertyValue(k).trim();
        return [contrast(get('--ink'),get('--paper')),contrast(get('--muted'),get('--paper'))];
      });
      expect(Math.min(...inks)).toBeGreaterThanOrEqual(4.5);
      frames.push(await capture(page,info,id+'-'+mode));
    }
  }
  const contact=await context.newPage();
  await contact.setViewportSize({width:1344,height:1024});
  const samples=frames.map(f=>'<figure><img src="'+f.data+'" alt=""><figcaption>'+f.name+'</figcaption></figure>').join('');
  await contact.setContent('<!doctype html><meta charset="utf-8"><style>body{margin:16px;background:#eef1f5;color:#192c3e;font:14px system-ui;display:grid;grid-template-columns:repeat(4,1fr);gap:12px}figure{margin:0}img{display:block;width:100%;border-radius:8px}figcaption{padding:5px 0}</style>'+samples);
  await capture(contact,info,'palette-contact');
  await page.emulateMedia({contrast:'more'});
  await expect(widget(page,'weather')).toHaveCSS('backdrop-filter','none');
  await capture(page,info,'contraste-renforce');
});
test('visual reference for desktop, mobile, sidebar, image and editing',async({page,context},info)=>{
  await page.clock.setFixedTime(new Date('2026-11-25T15:45:00Z'));
  await ready(page);
  await capture(page,info,'accueil');
  await page.setViewportSize({width:1280,height:680});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollHeight)).toBe(680);
  await capture(page,info,'macbook-13');
  await page.setViewportSize({width:1600,height:1000});
  await capture(page,info,'grand-ecran');
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  await expect(page.locator('.widget-grid')).toHaveAttribute('data-columns','4');
  await expect(widget(page,'notes')).toHaveCSS('grid-row-start','4');
  await capture(page,info,'mobile');
  await page.setViewportSize({width:1280,height:800});
  const panel=await tab(page,'Apparence');
  await capture(page,info,'reglages');
  await panel.getByText('Arrière-plan',{exact:true}).click();
  await panel.getByLabel('Importer une image').setInputFiles(photo);
  await expect(page.locator('#wallpaper-image')).toHaveCSS('background-image',/blob:/);
  await capture(page,info,'fond-automatique');
  await panel.getByText('Couleurs et matériaux',{exact:true}).click();
  await panel.getByLabel('Accent automatique',{exact:true}).uncheck();
  await panel.getByLabel('Accent personnalisé',{exact:true}).evaluate(element=>{
    element.value='#153a61';
    element.dispatchEvent(new Event('input',{bubbles:true}));
    element.dispatchEvent(new Event('change',{bubbles:true}));
  });
  await expect(page.locator('html')).toHaveCSS('--mha-accent','#153a61');
  await closeSettings(page);
  await capture(page,info,'fond-personnalise');
  await (await tab(page,'Disposition')).getByRole('button',{name:'Modifier la disposition'}).click();
  await widget(page,'weather').getByRole('button',{name:'Redimensionner Météo'}).press('ArrowDown');
  await expect(widget(page,'weather')).toHaveCSS('grid-row-end','span 4');
  const handle=await widget(page,'weather').getByRole('button',{name:'Déplacer Météo',exact:true}).boundingBox();
  await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);
  await page.mouse.down();
  await page.mouse.move(handle.x+122,handle.y+handle.height/2,{steps:4});
  await expect(page.locator('.drop-preview')).toBeVisible();
  await capture(page,info,'edition');
  await page.mouse.up();
});
test('visual reference for integration loading, error and stale data',async({page,context},info)=>{
  await mockNetwork(page,{failure:true,delay:2400});
  await page.clock.setFixedTime(new Date('2026-11-25T15:45:00Z'));
  await ready(page);
  await configureWeather(page);
  await expect(widget(page,'weather').getByText('Actualisation météo…')).toBeVisible();
  await capture(page,info,'chargement');
  await expect(widget(page,'weather').getByText('Météo indisponible')).toBeVisible();
  await capture(page,info,'erreur');
  const otherContext=await context.browser().newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  try {
    const other=await otherContext.newPage();
    await other.clock.setFixedTime(new Date('2026-11-25T15:45:00Z'));
    await mockNetwork(other);
    await other.goto(page.url());
    await configureWeather(other);
    await expect(widget(other,'weather').locator('.weather-current')).toBeVisible();
    await expect.poll(()=>other.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
    await otherContext.setOffline(true);
    await other.reload();
    await expect(widget(other,'weather').getByText(/Données en cache/)).toBeVisible();
    await capture(other,info,'hors-ligne');
  } finally {await otherContext.close();}
});
