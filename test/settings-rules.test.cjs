'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {CATEGORIES,LAYOUTS,summaries,problems}=require('../settings-rules.js');

const base={
  settings:{engines:[{id:'google',label:'Google'}],searchEngine:'google',sleepAfterMinutes:30,autoArchive:{enabled:true,days:7},launcher:{enabled:true,registered:true},
    adblock:{enabled:true,state:'ready',lastCheck:{ok:true},lists:[{id:'ads',on:true,rules:1200},{id:'soc',on:false,rules:50},{id:'fix',on:true,rules:9}]},
    sitesWithPermissions:3,gameWatcher:true,jarvis:{enabled:false},runInBackground:true,versions:{app:'0.49.0'}},
  appearanceSettings:{themes:[{id:'varco',label:'VARCO'}],theme:'varco',mode:'scuro'},
  frame:{preset:'colonna',config:{compact:true}},
  passwords:{mode:'bitwarden',entries:[{},{}],bitwarden:{installed:true,version:'2026.11.1'}},
  link:{enabled:true,error:'',devices:[{name:'Pixel 8',lastSeen:1}]},
  extensions:{list:[{},{},{}]},
  update:{state:'latest',current:'0.49.0',supported:true},
};

test('stato di ogni categoria in parole', ()=>{
  assert.deepEqual(summaries(base,()=>'4 minuti fa'),{
    aspetto:'VARCO · tema scuro',finestra:'Colonna unica · compatta',ricerca:'Google · launcher acceso',schede:'Sospese dopo 30 min · archivio 7 giorni',
    siti:'3 siti con permessi',blocco:(1200).toLocaleString('it-IT')+' regole',password:'Bitwarden 2026.11.1 · 2 ancora in VARCO',telefono:'Pixel 8 · visto 4 minuti fa',
    estensioni:'3 estensioni',giochi:'Rileva l’avvio',jarvis:'Spento',avvio:'Resta vicino all’orologio',dati:'VARCO 0.49.0'});
  assert.deepEqual(problems(base),[]);
});

test('stato mancante o spento non rompe l’indice', ()=>{
  const s=summaries({});
  for(const c of CATEGORIES)assert.equal(typeof s[c.id],'string',c.id);
  assert.equal(s.telefono,'Collegamento spento');
  assert.deepEqual(problems({}),[]);
});

test('gli errori finiscono in «Da sistemare» e portano alla loro riga', ()=>{
  const st={...base,link:{...base.link,error:'EADDRINUSE'},update:{...base.update,state:'error',error:'ETIMEDOUT'},
    settings:{...base.settings,launcher:{enabled:true,registered:false},adblock:{...base.settings.adblock,lastCheck:{ok:false}}}};
  assert.deepEqual(problems(st).map(p=>[p.id,p.row]),[['ricerca','hotkey'],['blocco','adupd'],['telefono','linkstate'],['dati','upd']]);
  // Senza aggiornamenti automatici (npm start) o con il blocco spento non c'è niente da sistemare.
  assert.deepEqual(problems({update:{state:'error',supported:false},settings:{adblock:{enabled:false,state:'error'}}}),[]);
});

test('le disposizioni pronte sono le stesse del processo principale', ()=>{
  const {PRESETS}=require('../lib/frame-layout-rules.cjs');
  assert.deepEqual(Object.entries(LAYOUTS).map(([id,[,tabs,sidebar,merge]])=>[id,tabs,sidebar,merge]),Object.entries(PRESETS).map(([id,p])=>[id,p.tabs,p.sidebar,p.merge]));
});
