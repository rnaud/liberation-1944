// Installation is optional. Keep the game usable in browsers with no PWA support.
(()=>{
  const button=document.getElementById('install');
  const label=document.getElementById('install-label');
  const state=document.getElementById('save-state');
  const help=document.getElementById('install-help');
  const detail=document.getElementById('save-detail');
  const steps=document.getElementById('instructions');
  const sw=navigator.serviceWorker;
  const standalone=matchMedia('(display-mode: standalone)');
  const ios=/iPhone|iPod|iPad/.test(navigator.userAgent) ||
    (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  let installed=standalone.matches || navigator.standalone;
  let promptEvent,failed=false,ready=false;
  button.hidden=false;
  function show(title,text,description){
    label.textContent=title;
    state.textContent=text;
    detail.textContent=description;
    button.classList.toggle('ready',ready);
  }
  function status(text='Saving offline…'){
    if(ready)show(installed?'Libération':'Install game','Ready offline',
      'All seven districts and the full soundtrack are saved on this device.');
    else if(failed)show('Retry download','Offline unavailable',
      'Reconnect and check available storage, then retry the offline download.');
    else show(installed?'Libération':'Install game',text,
      'Keep this window open until the game says “Ready offline”. The download is about 26 MB.');
  }
  status();
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();
    promptEvent=event;
  });
  window.addEventListener('appinstalled',()=>{
    installed=true;promptEvent=null;status();
  });
  // Enter and Space must work here without also starting a mission.
  window.addEventListener('keydown',event=>{
    if(help.open || (event.target===button && ['Space','Enter'].includes(event.code)))event.stopImmediatePropagation();
  },true);
  help.addEventListener('close',()=>button.blur());
  button.addEventListener('click',async()=>{
    button.blur();
    if(failed){await register();return}
    if(!installed && promptEvent){
      const event=promptEvent;
      promptEvent=null;
      try {
        await event.prompt();
        if((await event.userChoice).outcome==='accepted'){installed=true;status()}
        return;
      }catch{ /* A browser may withdraw its offer. Show manual steps. */ }
    }
    document.getElementById('install-title').textContent=installed?'Offline play':'Install Libération';
    steps.textContent=installed?'Open the game from your app icon, even without a connection.':
      ios?'In Safari, tap Share, then Add to Home Screen. Enable Open as Web App if shown, then tap Add. Open the new icon once while online and wait for “Ready offline”.':
      /Safari/.test(navigator.userAgent) && !/Chrome|Chromium/.test(navigator.userAgent)?
        'In Safari, choose File → Add to Dock. Launch the app once while online and wait for “Ready offline”.':
        'Choose Install app or Add to Home screen in your browser menu. If neither appears, open this page in Chrome or Edge. You can also bookmark it for offline play.';
    help.showModal();
  });

  if(!sw || !window.isSecureContext){
    button.hidden=true;
    return;
  }
  const ownWorker=new URL('sw.js',location.href).href;
  const controls=()=>sw.controller?.scriptURL===ownWorker;
  function check(){
    if(controls())sw.controller.postMessage({type:'check'});
  }
  function fail(){
    failed=true;ready=false;status();
  }
  sw.addEventListener('controllerchange',check);
  sw.addEventListener('message',({data,source})=>{
    if(source?.scriptURL!==ownWorker)return;
    if(data.type==='saving' && !ready)status('Saving '+data.percent+'%');
    if(source!==sw.controller)return;
    if(data.type==='ready'){failed=false;ready=true;status()}
    if(data.type==='failed')fail();
  });
  async function register(){
    failed=false;status();
    if(controls())check();
    try {
      const reg=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});
      if(controls())return;
      const worker=reg.installing;
      if(worker){
        const inspect=()=>{if(worker.state==='redundant' && !controls())fail()};
        worker.addEventListener('statechange',inspect);
        inspect();
      }
      await sw.ready;
      check();
    }catch{if(!controls())fail()}
  }
  window.addEventListener('online',()=>{if(failed)register()});
  // Reuse the requests made during startup, including the atlas version suffixes.
  if(controls() || window.__lib?.G.IMG)register();
  else window.addEventListener('game-loaded',register,{once:true});
})();
