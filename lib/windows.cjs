'use strict';

/**
 * Finestre del browser. Ogni finestra ha la propria cornice (index.html) e
 * mostra un workspace. Le pagine web sono WebContentsView "appoggiate" sopra
 * la cornice: in ogni finestra ne è visibile al massimo una (`attached`).
 */
const path=require('node:path');
const {BrowserWindow,screen}=require('electron');
const {state,save}=require('./state.cjs');
const {pageBounds,isVisibleOnScreens,PAGE_RADIUS,GAP}=require('./window-rules.cjs');
const splitRules=require('../split-rules.js');
// Beta 0.21: il raggio degli angoli della pagina si sceglie nelle Impostazioni (Aspetto).
// Beta 0.22: il preset del workspace può avere angoli diversi.
const pageRadius=w=>w?require('./appearance.cjs').effective(w.workspace).radius:state.data?.appearance?.radius??PAGE_RADIUS;
const {tabStripItems,toTabSnapshot,isInWindow,paneOf,rememberClosed}=require('./tab-advanced.cjs');
const {displayLabels}=require('./game-rules.cjs');
const {SIDEBAR_MODES}=require('./storage.cjs');

// tabs.cjs richiede questo file: lo carichiamo solo quando serve per evitare
// un riferimento circolare incompleto durante l'avvio.
const tabs=()=>require('./tabs.cjs');
const motion=require('./motion.cjs');
const compactOn=w=>require('./compact.cjs').on(w); // Beta 0.50: modalità compatta attiva in questa finestra

let shortcutHandler=null;
/** Imposta chi riceve le scorciatoie da tastiera (main.cjs collega il bus dei comandi). */
function setShortcutHandler(fn){shortcutHandler=fn;}
/** Ascolta i tasti sia nella cornice sia nei siti: il focus può stare in entrambi. */
function registerShortcuts(contents){
  contents.on('before-input-event',(event,input)=>{
    if(shortcutHandler?.(contents,input))event.preventDefault();
  });
  require('./compact.cjs').watchButton(contents);
}

/**
 * La finestra numero `pane` di un workspace (0 = la principale).
 * Uno stesso workspace può avere più finestre, ma ognuna con un numero diverso.
 */
const windowFor=(workspace,pane=0)=>state.windows.find(w=>w.workspace===workspace&&w.pane===pane)||null;
/** Tutte le finestre aperte di un workspace, in ordine di numero. */
const windowsOf=workspace=>state.windows.filter(w=>w.workspace===workspace).sort((a,b)=>a.pane-b.pane);
/** La finestra in cui sta una scheda (o null se quella finestra è chiusa). */
const windowForTab=tab=>windowFor(tab.workspace,paneOf(tab));
const windowOfContents=contents=>state.windows.find(w=>w.win.webContents===contents)||null;
/** Finestra in primo piano, oppure la prima aperta (per chiamanti esterni come JARVIS). */
function focusedWindow(){
  const focused=BrowserWindow.getFocusedWindow();
  return state.windows.find(w=>w.win===focused)||state.windows[0]||null;
}

/** Beta 0.48.1: la finestra di VARCO usata per ultima, anche se ora davanti c'è un altro programma (launcher). */
let lastUsed=null;
const lastWindow=()=>state.windows.includes(lastUsed)?lastUsed:focusedWindow();

/**
 * Crea una finestra per un workspace.
 * @param {string} workspace
 * @param {{bounds?:object,maximized?:boolean,inactive?:boolean}} saved - Posizione salvata, se ancora visibile.
 *   inactive=true: la finestra compare senza prendere il focus (companion: il gioco resta davanti).
 * @param {number} pane - Numero della finestra nel workspace (0 = principale).
 */
function createWindow(workspace,saved={},pane=0){
  // Durante la schermata di caricamento (Beta 0.13) la finestra nasce nascosta e compare quando è pronta.
  const behindSplash=require('./splash.cjs').active()&&!saved.inactive;
  const options={width:1280,height:800,minWidth:760,minHeight:520,show:!saved.inactive&&!behindSplash,
    icon:require('./appearance.cjs').iconFile(workspace),
    backgroundColor:'#07070e',title:'VARCO',autoHideMenuBar:true,
    // Windows usa i veri controlli di sistema ma il bordo superiore è nostro.
    // I pulsanti Windows (minimizza/massimizza/chiudi) sono alti quanto la barra in alto.
    ...(process.platform==='win32'?{titleBarStyle:'hidden',titleBarOverlay:require('./compact.cjs').controls(workspace)}:{}),
    // Beta 0.36: webviewTag per il widget "Pagina web" della Home (controllato da guardWebviews).
    webPreferences:{preload:path.join(__dirname,'..','preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webviewTag:true}};
  const workAreas=screen.getAllDisplays().map(d=>d.workArea);
  if(isVisibleOnScreens(saved.bounds,workAreas))Object.assign(options,saved.bounds);
  else{
    // Nuova finestra: leggermente spostata rispetto a quella attuale, così non la copre del tutto.
    const current=focusedWindow();
    if(current){const b=current.win.getBounds();options.x=b.x+32;options.y=b.y+32;}
  }
  const win=new BrowserWindow(options);
  const w={id:win.id,win,workspace,pane,activeId:null,attached:null,
    sidePanelOpen:null,downloadsOpen:false,fullscreen:false,paletteOpen:false,split:null,splitViews:[],splitDragging:false,webPanelDragging:false,
    // Beta 0.18.2: barra laterale per finestra. Una finestra nuova parte dall'ultima scelta fatta.
    sidebarMode:SIDEBAR_MODES.includes(saved.sidebarMode)?saved.sidebarMode:state.data.sidebarMode};
  // Beta 0.18.1: vista divisa salvata alla chiusura precedente.
  const pending=state.pendingSplits?.[workspace+'#'+pane];
  if(pending){w.split=splitRules.normalizeSplit(pending);delete state.pendingSplits[workspace+'#'+pane];}
  state.windows.push(w);
  // Su Windows maximize() attiva la finestra: in modalità inactive non lo usiamo,
  // le dimensioni dell'area del monitor bastano a riempirlo.
  if(saved.inactive)win.once('ready-to-show',()=>win.showInactive());
  else if(behindSplash)win.once('ready-to-show',()=>{
    if(saved.maximized)win.maximize();else win.show();
    require('./splash.cjs').close();
  });
  else if(saved.maximized)win.maximize();
  win.loadFile(path.join(__dirname,'..','index.html'));
  win.webContents.on('did-finish-load',()=>emit(w));
  registerShortcuts(win.webContents);
  win.on('resize',()=>{layout(w);require('./glance.cjs').relayout(w);require('./toasts.cjs').position(w);require('./media-overlay.cjs').position(w);require('./popup.cjs').resized(w);rememberSoon();});
  win.on('move',rememberSoon);
  win.on('focus',()=>{lastUsed=w;state.data.activeWorkspace=w.workspace;});
  // Se la finestra esce dallo schermo intero per altre vie, anche il video deve uscirne.
  win.on('leave-full-screen',()=>{
    if(!w.fullscreen)return;
    w.fullscreen=false;layout(w);
    exitPageFullscreen(w);
  });
  win.on('close',()=>{
    if(state.quitting)return; // before-quit ha già registrato tutte le finestre.
    // L'ultima finestra resta nell'elenco: al prossimo avvio si riapre lei.
    rememberOpenWindows(state.windows.length>1?w:null);
  });
  guardWebviews(w);
  w.winId=win.id; // resta leggibile anche a finestra distrutta (pannelli web)
  win.on('closed',()=>{require('./webpanels.cjs').forget(w);onClosed(w);});
  return w;
}

/**
 * Beta 0.36 — widget "Pagina web" della Home: un <webview> nella cornice. Solo pagine http(s), nessun
 * preload né Node, sessione delle pagine del workspace (stessi accessi). I link che aprono finestre
 * diventano schede di VARCO.
 */
function guardWebviews(w){
  w.win.webContents.on('will-attach-webview',(event,prefs,params)=>{
    const allowed=/^https?:\/\//i.test(params.src||'');
    if(!allowed){event.preventDefault();return;}
    delete prefs.preload;delete prefs.preloadURL;
    Object.assign(prefs,{nodeIntegration:false,nodeIntegrationInSubFrames:false,contextIsolation:true,sandbox:true,webSecurity:true,
      partition:require('./web-session.cjs').partitionFor(w.workspace)});
    require('./web-session.cjs').sessionFor(w.workspace);
  });
  w.win.webContents.on('did-attach-webview',(_e,contents)=>{
    contents.setWindowOpenHandler(({url})=>{
      if(/^https?:\/\//i.test(url))tabs().newTab(url,w.workspace,{pane:w.pane});
      return {action:'deny'};
    });
  });
}

/**
 * Finestra chiusa.
 * - Principale (pane 0): le pagine diventano dormienti (niente RAM usata) ma
 *   restano nella sessione e tornano quando riapri il workspace.
 * - Secondaria: come in Chrome, chiudere la finestra chiude le sue schede
 *   (recuperabili con Ctrl+Shift+T). Eccezioni: uscita dal browser e ultima
 *   finestra aperta, che al prossimo avvio vengono riaperte con le loro schede.
 */
function onClosed(w){
  state.windows=state.windows.filter(x=>x!==w);
  const discard=w.pane>0&&!state.quitting&&state.windows.length>0;
  for(const tab of state.tabs.filter(t=>isInWindow(t,w))){
    if(tab.view){tab.view.webContents.close();tab.view=null;}
    if(discard){if(!require('./incognito.cjs').is(tab.workspace))rememberClosed(state.data.closedTabs,tab,20);state.tabs.splice(state.tabs.indexOf(tab),1);}
  }
  require('./incognito.cjs').onWindowClosed(w); // Beta 0.36: ultima finestra in incognito → via tutto
  require('./site-preview.cjs').destroy(w);
  tabs().persistTabs();
  emitAll(); // Le altre finestre aggiornano l'indicatore "aperto altrove".
}

/** Mostra la pagina indicata in una finestra (null = nessuna pagina, es. Home). */
function attach(w,view){
  const animate=!!view&&w.attached!==view&&!w.fullscreen&&state.data.settings.tabAnimations&&!splitPair(w);
  if(w.attached!==view){
    if(w.attached)require('./tab-photos.cjs').leaving(w.attached); // Beta 0.48: foto per il command center, prima di staccarla
    // La pagina che lascia il posto resta nella finestra solo se è l'altro lato della vista divisa.
    if(w.attached&&!w.splitViews.includes(w.attached))w.win.contentView.removeChildView(w.attached);
    w.attached=view||null;
    if(view){
      // Angoli arrotondati (Beta 0.14); a schermo intero la pagina torna squadrata in layout().
      view.setBorderRadius(w.fullscreen?0:pageRadius(w));
      w.win.contentView.addChildView(view);
      require('./toasts.cjs').bringToFront(w); // i toast restano sopra la nuova pagina
    }
  }
  layout(w);
  if(animate)slideIn(w,view);
}
/**
 * Beta 0.15 (mock-up "Page Slider"): la pagina appena mostrata entra scorrendo da
 * destra per circa 150 ms. Si muove solo la posizione, non la larghezza, così il sito
 * non deve ridisegnarsi a ogni passo.
 */
// Beta 0.27: a tempo (non a passi fissi), così resta fluida anche se un fotogramma arriva in ritardo.
const SLIDE_DISTANCE=40,SLIDE_MS=170,SLIDE_FRAME=16;
function slideIn(w,view){
  clearInterval(w.slideTimer);
  const total=motion.duration(SLIDE_MS),start=Date.now();
  if(!total)return;
  const move=()=>{
    if(w.attached!==view||view.webContents.isDestroyed()||w.win.isDestroyed()){clearInterval(w.slideTimer);return;}
    const final=fullBounds(w); // Beta 0.50: con una barra aperta (compatta) la pagina è spostata e non deve coprirla
    const t=Math.min(1,(Date.now()-start)/total);
    view.setBounds({...final,x:final.x+Math.round(SLIDE_DISTANCE*(1-motion.easeOut(t)))});
    if(t>=1)clearInterval(w.slideTimer);
  };
  move();
  w.slideTimer=setInterval(move,SLIDE_FRAME);
}

/** Stacca una pagina da qualunque finestra la stia mostrando. */
function detachView(view){
  for(const w of state.windows){
    if(w.splitViews.includes(view)){try{w.win.contentView.removeChildView(view);}catch{}w.splitViews=w.splitViews.filter(v=>v!==view);}
    if(w.attached===view)attach(w,null);
  }
}

// ── Vista divisa (Beta 0.18) ────────────────────────────────────────────
// Beta 0.28: w.split = {mode, ids, ratioX, ratioY} (split-rules.js): da 2 a 4 schede della finestra.
// La scheda attiva sta in w.attached; le altre in w.splitViews.
// La vista resta ricordata: se mostri un'altra scheda "si chiude", tornando a una delle sue ricompare.

/** La vista da mostrare ora ({split, tabs}), oppure null. Le schede non più valide ne escono. */
function splitPair(w){
  let s=splitRules.normalizeSplit(w.split);
  for(const id of s?[...s.ids]:[]){
    const t=state.tabs.find(x=>x.id===id);
    if(!t||t.isHome||!isInWindow(t,w))s=splitRules.removeFromSplit(s,id);
    if(!s)break;
  }
  w.split=s;
  if(!s||!s.ids.includes(w.activeId))return null;
  return {split:s,tabs:s.ids.map(id=>state.tabs.find(t=>t.id===id))};
}
/** Beta 0.36: le voci del pannello Cronologia per la ricerca di questa finestra. */
function historyView(w){
  const rules=require('./history-rules.cjs');
  const items=rules.search(state.data.history,w.historyQuery||'',300);
  return {query:w.historyQuery||'',total:state.data.history.length,ranges:rules.RANGE_LABELS,
    items:items.map(h=>({...h,host:rules.hostOf(h.url),day:rules.dayLabel(h.time)}))};
}
function fullBounds(w){
  const [width,height]=w.win.getContentSize();
  return shifted(w,pageBounds({width,height},layoutOf(w)));
}
/** Beta 0.36: modalità compatta con una barra aperta → la pagina scivola di lato (peekShift). */
function shifted(w,b){
  if(!w.compactPeek||!compactOn(w)||w.fullscreen)return b;
  const fl=require('./frame-layout-rules.cjs');
  const [width,height]=w.win.getContentSize();
  const {dx,dy}=fl.peekShift(fl.frameLayout({width,height},state.data.layout,w.sidebarMode),w.compactPeek.side);
  return {...b,x:b.x+dx,y:b.y+dy};
}
/**
 * Segna sulle schede il loro posto nella vista divisa: così il salvataggio della sessione
 * lo ricorda anche dopo che la finestra si è chiusa (all'uscita le finestre si chiudono prima).
 */
function markSplit(w){
  splitPair(w); // toglie le schede non più valide
  const s=w.split;
  for(const t of state.tabs){
    if(!isInWindow(t,w))continue;
    const slot=s?s.ids.indexOf(t.id):-1;
    const meta=s?{mode:s.mode,ratioX:s.ratioX,ratioY:s.ratioY}:null;
    if(slot>=0){
      if(t.splitSlot!==slot||JSON.stringify(t.splitMeta)!==JSON.stringify(meta)){t.splitSlot=slot;t.splitMeta=meta;tabs().persistTabs();}
    }else if(t.splitSlot!==undefined){delete t.splitSlot;delete t.splitMeta;tabs().persistTabs();}
  }
}
/** Mette (o toglie) le altre pagine della vista e divide lo spazio tra tutte. */
/** Beta 0.28: ogni riquadro ha in cima una barretta (titolo, ↗, ×) disegnata dalla cornice, come Vivaldi. */
const TILE_HEAD=26;
const pageInTile=r=>({x:r.x,y:r.y+TILE_HEAD,width:r.width,height:Math.max(1,r.height-TILE_HEAD)});
function syncSplit(w,{animate=false}={}){
  if(w.win.isDestroyed())return;
  markSplit(w);
  const pair=!w.fullscreen&&w.attached?splitPair(w):null;
  const others=pair?pair.tabs.filter(t=>t.id!==w.activeId):[];
  for(const t of others)if(!t.view)tabs().ensureView(t);
  const wanted=others.map(t=>t.view).filter(Boolean);
  const before=new Set([w.attached,...w.splitViews]); // le pagine già visibili scorrono, quelle nuove compaiono al loro posto
  for(const view of w.splitViews)if(!wanted.includes(view)&&view!==w.attached){require('./tab-photos.cjs').leaving(view);try{w.win.contentView.removeChildView(view);}catch{}}
  for(const view of wanted)if(!w.splitViews.includes(view)){
    view.setBorderRadius(compactOn(w)?0:pageRadius(w));
    w.win.contentView.addChildView(view);
    require('./toasts.cjs').bringToFront(w);
  }
  w.splitViews=wanted;
  for(const key of w.splitMotion||[])motion.cancel(w,key);
  w.splitMotion=pair?pair.tabs.map(t=>'split'+t.id):[];
  if(!pair)return;
  const {rects}=splitRules.layoutSplit(fullBounds(w),pair.split,GAP);
  for(const t of pair.tabs){
    const view=t.id===w.activeId?w.attached:t.view;
    if(!view||!rects[t.id])continue;
    const target=pageInTile(rects[t.id]);
    if(animate&&before.has(view))motion.animateBounds(w,'split'+t.id,view,view.getBounds(),target,200);
    else view.setBounds(target);
    if(view!==w.attached)view.setVisible(pageVisible(w));
  }
}
/** Clic dentro un altro riquadro: diventa la scheda attiva (barra degli indirizzi, zoom, Ctrl+F…). */
function focusSplitPane(w,id){
  const t=state.tabs.find(x=>x.id===id);
  if(!t?.view||!w.splitViews.includes(t.view)||w.activeId===id)return;
  w.splitViews=w.splitViews.map(view=>view===t.view?w.attached:view);
  w.attached=t.view;
  w.activeId=id;
  state.data.workspaceLastActive[tabs().lastActiveKey(w)]=t.url;
  emitAll();
}
/** Per la cornice: riquadri, divisori, scheda attiva e titoli. */
function splitSnapshot(w){
  const pair=!w.fullscreen?splitPair(w):null;
  if(!pair)return null;
  const full=pageBoundsFor(w); // Beta 0.50: senza lo spostamento della barra aperta, che nella cornice fa il CSS (--peek)
  const {rects,dividers}=splitRules.layoutSplit(full,pair.split,GAP);
  return {mode:pair.split.mode,ids:pair.split.ids,ratioX:pair.split.ratioX,ratioY:pair.split.ratioY,full,gap:GAP,
    focusedId:w.activeId,rects,dividers,dragging:!!w.splitDragging,head:TILE_HEAD,
    titles:Object.fromEntries(pair.tabs.map(t=>[t.id,t.title||t.url])),
    favicons:Object.fromEntries(pair.tabs.map(t=>[t.id,t.favicon||null]))};
}
/**
 * Trascinando una scheda verso la pagina (con Shift): dove finirebbe per ogni lato.
 * Serve alla cornice per l'anteprima. null per i lati in cui non si può.
 */
function splitZones(w,id){
  const active=state.tabs.find(t=>t.id===w.activeId),dragged=state.tabs.find(t=>t.id===id);
  if(!active||active.isHome||!dragged||dragged.isHome||id===w.activeId)return null;
  const full=fullBounds(w),base=splitPair(w)?.split||null;
  const zones={};
  for(const zone of splitRules.ZONES){
    const next=splitRules.addToSplit(base,w.activeId,id,zone);
    zones[zone]=next?splitRules.layoutSplit(full,next,GAP).rects[id]:null;
  }
  return {full,zones};
}

/** Ricalcola lo spazio della pagina: sidebar, pannelli e schermo intero. */
/** Cosa occupa la finestra oltre alla pagina: barra laterale, pannelli, download, pannello web. */
function layoutOf(w){
  const full=w.fullscreen;
  return {sidebarMode:w.sidebarMode,sidePanelOpen:!!w.sidePanelOpen,downloadsOpen:w.downloadsOpen,fullscreen:full,frame:state.data.layout,
    compact:compactOn(w), // Beta 0.28: pagina da bordo a bordo, barre sopra col mouse (compact.cjs)
    webPanelWidth:!full&&w.webPanel?require('./webpanels.cjs').widthOf(w.webPanel):0};
}
function pageBoundsFor(w){const [width,height]=w.win.getContentSize();return pageBounds({width,height},layoutOf(w));}
/** animate (Beta 0.27): la pagina si sposta morbida quando apri o chiudi un pannello o cambi la barra laterale. */
function layout(w,{animate=false}={}){
  if(!w.win.isDestroyed())require('./webpanels.cjs').relayout(w,{animate}); // Beta 0.27: pannello web a destra
  if(!w.attached||w.win.isDestroyed()){if(w.splitViews.length&&!w.win.isDestroyed())syncSplit(w);return;}
  clearInterval(w.slideTimer);
  const split=!w.fullscreen&&splitPair(w);
  // Beta 0.50: in vista divisa i riquadri li mette syncSplit (prima la pagina passava un attimo a tutta misura).
  if(split)motion.cancel(w,'page');
  else if(animate)motion.animateBounds(w,'page',w.attached,w.attached.getBounds(),fullBounds(w),200);
  else{motion.cancel(w,'page');w.attached.setBounds(fullBounds(w));}
  w.attached.setVisible(pageVisible(w));
  w.attached.setBorderRadius(w.fullscreen||compactOn(w)?0:pageRadius(w));
  syncSplit(w,{animate});
}
/**
 * La pagina vera si nasconde quando la cornice disegna qualcosa al suo posto:
 * la palette (Beta 0.11) o la pagina di errore (0.11.1), che altrimenti finirebbero sotto il sito.
 */
function pageVisible(w){
  // Mentre trascini il divisore della vista divisa le pagine si nascondono: la cornice
  // non riceve il mouse quando è sopra una pagina, e il trascinamento si interromperebbe.
  return !w.paletteOpen&&!w.tourOpen&&!w.glance&&!w.shot&&!w.shotPreview&&!w.splitDragging&&!w.webPanelDragging&&!state.tabs.find(t=>t.id===w.activeId)?.loadError;
}
function layoutAll(options){for(const w of state.windows)layout(w,options);}

/** Fa uscire la pagina dal suo video a schermo intero. */
const exitPageFullscreen=w=>w.attached?.webContents.executeJavaScript('document.exitFullscreen?.()',true).catch(()=>{});
/** Video a schermo intero richiesto da una pagina (API HTML Fullscreen). */
function setPageFullscreen(w,on){
  w.fullscreen=on;
  w.win.setFullScreen(on);
  layout(w);
}

/**
 * Salva quali finestre sono aperte, con workspace e posizione.
 * @param {object|null} exclude - Finestra che si sta chiudendo e non va ricordata.
 */
function rememberOpenWindows(exclude=null){
  state.data.openWindows=state.windows
    .filter(w=>w!==exclude&&!w.win.isDestroyed()&&!require('./incognito.cjs').is(w.workspace)) // Beta 0.36: l'incognito non si riapre
    .map(w=>({workspace:w.workspace,pane:w.pane,bounds:w.win.getNormalBounds(),maximized:w.win.isMaximized(),sidebarMode:w.sidebarMode}));
  save();
}
let rememberTimer=null;
/** Spostamenti e ridimensionamenti arrivano a raffica: salviamo dopo 500ms di calma. */
function rememberSoon(){
  clearTimeout(rememberTimer);
  rememberTimer=setTimeout(()=>{if(!state.quitting)rememberOpenWindows();},500);
}

/**
 * Prepara soltanto informazioni serializzabili per la UI di UNA finestra.
 * NON inviare view/webContents: sono oggetti Electron del processo principale.
 */
function snapshot(w){
  const {data}=state;
  const activeTab=state.tabs.find(t=>t.id===w.activeId);
  // Ogni scheda mantiene la propria proprietà workspace (regressione 0.4).
  const visibleTabs=state.tabs.filter(t=>isInWindow(t,w)).map(t=>toTabSnapshot(t,w.activeId));
  return {
    activeWorkspace:w.workspace,
    incognito:require('./incognito.cjs').is(w.workspace), // Beta 0.36
    // Numero della finestra nel workspace e quante ne sono aperte: "Finestra 2 di 3".
    pane:w.pane,paneCount:windowsOf(w.workspace).length,
    sidebarMode:w.sidebarMode,sidePanelOpen:w.sidePanelOpen,
    workspaces:data.workspaces.map(x=>{
      const owner=windowFor(x.name);
      const layout=data.layouts[x.name];
      return {name:x.name,iconData:x.iconData||null,projectPath:x.projectPath||'',resources:x.resources||[],
        color:x.color?require('./workspace-rules.cjs').WORKSPACE_COLORS[x.color]:null,
        count:state.tabs.filter(t=>t.workspace===x.name).length,
        isolated:!!x.isolated, // Beta 0.28: account separati
        // La finestra principale è già aperta altrove: cliccarlo porta in primo piano quella.
        openElsewhere:!!owner&&owner!==w,
        layout:layout?{windows:layout.windows.length,
          monitors:new Set(layout.windows.map(x=>x.displayIndex)).size,savedAt:layout.savedAt}:null};
    }),
    // Beta 0.18: vista divisa; le due schede della coppia sono segnate nella barra.
    split:splitSnapshot(w),
    tabs:visibleTabs.map(t=>w.split?.ids?.includes(t.id)?{...t,inSplit:true}:t),
    tabStrip:tabStripItems(visibleTabs.map(t=>w.split?.ids?.includes(t.id)?{...t,inSplit:true}:t),w.workspace,data.collapsedStacks,w.activeId),
    activeTab:w.activeId,canReopenClosed:data.closedTabs.length>0,
    downloadsOpen:w.downloadsOpen,downloads:state.downloads.map(d=>({...d})),
    bookmarks:data.bookmarks,history:data.history.slice(0,40),
    // Beta 0.36: pannello Cronologia con ricerca (solo quando è aperto: la cronologia può avere 5000 voci).
    historyView:w.sidePanelOpen==='history'?historyView(w):null,
    ...require('./home-widgets.cjs').snapshot(w), // Beta 0.36: widget della Home
    homeActive:!!activeTab?.isHome,
    internalPage:activeTab?.isHome?(activeTab.url==='app://settings'?'settings':activeTab.url==='app://project'?'project':/^app:\/\/game\//.test(activeTab.url)?'game':'home'):null,loadError:activeTab?.loadError||null,
    zoom:activeTab?.view?Math.round(activeTab.view.webContents.getZoomFactor()*100):100,
    site:siteSnapshot(activeTab,w.sidePanelOpen==='site'),
    // Pannello Giochi: monitor e giochi servono solo mentre è aperto.
    ...(w.sidePanelOpen==='games'?gamesSnapshot():{}),
    ...(w.sidePanelOpen==='project'||activeTab?.url==='app://project'?projectSnapshot(w.workspace):{}),
    // Beta 0.43.2: pagina del progetto (tela, attività, note e screenshot da .varco)
    ...(activeTab?.isHome&&activeTab.url==='app://project'?{boardPage:require('./board-store.cjs').snapshot('project',w.workspace)}:{}),
    // Beta 0.43.3: pagina del gioco (board, partite, catture)
    ...(activeTab?.isHome&&/^app:\/\/game\/\d+$/.test(activeTab.url)?{boardPage:gamePage(activeTab.url.slice(11))}:{}),
    // Centro notifiche (Beta 0.15): il numero di non lette sempre, l'elenco solo a pannello aperto.
    ...require('./toasts.cjs').historySnapshot(w.sidePanelOpen==='notifications'),
    // Beta 0.17: note del workspace (solo a pannello aperto) e workspace da rinominare.
    ...(w.sidePanelOpen==='notes'?{notes:data.notes[w.workspace]||{text:'',updatedAt:null}}:{}),
    ...(w.sidePanelOpen==='renameWorkspace'?{renameTarget:w.renameTarget||null}:{}),
    // Beta 0.28: pannello "Stile del sito".
    ...(w.sidePanelOpen==='siteStyle'?(()=>{const host=require('./site-styles.cjs').hostOf(activeTab?.url||'');
      return {siteStyle:{host,css:host?data.siteStyles[host]||'':''}};})():{}),
    // Beta 0.24: gestore delle schede, con quelle di tutti i workspace (solo a pannello aperto).
    ...(w.sidePanelOpen==='tabs'?{allTabs:state.tabs.map(t=>({...toTabSnapshot(t,w.activeId),pane:paneOf(t),
      shown:state.windows.some(x=>x.activeId===t.id)})),autoGroupTabs:data.settings.autoGroupTabs,
      archivedTabs:data.archivedTabs,autoArchive:data.settings.autoArchive}:{}),
    ...(activeTab?.isHome&&activeTab.url==='app://settings'?{...require('./commands-settings.cjs').settingsSnapshot(),
      appearanceSettings:require('./appearance.cjs').settingsSnapshot(w.workspace)}:{}),
    // Beta 0.27: pannelli web (pulsanti nella barra laterale e quello aperto in questa finestra).
    ...require('./webpanels.cjs').snapshot(w),
    ...require('./media.cjs').snapshot(w), // Beta 0.37.1: lettore multimediale
    // Beta 0.21: colori, sfondo, pulsanti nascosti e Home su misura.
    appearance:require('./appearance.cjs').snapshot(w.workspace),
    partition:require('./web-session.cjs').partitionFor(w.workspace), // icone delle estensioni della sessione giusta
    // Beta 0.28: nomi delle scorciatoie di ricerca, per i suggerimenti della barra degli indirizzi.
    bangs:Object.fromEntries(Object.entries(require('./web-rules.cjs').allBangs()).map(([key,[label]])=>[key,label])),
    // Beta 0.28: dove disegnare barra laterale e schede (stessa regola usata per le pagine).
    frame:(()=>{const [width,height]=w.win.getContentSize();const fl=require('./frame-layout-rules.cjs');
      return {...fl.frameLayout({width,height},data.layout,w.sidebarMode),config:data.layout,compact:compactOn(w),tour:!!w.tourOpen,preset:fl.presetOf(data.layout),compactEdges:fl.COMPACT_EDGE_LABELS};})(),
    // Sfera e stato di JARVIS: sempre; dettagli del server solo con il pannello JARVIS aperto.
    ...require('./jarvis.cjs').snapshot(w.sidePanelOpen==='jarvis')
  };
}
/** Beta 0.43.3: la pagina di un gioco: board, partita in corso, monitor del gioco e del companion. */
function gamePage(id){
  const snap=require('./board-store.cjs').snapshot('game',id),game=state.data.games.find(g=>String(g.id)===String(id));
  if(!game)return {...snap,missing:true};
  const comp=state.windows.find(x=>x.companionGameId===game.id);
  return {...snap,game:{id:game.id,name:game.name,exe:game.exe,workspace:game.workspace,running:!!state.gameWatcher?.isRunning(game.id),
    companion:comp?(()=>{const d=screen.getDisplayMatching(comp.win.getBounds());return d.label||('Monitor '+d.id);})():null,watcher:!!state.data.settings.gameWatcher}};
}
/** Pannello Progetto: file, comandi con log, monitor. Caricato solo quando serve. */
function projectSnapshot(workspace){
  return {workenv:require('./workenv.cjs').snapshot(workspace),project:{...require('./projects.cjs').snapshot(workspace),
    kind:require('./project-types.cjs').snapshot(workspace), // Beta 0.43.1: tipo, azioni rapide, pannelli, file importanti
    commands:require('./project-processes.cjs').snapshot(workspace),
    monitors:require('./monitors.cjs').snapshot(workspace)}};
}
/**
 * Scudo ⛉ accanto alla barra degli indirizzi: sito, connessione protetta,
 * elementi bloccati. Con il pannello del sito aperto anche permessi e blocco.
 */
function siteSnapshot(tab,full){
  if(!tab||tab.isHome)return null;
  const {originOf}=require('./permission-rules.cjs');
  const adblock=require('./adblock.cjs');
  const origin=originOf(tab.url);
  let host='';try{host=new URL(tab.url).hostname;}catch{}
  const local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(host);
  const base={origin,host,secure:tab.url.startsWith('https:')||local,
    blocked:tab.view?adblock.countFor(tab.view.webContents.id):0,
    // Beta 0.45: modo del blocco sul sito (lo scudo cambia colore in compatibile o spento).
    abMode:adblock.modeForUrl(tab.url)};
  if(!full)return base;
  return {...base,adblock:adblock.snapshot(tab.url,tab.view?.webContents.id),...require('./permissions.cjs').snapshot(origin)};
}
function gamesSnapshot(){
  const {data}=state;
  return {
    games:data.games.map(g=>({...g,running:!!state.gameWatcher?.isRunning(g.id)})),
    gameWatcher:data.settings.gameWatcher,
    displays:displayLabels(screen.getAllDisplays(),screen.getPrimaryDisplay().id),
    platformSupported:process.platform==='win32'
  };
}
/**
 * Beta 0.37: aggiornamenti della cornice raggruppati. Durante un caricamento arrivano a raffica
 * (titolo, icona, stato, cronologia…): il primo parte subito, quelli dei 16 ms seguenti diventano
 * uno solo alla fine. Le icone viaggiano come indirizzi corti (icon-urls.cjs).
 */
const EMIT_GAP_MS=16;
function sendState(w){
  clearTimeout(w.emitTimer);w.emitTimer=null;
  if(w.win.isDestroyed())return;
  w.lastEmitAt=performance.now();
  w.win.webContents.send('state',require('./icon-urls.cjs').rewrite(snapshot(w)));
}
function emit(w){
  if(w.win.isDestroyed())return;
  // Il titolo appare nella barra delle applicazioni: con 3 finestre aiuta a distinguerle.
  const title=w.workspace+(w.pane?` — Finestra ${w.pane+1}`:'')+' · VARCO';
  if(w.win.getTitle()!==title)w.win.setTitle(title);
  require('./appearance.cjs').syncIcon(w); // Beta 0.22: icona del preset nella barra delle applicazioni
  require('./compact.cjs').syncControls(w); // Beta 0.47.7: pulsanti di Windows leggibili anche sul tema chiaro
  if(!w.emitTimer){
    const wait=EMIT_GAP_MS-(performance.now()-(w.lastEmitAt||0));
    if(wait<=0)sendState(w);
    else w.emitTimer=setTimeout(()=>sendState(w),wait);
  }
  if(w.attached&&w.attached.getVisible()!==pageVisible(w))w.attached.setVisible(pageVisible(w));
  for(const view of w.splitViews)if(view.getVisible()!==pageVisible(w))view.setVisible(pageVisible(w));
}
/** Aggiorna tutte le finestre: i conteggi dei workspace e i download sono condivisi. */
function emitAll(){for(const w of state.windows)emit(w);}
/** Messaggi puntuali per la cornice, es. {type:'focusAddress'}. Prima arriva l'aggiornamento in attesa. */
function sendUi(w,message){
  if(w.win.isDestroyed())return;
  if(w.emitTimer)sendState(w);
  w.win.webContents.send('ui',message);
}

module.exports={layoutOf,pageBoundsFor,splitZones,fullBounds,shifted,syncSplit,focusSplitPane,splitPair,setShortcutHandler,registerShortcuts,windowFor,windowsOf,windowForTab,windowOfContents,focusedWindow,lastWindow,
  createWindow,attach,detachView,layout,layoutAll,setPageFullscreen,exitPageFullscreen,rememberOpenWindows,
  snapshot,emit,emitAll,sendUi};
