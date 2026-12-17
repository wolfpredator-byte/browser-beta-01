// Cornice di VARCO — ultima parte (Beta 0.47.3). Avvio: command center, pagina di errore, orologio, file trascinati, poi l'iscrizione allo stato.
// Le altre parti sono in ui/ e index.html le carica prima di questa, in quest'ordine: base.js, work.js, home.js, settings.js, appearance.js, panels.js, tabs.js, frame.js, screenshot.js, address.js.
// Sono script normali che condividono le stesse variabili globali: l'ordine conta.
// ── Command center (Beta 0.38, prima palette fluttuante della 0.12.1) ──────────
// F1 / Ctrl+Shift+P. Disegno e tastiera sono in command-center.js; qui lo colleghiamo alla cornice e ai comandi (Beta 0.48).
const commandCenter=new window.CommandCenterPanel($('cc'),{
 action:(id,action)=>act('ccAction',{id,action}),
 dynamic:args=>act('ccDynamic',args),
 preview:id=>act('ccPreview',{id}),
 suggest:text=>act('ccSuggest',{text}),
 panel:panel=>act('openSidePanel',{panel}),
 close:()=>{$('palette').hidden=true;const img=$('paletteBackdrop');img.hidden=true;img.removeAttribute('src');return act('closePalette');}
},$('palette'));
function placePalette({area:a,bounds:b}){
 if(a)Object.assign($('cc').style,{left:a.x+'px',top:a.y+'px',right:'auto',bottom:'auto',width:a.width+'px',height:a.height+'px'});
 if(b&&!$('paletteBackdrop').hidden)Object.assign($('paletteBackdrop').style,{left:b.x+'px',top:b.y+'px',width:b.width+'px',height:b.height+'px'});
}
function openFloatingPalette(message){
 // F1 mentre i suggerimenti della barra erano aperti: la pagina è già nascosta, cambiamo solo vista.
 suggestOpen=false;suggestRequested=false;$('suggest').hidden=true;
 closeFind(false);
 setBackdrop(message,true);
 // Al centro dello spazio della pagina. Sulla Home non c'è una foto da sfocare: si sfoca la cornice (#palette.flat).
 placePalette(message);
 $('palette').classList.toggle('flat',$('paletteBackdrop').hidden);
 $('palette').hidden=false;
 commandCenter.open(message.cc||{});
}
function closeFloatingPalette(){return commandCenter.close();}

// ── Pagina di errore (Beta 0.11.1) ──────────────────────────────────────
// Prima era un avviso sopra la pagina, ma le pagine stanno sopra la cornice e lo coprivano.
// Ora la pagina si nasconde e la cornice disegna l'errore nel suo spazio.
function renderLoadError(){
 const e=state.loadError;
 document.body.dataset.downloadsOpen=state.downloadsOpen?'true':'false';
 $('loadError').hidden=!e||state.homeActive;
 if(!e)return;
 $('loadErrorTitle').textContent=e.title;
 $('loadErrorDetail').textContent=e.detail;
 $('loadErrorUrl').textContent=e.url||'';
 $('loadErrorCode').textContent=e.description?`${e.description}${e.code?` (${e.code})`:''}`:'';
 const alt=$('loadErrorHttp');alt.hidden=!e.altUrl;
 if(e.altUrl)alt.textContent=e.altLabel;
 $('loadErrorProject').hidden=!e.local;
}
$('loadErrorRetry').onclick=()=>act('reload');
$('loadErrorHttp').onclick=()=>{if(state.loadError?.altUrl)act('navigate',{url:state.loadError.altUrl});};
$('loadErrorProject').onclick=()=>act('openSidePanel',{panel:'project'});

// ── Linea di caricamento sotto la barra degli indirizzi (Beta 0.14) ──────
// Electron non dà la percentuale: la linea avanza fino all'85% mentre la pagina carica,
// si completa e sfuma quando ha finito, diventa rossa se il caricamento fallisce.
let lineTab=null,lineState='idle';
function renderLoadLine(){
 const t=state.tabs.find(x=>x.active),line=$('loadLine');
 const next=state.loadError?'error':t?.loading&&!t.isHome?'loading':'idle';
 const restart=cls=>{line.className='';void line.offsetWidth;line.className=cls;};
 if(t?.id!==lineTab){lineTab=t?.id;lineState=next;restart(next==='loading'?'loading':'');return;}
 if(next===lineState)return;
 if(next==='loading')restart('loading');
 else if(next==='error'){line.className='error';setTimeout(()=>line.classList.add('fade'),30);}
 else if(lineState==='loading')line.className='done';
 lineState=next;
}

// ── Orologio in basso a destra (Beta 0.19) e modalità compatta (F11, Beta 0.50) ────────────────
function renderClock(){
 const now=new Date();
 $('clockTime').textContent=now.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});
 $('clockDate').textContent=now.toLocaleDateString('it-IT',{weekday:'short',day:'numeric',month:'short'});
 $('clock').title=now.toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
}
renderClock();
// Si aggiorna allo scoccare di ogni minuto.
setTimeout(()=>{renderClock();setInterval(renderClock,60000);},(60-new Date().getSeconds())*1000+50);
$('compactButton').onclick=()=>act('toggleCompact');

// ── File trascinati sulla finestra → visualizzatore (Beta 0.20) ──────────
// (Quelli lasciati sopra una pagina web li intercetta il processo principale.)
document.addEventListener('dragover',e=>{if(e.dataTransfer?.types?.includes('Files')){e.preventDefault();e.dataTransfer.dropEffect='copy';}});
document.addEventListener('drop',e=>{
 if(!e.dataTransfer?.files?.length)return;
 e.preventDefault();
 for(const file of [...e.dataTransfer.files].slice(0,10)){
   const path=window.browserAPI.pathForFile(file);
   if(path)act('openLocalFile',{path});
 }
});

// Beta 0.47.3: iscrizioni in fondo all'ultima parte, quando tutte le funzioni della cornice esistono.
window.browserAPI.onState(next=>{state=next;render();});
// Ctrl+L dal processo principale: il focus può essere dentro una pagina web.
window.browserAPI.onUi(message=>{
 if(message?.type==='focusAddress'){closeFind(false);const a=$('address');a.focus();a.select();}
 else if(message?.type==='closeSuggestions')closeSuggestions();
 else if(message?.type==='openSettingsCategory')openSettingsCategory(message.id,message.row);
 else if(message?.type==='openExtensionAction'){
   const node=$('extensionActions').shadowRoot?.querySelector(`[id="${message.id}"]`);
   if(node?.activate)node.activate({type:'click'});
 }
 else if(message?.type==='openFind')openFind();
 else if(message?.type==='palette')showSuggestions(message);
 else if(message?.type==='paletteArea')placePalette(message); // Beta 0.50: F11 con il command center aperto
 // Beta 0.42: tutorial — foto della pagina al posto della pagina (nascosta) e eventi che completano i passi.
 else if(message?.type==='tourBackdrop')setBackdrop(message,true);
 else if(message?.type==='tourEvent')window.Tour?.event(message.name);
 else if(message?.type==='glance')showGlance(message);
 else if(message?.type==='shot')showShot(message);
 else if(message?.type==='shotPreview')showShotPreview(message);
 else if(message?.type==='compactPeek')showCompactPeek(message);
 else if(message?.type==='findResult'){
   const found=$('findCount');
   found.textContent=message.matches?`${message.active} di ${message.matches}`:'Nessun risultato';
   found.classList.toggle('none',!message.matches);
 }
});
