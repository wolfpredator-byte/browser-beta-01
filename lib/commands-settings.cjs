'use strict';

/**
 * Comandi della 0.11: palette dei comandi, pannello Impostazioni,
 * dati del browser (esporta/importa, cancella) e diagnostica.
 */
const fs=require('node:fs');
const path=require('node:path');
const {app,dialog,shell,clipboard,session}=require('electron');
const {state,save}=require('./state.cjs');
const windows=require('./windows.cjs');
const tabs=require('./tabs.cjs');
const palette=require('./palette.cjs');
const diagnostics=require('./diagnostics.cjs');
const autostart=require('./autostart.cjs');
const {paneOf}=require('./tab-advanced.cjs');
const updater=require('./updater.cjs');
const passwords=require('./passwords.cjs');
const extensions=require('./extensions.cjs');
const webRules=require('./web-rules.cjs');
const {PARTITION,SEARCH_ENGINES}=webRules;
const {exportPayload,parseBackup}=require('./backup-rules.cjs');

function registerSettingsCommands(bus){
  const {data}=state;
  const win=ctx=>ctx.window||windows.focusedWindow();
  const add=(name,args,description,run)=>bus.register(name,{args,description,run:(ctx,a)=>{
    const w=win(ctx);
    return w?run(w,a,ctx):undefined;
  }});

  // ── Telefono collegato (Beta 0.31) ──────────────────────────────────
  const link=require('./link.cjs');
  add('linkStartPairing',{},'Mostra il QR per collegare un telefono.',()=>link.startPairing());
  add('linkStopPairing',{},'Nasconde il QR del collegamento.',()=>link.stopPairing());
  add('linkCopyCode',{},'Copia il codice di collegamento (se non puoi inquadrare il QR).',()=>link.copyPairingCode());
  add('linkRemoveDevice',{id:'string'},'Scollega un telefono.',(w,{id})=>link.removeDevice(id));
  add('linkSetEnabled',{enabled:'bool'},'Accende o spegne il collegamento col telefono.',(w,{enabled})=>link.setEnabled(enabled));
  add('linkSetRelay',{enabled:'bool'},'Fuori casa: le schede passano da ntfy.sh, cifrate.',(w,{enabled})=>link.setRelay(enabled));
  add('linkSetSyncPasswords',{enabled:'bool'},'Sincronizza le password col telefono (solo sulla rete di casa).',(w,{enabled})=>link.setSyncPasswords(enabled));
  add('sendTabToPhone',{id:'int?',device:'string?'},'Manda la scheda al telefono collegato.',(w,{id,device})=>link.sendToPhone(w,id??w.activeId,device));
  add('linkOpenIncoming',{id:'string',how:['tab','window']},'Apre una scheda arrivata dal telefono.',(w,{id,how})=>link.openAsked(id,how));
  // Beta 0.53: testo e file tra PC e telefono, sulla rete di casa.
  add('linkCopyText',{id:'string'},'Copia un testo arrivato dal telefono.',(w,{id})=>link.copyText(id));
  add('linkOpenFile',{id:'string'},'Apre un file arrivato dal telefono.',(w,{id})=>link.openFile(id,false));
  add('linkShowFile',{id:'string'},'Mostra nella cartella un file arrivato dal telefono.',(w,{id})=>link.openFile(id,true));
  add('linkSendClipboard',{device:'string?'},'Manda gli appunti al telefono collegato.',(w,{device})=>link.sendTextToPhone(w,clipboard.readText(),device));
  add('linkSendFile',{device:'string?'},'Manda un file al telefono collegato.',async (w,{device})=>{
    const r=await dialog.showOpenDialog(w?.win,{title:'Manda un file al telefono',properties:['openFile','multiSelections']});
    if(r.canceled||!r.filePaths.length)return {ok:false,cancelled:true};
    let last={ok:true};
    for(const f of r.filePaths.slice(0,10))last=await link.sendFileToPhone(w,f,device);
    return last;
  });

  // ── Palette ──────────────────────────────────────────────────────────
  // Senza mode (F1, Ctrl+Shift+P, ⌘): la palette fluttuante. address: hai iniziato a scrivere
  // nella barra degli indirizzi; commands: la barra con ">" (solo comandi).
  add('openPalette',{mode:'string?'},'Apre il command center (F1, Ctrl+Shift+P) o i suggerimenti della barra degli indirizzi.',
    (w,{mode})=>palette.open(w,['address','commands'].includes(mode)?mode:'palette'));
  add('closePalette',{},'Chiude il command center e mostra di nuovo la pagina.',w=>palette.close(w));
  // Una scheda di qualunque workspace: va alla sua finestra (aprendola se serve).
  add('focusTab',{id:'int'},'Mostra una scheda di qualunque workspace o finestra.',(_w,{id})=>{
    const t=state.tabs.find(x=>x.id===id);
    if(!t)return {ok:false,error:'Scheda non trovata.'};
    const target=windows.windowForTab(t)||tabs.openWorkspaceWindow(t.workspace,{},paneOf(t));
    if(!target)return {ok:false,error:'Workspace non trovato.'};
    tabs.show(target,id);
    if(target.win.isMinimized())target.win.restore();
    target.win.focus();
    return {ok:true};
  });

  // ── Impostazioni ─────────────────────────────────────────────────────
  bus.register('setSearchEngine',{args:{engine:Object.keys(SEARCH_ENGINES)},description:'Motore per le ricerche dalla barra degli indirizzi.',
    run:(_c,{engine})=>{data.settings.searchEngine=engine;save();windows.emitAll();}});
  // Beta 0.28: scorciatoie di ricerca (!yt, !w…): le tue si aggiungono a quelle pronte.
  bus.register('addBang',{args:{key:'string',label:'string',url:'string'},description:'Aggiunge una scorciatoia di ricerca (!chiave).',run:(_c,{key,label,url})=>{
    const clean=webRules.normalizeBangs([{key,label,url}])[0];
    if(!clean)return {ok:false,error:'Serve una chiave di lettere o numeri e un indirizzo https con %s al posto della ricerca.'};
    if(webRules.BANGS[clean.key])return {ok:false,error:`!${clean.key} esiste già.`};
    data.settings.bangs=webRules.normalizeBangs([...data.settings.bangs.filter(b=>b.key!==clean.key),clean]);
    webRules.setCustomBangs(data.settings.bangs);save();windows.emitAll();
    return {ok:true};
  }});
  bus.register('removeBang',{args:{key:'string'},description:'Toglie una tua scorciatoia di ricerca.',run:(_c,{key})=>{
    data.settings.bangs=data.settings.bangs.filter(b=>b.key!==key);
    webRules.setCustomBangs(data.settings.bangs);save();windows.emitAll();
  }});
  // Beta 0.27: animazioni dell'interfaccia e delle pagine.
  bus.register('setMotion',{args:{motion:['auto','full','reduced','off']},description:'Animazioni: automatiche, complete, ridotte o spente.',
    run:(_c,{motion})=>{data.settings.motion=motion;save();windows.emitAll();}});
  // Beta 0.26: estensioni Chrome.
  bus.register('openWebStore',{description:'Apre il Chrome Web Store per aggiungere estensioni.',run:ctx=>{
    const w=ctx.window||windows.focusedWindow();
    if(w)tabs.newTab('https://chromewebstore.google.com/category/extensions',w.workspace,{pane:w.pane});
  }});
  require('./home-widgets.cjs').register(bus); // Beta 0.36: widget della Home
  // Beta 0.36: import da altri browser (lib/browser-import.cjs).
  bus.register('importScan',{description:'Cerca i browser installati e cosa si può importare.',
    run:()=>({ok:true,browsers:require('./browser-import.cjs').scan()})});
  bus.register('importRun',{args:{browser:'string',profile:'string',bookmarks:'bool',search:'bool',startup:'bool',extensions:'array'},
    description:'Importa da un altro browser le parti scelte.',
    run:(ctx,args)=>require('./browser-import.cjs').run({...args,extensions:args.extensions.filter(x=>typeof x==='string'),workspace:win(ctx)?.workspace||''})});
  bus.register('extensionRemove',{args:{id:'string'},description:'Rimuove un’estensione.',
    run:(ctx,{id})=>ctx?.source==='ui'?extensions.remove(id):{ok:false,error:'Non permesso.'}});
  // Beta 0.37.2: estensioni da file (.crx, .zip, cartella) e accesso ai siti.
  bus.register('extensionInstallFile',{args:{folder:'bool?'},description:'Installa un’estensione da un file .crx o .zip, o da una cartella.',
    run:(ctx,{folder})=>{const w=ctx.window||windows.focusedWindow();if(!w)return {ok:false};return folder?extensions.pickFolderAndInstall(w):extensions.pickAndInstall(w);}});
  bus.register('extensionInstallDownload',{args:{id:'string'},description:'Installa un’estensione appena scaricata (.crx).',
    run:(ctx,{id})=>{const w=ctx.window||windows.focusedWindow();const d=state.downloads.find(x=>x.id===id);
      if(!w||!d?.path||!/\.crx$/i.test(d.path))return {ok:false,error:'Download non trovato.'};return extensions.installFromFile(w,d.path);}});
  bus.register('extensionSetAccess',{args:{id:'string',mode:['all','declared']},description:'Accesso ai siti di un’estensione: su tutti i siti o solo quelli dichiarati.',
    run:(ctx,{id,mode})=>ctx?.source==='ui'?extensions.setAccess(id,mode):{ok:false,error:'Non permesso.'}});
  bus.register('extensionOptions',{args:{id:'string'},description:'Apre le impostazioni di un’estensione.',
    run:(ctx,{id})=>{const w=ctx.window||windows.focusedWindow();return w?extensions.openOptions(w,id):{ok:false};}});
  // Beta 0.25: password. Mostrare e copiare solo dalla cornice di VARCO (non da JARVIS o altri).
  const fromFrame=ctx=>ctx?.source==='ui';
  bus.register('passwordSave',{args:{token:'string'},description:'Salva la password dell’ultimo accesso (dalla notifica).',run:(_c,{token})=>passwords.saveToken(token)});
  bus.register('passwordNever',{args:{token:'string'},description:'Non chiedere più di salvare password per questo sito.',run:(_c,{token})=>passwords.neverToken(token)});
  bus.register('passwordReveal',{args:{id:'string'},description:'Mostra una password salvata (Impostazioni).',
    run:(ctx,{id})=>fromFrame(ctx)?passwords.reveal(id):{ok:false,error:'Non permesso.'}});
  bus.register('passwordCopy',{args:{id:'string'},description:'Copia una password salvata negli appunti per 30 secondi.',
    run:(ctx,{id})=>fromFrame(ctx)?passwords.copy(id):{ok:false,error:'Non permesso.'}});
  bus.register('passwordDelete',{args:{id:'string'},description:'Elimina una password salvata.',run:(ctx,{id})=>fromFrame(ctx)?passwords.remove(id):{ok:false,error:'Non permesso.'}});
  bus.register('passwordNeverRemove',{args:{origin:'string'},description:'Torna a proporre il salvataggio per un sito escluso.',run:(_c,{origin})=>{passwords.removeNever(origin);}});
  bus.register('passwordImport',{description:'Importa password da un file CSV di Chrome, Edge o Firefox.',run:async ctx=>{
    if(!fromFrame(ctx))return {ok:false,error:'Non permesso.'};
    const r=await dialog.showOpenDialog(ctx.window?.win,{title:'Importa password (file CSV esportato da Chrome, Edge o Firefox)',
      properties:['openFile'],filters:[{name:'CSV',extensions:['csv']}]});
    if(r.canceled||!r.filePaths[0])return {ok:true,cancelled:true};
    return passwords.importFile(r.filePaths[0]);
  }});
  bus.register('setPasswordSaving',{args:{enabled:'bool'},description:'Propone di salvare le password dopo un accesso.',
    run:(_c,{enabled})=>{data.settings.passwordSaving=enabled;save();windows.emitAll();}});
  // Beta 0.49.1: link verso le app del PC consentiti per sempre (external-protocols.cjs).
  bus.register('removeAppLink',{args:{origin:'string',scheme:'string'},description:'Un sito torna a chiedere prima di aprire un’app con un suo link.',
    run:(_c,{origin,scheme})=>{
      const rules=require('./external-protocol-rules.cjs');
      if(!rules.isAllowed(data.externalProtocols,origin,scheme))return {ok:false,error:'Permesso non trovato.'};
      data.externalProtocols=rules.disallow(data.externalProtocols,origin,scheme);save();windows.emitAll();
      return {ok:true};
    }});
  // Beta 0.23: aggiornamenti automatici da GitHub.
  bus.register('checkUpdates',{description:'Controlla subito se c’è una versione nuova di VARCO (e la scarica).',run:()=>updater.check()});
  bus.register('installUpdate',{description:'Riavvia VARCO installando l’aggiornamento scaricato.',run:()=>updater.install()});
  bus.register('setAutoUpdate',{args:{enabled:'bool'},description:'Controlla e scarica da solo gli aggiornamenti.',
    run:(_c,{enabled})=>{updater.setAuto(enabled);if(enabled)updater.check();}});
  bus.register('setAutoArchive',{args:{enabled:'bool?',days:'int?'},description:'Archivio automatico delle schede non usate da giorni.',
    run:(_c,{enabled,days})=>{
      const a=data.settings.autoArchive;
      if(typeof enabled==='boolean')a.enabled=enabled;
      if([1,3,7,14].includes(days))a.days=days;
      save();windows.emitAll();
      if(a.enabled)require('./sleeper.cjs').archiveTick();
    }});
  bus.register('restoreArchived',{args:{index:'int'},description:'Riapre una scheda dall’archivio.',run:(ctx,{index})=>{
    const item=data.archivedTabs[index];
    if(!item)return {ok:false};
    data.archivedTabs.splice(index,1);
    const w=ctx.window||windows.focusedWindow();
    const workspace=data.workspaces.some(x=>x.name===item.workspace)?item.workspace:w?.workspace;
    tabs.newTab(item.url,workspace,{pane:w&&w.workspace===workspace?w.pane:0,favicon:item.favicon,title:item.title});
    save();windows.emitAll();
    return {ok:true};
  }});
  bus.register('clearArchive',{description:'Svuota l’archivio delle schede.',run:()=>{data.archivedTabs=[];save();windows.emitAll();}});
  bus.register('setAutoPip',{args:{enabled:'bool'},description:'Video in finestrella quando cambi scheda.',
    run:(_c,{enabled})=>{data.settings.autoPip=enabled;save();windows.emitAll();}});
  bus.register('setToastCategory',{args:{category:'string',enabled:'bool'},description:'Accende o spegne i toast di una categoria (download, sito, jarvis, sistema).',
    run:(_c,{category,enabled})=>{
      const rules=require('./toast-rules.cjs');
      if(!rules.TOAST_CATEGORIES.includes(category))return {ok:false,error:'Categoria sconosciuta.'};
      data.settings.toasts={...rules.normalizeToastSettings(data.settings.toasts),[category]:enabled};save();windows.emitAll();
      return {ok:true};
    }});
  bus.register('setTabAnimations',{args:{enabled:'bool'},description:'Animazione a scorrimento quando cambi scheda.',
    run:(_c,{enabled})=>{data.settings.tabAnimations=enabled;save();windows.emitAll();}});
  // Beta 0.36: cronologia selettiva (history-rules.cjs).
  const historyRules=require('./history-rules.cjs');
  const historyChanged=next=>{const removed=data.history.length-next.length;data.history=next;save();windows.emitAll();return {ok:true,removed};};
  bus.register('historySearch',{args:{query:'string'},description:'Cerca nel pannello Cronologia.',run:(ctx,{query})=>{
    const w=win(ctx);
    if(w){w.historyQuery=query.slice(0,200);windows.emit(w);}
    return {ok:true};
  }});
  bus.register('historyRemove',{args:{items:'array'},description:'Elimina dalla cronologia le voci scelte ({url,time}).',
    run:(_c,{items})=>historyChanged(historyRules.removeItems(data.history,
      items.slice(0,historyRules.MAX_HISTORY).filter(i=>typeof i?.url==='string'&&Number.isFinite(i?.time))))});
  bus.register('historyRemoveSite',{args:{host:'string'},description:'Elimina dalla cronologia tutte le visite di un sito.',
    run:(_c,{host})=>historyChanged(historyRules.removeSite(data.history,host))});
  bus.register('historyRemoveRange',{args:{range:Object.keys(historyRules.RANGES)},description:'Elimina la cronologia di un periodo: ultima ora, giorno, settimana, mese o tutta.',
    run:(_c,{range})=>{const r=historyChanged(historyRules.removeRange(data.history,range));if(range==='all'){data.closedTabs=[];require('./tab-photos.cjs').clear();}return r;}});
  bus.register('clearHistory',{description:'Cancella la cronologia e le schede chiuse di recente.',run:()=>{
    data.history=[];data.closedTabs=[];require('./tab-photos.cjs').clear();save();windows.emitAll();
  }});
  // Esce da tutti i siti: lo chiede sempre la cornice con un secondo clic di conferma.
  bus.register('clearSiteData',{description:'Cancella cookie, dati salvati dai siti e cache (esci da tutti gli account).',run:async()=>{
    const ses=session.fromPartition(PARTITION);
    await ses.clearStorageData();
    await ses.clearCache();
    require('./tab-photos.cjs').clear();
    for(const t of state.tabs)if(t.view)t.view.webContents.reload();
    return {ok:true};
  }});

  // ── Dati e diagnostica ───────────────────────────────────────────────
  add('exportData',{},'Salva un backup di workspace, preferiti, giochi e impostazioni.',async w=>{
    tabs.persistTabs();
    const day=new Date().toISOString().slice(0,10);
    const chosen=await dialog.showSaveDialog(w.win,{title:'Esporta i dati del browser',
      defaultPath:path.join(app.getPath('documents'),`varco-backup-${day}.json`),
      filters:[{name:'Backup JSON',extensions:['json']}]});
    if(chosen.canceled||!chosen.filePath)return {ok:false,cancelled:true};
    fs.writeFileSync(chosen.filePath,JSON.stringify(exportPayload(data,app.getVersion()),null,2));
    shell.showItemInFolder(chosen.filePath);
    return {ok:true,file:chosen.filePath};
  });
  add('importData',{},'Sostituisce i dati con un backup e riavvia il browser.',async w=>{
    const chosen=await dialog.showOpenDialog(w.win,{title:'Importa un backup',properties:['openFile'],
      filters:[{name:'Backup JSON',extensions:['json']}]});
    if(chosen.canceled||!chosen.filePaths[0])return {ok:false,cancelled:true};
    const file=chosen.filePaths[0];
    if(fs.statSync(file).size>50*1024*1024)return {ok:false,error:'File troppo grande per essere un backup.'};
    const parsed=parseBackup(fs.readFileSync(file,'utf8'),data);
    if(!parsed.ok)return parsed;
    const answer=await require('./popup.cjs').dialog(w,{type:'warning',icon:'warning',title:'Importa backup',
      message:'Sostituire i dati attuali con questo backup?',
      detail:parsed.summary+'\n\nWorkspace, preferiti, cronologia, giochi, impostazioni e schede salvate verranno sostituiti. '+
        'Il browser si riavvia. I progetti chiederanno di nuovo se ti fidi dei loro comandi.',
      buttons:['Annulla','Importa e riavvia'],defaultId:0,cancelId:0,primaryId:1,noLink:true});
    if(answer.response!==1)return {ok:false,cancelled:true};
    // Copia di sicurezza dei dati attuali, poi il file importato; da qui in poi
    // nessun salvataggio deve sovrascriverlo (all'uscita il browser salverebbe le schede aperte).
    const dataFile=path.join(app.getPath('userData'),'browser-data.json');
    fs.copyFileSync(dataFile,dataFile.replace(/\.json$/,`.before-import-${Date.now()}.json`));
    state.store.save(parsed.data);
    state.frozen=true;
    app.relaunch();
    app.quit();
    return {ok:true};
  });
  bus.register('copyDiagnostics',{description:'Copia negli appunti versioni, memoria, impostazioni e ultimi errori.',run:()=>{
    clipboard.writeText(diagnostics.report());
    return {ok:true};
  }});
  // Riquadro "Accesso rapido" della Home (Beta 0.13).
  bus.register('openKnownFolder',{args:{name:['downloads','documents','pictures','desktop']},description:'Apre una cartella di Windows (Download, Documenti, Immagini, Desktop).',
    run:async(_c,{name})=>{const error=await shell.openPath(app.getPath(name));return error?{ok:false,error}:{ok:true};}});
  // Beta 0.21: App predefinite di Windows (browser e tipi di file).
  bus.register('openDefaultApps',{description:'Apre "App predefinite → VARCO" nelle Impostazioni di Windows.',run:()=>require('./file-types.cjs').openDefaultApps()});
  bus.register('showDataFolder',{description:'Apre la cartella dei dati del browser.',run:()=>shell.openPath(app.getPath('userData'))});
}

/** Pannello Impostazioni: inviato solo mentre è aperto (legge il registro di Windows). */
function settingsSnapshot(){
  const {data}=state,s=data.settings;
  return {settings:{
    searchEngine:s.searchEngine,
    commandCenter:s.commandCenter,
    launcher:require('./launcher.cjs').settingsSnapshot(), // Beta 0.39
    tour:state.data.tour, // Beta 0.42
    // Beta 0.43: posizione predefinita del companion, con l'id del monitor collegato che corrisponde all'impronta.
    companionDefault:(()=>{const c=s.companionDefault||{};const d=require('./window-policy-rules.cjs').findDisplay(c.display,require('electron').screen.getAllDisplays());return {side:c.side||'full',size:c.size||100,displayId:d?d.id:null};})(),
    engines:Object.entries(SEARCH_ENGINES).map(([id,e])=>({id,label:e.label})),
    runInBackground:s.runInBackground,openAtLogin:autostart.isEnabled(),gameWatcher:s.gameWatcher,
    sleepAfterMinutes:s.sleepAfterMinutes,tabAnimations:s.tabAnimations,autoPip:s.autoPip,autoArchive:s.autoArchive,
    toasts:s.toasts,toastLabels:require('./toast-rules.cjs').TOAST_LABELS,
    adblock:require('./adblock.cjs').settingsSnapshot(),
    sitesWithPermissions:Object.keys(data.sitePermissions).length,sitePermissions:data.sitePermissions,appLinks:data.externalProtocols, // elenchi dalla 0.49.1
    jarvis:{enabled:s.jarvis.enabled,readPages:s.jarvis.readPages},autoGroupTabs:s.autoGroupTabs, // Beta 0.49
    displays:(()=>{const {screen}=require('electron');return require('./game-rules.cjs').displayLabels(screen.getAllDisplays(),screen.getPrimaryDisplay().id);})(),
    historyCount:data.history.length,
    errors:diagnostics.count(),
    versions:{app:app.getVersion(),electron:process.versions.electron,chrome:process.versions.chrome},
    dataFolder:app.getPath('userData')
  },siteStyleHosts:Object.keys(data.siteStyles||{}).sort(),...updater.snapshot(),...passwords.snapshot(),...extensions.snapshot(),...require('./link.cjs').snapshot(),
    bangSettings:{builtIn:Object.entries(webRules.BANGS).map(([key,[label]])=>({key,label})),custom:data.settings.bangs}};
}

module.exports={registerSettingsCommands,settingsSnapshot};
