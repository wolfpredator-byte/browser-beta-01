// Cornice di VARCO — Vista divisa, disegno della cornice (render) e pulsanti della barra.
// Beta 0.47.3: parte di quello che era renderer.js. Script normale (non modulo): condivide le variabili
// globali con le altre parti, caricate da index.html in ordine. Vedi renderer.js.
// ── Vista divisa (Beta 0.18, a più riquadri dalla 0.28) ──────────────────
// Le pagine sono WebContentsView: la cornice disegna solo ciò che sta tra e intorno a loro
// (contorno del riquadro attivo, divisori). Mentre trascini un divisore le pagine si nascondono
// e al loro posto compaiono riquadri col titolo, ricalcolati con split-rules.js.
let splitDrag=null;
const placeRect=(node,r,grow=0)=>Object.assign(node.style,{left:(r.x-grow)+'px',top:(r.y-grow)+'px',width:(r.width+2*grow)+'px',height:(r.height+2*grow)+'px'});
const headRect=(r,h)=>({x:r.x,y:r.y,width:r.width,height:h});
function drawSplitPreview(s,overrides){
 const layout=window.splitRules.layoutSplit(s.full,{mode:s.mode,ids:s.ids,ratioX:s.ratioX,ratioY:s.ratioY,...overrides},s.gap);
 for(const ghost of $('splitLayer').querySelectorAll('.split-ghost'))if(layout.rects[ghost.dataset.id])placeRect(ghost,layout.rects[ghost.dataset.id]);
 for(const head of $('splitLayer').querySelectorAll('.split-head'))if(layout.rects[head.dataset.id])placeRect(head,headRect(layout.rects[head.dataset.id],s.head));
 [...$('splitLayer').querySelectorAll('.split-divider')].forEach((node,i)=>{if(layout.dividers[i])placeRect(node,layout.dividers[i].rect);});
}
let renderedSplit=null;
function renderSplit(){
 const s=state.split,layer=$('splitLayer');
 $('splitControls').hidden=!s;
 $('splitSwap').hidden=!s||s.ids.length!==2;
 layer.hidden=!s;
 if(!s){renderedSplit=null;return;}
 if(splitDrag)return; // mentre trascini comanda il mouse
 const key=JSON.stringify([s.mode,s.ids,s.titles,s.favicons]);
 if(key!==renderedSplit){
   renderedSplit=key;
   layer.replaceChildren(el('div',{id:'splitFocus'}),
     ...s.ids.map(id=>{const ghost=el('div',{className:'split-ghost',textContent:s.titles[id]||''});ghost.dataset.id=String(id);return ghost;}),
     ...s.ids.map(id=>splitHead(id,s)),
     ...s.dividers.map((d,i)=>{
       const node=el('div',{className:'split-divider axis-'+d.axis,title:'Trascina per ridimensionare · doppio clic: metà e metà'});
       node.addEventListener('pointerdown',e=>startSplitDrag(e,i,node));
       node.addEventListener('dblclick',()=>act('setSplitRatio',{percent:50,key:d.key}));
       return node;
     }));
 }
 placeRect($('splitFocus'),s.rects[s.focusedId],2);
 for(const ghost of layer.querySelectorAll('.split-ghost'))placeRect(ghost,s.rects[ghost.dataset.id]);
 for(const head of layer.querySelectorAll('.split-head')){
   placeRect(head,headRect(s.rects[head.dataset.id],s.head));
   head.classList.toggle('active',Number(head.dataset.id)===s.focusedId);
 }
 [...layer.querySelectorAll('.split-divider')].forEach((node,i)=>placeRect(node,s.dividers[i].rect));
 layer.classList.toggle('dragging',!!s.dragging);
}
/** Barretta in cima a un riquadro (come Vivaldi): clic = riquadro attivo, ↗ = staccalo, × = chiudi la scheda. */
function splitHead(id,s){
 const button=(icon,title,command)=>{
   const b=el('button',{type:'button',className:'split-head-button',title,'aria-label':title},el('span',{className:'i i-'+icon,'aria-hidden':'true'}));
   b.onclick=e=>{e.stopPropagation();act(command,{id});};
   return b;
 };
 const icon=s.favicons?.[id]?el('img',{className:'split-head-icon',src:s.favicons[id],alt:''}):el('span',{className:'split-head-icon i i-tabs','aria-hidden':'true'});
 const head=el('div',{className:'split-head'},icon,el('span',{className:'split-head-title',textContent:s.titles[id]||''}),
   button('external','Togli dalla vista divisa','leaveSplit'),button('close','Chiudi la scheda','closeTab'));
 head.dataset.id=String(id); // el() assegna proprietà, non attributi: data-id va messo così
 head.onclick=()=>act('activateTab',{id});
 head.oncontextmenu=e=>{e.preventDefault();act('tabContextMenu',{id});};
 return head;
}
function startSplitDrag(e,index,node){
 const s=state.split;if(!s||!s.dividers[index])return;
 e.preventDefault();
 node.setPointerCapture(e.pointerId);
 const d=s.dividers[index];
 splitDrag={divider:d,percent:Math.round((d.key==='ratioY'?s.ratioY:s.ratioX)*100),node};
 $('splitLayer').classList.add('dragging');
 $('splitFocus').style.display='none';
 act('splitDragging',{on:true});
 node.onpointermove=ev=>{
   if(!splitDrag)return;
   const span=splitDrag.divider.span,vertical=splitDrag.divider.axis==='y';
   const pos=vertical?(ev.clientY-span.y)/span.height:(ev.clientX-span.x)/span.width;
   splitDrag.percent=Math.min(80,Math.max(20,Math.round(pos*100)));
   drawSplitPreview(state.split,{[splitDrag.divider.key]:splitDrag.percent/100});
 };
}
const endSplitDrag=async()=>{
 if(!splitDrag)return;
 const {percent,divider,node}=splitDrag;splitDrag=null;node.onpointermove=null;
 $('splitFocus')&&($('splitFocus').style.display='');
 await act('setSplitRatio',{percent,key:divider.key});
 act('splitDragging',{on:false});
};
// Il trascinamento finisce anche rilasciando il mouse altrove o se la finestra perde il focus,
// altrimenti le pagine resterebbero nascoste.
window.addEventListener('pointerup',endSplitDrag);
window.addEventListener('blur',endSplitDrag);
$('splitSwap').onclick=()=>act('swapSplit');
$('splitClose').onclick=()=>act('closeSplit');

// ── Trascinare una scheda sulla pagina (Beta 0.28) ───────────────────────
// Le zone le disegna un livello trasparente sopra le pagine vive (lib/split-drop.cjs, split-drop.html):
// la cornice dice solo quando il trascinamento inizia e finisce.
let splitDropOpen=false;
async function openSplitDrop(id){
 const r=await act('splitDropMode',{on:true,id});
 splitDropOpen=!!r?.result?.ok;
 if(splitDropOpen&&dragTabId!==id)closeSplitDrop(); // il trascinamento è già finito
}
function closeSplitDrop(){
 if(!splitDropOpen)return;
 splitDropOpen=false;
 act('splitDropMode',{on:false});
}

function render(){
 // Il CSS nasconde le etichette quando sidebarMode è compact e libera lo spazio se hidden.
 document.body.dataset.sidebarMode=state.sidebarMode||'compact';
 document.body.dataset.incognito=state.incognito?'true':'false'; // Beta 0.36
 document.body.dataset.zen=state.zen?'true':'false';
 // Beta 0.17: il colore del workspace attivo colora la scheda attiva e il selettore in basso.
 const activeColor=state.workspaces.find(x=>x.name===state.activeWorkspace)?.color;
 if(activeColor)document.body.style.setProperty('--ws-active',activeColor);else document.body.style.removeProperty('--ws-active');
 document.body.dataset.panelOpen=state.sidePanelOpen?'true':'false';
 document.body.dataset.panelName=state.sidePanelOpen||'';
 applyAppearance();
 $('globalSidebar').hidden=state.sidebarMode==='hidden';
 // Beta 0.27: la Home (o un altro workspace sulla Home) entra con logo, ricerca e riquadri uno dopo l'altro.
 const homeKey=state.homeActive?state.activeWorkspace+':'+state.internalPage:null;
 if(homeKey&&homeKey!==shownHome&&state.internalPage==='home'){
   const home=document.querySelector('.home-content');
   home.classList.remove('home-enter');void home.offsetWidth;home.classList.add('home-enter');
   setTimeout(()=>home.classList.remove('home-enter'),800);
 }
 if(homeKey&&homeKey!==shownHome&&state.internalPage==='settings'){
   const page=$('settingsPage');
   page.classList.remove('settings-enter');void page.offsetWidth;page.classList.add('settings-enter');
   setTimeout(()=>page.classList.remove('settings-enter'),600);
 }
 shownHome=homeKey;
 $('dashboard').hidden=!state.homeActive;
 // Beta 0.12: la scheda interna può essere la Home o le Impostazioni.
 const onSettings=state.internalPage==='settings';
 // Beta 0.43.2: pagina del progetto (tela con riquadri e collegamenti), disegnata da project-page.js.
 const onProject=state.internalPage==='project'||state.internalPage==='game'; // Beta 0.43.3: anche la pagina del gioco
 document.querySelector('.home-content').hidden=onSettings||onProject;
 $('projectPage').hidden=!(state.homeActive&&onProject);
 if(state.homeActive&&onProject)window.ProjectPage?.render(state);else window.ProjectPage?.hide();
 $('settingsPage').hidden=!onSettings;
 $('settingsSheet').hidden=!onSettings;
 if(onSettings)renderSettings();else{renderedSettings=null;settingsUi.status='';pwUi.shown={};settingsView.category=null;}
 // Con più finestre dello stesso workspace: "Destiny Builder · 2".
 $('footerWorkspaceName').textContent=(state.activeWorkspace||'Personale')+(state.pane?' · '+(state.pane+1):'');
 renderLayoutInfo();
 renderOrb();
 renderHomeCards();
 renderHomeWidgets(); // Beta 0.36
 renderWebPanels(); // Beta 0.27
 applyFrame(); // Beta 0.28: disposizione dell'interfaccia
 // Le icone delle estensioni della sessione di questo workspace (account separati = sessione sua).
 if(state.partition&&$('extensionActions').getAttribute('partition')!==state.partition)$('extensionActions').setAttribute('partition',state.partition);
 $('reopenClosed').disabled=!state.canReopenClosed;
 // Gli elementi 'group' e 'tab' arrivano dal modello tab-advanced.cjs.
 // I gruppi compressi visualizzano solo l'intestazione; i siti rimangono aperti.
 // Beta 0.27: la barra non si ricrea da zero. Ogni scheda tiene il suo elemento finché non cambia;
 // le nuove entrano, le chiuse escono sfumando e le altre scorrono al loro posto (FLIP).
 const tabs=$('tabs');
 renderTabStrip(tabs,state.tabStrip||[]);
 // Beta 0.24: contatore delle schede e scheda attiva sempre in vista (solo quando cambia,
 // così non ti riporta indietro mentre scorri la barra).
 const tabTotal=(state.tabs||[]).filter(t=>!t.isHome).length;
 $('tabCountNumber').textContent=String(tabTotal);
 // Beta 0.47.7: la Home non è nel conto, e ora c'è scritto.
 const tabText=`${tabTotal} ${tabTotal===1?'scheda aperta':'schede aperte'}, Home esclusa`;
 $('tabCount').title=tabText+' · cerca tra le schede (Ctrl+Shift+A)';
 $('tabCount').setAttribute('aria-label',tabText+'. Cerca tra le schede');
 const activeTabId=(state.tabs||[]).find(t=>t.active)?.id;
 if(activeTabId!==scrolledToTab){
   scrolledToTab=activeTabId;
   tabs.querySelector('.tab.active,.stack-pill.active')?.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 updateTabFades();
 // Ciascun workspace è un pulsante con icona 20px e nome separato.
 const w=$('workspaces');w.replaceChildren();
 for(const workspace of state.workspaces){
   const button=document.createElement('button');
   button.className='workspace-button'+(workspace.name===state.activeWorkspace?' selected':'')+
     (workspace.openElsewhere?' elsewhere':'')+(workspace.isolated?' isolated':''); // Beta 0.28: account separati
   // Un workspace può stare in una sola finestra: il clic porta in primo piano quella.
   button.title=workspace.name+(workspace.openElsewhere?' — aperto in un’altra finestra':'')+
     ' — click destro per altre opzioni';
   button.setAttribute('aria-label',workspace.name+' ('+workspace.count+' schede)');
   const icon=document.createElement('span');icon.className='workspace-icon';
   if(workspace.iconData&&/^(data:image\/png;base64,|varco-icon:)/.test(workspace.iconData)){
     const image=document.createElement('img');image.src=workspace.iconData;
     image.alt='';image.width=20;image.height=20;icon.appendChild(image);
   }else{
     // Icone predefinite del set VARCO: personale, gaming, progetto (con cartella), altro.
     icon.append(window.icon(workspace.name==='Personale'?'ws-personal':workspace.name==='Gaming'?'ws-gaming':workspace.projectPath?'ws-project':'ws-default'));
   }
   const text=document.createElement('span');text.className='workspace-name';text.textContent=workspace.name;
   const count=document.createElement('span');count.className='workspace-count';count.textContent=String(workspace.count);
   button.append(icon,text,count);
   button.onclick=()=>act('workspace',{name:workspace.name});
   // Beta 0.17: colore scelto dal menu del workspace (click destro → Colore).
   if(workspace.color){button.style.setProperty('--ws-color',workspace.color);button.classList.add('colored');}
   // Trascina un workspace sopra un altro per metterlo prima.
   button.draggable=true;
   button.ondragstart=e=>{e.dataTransfer.setData('application/x-varco-workspace',workspace.name);e.dataTransfer.effectAllowed='move';};
   button.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-varco-workspace')){e.preventDefault();button.classList.add('drop-target');}};
   button.ondragleave=()=>button.classList.remove('drop-target');
   button.ondrop=e=>{
     button.classList.remove('drop-target');
     const moved=e.dataTransfer.getData('application/x-varco-workspace');
     if(moved&&moved!==workspace.name){e.preventDefault();act('moveWorkspace',{name:moved,before:workspace.name});}
   };
   // Click destro: menu nativo con "Apri in una nuova finestra" e "Cambia icona".
   button.oncontextmenu=event=>{event.preventDefault();act('workspaceContextMenu',{name:workspace.name});};
   w.appendChild(button);
 }$('title').textContent=state.activeWorkspace;const current=state.workspaces.find(x=>x.name===state.activeWorkspace);$('folder').textContent=current?.projectPath?'Cartella: '+current.projectPath:'Nessuna cartella locale associata';const res=$('resources');res.replaceChildren();for(const u of current?.resources||[])addButton(res,u,()=>act('resource',{url:u}),'item');if(!current?.resources?.length)res.textContent='Nessuna risorsa salvata.';renderPanel();renderSidePanel();renderMiniPlayer();renderDownloads();renderLoadError();const activeTab=state.tabs.find(t=>t.active);
// Sulla Home niente "app://home": la barra invita a cercare.
syncAddress(activeTab);
renderZoom();renderFindForTab();renderSiteButton();renderLoadLine();renderNotifyBadge();renderSplit();}
function renderPanel(){const list=panel==='history'?state.history:panel==='downloads'?state.downloads:state.bookmarks;$('secondaryTitle').textContent=panel==='history'?'Cronologia':panel==='downloads'?'Download':'Preferiti';const el=$('secondary');el.replaceChildren();for(const item of list.slice(0,25)){
if(panel==='downloads'){const label=item.name+' — '+item.state+(item.total>0?' ('+Math.round(100*item.received/item.total)+'%)':'');addButton(el,label,()=>act('showDownloadsFolder'), 'item');}
else addButton(el,item.title||item.url,()=>act('resource',{url:item.url}),'item');
}if(!list.length)el.textContent='Nessun elemento.';}
$('workspaceSwitcher').onclick=()=>act('showWorkspaceMenu');
// Questo pulsante è una scorciatoia visuale alla stessa funzione di Ctrl+Shift+T.
$('reopenClosed').onclick=()=>act('reopenClosedTab');
$('new').onclick=()=>act('newTab');$('back').onclick=()=>act('back');$('forward').onclick=()=>act('forward');$('reload').onclick=()=>act('reload');$('home').onclick=()=>act('home');$('bookmark').onclick=()=>act('bookmark');$('nav').onsubmit=e=>{e.preventDefault();const value=$('address').value;addressEdited=false;$('address').blur();if(value.trim())act('navigate',{url:value});};$('addWorkspace').onclick=()=>act('toggleSidePanel',{panel:'newWorkspace'});$('chooseFolder').onclick=()=>act('projectFolder');$('openFolder').onclick=()=>act('openFolder');$('addResource').onclick=()=>act('toggleSidePanel',{panel:'addResource'});$('showDownloads').onclick=()=>act('toggleDownloads');$('sideDownloads').onclick=()=>act('toggleDownloads');$('showHistory').onclick=()=>act('toggleSidePanel',{panel:'history'});
$('showBookmarks').onclick=()=>act('toggleSidePanel',{panel:'bookmarks'});
$('showTabs').onclick=()=>act('toggleSidePanel',{panel:'tabs'});
$('tabCount').onclick=()=>act('openTabManager');
// Beta 0.24: con tante schede la barra scorre anche con la rotellina (su e giù = sinistra e destra).
const stripVertical=()=>document.body.dataset.tabsOrientation==='vertical';
$('tabs').addEventListener('wheel',event=>{
 const strip=$('tabs');
 if(stripVertical())return; // in verticale la rotellina scorre già da sola
 if(strip.scrollWidth<=strip.clientWidth||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
 strip.scrollLeft+=event.deltaY;
 event.preventDefault();
},{passive:false});
// Beta 0.24.1: niente barra di scorrimento. Avvicinando il mouse a un bordo della striscia
// le schede scorrono da sole, più veloci quanto più sei vicino al bordo (anche trascinando una scheda).
const EDGE_ZONE=56,EDGE_SPEED=14; // px dal bordo · px per fotogramma al massimo
let edgeSpeed=0,edgeFrame=0;
function updateTabFades(){
 const strip=$('tabs'),v=stripVertical();
 const max=v?strip.scrollHeight-strip.clientHeight:strip.scrollWidth-strip.clientWidth,pos=v?strip.scrollTop:strip.scrollLeft;
 strip.classList.toggle('more-left',max>1&&pos>1);
 strip.classList.toggle('more-right',max>1&&pos<max-1);
}
function edgeStep(){
 const strip=$('tabs'),key=stripVertical()?'scrollTop':'scrollLeft';
 if(!edgeSpeed){edgeFrame=0;return;}
 const before=strip[key];
 strip[key]+=edgeSpeed;
 if(strip[key]===before){edgeSpeed=0;edgeFrame=0;return;} // arrivati in fondo
 edgeFrame=requestAnimationFrame(edgeStep);
}
function edgeFromPointer(event){
 const strip=$('tabs'),v=stripVertical();
 // In verticale solo trascinando (col mouse fermo la rotellina basta).
 if(v&&event.type!=='dragover'){edgeSpeed=0;return;}
 if(v?strip.scrollHeight<=strip.clientHeight:strip.scrollWidth<=strip.clientWidth){edgeSpeed=0;return;}
 const box=strip.getBoundingClientRect(),length=v?box.height:box.width;
 const zone=Math.min(EDGE_ZONE,length/4),x=v?event.clientY-box.top:event.clientX-box.left;
 // Spinta da 0 (inizio della zona) a 1 (sul bordo), con una curva morbida.
 const push=x<zone?-(1-x/zone):x>length-zone?1-(length-x)/zone:0;
 edgeSpeed=Math.sign(push)*Math.ceil(EDGE_SPEED*push*push);
 if(edgeSpeed&&!edgeFrame)edgeFrame=requestAnimationFrame(edgeStep);
}
$('tabs').addEventListener('mousemove',edgeFromPointer);
$('tabs').addEventListener('dragover',edgeFromPointer);
for(const name of ['mouseleave','dragleave','drop','dragend'])$('tabs').addEventListener(name,()=>{edgeSpeed=0;});
$('tabs').addEventListener('scroll',updateTabFades,{passive:true});
window.addEventListener('resize',updateTabFades);
$('showGames').onclick=()=>act('toggleSidePanel',{panel:'games'});
$('showProject').onclick=()=>act('toggleSidePanel',{panel:'project'});
$('saveLayout').onclick=()=>act('saveLayout');
$('showJarvis').onclick=()=>act('toggleSidePanel',{panel:'jarvis'});
// Beta 0.45: lo scudo apre la finestrella del blocco (sopra la pagina); «Dettagli e permessi» apre il pannello.
$('siteButton').onclick=()=>{const r=$('siteButton').getBoundingClientRect();act('adblockSitePopup',{x:Math.round(r.left-14),y:Math.round(r.bottom+8)});};
$('showSettings').onclick=()=>act('openSettings');
$('showNotifications').onclick=()=>act('toggleSidePanel',{panel:'notifications'});
$('showNotes').onclick=()=>act('toggleSidePanel',{panel:'notes'});
$('showFiles').onclick=()=>act('toggleSidePanel',{panel:'files'});
$('applyLayout').onclick=()=>act('applyLayout');
$('openProject').onclick=()=>act('toggleSidePanel',{panel:'project'});
