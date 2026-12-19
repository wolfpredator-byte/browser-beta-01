'use strict';

/**
 * Comandi della personalizzazione (Beta 0.21): tema e colore, sfondo (anche per
 * workspace), interfaccia (densità, testo, angoli, pulsanti) e Home (riquadri, link rapidi).
 * Beta 0.22: preset pronti e tuoi, secondo colore, preset per workspace, esporta/importa.
 */
const fs=require('node:fs');
const path=require('node:path');
const {dialog,nativeImage}=require('electron');
const {state,save}=require('./state.cjs');
const windows=require('./windows.cjs');
const appearance=require('./appearance.cjs');
const rules=require('./appearance-rules.cjs');

function registerAppearanceCommands(bus){
  const {data}=state;
  const a=()=>data.appearance;
  // Dopo ogni scelta: salva, ridisegna le cornici, aggiorna menu, notifiche e angoli delle pagine.
  const changed=()=>{data.appearance=rules.normalizeAppearance(data.appearance);save();windows.emitAll();appearance.refreshOverlays();windows.layoutAll();require('./system-icons.cjs').sync();darkSites();};
  // Beta 0.35: OLED anche sui siti. Lo scuro forzato di Chromium cambia solo riavviando: lo proponiamo con un toast.
  let askedRestart=null;
  function darkSites(){
    const forceDark=require('./force-dark.cjs');
    forceDark.syncTheme();
    const need=forceDark.needsRestart();
    if(!need){askedRestart=null;return;}
    const oled=data.appearance.mode==='oled';
    if(askedRestart===oled)return;
    askedRestart=oled;
    require('./toasts.cjs').show({id:'force-dark',kind:'info',ask:true,title:oled?'Siti scuri al prossimo avvio':'Siti di nuovo normali al prossimo avvio',
      text:oled?'Riavvia VARCO per scurire anche i siti senza un loro tema scuro.':'Riavvia VARCO per togliere lo scuro forzato dai siti.',timeout:12000,
      actions:[{label:'Riavvia ora',command:'restartBrowser'}]});
  }
  bus.register('restartBrowser',{description:'Riavvia VARCO (le schede si riaprono).',run:()=>{
    const {app}=require('electron');app.relaunch();app.quit();return {ok:true};
  }});
  const add=(name,args,description,run)=>bus.register(name,{args,description,run:(ctx,x)=>{
    const result=run(x,ctx.window||windows.focusedWindow(),ctx);
    return result;
  }});

  // Beta 0.22: un preset con immagini porta anche il suo sfondo; una tinta lascia lo sfondo che hai.
  add('setTheme',{theme:Object.keys(rules.THEMES)},'Tema o preset pronto (colori, e per i preset sfondo, logo e icona).',({theme})=>{
    a().theme=theme;a().accent='';a().accent2='';
    if(rules.THEMES[theme].group==='preset')a().wallpaper={...a().wallpaper,kind:'default',file:''};
    changed();appearance.cleanWallpapers();
  });
  for(const [name,key,what] of [['setAccent','accent','Colore d\'accento'],['setAccent2','accent2','Secondo colore (gradienti e barre)']])
    add(name,{color:'string'},`${what} personalizzato (#rrggbb), vuoto per quello del tema.`,({color})=>{
      if(color&&!/^#[0-9a-f]{6}$/i.test(color))return {ok:false,error:'Colore non valido.'};
      a()[key]=color.toLowerCase();changed();return {ok:true};
    });

  // ── Preset (Beta 0.22) ─────────────────────────────────────────────────
  const presetNamed=name=>data.presets.find(p=>p.name.toLowerCase()===String(name).trim().toLowerCase());
  const presetsChanged=()=>{
    data.presets=rules.normalizePresets(data.presets);
    for(const ws of data.workspaces)ws.preset=rules.normalizeWorkspacePreset(ws.preset,data.presets);
    changed();appearance.cleanWallpapers();
  };
  add('savePreset',{name:'string'},'Salva l\'aspetto attuale come preset (stesso nome: lo aggiorna).',({name})=>{
    const preset=rules.normalizePreset({name,appearance:a()});
    if(!preset)return {ok:false,error:'Scrivi un nome.'};
    const old=presetNamed(preset.name);
    if(old)old.appearance=preset.appearance;
    else if(data.presets.length>=rules.MAX_PRESETS)return {ok:false,error:`Al massimo ${rules.MAX_PRESETS} preset.`};
    else data.presets.push(preset);
    presetsChanged();
    return {ok:true,updated:!!old};
  });
  add('applyPreset',{name:'string'},'Usa un tuo preset per tutti i workspace.',({name})=>{
    const preset=presetNamed(name);
    if(!preset)return {ok:false,error:'Preset non trovato.'};
    Object.assign(a(),structuredClone(preset.appearance));changed();
    return {ok:true};
  });
  add('deletePreset',{name:'string'},'Elimina un tuo preset (i workspace che lo usavano tornano come gli altri).',({name})=>{
    const preset=presetNamed(name);
    if(!preset)return {ok:false,error:'Preset non trovato.'};
    data.presets=data.presets.filter(p=>p!==preset);presetsChanged();
    return {ok:true};
  });
  add('setWorkspacePreset',{preset:'string'},'Preset del workspace attivo: vuoto (come gli altri), theme:<id> o user:<nome>.',({preset},w)=>{
    const ws=data.workspaces.find(x=>x.name===w?.workspace);
    if(!ws)return {ok:false,error:'Workspace non trovato.'};
    const value=rules.normalizeWorkspacePreset(preset,data.presets);
    if(preset&&!value)return {ok:false,error:'Preset non trovato.'};
    ws.preset=value;changed();
    return {ok:true};
  });
  // Esporta i tuoi preset in un file .varco-preset.json, con dentro gli sfondi che usano.
  add('exportPresets',{},'Esporta i tuoi preset in un file (sfondi compresi).',async(_x,w)=>{
    if(!data.presets.length)return {ok:false,error:'Non hai ancora preset da esportare.'};
    const result=await dialog.showSaveDialog(w?.win,{title:'Esporta preset',defaultPath:'VARCO preset.varco-preset.json',
      filters:[{name:'Preset di VARCO',extensions:['json']}]});
    if(result.canceled||!result.filePath)return {ok:true,cancelled:true};
    const presets=data.presets.map(p=>{
      const file=p.appearance.wallpaper.kind==='image'?p.appearance.wallpaper.file:'';
      let image=null;
      try{if(file)image={ext:path.extname(file).slice(1).toLowerCase(),data:fs.readFileSync(file).toString('base64')};}catch{}
      return {name:p.name,appearance:{...p.appearance,wallpaper:{...p.appearance.wallpaper,file:''}},image};
    });
    fs.writeFileSync(result.filePath,JSON.stringify({varcoPresets:1,presets},null,1));
    return {ok:true,count:presets.length};
  });
  add('importPresets',{},'Importa preset da un file esportato (stesso nome: lo sostituisce).',async(_x,w)=>{
    const result=await dialog.showOpenDialog(w?.win,{title:'Importa preset',properties:['openFile'],
      filters:[{name:'Preset di VARCO',extensions:['json']}]});
    if(result.canceled||!result.filePaths[0])return {ok:true,cancelled:true};
    let parsed;
    try{
      if(fs.statSync(result.filePaths[0]).size>200*1024*1024)throw new Error('File troppo grande.');
      parsed=JSON.parse(fs.readFileSync(result.filePaths[0],'utf8'));
      if(parsed?.varcoPresets!==1||!Array.isArray(parsed.presets))throw new Error('Non è un file di preset di VARCO.');
    }catch(error){return {ok:false,error:error.message.startsWith('Unexpected')?'File non leggibile.':error.message};}
    let count=0;
    for(const raw of parsed.presets){
      const appearanceIn=raw?.appearance&&typeof raw.appearance==='object'?structuredClone(raw.appearance):{};
      const wall=appearanceIn.wallpaper&&typeof appearanceIn.wallpaper==='object'?appearanceIn.wallpaper:{};
      wall.file='';
      if(wall.kind==='image'&&raw.image&&typeof raw.image.data==='string'){
        const stored=appearance.storeWallpaper(Buffer.from(raw.image.data,'base64'),String(raw.image.ext).toLowerCase());
        if(stored.ok)wall.file=stored.file;
      }
      appearanceIn.wallpaper=wall;
      const preset=rules.normalizePreset({name:raw?.name,appearance:appearanceIn});
      if(!preset)continue;
      const old=presetNamed(preset.name);
      if(old)old.appearance=preset.appearance;
      else if(data.presets.length<rules.MAX_PRESETS)data.presets.push(preset);
      else continue;
      count++;
    }
    presetsChanged();
    return count?{ok:true,count}:{ok:false,error:'Nessun preset valido nel file.'};
  });
  add('setAppearanceValue',{key:['glass','blur','brightness','fontScale','radius','grain'],value:'int'},
    'Trasparenza delle barre, sfocatura e luminosità dello sfondo, testo, angoli e grana.',({key,value})=>{
      if(key==='blur'||key==='brightness')a().wallpaper[key]=value;else a()[key]=value;
      changed();
    });
  add('setDensity',{density:rules.DENSITIES},'Densità dell\'interfaccia.',({density})=>{a().density=density;changed();});
  // ── Beta 0.29: carattere, tema chiaro, sfondi generati, colori da un'immagine ──
  add('setFont',{font:Object.keys(rules.FONTS)},'Carattere dell\'interfaccia (solo caratteri già presenti in Windows).',({font})=>{a().font=font;changed();});
  add('setMode',{mode:rules.MODES},'Tema scuro, chiaro o OLED (nero puro).',({mode})=>{a().mode=mode;changed();});
  add('setGradientWallpaper',{gradient:Object.keys(rules.GRADIENTS)},'Sfondo generato con i colori del tema (Aurora, Mesh, Alba, Nebula).',({gradient})=>{
    a().wallpaper={...a().wallpaper,kind:'gradient',file:'',gradient};changed();appearance.cleanWallpapers();
  });
  add('accentFromWallpaper',{},'Prende i due colori d\'accento dallo sfondo in uso (o da un\'immagine che scegli).',async(_x,w)=>{
    let file=appearance.wallpaperFile(w?.workspace);
    if(!file){
      const result=await dialog.showOpenDialog(w?.win,{title:'Prendi i colori da un\'immagine',properties:['openFile'],
        filters:[{name:'Immagini',extensions:['jpg','jpeg','png','webp','bmp']}]});
      if(result.canceled||!result.filePaths[0])return {ok:true,cancelled:true};
      file=result.filePaths[0];
    }
    const image=nativeImage.createFromPath(file);
    if(image.isEmpty())return {ok:false,error:'Immagine non leggibile.'};
    // Piccola: per i colori bastano poche migliaia di pixel.
    const palette=rules.paletteFromPixels(image.resize({width:64,quality:'good'}).toBitmap());
    a().accent=palette.accent;a().accent2=palette.accent2;changed();
    return {ok:true,...palette};
  });
  add('setButtonHidden',{id:'string',hidden:'bool'},'Mostra o nasconde un pulsante della barra laterale o delle barre.',({id,hidden})=>{
    const list=a().hidden.filter(x=>x!==id);
    if(hidden)list.push(id);
    a().hidden=list;changed(); // normalizeAppearance scarta gli id sconosciuti
  });
  add('setHomeCard',{card:Object.keys(rules.HOME_CARDS),visible:'bool'},'Mostra o nasconde logo e ricerca nella Home.',({card,visible})=>{
    // Beta 0.57: logo, nome e motto hanno quattro misure (data.homeHero): acceso = medi, spento = nascosti.
    if(card==='hero'){state.data.homeHero=visible?'medio':'nascosto';a().home.hero=true;changed();return;}
    a().home[card]=visible;changed();});
  add('resetAppearance',{},'Torna all\'aspetto predefinito di VARCO (gli sfondi dei workspace restano).',()=>{
    data.appearance=rules.defaultAppearance();changed();appearance.cleanWallpapers();
  });

  // ── Disposizione (Beta 0.28) ───────────────────────────────────────────
  const frameRules=require('./frame-layout-rules.cjs');
  const relayout=()=>{save();windows.emitAll();windows.layoutAll({animate:true});};
  add('setLayout',{tabs:'string?',sidebar:'string?',merge:'bool?'},'Dove stanno le schede e la barra laterale.',({tabs,sidebar,merge})=>{
    data.layout=frameRules.normalizeLayout({...data.layout,...(tabs?{tabs}:{}),...(sidebar?{sidebar}:{}),...(typeof merge==='boolean'?{merge}:{})});
    relayout();
  });
  add('toggleCompact',{},'Modalità compatta: pagina a tutta finestra, le barre compaiono col mouse sul bordo (F11, o Ctrl+Shift+K).',(_a,w)=>{
    // Con un video a schermo intero F11 esce dal video, come in Chrome: la compatta cambierebbe senza che tu lo veda.
    if(w?.fullscreen){windows.exitPageFullscreen(w);return;}
    data.layout=frameRules.normalizeLayout({...data.layout,compact:!data.layout?.compact});
    if(data.layout.compact)require('./toasts.cjs').show({id:'compact',kind:'info',title:'Modalità compatta',quiet:true,
      text:'Porta il mouse sul bordo: la barra di quel lato compare. F11 per tornare normale.',timeout:3500},w);
    else require('./toasts.cjs').dismiss('compact');
    relayout();
    require('./compact.cjs').sync();
    for(const x of state.windows)if(x.paletteOpen)windows.sendUi(x,{type:'paletteArea',area:windows.pageBoundsFor(x),bounds:windows.fullBounds(x)});
  });
  add('setCompactEdge',{edge:Object.keys(frameRules.COMPACT_EDGES)},'Modalità compatta: quanto è largo il bordo che fa comparire le barre.',({edge})=>{
    data.layout=frameRules.normalizeLayout({...data.layout,compactEdge:edge});save();windows.emitAll();
  });
  add('compactHold',{on:'bool',side:'string?'},'Modalità compatta: tiene aperta la barra in cui stai scrivendo o ti muovi con la tastiera.',({on,side},w)=>require('./compact.cjs').hold(w,on,side));
  add('applyLayoutPreset',{preset:Object.keys(frameRules.PRESETS)},'Disposizione pronta (Classico, Colonna unica…).',({preset})=>{
    const {tabs,sidebar,merge}=frameRules.PRESETS[preset];
    data.layout=frameRules.normalizeLayout({...data.layout,tabs,sidebar,merge}); // Beta 0.50: resta anche il bordo scelto per la compatta
    // Con la colonna unica la barra laterale non può essere nascosta, altrimenti sparirebbero i workspace.
    if(preset!=='classico'&&data.sidebarMode==='hidden'||preset==='icone-colonna'){data.sidebarMode='compact';for(const x of state.windows)x.sidebarMode='compact';}
    relayout();
  });

  // ── Sfondo ─────────────────────────────────────────────────────────────
  add('chooseWallpaper',{scope:['all','workspace']},'Sceglie un\'immagine come sfondo di tutti i workspace o solo di quello attivo.',async({scope},w)=>{
    const result=await dialog.showOpenDialog(w?.win,{title:scope==='all'?'Sfondo di VARCO':'Sfondo del workspace',properties:['openFile'],
      filters:[{name:'Immagini',extensions:['jpg','jpeg','png','webp','gif','avif','bmp']}]});
    if(result.canceled||!result.filePaths[0])return {ok:true,cancelled:true};
    const imported=appearance.importWallpaper(result.filePaths[0]);
    if(!imported.ok)return imported;
    if(scope==='all')a().wallpaper={...a().wallpaper,kind:'image',file:imported.file};
    else{
      const ws=data.workspaces.find(x=>x.name===w?.workspace);
      if(!ws)return {ok:false,error:'Workspace non trovato.'};
      ws.wallpaper=imported.file;
    }
    changed();appearance.cleanWallpapers();
    return {ok:true};
  });
  add('setWallpaperKind',{kind:['default','none']},'Sfondo di tutti i workspace: quello di VARCO o nessuno (tinta unita).',({kind})=>{
    a().wallpaper={...a().wallpaper,kind,file:''};changed();appearance.cleanWallpapers();
  });
  add('clearWorkspaceWallpaper',{},'Il workspace attivo torna allo sfondo di tutti.',(_x,w)=>{
    const ws=data.workspaces.find(x=>x.name===w?.workspace);
    if(ws){ws.wallpaper='';changed();appearance.cleanWallpapers();}
  });

  // ── Link rapidi della Home (per workspace) ─────────────────────────────
  add('addHomeLink',{url:'string',title:'string?'},'Aggiunge un link rapido alla Home del workspace attivo.',({url,title},w)=>{
    const ws=data.workspaces.find(x=>x.name===w?.workspace);
    if(!ws)return {ok:false,error:'Workspace non trovato.'};
    let href=url.trim();
    if(href&&!/^https?:\/\//i.test(href))href='https://'+href;
    try{const u=new URL(href);if(!/^https?:$/.test(u.protocol)||!u.hostname.includes('.')&&u.hostname!=='localhost')throw 0;href=u.href;}
    catch{return {ok:false,error:'Indirizzo non valido.'};}
    if(ws.homeLinks.length>=rules.MAX_LINKS)return {ok:false,error:`Al massimo ${rules.MAX_LINKS} link.`};
    ws.homeLinks=rules.normalizeLinks([...ws.homeLinks,{url:href,title:title||''}]);
    save();windows.emitAll();
    return {ok:true};
  });
  add('removeHomeLink',{index:'int'},'Toglie un link rapido dalla Home del workspace attivo.',({index},w)=>{
    const ws=data.workspaces.find(x=>x.name===w?.workspace);
    if(!ws||!ws.homeLinks[index])return {ok:false,error:'Link non trovato.'};
    ws.homeLinks.splice(index,1);save();windows.emitAll();
    return {ok:true};
  });
}

module.exports={registerAppearanceCommands};
