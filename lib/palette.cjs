'use strict';

/**
 * Palette dei comandi (Beta 0.11), dalla 0.12 dentro la barra degli indirizzi:
 * scrivendo compaiono i suggerimenti; F1 o Ctrl+Shift+P la apre con ">" (solo comandi). Il processo principale
 * prepara l'elenco (comandi, schede di tutti i workspace, workspace, progetto,
 * giochi, preferiti, cronologia); la cornice lo filtra mentre scrivi
 * (palette-rules.js) ed esegue il comando scelto con lo stesso bus dei pulsanti.
 *
 * Le pagine web sono WebContentsView sopra la cornice: mentre la palette è
 * aperta la pagina viene nascosta e al suo posto la cornice mostra una sua
 * fotografia sfocata, così la palette non finisce sotto il sito.
 */
const {state}=require('./state.cjs');
const windows=require('./windows.cjs');
const {paneOf}=require('./tab-advanced.cjs');

/** Beta 0.47.5: la scorciatoia del launcher è quella attiva (può essere cambiata o presa da un'altra app), non quella di base. */
function commandKeys(command,keys){
  if(command!=='launcherOpen')return keys;
  const l=state.data?.launcher;
  if(!l||l.enabled===false)return '';
  const H=require('../launcher-rules.js').HOTKEYS;
  const label=(H.find(h=>h[0]===l.hotkey)||H[0])[1];
  return label.replace(/ \+ /g,'+').replace('Maiusc','Shift');
}

/** [etichetta, comando, parametri, scorciatoia, parole chiave, cosa fa (Beta 0.48: nell'anteprima del command center)] */
const COMMANDS=[
  ['Apri il launcher','launcherOpen',{},'Ctrl+Alt+Spazio','launcher fast link anello profilo gioco','L’anello dei fast link per il programma in primo piano. Si apre anche fuori da VARCO.'],
  ['Nuova scheda','newTab',{},'Ctrl+T','home apri','Apre una Home nuova in questa finestra.'],
  ['Chiudi la scheda','closeActiveTab',{},'Ctrl+W','','Chiude la scheda in cui sei. Puoi riaprirla con Ctrl+Shift+T.'],
  ['Riapri l’ultima scheda chiusa','reopenClosedTab',{},'Ctrl+Shift+T','ripristina','Riporta l’ultima scheda chiusa nel suo workspace.'],
  ['Nuova finestra di questo workspace','newWindow',{},'Ctrl+N','','Una seconda finestra dello stesso workspace, per esempio su un altro monitor.'],
  ['Nuova finestra in incognito','newIncognitoWindow',{},'Ctrl+Shift+N','privata anonima incognito','Niente cronologia; cookie e accessi spariscono quando la chiudi.'],
  ['Ricarica la pagina','reload',{},'F5','aggiorna refresh','Scarica di nuovo la pagina aperta.'],
  ['Home del workspace','home',{},'','inizio','Torna alla Home, con link rapidi e widget.'],
  ['Cerca nella pagina','openFind',{},'Ctrl+F','trova find','Trova un testo nella pagina aperta.'],
  ['Stampa','print',{},'Ctrl+P','pdf','Stampa la pagina aperta o la salva in PDF.'],
  ['Strumenti per sviluppatori','toggleDevTools',{},'F12','devtools console ispeziona','Console, rete ed elementi della pagina, in una finestra a parte.'],
  ['Zoom avanti','zoomIn',{},'Ctrl +','ingrandisci','Ingrandisce la pagina aperta.'],
  ['Zoom indietro','zoomOut',{},'Ctrl −','rimpicciolisci','Rimpicciolisce la pagina aperta.'],
  ['Zoom al 100%','zoomReset',{},'Ctrl 0','reimposta','Riporta la pagina alla sua grandezza normale.'],
  ['Aggiungi ai preferiti','bookmark',{},'','segnalibro','Aggiunge o toglie la pagina aperta dai preferiti.'],
  ['Impostazioni','openSettings',{},'Ctrl+,','settings opzioni preferenze motore di ricerca','Aspetto, ricerca, privacy, sistema e aggiornamenti.'],
  ['Preferiti','openSidePanel',{panel:'bookmarks'},'','segnalibri','L’elenco dei preferiti, nel pannello laterale.'],
  ['Cronologia','openSidePanel',{panel:'history'},'','storia visitati','Le pagine che hai visitato, con ricerca e cancellazione.'],
  ['Lettore multimediale','openMediaPlayer',{},'','musica video in riproduzione audio pausa volume spotify youtube','Comandi per quello che sta suonando nelle schede.'],
  ['Cerca tra le schede','openSidePanel',{panel:'tabs'},'Ctrl+Shift+A','elenco gestore','Tutte le schede aperte e l’archivio, nel pannello laterale.'],
  ['Raggruppa le schede per sito','groupTabsBySite',{},'','stack','Riunisce in uno stack le schede dello stesso sito.'],
  ['Chiudi le schede doppie','closeDuplicateTabs',{},'','duplicati','Se una pagina è aperta più volte, ne lascia una sola.'],
  ['Screenshot della pagina','openScreenshot',{},'Ctrl+Shift+S','cattura schermata immagine','Salva un’immagine della pagina o di una parte.'],
  ['Apri Bitwarden','bitwardenOpen',{},'Ctrl+Shift+L','password accesso login gestore','Apre il tuo gestore di password.'],
  ['Download','toggleDownloads',{},'','scaricati','Apre o chiude l’elenco dei file scaricati.'],
  ['Apri la cartella Download','showDownloadsFolder',{},'','','Apre in Esplora file la cartella in cui finiscono i download.'],
  ['Scarica il file della scheda','downloadCurrentFile',{},'','','Salva sul computer il file aperto nella scheda.'],
  ['Permessi e blocco pubblicità del sito','openSidePanel',{panel:'site'},'','scudo adblock fotocamera microfono notifiche','Cosa può fare questo sito: fotocamera, microfono, notifiche, pubblicità.'],
  ['Giochi (companion)','openSidePanel',{panel:'games'},'','','I giochi che VARCO riconosce e i siti che apre accanto.'],
  ['Note del workspace','openSidePanel',{panel:'notes'},'','appunti blocco note','Il blocco note di questo workspace.'],
  ['Apri un file…','openFileDialog',{},'Ctrl+O','visualizzatore pdf immagine codice documento','Apre un file del computer in una scheda di VARCO.'],
  ['File del progetto','openSidePanel',{panel:'files'},'','cartella esplora sorgenti visualizzatore','Le cartelle e i file del progetto, nel pannello laterale.'],
  ['Modalità compatta','toggleCompact',{},'F11','nascondi barre tutta finestra schermo intero concentrazione focus zen','Nasconde le barre in tutte le finestre, o le rimette. Compaiono portando il mouse sul bordo.'],
  ['Inizia a lavorare (ambiente di lavoro)','workStart',{},'','programmi visual studio code avvia','Avvia i programmi scelti per questo workspace.'],
  ['Chiudi la vista divisa','closeSplit',{},'','split affianca','Torna a una pagina sola. Le schede restano aperte.'],
  ['Scambia i lati della vista divisa','swapSplit',{},'','split affianca','Scambia di posto le due pagine affiancate.'],
  ['Progetto del workspace','openSidePanel',{panel:'project'},'','dev server comandi monitor','Cartella, comandi e anteprima del progetto.'],
  ['Apri la pagina del progetto','projectPageOpen',{},'','tela bacheca nodi collegamenti attività note screenshot','La tela del progetto: attività, note, collegamenti.'], // Beta 0.43.2
  ['JARVIS','openSidePanel',{panel:'jarvis'},'','mcp server assistente','Accende o spegne JARVIS e mostra le sue richieste.'],
  ['Nuovo workspace','openSidePanel',{panel:'newWorkspace'},'','spazio crea','Crea uno spazio con schede e progetto separati.'],
  ['Aggiungi una risorsa al workspace','openSidePanel',{panel:'addResource'},'','link','Salva un indirizzo tra le risorse di questo workspace.'],
  ['Salva la disposizione delle finestre','saveLayout',{},'','monitor layout','Ricorda dove sono le finestre, per rimetterle uguali.'],
  ['Copia la diagnostica','copyDiagnostics',{},'','errori log versione','Copia versione e ultimi errori, utili per segnalare un problema.']
];

const hostOf=url=>{try{return new URL(url).host;}catch{return '';}};

/** Tutti gli elementi della palette per una finestra, nell'ordine "senza testo". */
function items(w){
  const {data}=state;
  const list=[];
  const add=(kind,label,command,args={},extra={})=>list.push({kind,label,run:{command,args},...extra});

  // Senza testo: le schede di questa finestra, poi i comandi, poi le schede degli altri
  // workspace. Scrivendo conta solo il punteggio (palette-rules.js), non quest'ordine.
  const tabItem=t=>add('tab',t.title||t.url,'focusTab',{id:t.id},
    {detail:`${hostOf(t.url)} · ${t.workspace}${paneOf(t)?' · finestra '+(paneOf(t)+1):''}`,keywords:t.url,favicon:typeof t.favicon==='string'&&t.favicon.startsWith('data:image/')?t.favicon:null});
  const others=state.tabs.filter(t=>!t.isHome&&t.id!==w.activeId);
  const here=others.filter(t=>t.workspace===w.workspace&&paneOf(t)===w.pane);
  here.forEach(tabItem);

  for(const [label,command,args,keys,keywords] of COMMANDS)add('command',label,command,args,{keys:commandKeys(command,keys),keywords});
  // Interruttori: l'etichetta dice cosa succede cliccando.
  add('command',data.settings.adblock.enabled?'Spegni il blocco pubblicità su tutti i siti':'Attiva il blocco pubblicità',
    'setAdblockEnabled',{enabled:!data.settings.adblock.enabled},{keywords:'adblock tracker'});
  if(data.layouts[w.workspace])add('command','Ripristina la disposizione delle finestre','applyLayout',{},{keywords:'monitor layout'});
  others.filter(t=>!here.includes(t)).forEach(tabItem);

  for(const x of data.workspaces){
    if(x.name!==w.workspace)add('workspace','Vai a '+x.name,'workspace',{name:x.name},{detail:'workspace'});
    add('workspace','Apri '+x.name+' in una nuova finestra','openWorkspaceWindow',{name:x.name},{detail:'workspace',keywords:'finestra'});
  }

  // Progetto del workspace: avvio e arresto dei comandi, anteprima.
  const projects=require('./projects.cjs');
  const project=projects.get(w.workspace);
  if(projects.isUsable(project)){
    const name=project.config.nome||w.workspace;
    if(project.config.anteprima)add('project',`Anteprima di ${name}`,'projectOpenPreview',{},{detail:project.config.anteprima});
    for(const cmd of require('./project-processes.cjs').snapshot(w.workspace)){
      if(cmd.status==='running')add('project',`Ferma «${cmd.name}»`,'projectStop',{index:cmd.index},{detail:name,keywords:'stop'});
      else add('project',`Avvia «${cmd.name}»`,'projectRun',{index:cmd.index},{detail:`${name} · ${cmd.command}`,keywords:'start esegui'});
    }
  }
  for(const g of data.games.filter(g=>g.enabled))
    add('game',`Apri il companion di ${g.name}`,'testGame',{id:g.id},{detail:g.sites.map(hostOf).join(', '),keywords:'gioco'});
  for(const g of data.games)add('game',`Pagina di ${g.name}`,'gamePageOpen',{id:g.id},{detail:'obiettivi, timer, catture, storico delle partite',keywords:'gioco board partite run'}); // Beta 0.43.3

  // Beta 0.37: preferiti e cronologia con l'icona del sito, se VARCO l'ha già vista (data.siteIcons).
  const iconOf=url=>{try{return data.siteIcons?.[new URL(url).origin]||null;}catch{return null;}};
  for(const b of data.bookmarks)add('bookmark',b.title||b.url,'newTab',{url:b.url},{detail:hostOf(b.url),keywords:b.url,favicon:b.favicon||iconOf(b.url)});
  // Cronologia: ogni indirizzo una volta sola, i più recenti.
  const pageKey=(title,url)=>`${title||url}|${hostOf(url)}`;
  const seen=new Set(data.bookmarks.flatMap(b=>[b.url,pageKey(b.title,b.url)]));
  let count=0;
  for(const h of data.history){
    if(count>=60||seen.has(h.url)||seen.has(pageKey(h.title,h.url)))continue;
    seen.add(h.url);seen.add(pageKey(h.title,h.url));count++;
    add('history',h.title||h.url,'newTab',{url:h.url},{detail:hostOf(h.url),keywords:h.url,favicon:iconOf(h.url)});
  }
  return list;
}

/** Fotografia della pagina attiva, rimpicciolita: fa da sfondo sfocato alla palette. */
async function backdrop(w){
  const view=w.attached;
  if(!view)return null;
  try{
    // Beta 0.48: al massimo mezzo secondo. Una pagina che non risponde non deve bloccare F1.
    const photos=require('./tab-photos.cjs'),image=await photos.shoot(view);
    if(!image)return null;
    photos.keep(view,image);
    const {width}=image.getSize();
    return 'data:image/jpeg;base64,'+image.resize({width:Math.max(1,Math.round(width/2))}).toJPEG(60).toString('base64');
  }catch{return null;}
}

/**
 * Apre la palette o i suggerimenti della barra degli indirizzi.
 * @param {'palette'|'address'|'commands'} mode -
 *   palette (Beta 0.12.1): barra di ricerca fluttuante al centro, F1 / Ctrl+Shift+P / ⌘;
 *   address: hai iniziato a scrivere nella barra degli indirizzi;
 *   commands: la barra degli indirizzi con ">" (solo comandi).
 */
// Beta 0.38: con F1 / Ctrl+Shift+P si apre il command center (lib/command-center.cjs): sezioni, azioni, anteprime.
const payload=(w,mode)=>mode==='palette'?{cc:require('./command-center.cjs').snapshot(w)}:{items:require('./icon-urls.cjs').rewrite(items(w)),...(mode==='address'?{web:webContext(w)}:{})};

/**
 * Beta 0.41: i dati per il motore dei suggerimenti (suggest-rules.js), che gira nella cornice a ogni lettera.
 * Barra degli indirizzi e Home suggeriscono solo il web: indirizzi, siti e ricerche. Tutto resta in locale.
 */
function webContext(w){
  const {data}=state;
  const toUrl=require('./icon-urls.cjs').toUrl;
  const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'');}catch{return '';}};
  const icons={};
  for(const [origin,icon] of Object.entries(data.siteIcons||{})){const h=host(origin);if(h&&!icons[h])icons[h]=toUrl(icon);}
  const engine=require('./web-rules.cjs').SEARCH_ENGINES[data.settings.searchEngine];
  return {workspace:w.workspace,engine:{label:engine?.label||'Google'},icons,choices:data.suggestChoices||{},
    webSuggestions:data.settings.commandCenter?.webSuggestions!==false,
    history:w.incognito?[]:data.history.slice(0,1500).map(h=>({url:h.url,title:h.title||'',time:h.time||0})),
    bookmarks:data.bookmarks.map(b=>({url:b.url,title:b.title||''})),
    fastLinks:data.workspaces.flatMap(x=>(x.homeLinks||[]).map(l=>({url:l.url,title:l.title||'',workspace:x.name}))),
    tabs:state.tabs.filter(t=>!t.isHome&&/^https?:/i.test(t.url||'')).map(t=>({id:t.id,url:t.url,title:t.title||'',workspace:t.workspace}))};
}
async function open(w,mode='palette'){
  // Già aperti (es. F1 mentre scrivi nella barra): la cornice cambia solo modalità.
  const compact=require('./compact.cjs');
  // Beta 0.50 (modalità compatta): il command center vuole la pagina ferma al suo posto, quindi la barra si chiude subito.
  // Con i suggerimenti della barra degli indirizzi invece la barra resta: ci stai scrivendo.
  if(mode==='palette')compact.settle(w);
  if(w.paletteOpen){w.paletteMode=mode;windows.sendUi(w,{type:'palette',mode,...payload(w,mode),backdrop:null,keepBackdrop:true,bounds:w.attached?.getBounds()||null,area:windows.pageBoundsFor(w)});w.win.webContents.focus();return;}
  const picture=await backdrop(w);
  const bounds=w.attached?.getBounds()||null,area=windows.pageBoundsFor(w);
  w.paletteOpen=true;w.paletteMode=mode;
  windows.sendUi(w,{type:'palette',mode,...payload(w,mode),backdrop:picture,bounds,area});
  w.win.webContents.focus();
  windows.layout(w); // nasconde la pagina
}
function close(w){
  if(!w.paletteOpen)return;
  w.paletteOpen=false;w.paletteMode=null;
  windows.layout(w);
}

module.exports={items,open,close,backdrop,COMMANDS,commandKeys};
