const status=document.querySelector('#update-status');
const retry=document.querySelector('#update-retry');
const active=worker=>worker.state==='activated';
const installed=worker=>worker.state==='installed'||worker.state==='activating'||active(worker);

function waitFor(worker,ready) {
  return new Promise((resolve,reject)=>{
    const finish=error=>{
      clearTimeout(timer);
      worker.removeEventListener('statechange',check);
      if(error)reject(error);
      else resolve();
    };
    const check=()=>{
      if(ready(worker)) finish();
      else if(worker.state==='redundant') finish(new Error('L’installation de la mise à jour a échoué.'));
    };
    const timer=setTimeout(()=>finish(new Error('La mise à jour prend trop de temps.')),15_000);
    worker.addEventListener('statechange',check);
    check();
  });
}

async function refresh() {
  retry.hidden=true;
  status.textContent='Vérification de la version disponible…';
  try {
    if('serviceWorker' in navigator) {
      const workerUrl=new URL('./sw.js',import.meta.url);
      const scopeUrl=new URL('./',workerUrl);
      const current=await navigator.serviceWorker.getRegistration(scopeUrl);
      const registration=await navigator.serviceWorker.register(workerUrl,{updateViaCache:'none'});
      if(current)await registration.update();
      if(registration.installing)await waitFor(registration.installing,installed);
      const worker=registration.waiting??registration.active;
      if(!worker)throw new Error('La version téléchargée est indisponible.');
      if(worker.state==='installed')worker.postMessage({type:'mha-start:activate-update'});
      await waitFor(worker,active);
    }
    location.replace(new URL('./',import.meta.url));
  } catch(error) {
    status.textContent='Impossible d’appliquer la mise à jour. '+error.message;
    retry.hidden=false;
  }
}

retry.addEventListener('click',refresh);
refresh();
