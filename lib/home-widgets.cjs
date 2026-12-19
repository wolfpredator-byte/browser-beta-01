'use strict';

/**
 * Beta 0.36 — widget della Home (orologio, meteo, note, siti, schede recenti, pagina web) e animazioni.
 * Regole in home-widgets-rules.cjs. Il meteo arriva da Open-Meteo (gratuito, senza chiave):
 * https://open-meteo.com — si aggiorna al massimo ogni 30 minuti per città.
 */
const {net}=require('electron');
const {state,save,saveSoon}=require('./state.cjs');
const rules=require('./home-widgets-rules.cjs');

const WEATHER_MS=30*60*1000;

// ── Icone dei siti (Beta 0.36) ──
// Si ricordano quelle viste nelle schede (per sito, data.siteIcons, al massimo 300) e per i siti mai aperti
// si chiede /favicon.ico una volta sola, con la sessione delle pagine.
const ICON_MAX=60*1024,ICON_KEEP=300;
const asked=new Set();
const originOf=url=>{try{const u=new URL(url);return /^https?:$/.test(u.protocol)?u.origin:'';}catch{return '';}};
function rememberIcon(url,data){
  const origin=originOf(url);
  if(!origin||typeof data!=='string'||!data.startsWith('data:image/')||data.length>ICON_MAX*1.4)return;
  const icons=state.data.siteIcons||(state.data.siteIcons={});
  if(icons[origin]===data)return;
  delete icons[origin];icons[origin]=data;
  const keys=Object.keys(icons);
  for(const k of keys.slice(0,Math.max(0,keys.length-ICON_KEEP)))delete icons[k];
  saveSoon();
}
function iconFor(url){
  const origin=originOf(url);
  if(!origin)return null;
  const known=state.data.siteIcons?.[origin];
  if(known)return known;
  if(!asked.has(origin)){
    asked.add(origin);
    const {session}=require('electron');
    session.fromPartition(require('./web-rules.cjs').PARTITION).fetch(origin+'/favicon.ico',{signal:AbortSignal.timeout(6000)})
      .then(async r=>{
        const type=(r.headers.get('content-type')||'').split(';')[0];
        const body=Buffer.from(await r.arrayBuffer());
        if(!r.ok||!/^image\//.test(type)||!body.length||body.length>ICON_MAX)return;
        rememberIcon(origin,`data:${type};base64,${body.toString('base64')}`);
        require('./windows.cjs').emitAll();
      }).catch(()=>{});
  }
  return null;
}
const withIcon=item=>({...item,icon:iconFor(item.url)});
const weather=new Map(); // "lat,lon" → {at,data,error,loading}

async function getJson(url){
  const r=await net.fetch(url,{headers:{'User-Agent':'VARCO'}});
  if(!r.ok)throw new Error('HTTP '+r.status);
  return r.json();
}
/** Cerca una città (Open-Meteo geocoding). */
async function findCity(name){
  const q=encodeURIComponent(String(name).trim().slice(0,80));
  const j=await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${q}&count=1&language=it&format=json`);
  const p=j.results?.[0];
  if(!p)return null;
  return {lat:p.latitude,lon:p.longitude,place:[p.name,p.admin1,p.country].filter(Boolean).join(', ')};
}
function refreshWeather(lat,lon){
  const key=lat.toFixed(2)+','+lon.toFixed(2);
  const cur=weather.get(key);
  if(cur&&(cur.loading||Date.now()-cur.at<WEATHER_MS))return;
  weather.set(key,{...cur,loading:true,at:cur?.at||0});
  getJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=4`)
    .then(j=>{
      const day=i=>({date:j.daily.time[i],max:Math.round(j.daily.temperature_2m_max[i]),min:Math.round(j.daily.temperature_2m_min[i]),code:j.daily.weather_code[i],
        text:rules.weatherText(j.daily.weather_code[i])[0],icon:rules.weatherText(j.daily.weather_code[i])[1]});
      weather.set(key,{at:Date.now(),data:{temp:Math.round(j.current.temperature_2m),code:j.current.weather_code,
        text:rules.weatherText(j.current.weather_code)[0],icon:rules.weatherText(j.current.weather_code)[1],days:[1,2,3].map(day)}});
    })
    .catch(error=>weather.set(key,{at:Date.now()-WEATHER_MS+5*60*1000,error:'Meteo non disponibile ('+error.message+').'}))
    .finally(()=>require('./windows.cjs').emitAll());
}

/** Stato del progetto del workspace: tipo, comandi di avvio e indirizzo del server (solo se ha una cartella). */
function projectInfo(ws,n){
  const folder=state.data.workspaces.find(x=>x.name===ws)?.projectPath;
  if(!folder)return null;
  let kind=null,commands=[];
  try{kind=require('./project-types.cjs').snapshot(ws);}catch{}
  try{commands=require('./project-processes.cjs').snapshot(ws).map(c=>({index:c.index,name:c.name,command:c.command,status:c.status,ready:c.ready,url:c.url,phase:c.phaseLabel||''}));}catch{}
  const typeLabel=kind?.type?require('./project-type-rules.cjs').TYPES[kind.type]?.label||'':'';
  return {folder,type:typeLabel,commands:n?commands.slice(0,n):commands,total:commands.length,url:commands.find(c=>c.url)?.url||null};
}
/** Telefoni abbinati (lib/link.cjs): nome, ultima volta visto, cose in coda per lui. */
function phoneInfo(){
  try{
    const l=require('./link.cjs').snapshot().link;
    const d=[...l.devices].sort((a,b)=>(b.lastSeen||0)-(a.lastSeen||0))[0];
    return d?{paired:true,name:d.name,lastSeen:d.lastSeen||0,waiting:l.devices.reduce((s,x)=>s+(x.waiting||0),0),count:l.devices.length}:{paired:false,enabled:l.enabled};
  }catch{return {paired:false};}
}
function gamesInfo(){
  const games=state.data.games||[];
  const running=games.find(g=>state.gameWatcher?.isRunning?.(g.id));
  return {count:games.length,running:running?{id:running.id,name:running.name}:null};
}

/**
 * Per la cornice: le parti della Home con i loro dati pronti.
 * I dati delle sezioni (schede, progetto, telefono…) si calcolano solo mentre la Home si vede.
 */
function snapshot(w){
  const {data}=state;
  const widgets=data.homeWidgets.map(x=>{
    // Beta 0.37: l'avviso resta solo se il modulo Widevine non è (ancora) pronto.
    if(x.type==='webframe'&&x.url){const drm=rules.drmService(x.url);const st=require('./drm.cjs').status.state;
      if(drm&&st!=='ready')return {...x,drm,drmState:st};}
    if(x.on&&x.type==='weather'&&Number.isFinite(x.lat)&&Number.isFinite(x.lon)){
      refreshWeather(x.lat,x.lon);
      const cur=weather.get(x.lat.toFixed(2)+','+x.lon.toFixed(2));
      return {...x,weather:cur?.data||null,weatherError:cur?.error||''};
    }
    return x;
  });
  const base={homeWidgets:widgets,homeHero:data.homeHero,homeMotion:data.homeMotion,
    homeMeta:{sections:rules.SECTIONS,widgets:rules.WIDGET_TYPES,max:rules.MAX_WIDGETS}};
  const active=state.tabs.find(t=>t.id===w.activeId);
  if(!active?.isHome||active.url!=='app://home')return base;
  const on=new Map(widgets.filter(x=>x.on).map(x=>[x.type,x]));
  const ws=w.workspace,n=type=>on.get(type)?.n??0;
  const own=state.tabs.filter(t=>!t.isHome&&t.workspace===ws);
  const home={ws:{name:ws,tabs:own.length}};
  if(on.has('links'))home.linkIcons=Object.fromEntries((data.workspaces.find(x=>x.name===ws)?.homeLinks||[]).map(l=>[l.url,iconFor(l.url)]));
  if(on.has('resume')){
    const r=on.get('resume');
    home.recent=own.filter(t=>t.id!==w.activeId).sort((a,b)=>(b.lastSeen||0)-(a.lastSeen||0)).slice(0,r.n||8)
      .map(t=>({id:t.id,title:t.title||t.url,url:t.url,favicon:t.favicon||null,at:t.lastSeen||0}));
    home.closed=r.n2?data.closedTabs.filter(t=>t.workspace===ws&&!t.home).slice(0,r.n2).map(t=>({url:t.url,title:t.title||t.url,at:t.closedAt||0,icon:iconFor(t.url)})):[];
  }
  if(on.has('project'))home.project=projectInfo(ws,n('project'));
  if(on.has('wsnotes'))home.notes=data.notes[ws]?.text||'';
  if(on.has('sessions'))home.sessions=data.savedSessions.map((s,index)=>({index,name:s.name,tabs:s.tabs.length,workspace:s.workspace}))
    .filter(s=>s.workspace===ws).reverse();
  if(on.has('more')){
    home.phone=phoneInfo();home.games=gamesInfo();
    try{const l=require('./launcher.cjs').settingsSnapshot();home.launcher=l.enabled&&l.active?(require('../launcher-rules.js').HOTKEYS.find(h=>h[0]===l.active)||[])[1]||l.active:'';}catch{home.launcher='';}
  }
  if(on.has('bookmarks'))home.bookmarks=data.bookmarks.slice(0,n('bookmarks')||60).map(withIcon);
  if(on.has('top'))home.top=rules.topSites(data.history,n('top')||12).map(withIcon);
  return {...base,home};
}

const windowOf=ctx=>ctx?.window||require('./windows.cjs').focusedWindow();
function register(bus){
  const {data}=state;
  const changed=()=>{save();require('./windows.cjs').emitAll();};
  bus.register('homeWidgetAdd',{args:{type:Object.keys(rules.ALL_TYPES)},description:'Aggiunge un widget alla Home.',run:(_c,{type})=>{
    const r=rules.addWidget(data.homeWidgets,type);
    if(!r.ok)return r;
    data.homeWidgets=r.list;changed();return {ok:true,id:r.widget?.id||null};
  }});
  bus.register('homeWidgetRemove',{args:{id:'string'},description:'Toglie un widget dalla Home.',
    run:(_c,{id})=>{data.homeWidgets=rules.removeWidget(data.homeWidgets,id);changed();}});
  bus.register('homeWidgetMove',{args:{id:'string',dir:'int'},description:'Sposta un widget prima (-1) o dopo (1).',
    run:(_c,{id,dir})=>{data.homeWidgets=rules.moveWidget(data.homeWidgets,id,dir);changed();}});
  bus.register('homeWidgetNotes',{args:{id:'string',text:'string'},description:'Testo del widget Note.',run:(_c,{id,text})=>{
    data.homeWidgets=rules.updateWidget(data.homeWidgets,id,{text});saveSoon(); // niente emitAll: stai scrivendo
  }});
  bus.register('homeWidgetSet',{args:{id:'string',url:'string?',cols:'int?',height:'int?',seconds:'bool?'},description:'Impostazioni di un widget (pagina web, orologio).',
    run:(_c,{id,...changes})=>{
      if(changes.url!==undefined&&changes.url&&!/^https?:\/\//i.test(changes.url))changes.url='https://'+changes.url.trim();
      data.homeWidgets=rules.updateWidget(data.homeWidgets,id,changes);changed();
    }});
  bus.register('homeWidgetCity',{args:{id:'string',city:'string'},description:'Città del widget Meteo.',run:async(_c,{id,city})=>{
    let found;
    try{found=await findCity(city);}catch(error){return {ok:false,error:'Ricerca della città non riuscita: '+error.message};}
    if(!found)return {ok:false,error:`Città «${city}» non trovata.`};
    data.homeWidgets=rules.updateWidget(data.homeWidgets,id,{city,...found});changed();
    return {ok:true,place:found.place};
  }});
  bus.register('sitePreview',{args:{url:'string',x:'int',y:'int'},description:'Anteprima di un sito al passaggio del mouse (Home).',
    run:(ctx,{url,x,y})=>require('./site-preview.cjs').show(windowOf(ctx),{url,x,y})});
  bus.register('sitePreviewHide',{description:'Chiude la finestrella di anteprima del sito.',run:ctx=>{require('./site-preview.cjs').hide(windowOf(ctx));}});
  bus.register('homeSectionSet',{args:{id:'string',on:'bool?',n:'int?',n2:'int?'},description:'Home: accende o spegne una parte e sceglie quanti elementi mostra.',
    run:(_c,{id,on,n,n2})=>{data.homeWidgets=rules.setSection(data.homeWidgets,id,{on,n,n2});changed();}});
  bus.register('homeHero',{args:{hero:rules.HERO},description:'Home: logo, nome e motto grandi, medi, in una riga o nascosti.',
    run:(_c,{hero})=>{data.homeHero=rules.normalizeHero(hero);changed();}});
  bus.register('homeReset',{description:'Home come all’inizio (le note e le pagine dei widget si perdono).',
    run:()=>{data.homeWidgets=rules.defaultWidgets();data.homeHero='medio';changed();}});
  bus.register('homeSessionOpen',{args:{index:'int'},description:'Riapre le schede di una sessione salvata.',run:(ctx,{index})=>{
    const w=windowOf(ctx),sess=data.savedSessions[index];if(!w||!sess)return {ok:false,error:'Sessione non trovata.'};
    const tabs=require('./tabs.cjs');for(const t of sess.tabs)tabs.newTab(t.url,w.workspace,{pane:w.pane,activate:false});
    require('./windows.cjs').emitAll();return {ok:true};}});
  bus.register('setHomeMotion',{args:{key:Object.keys(rules.MOTION),enabled:'bool'},description:'Animazioni della Home.',
    run:(_c,{key,enabled})=>{data.homeMotion={...data.homeMotion,[key]:enabled};changed();}});
}

module.exports={snapshot,register,findCity,rememberIcon,iconFor};
