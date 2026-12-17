'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {frameLayout,normalizeLayout,presetOf,compactInsets,COMPACT_EDGE,PRESETS,HEADER,TABS_BAR,TABS_COLUMN,MERGED_COLUMN,SIDEBAR_STRIP}=require('../lib/frame-layout-rules.cjs');

const W={width:1600,height:900};

test('classico: barra laterale a sinistra, schede in basso', ()=>{
  const f=frameLayout(W,PRESETS.classico,'compact');
  assert.deepEqual([f.top,f.bottom,f.left,f.right],[HEADER,TABS_BAR,62,0]);
  assert.equal(f.tabs.orientation,'horizontal');
  assert.deepEqual([f.tabs.y,f.tabs.width],[900-TABS_BAR,1600]);
  assert.deepEqual([f.sidebar.x,f.sidebar.y,f.sidebar.height],[0,HEADER,900-HEADER-TABS_BAR]); // tra le strisce
});

test('colonna unica e icone + colonna', ()=>{
  const one=frameLayout(W,PRESETS.colonna,'compact');
  assert.equal(one.tabs,null);                       // le schede stanno dentro la colonna
  assert.equal(one.sidebar.merged,true);
  assert.deepEqual([one.left,one.bottom],[MERGED_COLUMN,0]);
  const two=frameLayout(W,PRESETS['icone-colonna'],'compact');
  assert.equal(two.sidebar.x,0);
  assert.equal(two.tabs.x,62);                       // le schede vicino alla pagina
  assert.equal(two.left,62+TABS_COLUMN);
  assert.equal(two.tabs.orientation,'vertical');
});

test('workspace in basso, tutto a destra, barra nascosta', ()=>{
  const low=frameLayout(W,PRESETS['workspace-basso'],'expanded');
  assert.deepEqual([low.bottom,low.left],[SIDEBAR_STRIP,TABS_COLUMN]);
  assert.equal(low.sidebar.orientation,'horizontal');
  assert.equal(low.tabs.height,900-HEADER-SIDEBAR_STRIP);
  const right=frameLayout(W,PRESETS.destra,'compact');
  assert.deepEqual([right.left,right.right],[0,MERGED_COLUMN]);
  assert.equal(right.sidebar.x,1600-MERGED_COLUMN);
  assert.deepEqual([right.sidebar.offset,right.sidebar.size],[0,MERGED_COLUMN]);
  assert.equal(frameLayout(W,PRESETS['icone-colonna'],'compact').tabs.offset,62);
  const hidden=frameLayout(W,PRESETS.colonna,'hidden');
  assert.equal(hidden.sidebar,null);
  assert.equal(hidden.tabs.width,TABS_COLUMN);        // la barra laterale sparisce, le schede restano
});

test('valori sbagliati e combinazioni pronte', ()=>{
  assert.deepEqual(normalizeLayout({tabs:'sopra',sidebar:42}),{tabs:'bottom',sidebar:'left',merge:true,compact:false,compactEdge:'medio'});
  assert.equal(normalizeLayout({compact:true}).compact,true);
  assert.equal(presetOf({tabs:'left',sidebar:'left',merge:false}),'icone-colonna');
  assert.equal(presetOf({tabs:'top',sidebar:'right'}),'');
  const top=frameLayout(W,PRESETS['schede-alto'],'compact');
  assert.deepEqual([top.top,top.bottom,top.tabs.y],[HEADER+TABS_BAR,0,HEADER]);
});

test('modalità compatta: la pagina va da bordo a bordo', ()=>{
  const f=compactInsets(frameLayout(W,PRESETS.classico,'compact'));
  assert.deepEqual([f.top,f.bottom,f.left,f.right],[COMPACT_EDGE,COMPACT_EDGE,COMPACT_EDGE,COMPACT_EDGE]);
  assert.ok(f.tabs&&f.sidebar);                        // le barre restano al loro posto, sotto la pagina
});

test('Beta 0.36: modalità compatta, bordo regolabile e pagina che scivola sotto la barra aperta', ()=>{
  const {normalizeLayout,peekShift,COMPACT_EDGES}=require('../lib/frame-layout-rules.cjs');
  assert.equal(normalizeLayout({}).compactEdge,'medio');
  assert.equal(normalizeLayout({compactEdge:'ampio'}).compactEdge,'ampio');
  assert.equal(normalizeLayout({compactEdge:'enorme'}).compactEdge,'medio');
  assert.ok(COMPACT_EDGES.medio>3&&COMPACT_EDGES.ampio>COMPACT_EDGES.medio);
  const f={top:70,bottom:40,left:62,right:0};
  assert.deepEqual(peekShift(f,'top'),{dx:0,dy:70});
  assert.deepEqual(peekShift(f,'bottom'),{dx:0,dy:-40});
  assert.deepEqual(peekShift(f,'left'),{dx:62,dy:0});
  assert.deepEqual(peekShift(f,'right'),{dx:0,dy:0});
  assert.deepEqual(peekShift(f,null),{dx:0,dy:0});
});

test('Beta 0.50: modalità compatta, quale barra apre il bordo e quando il mouse è ancora sulla barra',()=>{
  const {edgeSide,insidePeek}=require('../lib/frame-layout-rules.cjs');
  const f=frameLayout(W,PRESETS.classico,'compact');
  const at=(x,y,edge=12)=>edgeSide({x,y},W,f,edge);
  assert.equal(at(800,0),'top');
  assert.equal(at(800,W.height-1),'bottom');
  assert.equal(at(5,450),'left');
  assert.equal(at(5,450,3),null);                      // bordo stretto
  assert.equal(at(W.width-1,450),null);                // a destra non c'è nessuna barra
  assert.equal(at(800,450),null);
  assert.equal(at(0,0),'top');                         // nell'angolo vince la barra in alto
  assert.ok(insidePeek({x:800,y:HEADER+10},W,f,'top'));
  assert.ok(!insidePeek({x:800,y:HEADER+20},W,f,'top'));
  assert.ok(insidePeek({x:70,y:2},W,f,'left'));        // la colonna occupa tutta l'altezza
  assert.ok(!insidePeek({x:200,y:450},W,f,'left'));
  assert.ok(insidePeek({x:200,y:450},W,f,'left',{panelLeft:308})); // con un pannello aperto accanto
  const r=frameLayout(W,PRESETS.destra,'compact');
  assert.equal(edgeSide({x:W.width-1,y:450},W,r,12),'right');
  assert.ok(insidePeek({x:W.width-MERGED_COLUMN,y:450},W,r,'right'));
  assert.ok(!insidePeek({x:800,y:450},W,r,'right'));
});
