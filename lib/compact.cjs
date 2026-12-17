'use strict';

/**
 * Modalità compatta (F11; Beta 0.28, rifinita nella 0.50): la pagina va da bordo a bordo e le barre
 * compaiono quando porti il mouse sul bordo dove stanno. Vale per tutte le finestre e per tutte le
 * pagine, anche Home e Impostazioni.
 *
 * Le pagine sono WebContentsView, sempre sopra la cornice: la cornice non può disegnarci sopra.
 * Quindi la pagina vera scivola di lato quanto la barra, senza cambiare misura (windows.cjs → shifted),
 * e la barra entra nello spazio liberato. Quello che disegna la cornice (Home, Impostazioni, pannelli,
 * vista divisa) scivola della stessa misura e con la stessa curva, dal CSS (--peek, ui/tabs.js → syncPeek).
 *
 * Il bordo si controlla dalla posizione del mouse (ogni TICK ms, solo con la modalità attiva): così la
 * pagina può arrivare fino al bordo della finestra. Le regole sono in frame-layout-rules.cjs.
 * I pulsanti della finestra (–, □, ×) compaiono solo con la barra in alto.
 *
 * w.compactPeek={side,leftAt}: la barra aperta. w.compactHold=lato: la tastiera è in quella barra.
 */
const {screen}=require('electron');
const {state}=require('./state.cjs');
const {frameLayout,edgeSide,insidePeek,COMPACT_EDGES}=require('./frame-layout-rules.cjs');
const {HEADER,SIDE_PANEL_WIDTH,DOWNLOADS_WIDTH,GAP}=require('./window-rules.cjs');
const windows=()=>require('./windows.cjs');

const trigger=()=>COMPACT_EDGES[state.data.layout?.compactEdge]||COMPACT_EDGES.medio; // px dal bordo che aprono la barra
const TICK=40;
const DWELL_MS=70;  // il mouse deve fermarsi sul bordo: passando verso un altro monitor non si apre niente
const LEAVE_MS=280; // dopo quanto si richiude quando il mouse esce
let timer=null;

const enabled=()=>!!state.data.layout?.compact;
/** Attiva in questa finestra? Durante il tutorial le barre si vedono: il riflettore le indica. */
const on=w=>enabled()&&!w.tourOpen;

/** Le barre per lato (in px), con la disposizione attuale della finestra. */
function bars(w){
  const [width,height]=w.win.getContentSize();
  return {size:{width,height},f:frameLayout({width,height},state.data.layout,w.sidebarMode)};
}
/** Quanto occupa in basso la barra aperta: lettore e notifiche le stanno sopra. */
const bottomBar=w=>w.compactPeek?.side==='bottom'?bars(w).f.bottom:0;
/** Il mouse in coordinate della finestra (o null se è fuori). */
function pointer(w){
  const p=screen.getCursorScreenPoint(),b=w.win.getContentBounds();
  const x=p.x-b.x,y=p.y-b.y;
  return x>=0&&y>=0&&x<b.width&&y<b.height?{x,y}:null;
}
/** Mouse sulla barra aperta, o sul pannello accanto (altrimenti si sposterebbe sotto il mouse mentre ci vai). */
function insideBar(w,p,side){
  const {size,f}=bars(w);
  return insidePeek(p,size,f,side,{panelLeft:w.sidePanelOpen?SIDE_PANEL_WIDTH+GAP:0,
    panelRight:(w.downloadsOpen?DOWNLOADS_WIDTH+GAP:0)+(w.webPanel?require('./webpanels.cjs').widthOf(w.webPanel)+GAP:0)});
}
/** Qualcosa copre la pagina: le barre si chiudono. */
const busy=w=>w.fullscreen||w.glance||w.shot||w.shotPreview||w.tourOpen||(w.paletteOpen&&w.paletteMode==='palette')||
  w.splitDragging||w.webPanelDragging||w.win.isMinimized();

/** Pulsante sinistro premuto: trascinando (selezione, barra di scorrimento, una scheda) le barre non cambiano. */
let pressed=false;
function watchButton(contents){
  contents.on('input-event',(_event,input)=>{
    if(input.type==='mouseDown')pressed=input.button==='left';
    else if(input.type==='mouseUp')pressed=false;
    else if(input.type==='mouseMove'&&pressed)pressed=(input.modifiers||[]).includes('leftbuttondown');
  });
}

/** Pulsanti della finestra (Windows): nascosti in modalità compatta, visibili con la barra in alto. */
/** Beta 0.47.7: scuri sul tema chiaro (erano sempre bianchi e lì sparivano). */
const controls=workspace=>({color:'#00000000',symbolColor:require('./appearance.cjs').effective(workspace).mode==='chiaro'?'#1b1a2b':'#e9e8f5',height:HEADER});
function syncControls(w){
  if(process.platform!=='win32'||w.win.isDestroyed()||typeof w.win.setTitleBarOverlay!=='function')return;
  const show=!on(w)||w.compactPeek?.side==='top';
  const look=show?controls(w.workspace):{...controls(w.workspace),symbolColor:'#00000000',height:1},key=JSON.stringify(look);
  if(w.controlsShown===key)return;
  w.controlsShown=key;
  try{w.win.setTitleBarOverlay(look);}catch{}
}
/** Pagina, pulsanti della finestra, notifiche e lettore seguono la barra. */
function apply(w,animate){
  if(w.win.isDestroyed())return;
  windows().sendUi(w,{type:'compactPeek',side:w.compactPeek?.side||null,instant:!animate});
  windows().layout(w,{animate});
  syncControls(w);
  require('./toasts.cjs').position(w);require('./media-overlay.cjs').position(w);
}
/** Apre la barra di un lato (se ne è aperta un'altra, la cambia). */
function open(w,side){
  if(w.compactPeek?.side===side){w.compactPeek.leftAt=0;return;}
  w.compactPeek={side,leftAt:0};w.compactEdge=null;
  apply(w,true);
}
function close(w,{animate=true}={}){
  w.compactHold=null;w.compactEdge=null;
  if(!w.compactPeek)return;
  w.compactPeek=null;
  apply(w,animate);
}
/** Chiude senza animazione: chi sta per fotografare la pagina la vuole già al suo posto. */
const settle=w=>close(w,{animate:false});
/** Mostra la barra di un lato prima di metterci il cursore (Ctrl+L, Ctrl+F). */
function reveal(w,side){
  if(w&&on(w)&&!busy(w))open(w,side);
}
/** La cornice dice in quale barra è la tastiera (stai scrivendo, o ti muovi con Tab): quella barra resta aperta. */
function hold(w,held,side){
  if(!w)return;
  if(held&&on(w)&&bars(w).f[side]){w.compactHold=side;if(!busy(w))open(w,side);}
  // Passando a un altro programma il testo lasciato a metà resta lì: la barra si chiude solo se lasci la barra.
  else if(!held&&w.win.isFocused())w.compactHold=null;
}
const held=w=>{
  if(w.compactHold&&w.win.isFocused()&&!w.win.webContents.isFocused())w.compactHold=null; // sei passato alla pagina
  return !!w.compactHold;
};

function step(w,now){
  if(w.win.isDestroyed())return;
  if(busy(w)){if(w.compactPeek)close(w);return;}
  if(w.paletteOpen)return; // suggerimenti della barra degli indirizzi: niente si muove finché scegli
  const peek=w.compactPeek;
  const p=w.win.isFocused()||peek?pointer(w):null;
  const keep=peek&&(held(w)||pressed||w.splitDrop||w.mediaOv?.mode||require('./popup.cjs').isOpen(w));
  if(keep||(peek&&p&&insideBar(w,p,peek.side))){peek.leftAt=0;w.compactEdge=null;return;}
  // Bordo di un'altra barra (o nessuna aperta): si apre dopo una sosta brevissima.
  const {size,f}=bars(w),side=p&&!pressed?edgeSide(p,size,f,trigger()):null;
  if(!side)w.compactEdge=null;
  else if(w.compactEdge?.side!==side)w.compactEdge={side,at:now};
  else if(now-w.compactEdge.at>=DWELL_MS){open(w,side);return;}
  if(!peek)return;
  if(!peek.leftAt)peek.leftAt=now;
  else if(now-peek.leftAt>LEAVE_MS)close(w);
}
function tick(){const now=Date.now();for(const w of state.windows)step(w,now);}
/** Accende o spegne il controllo del mouse (solo quando la modalità è attiva). */
function sync(){
  if(enabled()&&!timer)timer=setInterval(tick,TICK);
  if(!enabled()&&timer){clearInterval(timer);timer=null;for(const w of state.windows)close(w);}
  for(const w of state.windows){syncControls(w);require('./toasts.cjs').position(w);require('./media-overlay.cjs').position(w);}
}

module.exports={sync,close,settle,reveal,hold,enabled,on,bottomBar,watchButton,syncControls,controls};
