'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const r=require('../lib/home-widgets-rules.cjs');

test('widget: solo tipi noti, campi ripuliti, id unici',()=>{
  const list=r.normalizeWidgets([{type:'clock',id:'aaaa'},{type:'boh'},{type:'webframe',url:'javascript:x',id:'aaaa'},{type:'notes',text:'ciao',extra:1}]);
  const widgets=list.filter(w=>!r.SECTIONS[w.type]);
  assert.deepEqual(widgets.map(w=>w.type),['clock','webframe','notes']);
  assert.equal(widgets[1].url,'');
  assert.notEqual(widgets[1].id,'aaaa');
  assert.deepEqual(Object.keys(widgets[2]).sort(),['id','on','text','type']);
  // Beta 0.57: le sezioni che mancano si aggiungono in fondo, spente.
  assert.deepEqual(list.filter(w=>r.SECTIONS[w.type]).map(w=>w.on),Object.keys(r.SECTIONS).map(()=>false));
});

test('widget: aggiungi, sposta, aggiorna, togli, limite',()=>{
  let a=r.addWidget([],'clock');assert.ok(a.ok);
  let list=a.list;
  list=r.addWidget(list,'weather').list;
  const [c,w]=list;
  assert.deepEqual(r.moveWidget(list,w.id,-1).map(x=>x.type),['weather','clock']);
  assert.equal(r.moveWidget(list,c.id,-1),list);
  list=r.updateWidget(list,w.id,{city:'Roma',lat:41.9,lon:12.5,type:'notes'});
  assert.equal(list[1].type,'weather');assert.equal(list[1].city,'Roma');
  assert.deepEqual(r.removeWidget(list,c.id).map(x=>x.type),['weather']);
  assert.equal(r.addWidget(list,'boh').ok,false);
  const full=Array.from({length:r.MAX_WIDGETS},()=>({type:'clock'}));
  assert.equal(r.addWidget(r.normalizeWidgets(full),'clock').ok,false);
});

test('animazioni della Home accese salvo scelta',()=>{
  // Beta 0.57: resta solo l'entrata (sfondo animato e sollevamento tolti).
  assert.deepEqual(r.normalizeMotion(undefined),{enter:true});
  assert.deepEqual(r.normalizeMotion({enter:false,background:true}),{enter:false});
});

test('siti più visitati e meteo',()=>{
  const h=[{url:'https://www.a.it/1'},{url:'https://www.a.it/2'},{url:'https://b.it/'},{url:'file:///c'},{url:'boh'}];
  assert.deepEqual(r.topSites(h).map(s=>[s.title,s.count]),[['a.it',2],['b.it',1]]);
  assert.deepEqual(r.weatherText(0),['Sereno','☀️']);
  assert.equal(r.weatherText(63)[0],'Pioggia');
  assert.equal(r.weatherText(96)[0],'Temporale');
});

test('Beta 0.36: riquadri di sempre come widget (uno per tipo) e prima migrazione',()=>{
  const list=r.normalizeWidgets([{type:'links'},{type:'links'},{type:'clock'},{type:'clock'}]);
  assert.deepEqual(list.slice(0,3).map(w=>w.type),['links','clock','clock']);
  assert.equal(list.filter(w=>w.type==='links').length,1);
  assert.equal(r.addWidget(list,'links').ok,false);
  const q=r.addWidget(list,'quick');
  assert.equal(q.ok,true);assert.equal(q.list.find(w=>w.type==='quick').on,true);
  assert.deepEqual(r.migrateLayout([{type:'clock'}],{quick:false,jarvis:false}).map(w=>w.type),['clock','links','projects','workspace']);
  assert.deepEqual(r.migrateLayout([],undefined).map(w=>w.type),['links','projects','quick','jarvis','workspace']);
});

test('Beta 0.36: widget web con larghezza a colonne e altezza libera',()=>{
  const [a,b,c]=r.normalizeWidgets([{type:'webframe',url:'https://a.it',size:'large'},{type:'webframe',cols:9,height:5},{type:'webframe',cols:2,height:444}]);
  assert.deepEqual([a.cols,a.height],[3,520]);
  assert.deepEqual([b.cols,b.height],[3,160]);
  assert.deepEqual([c.cols,c.height],[2,444]);
  assert.equal('size' in a,false);
  const [d]=r.updateWidget([c],c.id,{cols:1,height:300});
  assert.deepEqual([d.cols,d.height,d.url],[1,300,'']);
});

test('Beta 0.36: avviso per i siti che chiedono Widevine (Spotify & co.)',()=>{
  assert.equal(r.drmService('https://open.spotify.com/?flow=1'),'Spotify');
  assert.equal(r.drmService('https://www.netflix.com/browse'),'Netflix');
  assert.equal(r.drmService('https://music.amazon.it/'),'Amazon Music');
  assert.equal(r.drmService('https://www.youtube.com/watch?v=1'),'');
  assert.equal(r.drmService('https://notspotify.com/'),'');
  assert.equal(r.drmService('boh'),'');
});

test('Beta 0.57: Home nuova, sezioni accese e quanti elementi',()=>{
  const list=r.defaultWidgets();
  assert.deepEqual(list.filter(w=>w.on).map(w=>w.type),r.START_ON);
  assert.deepEqual(list.filter(w=>!w.on).map(w=>w.type),['bookmarks','top','quick']);
  const resume=list.find(w=>w.type==='resume');
  assert.deepEqual([resume.n,resume.n2],[r.SECTIONS.resume.def,r.SECTIONS.resume.def2]);
  // Solo i valori offerti: un numero diverso torna al predefinito.
  let next=r.setSection(list,resume.id,{n:8,n2:0});
  assert.deepEqual([next.find(w=>w.id===resume.id).n,next.find(w=>w.id===resume.id).n2],[8,0]);
  next=r.setSection(next,resume.id,{n:7});
  assert.equal(next.find(w=>w.id===resume.id).n,r.SECTIONS.resume.def);
  next=r.setSection(next,resume.id,{on:false});
  assert.equal(next.find(w=>w.id===resume.id).on,false);
  // Togliere una sezione la spegne soltanto; un widget invece sparisce.
  assert.equal(r.removeWidget(list,resume.id).find(w=>w.id===resume.id).on,false);
});

test('Beta 0.57: dalla Home 0.36–0.56 non si perde niente',()=>{
  const old=[{type:'clock',id:'cccc'},{type:'links'},{type:'sites'},{type:'notes',text:'ciao'},{type:'jarvis'},{type:'workspace'}];
  const list=r.migrateToSections(old);
  const on=t=>list.find(w=>w.type===t)?.on;
  assert.equal(on('links'),true);assert.equal(on('bookmarks'),true);assert.equal(on('top'),true);assert.equal(on('quick'),false);
  for(const t of ['resume','project','wsnotes','sessions','resources','more'])assert.equal(on(t),true,t);
  assert.deepEqual(list.filter(w=>!r.SECTIONS[w.type]).map(w=>[w.type,w.text||'']),[['clock',''],['notes','ciao']]);
  assert.equal(list.find(w=>w.type==='clock').id,'cccc');
  // Senza Link rapidi la sezione resta spenta.
  assert.equal(r.migrateToSections([{type:'clock'}]).find(w=>w.type==='links').on,false);
});

test('Beta 0.57: logo, nome e motto in quattro misure',()=>{
  assert.equal(r.normalizeHero(undefined),'medio');
  assert.equal(r.normalizeHero('grande'),'grande');
  assert.equal(r.normalizeHero('enorme'),'medio');
  assert.deepEqual(r.HERO,['grande','medio','piccolo','nascosto']);
});
