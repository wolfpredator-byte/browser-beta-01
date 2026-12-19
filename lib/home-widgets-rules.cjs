'use strict';

/**
 * Home: cosa c'è, in che ordine, quanti elementi mostra ogni parte, logo e animazioni.
 * Senza Electron, testato in test/home-widgets-rules.test.cjs.
 *
 * Beta 0.57: la Home è un elenco di parti (data.homeWidgets, homeLayout 3).
 * - Sezioni: una per tipo; si accendono e si spengono (on), non si cancellano. n = quanti elementi (0 = tutti).
 * - Widget: orologio, meteo, note veloci, pagina web; se ne possono avere più di uno e si tolgono.
 * Tutte le voci: {id,type,on,n?,n2?,...campi del widget}. data.homeHero = misura di logo, nome e motto.
 */
const SECTIONS={
  links:{label:'Fast link',wide:true,count:[6,9,12,0],def:9,unit:'link'},
  resume:{label:'Riprendi',count:[3,5,8],def:5,unit:'schede aperte',count2:[0,2,4],def2:2,unit2:'chiuse da poco'},
  project:{label:'Progetto',count:[0,2,4],def:2,unit:'comandi',note:'Solo nei workspace con una cartella collegata.'},
  wsnotes:{label:'Note del workspace',count:[3,5,0],def:3,unit:'righe'},
  sessions:{label:'Sessioni salvate',count:[3,5,0],def:3,unit:'sessioni',note:'Compare se ne hai salvate in questo workspace.'},
  resources:{label:'Risorse salvate',count:[3,6,0],def:3,unit:'risorse',note:'Compare se il workspace ne ha.'},
  more:{label:'Anche in VARCO',wide:true,count:[3,6],def:6,unit:'voci',note:'Telefono, download, JARVIS, giochi, command center, launcher.'},
  bookmarks:{label:'Preferiti',wide:true,count:[6,12,0],def:6,unit:'siti'},
  top:{label:'Più visitati',wide:true,count:[6,12],def:6,unit:'siti'},
  quick:{label:'Cartelle di Windows'}
};
const WIDGET_TYPES={clock:'Orologio e data',weather:'Meteo',notes:'Note veloci',webframe:'Pagina web'};
/** Sezioni accese in una Home nuova, nell'ordine; le altre ci sono ma spente. */
const START_ON=['links','resume','project','wsnotes','sessions','resources','more'];
const ALL_TYPES={...Object.fromEntries(Object.entries(SECTIONS).map(([k,v])=>[k,v.label])),...WIDGET_TYPES};
/** Per compatibilità: «riquadri di sempre» = sezioni (una per tipo). */
const BUILTIN=Object.fromEntries(Object.entries(SECTIONS).map(([k,v])=>[k,v.label]));
const MAX_WIDGETS=24;
const HERO=['grande','medio','piccolo','nascosto'];
/** Widget web: larghezza (1 = mezza riga, 2 o più = riga intera) e altezza in pixel, scelte trascinando l'angolo. */
const WEB_COLS=[1,3],WEB_HEIGHT=[160,1000];
const MOTION={enter:'Entrata morbida della Home'};
const WEB_HEIGHTS={small:260,medium:380,large:520};

const isWeb=url=>typeof url==='string'&&/^https?:\/\//i.test(url)&&url.length<=2000;
const newId=()=>Math.random().toString(36).slice(2,10);
const pick=(list,v,def)=>list.includes(v)?v:def;

/** Campi ammessi di ogni tipo, ripuliti. */
function cleanFields(type,w){
  const sec=SECTIONS[type];
  if(sec){
    const out={};
    if(sec.count)out.n=pick(sec.count,w.n,sec.def);
    if(sec.count2)out.n2=pick(sec.count2,w.n2,sec.def2);
    return out;
  }
  if(type==='weather')return {city:String(w.city||'').slice(0,80),lat:Number.isFinite(w.lat)?w.lat:null,lon:Number.isFinite(w.lon)?w.lon:null,place:String(w.place||'').slice(0,120)};
  if(type==='notes')return {text:String(w.text||'').slice(0,4000)};
  if(type==='webframe'){
    const fromSize=WEB_HEIGHTS[w.size]; // 0.36 prima versione: altezza scelta da un menu
    const height=Number.isFinite(w.height)?w.height:fromSize||WEB_HEIGHTS.medium;
    const cols=Number.isFinite(w.cols)?w.cols:3;
    return {url:isWeb(w.url)?w.url:'',cols:Math.round(Math.min(WEB_COLS[1],Math.max(WEB_COLS[0],cols))),
      height:Math.round(Math.min(WEB_HEIGHT[1],Math.max(WEB_HEIGHT[0],height)))};
  }
  if(type==='clock')return {seconds:w.seconds===true};
  return {};
}
/**
 * Elenco ripulito: tipi noti, una sola voce per sezione, e ogni sezione presente (quelle mancanti in fondo, spente).
 */
function normalizeWidgets(raw){
  const seen=new Set(),sections=new Set();
  const list=(Array.isArray(raw)?raw:[]).filter(w=>{
    if(!w||!Object.hasOwn(ALL_TYPES,w.type))return false;
    if(!SECTIONS[w.type])return true;
    if(sections.has(w.type))return false;
    sections.add(w.type);return true;
  });
  for(const type of Object.keys(SECTIONS))if(!sections.has(type))list.push({type,on:false});
  let widgets=0;
  return list.filter(w=>SECTIONS[w.type]||++widgets<=MAX_WIDGETS).map(w=>{
    let id=typeof w.id==='string'&&/^[a-z0-9]{4,16}$/.test(w.id)?w.id:newId();
    while(seen.has(id))id=newId();
    seen.add(id);
    return {id,type:w.type,on:w.on!==false,...cleanFields(w.type,w)};
  });
}
/** Home di una installazione nuova. */
const defaultWidgets=()=>normalizeWidgets(START_ON.map(type=>({type})));
function addWidget(list,type){
  if(!Object.hasOwn(WIDGET_TYPES,type)){
    if(!SECTIONS[type])return {ok:false,error:'Widget sconosciuto.'};
    // Una sezione non si aggiunge due volte: si accende.
    const cur=list.find(w=>w.type===type);
    if(cur?.on)return {ok:false,error:'È già nella Home.'};
    return cur?{ok:true,list:setSection(list,cur.id,{on:true}),widget:{...cur,on:true}}:{ok:true,list:normalizeWidgets([...list,{type}]),widget:null};
  }
  if(list.filter(w=>!SECTIONS[w.type]).length>=MAX_WIDGETS)return {ok:false,error:`Al massimo ${MAX_WIDGETS} widget.`};
  const widget=normalizeWidgets([{type}]).find(w=>w.type===type);
  return {ok:true,list:[...list,widget],widget};
}
/** Un widget si toglie; una sezione si spegne (resta nell'elenco, al suo posto). */
function removeWidget(list,id){
  const w=list.find(x=>x.id===id);
  if(w&&SECTIONS[w.type])return setSection(list,id,{on:false});
  return list.filter(x=>x.id!==id);
}
/** Sposta di un posto (dir -1 = prima, +1 = dopo). */
function moveWidget(list,id,dir){
  const i=list.findIndex(w=>w.id===id),j=i+(dir<0?-1:1);
  if(i<0||j<0||j>=list.length)return list;
  const out=[...list];[out[i],out[j]]=[out[j],out[i]];
  return out;
}
function updateWidget(list,id,changes){
  return list.map(w=>w.id===id?{id,type:w.type,on:w.on,...cleanFields(w.type,{...w,...changes})}:w);
}
/** Accende, spegne o cambia «quanti» di una voce (sezione o widget). */
function setSection(list,id,{on,n,n2}={}){
  return list.map(w=>{
    if(w.id!==id)return w;
    const next={...w};
    if(typeof on==='boolean')next.on=on;
    if(n!==undefined)next.n=n;
    if(n2!==undefined)next.n2=n2;
    return {id,type:w.type,on:next.on,...cleanFields(w.type,next)};
  });
}
const normalizeHero=h=>HERO.includes(h)?h:'medio';

/**
 * Prima volta con la 0.36 (homeLayout assente): i riquadri di sempre entrano nell'elenco, dopo i widget,
 * tranne quelli che avevi nascosto dalle Impostazioni (appearance.home[tipo]===false). Restituisce l'elenco 0.36.
 */
const BUILTIN_036=['links','projects','quick','jarvis','workspace'];
function migrateLayout(widgets,home){
  const list=(Array.isArray(widgets)?widgets:[]).filter(w=>w&&typeof w.type==='string');
  const missing=BUILTIN_036.filter(k=>home?.[k]!==false&&!list.some(w=>w.type===k));
  return [...list,...missing.map(type=>({type}))];
}
/**
 * Beta 0.57: dalla Home 0.36–0.56 (homeLayout 2) alla Home a sezioni. Non si perde niente:
 * - le sezioni nuove (Riprendi, Progetto, Note, Sessioni, Risorse, Anche in VARCO) entrano accese;
 * - Link rapidi → Fast link (spenta se l'avevi tolta); Schede recenti → Riprendi;
 *   Preferiti e più visitati → Preferiti + Più visitati; Accesso rapido → Cartelle di Windows;
 *   Progetti, JARVIS e Workspace attivo finiscono in Progetto, «Anche in VARCO» e Risorse salvate;
 * - orologio, meteo, note veloci e pagine web restano com'erano, nel loro ordine, dopo le sezioni.
 */
function migrateToSections(old){
  const list=Array.isArray(old)?old.filter(w=>w&&typeof w.type==='string'):[];
  const had=t=>list.some(w=>w.type===t);
  const out=[{type:'links',on:had('links')},{type:'resume'},{type:'project'},{type:'wsnotes'},{type:'sessions'},{type:'resources'},{type:'more'},
    {type:'bookmarks',on:had('sites')},{type:'top',on:had('sites')},{type:'quick',on:had('quick')}];
  // Dove stava «Link rapidi» rispetto ai widget: se era prima di tutti resta in cima (com'è nella Home nuova).
  for(const w of list)if(WIDGET_TYPES[w.type])out.push(w);
  return normalizeWidgets(out);
}
function normalizeMotion(raw){
  const m=raw&&typeof raw==='object'?raw:{};
  return Object.fromEntries(Object.keys(MOTION).map(k=>[k,m[k]!==false]));
}

/**
 * Beta 0.36: siti che per suonare chiedono Widevine (DRM), che VARCO (Electron) non ha.
 * Restituisce il nome del servizio, oppure '' se il sito non ne ha bisogno.
 */
const DRM_SITES=[['spotify.com','Spotify'],['netflix.com','Netflix'],['primevideo.com','Prime Video'],['disneyplus.com','Disney+'],
  ['music.apple.com','Apple Music'],['tv.apple.com','Apple TV+'],['music.amazon.','Amazon Music'],['tidal.com','Tidal'],['deezer.com','Deezer']];
function drmService(url){
  let host='';try{host=new URL(url).hostname.toLowerCase();}catch{return '';}
  const hit=DRM_SITES.find(([d])=>d.endsWith('.')?host.startsWith(d)||host.includes('.'+d):host===d||host.endsWith('.'+d));
  return hit?hit[1]:'';
}

/** Siti più visitati: contati per indirizzo d'origine nella cronologia. */
function topSites(history,limit=8){
  const counts=new Map();
  for(const h of history||[]){
    let origin;try{const u=new URL(h.url);if(!/^https?:$/.test(u.protocol))continue;origin=u.origin;}catch{continue;}
    const c=counts.get(origin)||{url:origin+'/',title:origin.replace(/^https?:\/\/(www\.)?/,''),count:0};
    c.count++;counts.set(origin,c);
  }
  return [...counts.values()].sort((a,b)=>b.count-a.count).slice(0,limit);
}

/** Codici meteo WMO (Open-Meteo) → testo e simbolo. */
function weatherText(code){
  const c=Number(code);
  if(c===0)return ['Sereno','☀️'];
  if(c<=2)return ['Poco nuvoloso','🌤️'];
  if(c===3)return ['Nuvoloso','☁️'];
  if(c===45||c===48)return ['Nebbia','🌫️'];
  if(c>=51&&c<=57)return ['Pioviggine','🌦️'];
  if(c>=61&&c<=67||c>=80&&c<=82)return ['Pioggia','🌧️'];
  if(c>=71&&c<=77||c===85||c===86)return ['Neve','🌨️'];
  if(c>=95)return ['Temporale','⛈️'];
  return ['—','🌡️'];
}

module.exports={drmService,SECTIONS,WIDGET_TYPES,BUILTIN,ALL_TYPES,START_ON,HERO,WEB_COLS,WEB_HEIGHT,migrateLayout,migrateToSections,defaultWidgets,MAX_WIDGETS,MOTION,WEB_HEIGHTS,normalizeWidgets,addWidget,removeWidget,moveWidget,updateWidget,setSection,normalizeHero,normalizeMotion,topSites,weatherText};
