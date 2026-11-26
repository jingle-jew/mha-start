import {test,expect} from '@playwright/test';
import {closeSettings,configureWeather,mockNetwork,modal,persistence,photo,ready,tab,widget} from './helpers.js';

test('cold load is private, layout fits and all themes update without navigation',async({page})=>{
  const foreign=[],errors=[];
  page.on('request',request=>{if(!request.url().startsWith('http://127.0.0.1:4760/'))foreign.push(request.url());});
  page.on('pageerror',error=>errors.push(error.message));
  await ready(page);
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
  await page.emulateMedia({colorScheme:'light'});
  const panel=await tab(page,'Apparence');
  for(const name of ['Lavande','Forêt','Bleu','Neutre','Jaune / Kaki','Orangé','Rouge / Rosé','Sable / Brun']) {
    await panel.getByRole('button',{name,exact:true}).click();
    await expect(panel.getByRole('button',{name,exact:true})).toHaveAttribute('aria-pressed','true');
    for(const mode of ['light','dark']) {
      await panel.getByLabel('Mode',{exact:true}).selectOption(mode);
      await expect(page.locator('html')).toHaveAttribute('data-resolved',mode);
    }
  }
  await panel.getByLabel('Mode',{exact:true}).selectOption('auto');
  await expect(page.locator('html')).toHaveAttribute('data-resolved','light');
  await page.emulateMedia({colorScheme:'dark'});
  await expect(page.locator('html')).toHaveAttribute('data-resolved','dark');
  await page.keyboard.press('Escape');
  await expect(panel).not.toBeVisible();
  await expect(page.getByRole('button',{name:'Réglages',exact:true})).toBeFocused();
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});
test('notes, Markdown sanitization, tasks, undo and tab synchronization',async({page,context})=>{
  await ready(page);
  const other=await context.newPage();
  await ready(other);
  const note=widget(page,'notes');
  await note.getByRole('button',{name:'Nouvelle note'}).click();
  await note.getByRole('textbox',{name:'Titre de la note'}).fill('Préparer le week-end');
  await note.getByRole('textbox',{name:'Contenu de la note'}).fill('**Important** <img src=faux onerror=alert(1)> [Exemple](https://example.org)');
  await expect(widget(other,'notes').getByRole('textbox',{name:'Titre de la note'})).toHaveValue('Préparer le week-end');
  await note.getByRole('button',{name:'Aperçu Markdown'}).click();
  await expect(note.locator('.markdown strong')).toHaveText('Important');
  await expect(note.locator('.markdown img')).toHaveCount(0);
  await expect(note.getByRole('link',{name:'Exemple'})).toHaveAttribute('href','https://example.org/');
  await note.getByRole('button',{name:'Épingler',exact:true}).click();
  await expect(note.getByRole('button',{name:'Désépingler'})).toBeVisible();
  await note.getByRole('button',{name:'Supprimer la note'}).click();
  await page.locator('#toast').getByRole('button',{name:'Annuler'}).click();
  await expect(note.getByRole('textbox',{name:'Titre de la note'})).toHaveValue('Préparer le week-end');
  const tasks=widget(page,'tasks');
  await tasks.getByRole('textbox',{name:'Nouvelle tâche'}).fill('Tester Safari');
  await tasks.getByRole('textbox',{name:'Nouvelle tâche'}).press('Enter');
  await expect(widget(other,'tasks').getByRole('checkbox',{name:'Tester Safari'})).toBeVisible();
  await tasks.getByRole('checkbox',{name:'Tester Safari'}).check();
  await expect(widget(other,'tasks').getByRole('checkbox',{name:'Tester Safari'})).toBeChecked();
  await page.reload();
  await expect(tasks.getByRole('checkbox',{name:'Tester Safari'})).toBeChecked();
});
test('favorites support local images, group assignment and HTML import',async({page})=>{
  await ready(page);
  await page.locator('[data-section=favorites]').getByRole('button',{name:'Ajouter'}).click();
  await modal(page).getByLabel('Nom',{exact:true}).fill('Mon raccourci');
  await modal(page).getByLabel('Adresse').fill('https://example.org');
  await modal(page).getByLabel('Icône personnalisée').setInputFiles(photo);
  await modal(page).getByLabel('Ouvrir dans un nouvel onglet').check();
  await modal(page).getByRole('button',{name:'Enregistrer'}).click();
  const favorite=page.getByRole('link',{name:'Mon raccourci'});
  await expect(favorite).toHaveAttribute('target','_blank');
  await expect(favorite.locator('img')).toBeVisible();
  await (await tab(page,'Données')).getByLabel('Importer des signets HTML').setInputFiles({
    name:'signets.html',mimeType:'text/html',
    buffer:Buffer.from('<DL><DT><H3>Lectures</H3><DL><DT><A HREF="https://www.iana.org/">IANA</A><DT><a href="javascript:alert(1)">Dangereux</a></DL></DL>'),
  });
  await expect(modal(page)).toContainText('1 favoris et 1 groupes');
  await modal(page).getByRole('button',{name:'Importer',exact:true}).click();
  await closeSettings(page);
  await expect(page.getByRole('heading',{name:'Lectures',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'IANA'})).toHaveAttribute('href','https://www.iana.org/');
  await expect(page.getByRole('link',{name:'Dangereux'})).toHaveCount(0);
});
test('layout drag, keyboard resizing, undo and breakpoint persistence',async({page})=>{
  await ready(page);
  await (await tab(page,'Disposition')).getByRole('button',{name:'Modifier la disposition'}).click();
  const mover=widget(page,'weather').getByRole('button',{name:'Déplacer Météo',exact:true});
  await mover.focus();
  await page.keyboard.press('ArrowRight');
  await expect(widget(page,'weather')).toHaveCSS('grid-column-start','2');
  const resize=widget(page,'weather').getByRole('button',{name:'Redimensionner Météo'});
  await resize.focus();await page.keyboard.press('ArrowDown');
  await expect(widget(page,'weather')).toHaveCSS('grid-row-end','span 4');
  await page.getByRole('button',{name:'Annuler un déplacement'}).click();
  await expect(widget(page,'weather')).toHaveCSS('grid-row-end','span 3');
  const handle=await mover.boundingBox();
  expect(handle).toBeTruthy();
  await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);await page.mouse.down();
  await page.mouse.move(handle.x+handle.width/2+188,handle.y+handle.height/2,{steps:8});
  await expect(page.locator('.drop-preview')).toBeVisible();
  await page.mouse.up();
  await expect(widget(page,'weather')).toHaveCSS('grid-column-start','4');
  await page.setViewportSize({width:390,height:844});
  await expect(widget(page,'weather')).toHaveCSS('grid-column-start','1');
  await page.setViewportSize({width:1280,height:800});
  await expect(widget(page,'weather')).toHaveCSS('grid-column-start','4');
  await page.reload();
  await expect(widget(page,'weather')).toHaveCSS('grid-column-start','4');
  await expect(mover).toHaveCount(0);
});
test('configured network widgets use scoped endpoints and retain data offline',async({page,context})=>{
  await mockNetwork(page);
  await ready(page);
  await configureWeather(page);
  await expect(widget(page,'weather').getByText('9°', {exact:false}).first()).toBeVisible();
  const panel=await tab(page,'Intégrations');
  await panel.getByRole('button',{name:'Ajouter GitHub'}).click();
  await panel.getByRole('button',{name:'GitHub',exact:true}).click();
  await modal(page).getByRole('textbox',{name:'Ajouter un dépôt'}).fill('octocat/Hello-World');
  await modal(page).getByRole('button',{name:'Ajouter ce dépôt'}).click();
  await modal(page).getByLabel('Afficher',{exact:true}).selectOption('pulls');
  await modal(page).getByRole('button',{name:'Enregistrer'}).click();
  await closeSettings(page);
  const github=widget(page,'github');
  await expect(github.getByRole('link',{name:'Une pull request'})).toHaveAttribute('href','https://github.com/octocat/Hello-World/pull/16');
  await expect(github.getByRole('link',{name:'Une issue ouverte'})).toHaveCount(0);
  await persistence(page,()=>Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await expect(widget(page,'weather').getByText(/Données en cache/)).toBeVisible();
  await expect(widget(page,'github').getByText(/Données en cache/)).toBeVisible();
  await expect(github.getByRole('link',{name:'Une pull request'})).toBeVisible();
  await widget(page,'tasks').getByRole('textbox',{name:'Nouvelle tâche'}).fill('Disponible hors ligne');
  await widget(page,'tasks').getByRole('textbox',{name:'Nouvelle tâche'}).press('Enter');
  await expect(widget(page,'tasks').getByRole('checkbox',{name:'Disponible hors ligne'})).toBeVisible();
});
test('backup preview, replacement, immediate appearance and checkpoint',async({page})=>{
  await ready(page);
  let panel=await tab(page,'Apparence');
  await panel.getByText('Arrière-plan',{exact:true}).click();
  await panel.getByLabel('Importer une image').setInputFiles(photo);
  await expect(page.locator('#wallpaper-image')).toHaveCSS('background-image',/blob:/);
  await panel.getByRole('button',{name:'Lavande',exact:true}).click();
  panel=await tab(page,'Données');
  const download=page.waitForEvent('download');
  await panel.getByRole('button',{name:'Sauvegarde intégrale'}).click();
  const file=await download;
  const backup=await file.path();
  expect(file.suggestedFilename()).toBe('mha-start-full.mha-start.json');
  await tab(page,'Apparence');
  await panel.getByRole('button',{name:'Sable / Brun',exact:true}).click();
  await tab(page,'Données');
  await panel.getByLabel('Importer une sauvegarde JSON').setInputFiles(backup);
  await expect(modal(page)).toContainText('8 favoris');
  await modal(page).getByRole('button',{name:'Remplacer mes données'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','lavande');
  await expect(page.locator('#wallpaper-image')).toHaveCSS('background-image',/blob:/);
  await (await tab(page,'Données')).getByRole('button',{name:'Restaurer l’état précédent'}).click();
  await modal(page).getByRole('button',{name:'Restaurer',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','sable');
});

test('sections align independently on desktop and keep their order on mobile',async({page})=>{
  await ready(page);
  const panel=await tab(page,'Disposition');
  await panel.getByLabel('Emplacement de favoris').selectOption('left');
  await panel.getByLabel('Emplacement de widgets').selectOption('right');
  await closeSettings(page);
  const favorites=page.locator('[data-section=favorites]');
  const widgets=page.locator('[data-section=widgets]');
  await expect(favorites).toHaveCSS('grid-column-start','1');
  await expect(widgets).toHaveCSS('grid-column-start','2');
  await expect(widgets.locator('.widget-grid')).toHaveAttribute('data-columns','4');
  const topWide=[await favorites.boundingBox(),await widgets.boundingBox()];
  expect(topWide[0].x+topWide[0].width).toBeLessThan(topWide[1].x);
  await page.setViewportSize({width:390,height:844});
  const topNarrow=[await favorites.boundingBox(),await widgets.boundingBox()];
  expect(topNarrow[0].y+topNarrow[0].height).toBeLessThan(topNarrow[1].y);
  await (await tab(page,'Disposition')).getByLabel('Afficher Favoris').uncheck();
  await expect(favorites).toHaveCount(0);
  await (await tab(page,'Disposition')).getByLabel('Afficher Favoris').check();
  await expect(favorites).toHaveCount(1);
});

test('simultaneous writes from two tabs retain independent edits',async({page,context})=>{
  await ready(page);
  const another=await context.newPage();
  await ready(another);
  await Promise.all([page,another].map(async(tab,index)=>{
    const item=widget(tab,'tasks').getByRole('textbox',{name:'Nouvelle tâche'});
    await item.fill('Écriture '+index);
    await item.press('Enter');
  }));
  for(const tab of [page,another]) {
    await expect(widget(tab,'tasks').getByRole('checkbox',{name:'Écriture 0'})).toBeVisible();
    await expect(widget(tab,'tasks').getByRole('checkbox',{name:'Écriture 1'})).toBeVisible();
  }
  await page.reload();
  await expect(widget(page,'tasks').getByRole('checkbox',{name:'Écriture 1'})).toBeVisible();
});

test('mobile touch gesture moves a widget and displays a target',async({browserName,browser})=>{
  test.skip(browserName!=='chromium','CDP fournit des gestes tactiles réels.');
  const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  try {
    const page=await context.newPage();
    await page.goto('http://127.0.0.1:4760/mha-start/');
    await (await tab(page,'Disposition')).getByRole('button',{name:'Modifier la disposition'}).tap();
    const mover=widget(page,'weather').getByRole('button',{name:'Déplacer Météo',exact:true});
    await mover.scrollIntoViewIfNeeded();
    await expect(page.locator('.widget-grid')).toHaveAttribute('data-columns','4');
    const box=await mover.boundingBox();
    const point={x:box.x+box.width/2,y:box.y+box.height/2};
    const cdp=await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    for(let dy=25;dy<=125;dy+=25) {
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,y:point.y+dy}]});
    }
    await expect(page.locator('.drop-preview')).toBeVisible();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await expect(widget(page,'weather')).toHaveCSS('grid-row-start','2');
  } finally {await context.close();}
});

test('a closed browser storage connection reopens on the next write',async({page})=>{
  await page.addInitScript(()=>{
    const handles=[];
    const open=IDBFactory.prototype.open;
    IDBFactory.prototype.open=function(...args) {
      const request=open.apply(this,args);
      if(args[0]==='mha-start')request.addEventListener('success',()=>handles.push(request.result));
      return request;
    };
    window.closeTestConnections=()=>{for(const db of handles)db.close();};
  });
  await ready(page);
  await page.evaluate(()=>window.closeTestConnections());
  const card=widget(page,'notes');
  await card.getByRole('button',{name:'Nouvelle note'}).click();
  await expect(card.getByRole('textbox',{name:'Titre de la note'})).toBeVisible();
  await card.getByRole('textbox',{name:'Titre de la note'}).fill('Après la reconnexion');
  await persistence(page,()=>JSON.parse(localStorage.getItem('mha-start:change')??'{}').revision>=2);
  await page.reload();
  await expect(card.getByRole('textbox',{name:'Titre de la note'})).toHaveValue('Après la reconnexion');
});
