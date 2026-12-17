// Cornice di VARCO — Schede: gestore, disposizione, modalità compatta, stile per sito, pannelli web, trascinamento, stack.
// Beta 0.47.3: parte di quello che era renderer.js. Script normale (non modulo): condivide le variabili
// globali con le altre parti, caricate da index.html in ordine. Vedi renderer.js.
// ── Gestore delle schede (Beta 0.24) ─────────────────────────────────────
// Pannello Schede: ricerca, schede raggruppate per sito, anche di tutti i workspace.
// L'intestazione (ricerca) resta; si ridisegna solo l'elenco, così non perdi ciò che scrivi.
const tabUi={query:'',all:false,archiveOpen:false};
let tabManager=null,scrolledToTab=null,panelCloseTimer=null,themingTimer=null,shownHome=null;
const siteOfUrl=url=>{try{const u=new URL(url);return /^https?:$/.test(u.protocol)?u.hostname.replace(/^www\./,''):'';}catch{return '';}};
const pageKeyOf=url=>{try{const u=new URL(url);u.hash='';return u.href.replace(/\/$/,'');}catch{return url||'';}};
function renderTabManager(){
 $('sidePanelTitle').textContent='Schede';
 const list=$('sidePanelItems');
 if(!tabManager||!list.contains(tabManager.root)){
  const input=el('input',{type:'search',className:'tab-search',placeholder:'Cerca per titolo o indirizzo…',value:tabUi.query,autocomplete:'off',spellcheck:false});
  input.oninput=()=>{tabUi.query=input.value;drawTabManager();};
  input.onkeydown=e=>{
   if(e.key==='Enter'){e.preventDefault();tabManager.results.querySelector('.tab-row-main')?.click();}
   if(e.key==='Escape'){e.preventDefault();act('openTabManager');}
  };
  const scope=el('div',{className:'segmented'});
  for(const [label,all] of [['Questo workspace',false],['Tutti',true]]){
   const b=el('button',{type:'button',textContent:label});
   b.onclick=()=>{tabUi.all=all;drawTabManager();};
   scope.append(b);
  }
  const tools=el('div',{className:'tab-tools'}),results=el('div',{className:'tab-results'});
  const root=el('div',{className:'tab-manager'},input,scope,tools,results);
  list.replaceChildren(root);
  tabManager={root,input,scope,tools,results};
  setTimeout(()=>input.focus(),0);
 }
 drawTabManager();
}
function drawTabManager(){
 const m=tabManager;if(!m)return;
 const pool=(state.allTabs||[]).filter(t=>!t.isHome&&(tabUi.all||t.workspace===state.activeWorkspace));
 const q=tabUi.query.trim().toLowerCase();
 const shown=pool.filter(t=>!q||(t.title||'').toLowerCase().includes(q)||(t.url||'').toLowerCase().includes(q));
 [...m.scope.children].forEach((b,i)=>b.classList.toggle('chosen',(i===1)===tabUi.all));
 // Doppie: stessa pagina più volte nello stesso workspace (il conto lo rifà main con le stesse regole).
 const seen=new Set();let doubles=0;
 for(const t of pool){const key=t.workspace+'\n'+pageKeyOf(t.url);if(seen.has(key))doubles++;else seen.add(key);}
 const tool=(label,fn,title,disabled=false)=>{const b=el('button',{type:'button',textContent:label,title,disabled});b.onclick=fn;return b;};
 m.tools.replaceChildren(
  el('span',{className:'tab-total',textContent:q?`${shown.length} di ${pool.length} schede`:`${pool.length} ${pool.length===1?'scheda':'schede'}`}),
  tool('Raggruppa per sito',()=>act('groupTabsBySite'),'Le schede dello stesso sito diventano uno stack (in questa finestra)'),
  tool(doubles?`Chiudi doppie (${doubles})`:'Nessuna doppia',()=>act('closeDuplicateTabs',{all:tabUi.all}),'Stessa pagina aperta più volte: ne resta una',!doubles),
  checkRow('Raggruppa da solo quando sono tante',!!state.autoGroupTabs,enabled=>act('setAutoGroupTabs',{enabled})));
 // Raggruppate per sito, i siti con più schede prima.
 const sites=new Map();
 for(const t of shown){const s=siteOfUrl(t.url)||'altro';if(!sites.has(s))sites.set(s,[]);sites.get(s).push(t);}
 const blocks=[...sites].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0]));
 m.results.replaceChildren(...blocks.map(([site,list])=>{
  const head=el('div',{className:'tab-site'},
   list[0].favicon?el('img',{src:list[0].favicon,alt:''}):icon('external'),
   el('span',{className:'tab-site-name',textContent:site==='altro'?'Altre pagine':site}),
   el('span',{className:'tab-site-count',textContent:String(list.length)}));
  if(list.length>1){
   const close=el('button',{type:'button',className:'tab-site-close',textContent:'Chiudi tutte',title:`Chiude le ${list.length} schede di ${site}`});
   close.onclick=()=>{
    if(!close.dataset.armed){close.dataset.armed='1';close.textContent='Conferma';close.classList.add('danger');return;}
    act('closeTabs',{ids:list.map(t=>t.id).join(',')});
   };
   head.append(close);
  }
  return el('div',{className:'tab-site-block'},head,...list.map(t=>{
   const meta=[tabUi.all&&t.workspace!==state.activeWorkspace?t.workspace:'',t.pane?'finestra '+(t.pane+1):'',
     t.group?'stack '+t.group:'',t.pinned?'fissata':'',t.sleeping?'sospesa':''].filter(Boolean).join(' · ');
   const main=el('button',{type:'button',className:'tab-row-main',title:t.url},
    el('span',{className:'tab-row-title',textContent:t.title||t.url}),
    ...(meta?[el('span',{className:'tab-row-meta',textContent:meta})]:[]));
   main.onclick=()=>act('focusTab',{id:t.id});
   const close=iconButton(el('span'),'close','Chiudi',()=>act('closeTabs',{ids:String(t.id)}),'tab-row-close');
   return el('div',{className:'tab-row'+(t.active?' active':t.shown?' shown':'')+(t.sleeping?' sleeping':'')},main,close);
  }));
 }));
 if(!shown.length)m.results.append(el('p',{className:'panel-hint',textContent:q?'Nessuna scheda trovata.':'Nessuna scheda aperta.'}));
 // Beta 0.28: archivio delle schede chiuse in automatico (si riaprono con un clic).
 const archived=(state.archivedTabs||[]).map((t,index)=>({...t,index}))
   .filter(t=>!q||(t.title||'').toLowerCase().includes(q)||(t.url||'').toLowerCase().includes(q));
 if(archived.length||state.autoArchive?.enabled){
   const head=el('button',{type:'button',className:'tab-site archive-head'+(tabUi.archiveOpen?' open':'')},
     icon('downloads'),el('span',{className:'tab-site-name',textContent:'Archivio'}),el('span',{className:'tab-site-count',textContent:String(archived.length)}));
   head.onclick=()=>{tabUi.archiveOpen=!tabUi.archiveOpen;drawTabManager();};
   const block=el('div',{className:'tab-site-block archive-block'},head);
   if(tabUi.archiveOpen){
     for(const t of archived.slice(0,80)){
       const main=el('button',{type:'button',className:'tab-row-main',title:t.url},el('span',{className:'tab-row-title',textContent:t.title||t.url}),
         el('span',{className:'tab-row-meta',textContent:`${t.workspace} · archiviata ${new Date(t.archivedAt).toLocaleDateString('it-IT')}`}));
       main.onclick=()=>act('restoreArchived',{index:t.index});
       block.append(el('div',{className:'tab-row'},main));
     }
     if(archived.length)block.append(projectButtons(['Svuota l’archivio',()=>act('clearArchive')]));
     else block.append(el('p',{className:'panel-hint',textContent:'Ancora niente: le schede non aperte da giorni finiranno qui.'}));
   }
   m.results.append(block);
 }
}
// Un elemento della barra delle schede (scheda, intestazione di stack o stack compatto).
function buildStripNode(entry){
   if(entry.kind==='group'&&entry.collapsed)return compactStack(entry);
   if(entry.kind==='group'){
     const group=document.createElement('div');
     group.className='stack-heading'+(entry.collapsed?' collapsed':'')+(entry.active?' contains-active':'');
     const toggle=document.createElement('button');
     toggle.className='stack-toggle';
     toggle.replaceChildren(icon(entry.collapsed?'stack-closed':'stack-open'),entry.group+' ('+entry.count+')');
     toggle.title=entry.collapsed?'Espandi stack':'Comprimi stack';
     toggle.setAttribute('aria-expanded',String(!entry.collapsed));
     toggle.onclick=()=>act('toggleGroup',{group:entry.group});
     group.appendChild(toggle);
     // Beta 0.28: niente "⋯": il menu dello stack si apre col clic destro.
     group.oncontextmenu=event=>{event.preventDefault();act('tabContextMenu',{id:entry.tabIds[0]});};
     // Trascinare un'altra scheda SOPRA lo stack la aggiunge al gruppo.
     group.ondragover=event=>event.preventDefault();
     group.ondrop=event=>{
       event.preventDefault();
       const fromId=Number(event.dataTransfer.getData('text/plain'));
       if(Number.isInteger(fromId)&&fromId!==entry.tabIds[0])
         act('stackTabs',{fromId,targetId:entry.tabIds[0]});
     };
     return group;
   }
   const t=entry.tab;
   const tab=document.createElement('div');
   // sleeping: pagina sospesa per risparmiare memoria, si ricarica al clic.
   tab.className='tab'+(t.active?' active':'')+(t.pinned?' pinned':'')+(t.sleeping?' sleeping':'')+(t.inSplit?' in-split':'')+
     (entry.inGroup?' stacked':'');
   tab.draggable=true;
   // Beta 0.28: mentre trascini si vede dove andrà la scheda (si apre uno spazio prima o dopo),
   // con Shift la scheda sotto si illumina (diventerà uno stack).
   tab.ondragstart=event=>{
     event.dataTransfer.setData('text/plain',String(t.id));
     event.dataTransfer.setData('application/x-varco-tab',String(t.id));
     event.dataTransfer.effectAllowed='move';
     tab.classList.add('dragging');document.body.classList.add('tab-dragging');
     startTabDrag(t.id);
   };
   tab.ondragend=()=>{tab.classList.remove('dragging');endTabDrag();};
   tab.ondragover=event=>{
     if(!event.dataTransfer.types.includes('application/x-varco-tab'))return;
     event.preventDefault();
     // Lo spazio aperto "prima" sposta la scheda: lo togliamo dal calcolo, così il segno non tremola.
     const r=tab.getBoundingClientRect(),v=stripVertical(),shift=tab.dataset.drop==='before'?(v?22:30):0;
     const after=v?event.clientY>r.top-shift+(r.height+shift)/2:event.clientX>r.left-shift+(r.width+shift)/2;
     markDrop(tab,event.shiftKey?'stack':after?'after':'before');
   };
   tab.ondrop=event=>{
     event.preventDefault();
     const mark=tab.dataset.drop;markDrop(null);
     const fromId=Number(event.dataTransfer.getData('text/plain'));
     if(!Number.isInteger(fromId)||fromId===t.id)return;
     // Shift + trascina: crea/assegna uno stack. Senza Shift: riordina soltanto.
     if(event.shiftKey||mark==='stack')act('stackTabs',{fromId,targetId:t.id});
     else act('reorderTab',{id:fromId,beforeId:t.id,after:mark==='after'});
   };
   // Icona del sito, oppure un cerchio che gira mentre la pagina carica.
   if(t.loading)tab.append(el('span',{className:'tab-spinner','aria-label':'Caricamento'}));
   else if(t.favicon)tab.append(el('img',{className:'tab-favicon',src:t.favicon,alt:''}));
   const title=document.createElement('span');
   if(t.isHome)title.replaceChildren(icon(t.page==='settings'?'settings-tab':t.page==='project'?'project':t.page==='game'?'games':'home-tab'),t.page==='settings'?'Impostazioni':t.page==='project'||t.page==='game'?(t.title||'Progetto'):'Home');
   else title.textContent=t.title||t.url;
   title.title=(t.title||t.url)+' — Shift+trascina per creare uno stack';
   title.onclick=()=>act('activateTab',{id:t.id});
   tab.appendChild(title);
   // Il menu contestuale è nativo Windows, anche con una pagina web aperta.
   tab.oncontextmenu=event=>{event.preventDefault();act('tabContextMenu',{id:t.id});};
   iconButton(tab,'close','Chiudi scheda',()=>act('closeTab',{id:t.id}),'tab-close');
   return tab;
}
const stripKey=entry=>entry.kind==='group'?'g:'+entry.group+(entry.collapsed?':c':''):'t:'+entry.tab.id;
const motionMs=name=>parseFloat(getComputedStyle(document.body).getPropertyValue(name))||0;
function renderTabStrip(strip,entries){
 const old=new Map([...strip.children].filter(n=>n.dataset.key).map(n=>[n.dataset.key,n]));
 const before=new Map([...old].map(([key,node])=>[key,node.getBoundingClientRect()]));
 const nodes=entries.map(entry=>{
   const key=stripKey(entry),sig=JSON.stringify(entry),previous=old.get(key);
   old.delete(key);
   if(previous&&previous.dataset.sig===sig)return previous;
   const node=buildStripNode(entry);
   node.dataset.key=key;node.dataset.sig=sig;
   if(!previous&&before.size)node.classList.add('strip-enter'); // al primo disegno niente entrate
   return node;
 });
 const ms=motionMs('--dur-2');
 // Le schede chiuse: una copia resta dov'era e sfuma, mentre le altre scorrono nel buco.
 if(ms)for(const [key,node] of old){
   const r=before.get(key);
   if(!r||!r.width)continue;
   const ghost=node.cloneNode(true);
   Object.assign(ghost.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',margin:'0',pointerEvents:'none',zIndex:'5'});
   ghost.classList.add('strip-ghost');
   document.body.append(ghost);
   ghost.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(6px) scale(.92)'}],{duration:ms,easing:'cubic-bezier(.65,0,.35,1)'}).onfinish=()=>ghost.remove();
 }
 strip.replaceChildren(...nodes);
 if(!ms)return;
 for(const node of nodes){
   const r0=before.get(node.dataset.key);
   if(!r0||node.classList.contains('strip-enter'))continue;
   const r1=node.getBoundingClientRect(),dx=r0.left-r1.left,dy=r0.top-r1.top;
   if(Math.abs(dx)>1||Math.abs(dy)>1)node.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:ms,easing:'cubic-bezier(.2,.8,.2,1)'});
 }
 setTimeout(()=>{for(const node of nodes)node.classList.remove('strip-enter');},ms+50);
}
// ── Disposizione dell'interfaccia (Beta 0.28) ─────────────────────────────
// Il processo principale manda dove sta ogni blocco (lib/frame-layout-rules.cjs): qui lo agganciamo al
// suo bordo. Se schede e barra laterale stanno dallo stesso lato si uniscono: la barra delle schede
// entra nella barra laterale (colonna unica come Arc e Zen, o una barra sola).
let appliedFrame=null,appliedLayout=null;
const tabbarHome=document.createComment('posto della barra delle schede');
function placeBlock(node,block,frame){
 for(const prop of ['left','right','top','bottom','width','height'])node.style[prop]='';
 if(!block)return;
 // I lati che non usiamo vanno su auto: il CSS di partenza ne fissa alcuni (top:56px, bottom:0…).
 for(const prop of ['left','right','top','bottom','width','height'])node.style[prop]='auto';
 node.style[block.side]=block.offset+'px';
 if(block.orientation==='vertical'){node.style.top=frame.top+'px';node.style.bottom=frame.bottom+'px';node.style.width=block.size+'px';}
 else{node.style.left='0px';node.style.right='0px';node.style.height=block.size+'px';}
}
// ── Modalità compatta (F11; Beta 0.28, rifinita nella 0.50) ───────────────
// La pagina va da bordo a bordo. Col mouse sul bordo il processo principale (lib/compact.cjs) apre la barra
// di quel lato e sposta le pagine vere; qui la barra entra e ciò che disegna la cornice (Home, Impostazioni,
// pannelli, vista divisa) scivola della stessa misura, con la stessa durata e la stessa curva.
const COMPACT_TYPING='input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select';
let peekSide=null;
const barNodes=()=>({toolbar:document.querySelector('header.toolbar'),sidebar:$('globalSidebar'),tabbar:document.querySelector('.tabbar')});
/** Su quale lato sta la barra che contiene un elemento (null se non è in una barra). */
const barSideOf=node=>node?.closest?.('[data-bar]')?.dataset.bar||null;
/** Stato e distanza di ogni barra, e spostamento di ciò che sta nella cornice. */
function syncPeek(){
 const f=state.frame;if(!f)return;
 const {toolbar,sidebar,tabbar}=barNodes(),merged=!!f.sidebar?.merged;
 for(const [node,side] of [[toolbar,'top'],[sidebar,f.sidebar?.side],[tabbar,merged?null:f.tabs?.side]]){
   if(side)node.dataset.bar=side;else delete node.dataset.bar;
   node.toggleAttribute('data-peek-on',!!side&&side===peekSide);
 }
 const body=document.body,size=f[peekSide]||0;
 for(const side of ['top','bottom','left','right'])body.style.setProperty('--bar-'+side,(f[side]||0)+'px');
 const dx=peekSide==='left'?size:peekSide==='right'?-size:0,dy=peekSide==='top'?size:peekSide==='bottom'?-size:0;
 body.style.setProperty('--peek',f.compact&&size?dx+'px '+dy+'px':'none');
}
function showCompactPeek(message){
 const left=peekSide&&message.side!==peekSide?peekSide:null;
 peekSide=message.side||null;
 const body=document.body;
 if(message.instant){body.classList.add('peek-instant');requestAnimationFrame(()=>requestAnimationFrame(()=>body.classList.remove('peek-instant')));}
 syncPeek();
 // La barra si è chiusa: il cursore non deve restare in un campo nascosto (tornerebbe aperta da sola).
 if(left&&barSideOf(document.activeElement)===left)document.activeElement.blur();
}
// Mentre scrivi in una barra, o ti ci muovi con la tastiera, quella barra resta aperta. I campi di pannelli, Home e Impostazioni no.
document.addEventListener('focusin',e=>{
 if(!state.frame?.compact)return;
 const side=barSideOf(e.target);
 if(side&&(e.target.matches(COMPACT_TYPING)||e.target.matches(':focus-visible')))act('compactHold',{on:true,side});
});
document.addEventListener('focusout',e=>{if(state.frame?.compact&&barSideOf(e.target))act('compactHold',{on:false});});
function applyFrame(){
 const f=state.frame;if(!f)return;
 const compact=!!f.compact,flip=document.body.dataset.compact!==String(compact);
 document.body.dataset.compact=String(compact);
 if(flip){
   const b=$('compactButton');b.setAttribute('aria-pressed',String(compact));
   b.title=compact?'Esci dalla modalità compatta: rimette le barre (F11)':'Modalità compatta: nasconde le barre (F11)';
   if(!compact)peekSide=null;
   if(f.tour)setTimeout(()=>window.dispatchEvent(new Event('resize')),260); // il riflettore si rimette sulle barre
 }
 const key=JSON.stringify([compact,f.top,f.bottom,f.left,f.right,f.sidebar&&[f.sidebar.side,f.sidebar.offset,f.sidebar.size,f.sidebar.merged],f.tabs&&[f.tabs.side,f.tabs.offset,f.tabs.size]]);
 if(key===appliedFrame)return;
 const first=appliedFrame===null,from=appliedLayout;
 appliedLayout=JSON.stringify([f.sidebar?.side,f.sidebar?.merged,f.tabs?.side]);
 appliedFrame=key;
 const body=document.body;
 for(const [name,value] of [['top',f.top],['bottom',f.bottom],['left',f.left],['right',f.right]])body.style.setProperty('--frame-'+name,(compact?0:value)+'px');
 // In modalità compatta le barre compaiono una alla volta: le colonne prendono tutta l'altezza della finestra.
 const box=compact?{top:0,bottom:0}:f;
 const sidebar=$('globalSidebar'),tabbar=document.querySelector('.tabbar');
 if(!tabbarHome.parentNode)tabbar.before(tabbarHome);
 const merged=!!f.sidebar?.merged;
 if(merged&&tabbar.parentNode!==sidebar)$('addWorkspace').after(tabbar);
 if(!merged&&tabbar.parentNode===sidebar)tabbarHome.after(tabbar);
 placeBlock(sidebar,f.sidebar,box);
 placeBlock(tabbar,merged?null:f.tabs,box);
 syncPeek();
 body.dataset.merged=merged?'true':'false';
 body.dataset.sidebarSide=f.sidebar?.side||'none';
 body.dataset.sidebarOrientation=f.sidebar?.orientation||'vertical';
 body.dataset.tabsOrientation=(merged?f.sidebar.orientation:f.tabs?.orientation)||'horizontal';
 body.dataset.tabsSide=(merged?f.sidebar.side:f.tabs?.side)||'bottom';
 // Cambiando disposizione la barra delle schede si ridisegna (orientamento diverso) e la cornice entra piano.
 if(!first&&from!==appliedLayout){scrolledToTab=null;body.classList.remove('frame-change');void body.offsetWidth;body.classList.add('frame-change');setTimeout(()=>body.classList.remove('frame-change'),500);}
}
// ── Stile per sito (Beta 0.28) ───────────────────────────────────────────
// Un CSS tuo per il sito della scheda attiva: ogni modifica si vede subito sulla pagina.
let renderedStyleHost=null,styleTimer=null;
function renderSiteStyle(){
 $('sidePanelTitle').textContent='Stile del sito';
 const s=state.siteStyle||{host:'',css:''},list=$('sidePanelItems');
 if(renderedStyleHost===s.host&&list.querySelector('.site-style-editor'))return;
 renderedStyleHost=s.host;
 if(!s.host){list.replaceChildren(el('p',{className:'panel-hint',textContent:'Apri una pagina web: lo stile vale per il suo sito.'}));return;}
 const area=el('textarea',{className:'site-style-editor',spellcheck:false,value:s.css,
   placeholder:'/* Esempi */\nheader { display: none !important; }\nbody { font-size: 18px !important; }\n.annuncio, .banner { display: none !important; }'});
 const status=el('p',{className:'panel-hint',textContent:s.css?'Stile salvato per questo sito.':'Nessuno stile per questo sito.'});
 area.oninput=()=>{clearTimeout(styleTimer);styleTimer=setTimeout(()=>{act('previewSiteStyle',{css:area.value});status.textContent='Anteprima: non ancora salvato.';},250);};
 const buttons=projectButtons(
   ['Salva',async()=>{const r=await act('saveSiteStyle',{css:area.value});status.textContent=r?.result?.ok?'Salvato: vale per tutte le pagine di '+s.host+'.':(r?.result?.error||'Non salvato.');},'primary'],
   ['Ripristina',()=>{area.value=state.siteStyle?.css||'';act('previewSiteStyle',{css:area.value});status.textContent='Tornato allo stile salvato.';}],
   ['Elimina',async()=>{area.value='';await act('saveSiteStyle',{css:''});status.textContent='Stile eliminato.';}]);
 list.replaceChildren(el('p',{className:'project-folder',textContent:s.host}),area,buttons,status,
   el('p',{className:'panel-hint',textContent:'CSS normale. Con !important vinci sullo stile del sito. Vale per tutte le pagine di questo sito, anche al prossimo avvio.'}));
 setTimeout(()=>area.focus(),0);
}
// ── Pannelli web (Beta 0.27) ─────────────────────────────────────────────
// Pulsanti nella barra laterale (icona del sito, messaggi non letti) e barra del pannello aperto.
let renderedWebPanels=null;
function renderWebPanels(){
 const panels=state.webPanels||[],open=state.webPanelOpen;
 const key=JSON.stringify([panels,open?.id]);
 if(key!==renderedWebPanels){
   renderedWebPanels=key;
   $('webPanels').replaceChildren(...panels.map(p=>{
     const b=el('button',{className:'sideButton web-panel-button'+(open?.id===p.id?' selected':''),title:p.title+' — clic destro per le opzioni'});
     const iconBox=el('span',{className:'tool-icon'},p.favicon?el('img',{src:p.favicon,alt:''}):el('span',{className:'web-panel-letter',textContent:(p.title[0]||'?').toUpperCase()}));
     if(p.unread)iconBox.append(el('span',{className:'web-panel-badge',textContent:p.unread>99?'99+':String(p.unread)}));
     b.append(iconBox,el('span',{className:'tool-label',textContent:p.title}));
     b.onclick=()=>act('webPanelToggle',{id:p.id});
     b.oncontextmenu=e=>{e.preventDefault();act('webPanelMenu',{id:p.id});};
     return b;
   }));
 }
 const head=$('webPanelHead');
 const visible=!!open&&!open.hidden;
 const grip=$('webPanelGrip');
 if(!visible){head.hidden=true;if(!panelDrag)grip.hidden=true;return;}
 const wasHidden=head.hidden;
 head.hidden=false;
 if(wasHidden){head.classList.remove('enter');void head.offsetWidth;head.classList.add('enter');}
 const r=open.rect;
 Object.assign(head.style,{left:r.x+'px',top:(r.y-40)+'px',width:r.width+'px'});
 const panel=panels.find(p=>p.id===open.id);
 $('webPanelIcon').hidden=!panel?.favicon;if(panel?.favicon)$('webPanelIcon').src=panel.favicon;
 $('webPanelTitle').textContent=open.title||panel?.title||'';
 // Beta 0.35: maniglia nello spazio tra pagina e pannello.
 if(!panelDrag){grip.hidden=false;Object.assign(grip.style,{left:(r.x-10)+'px',top:(r.y-40)+'px',height:(r.height+40)+'px'});}
}
// ── Beta 0.35: larghezza del pannello web trascinando il bordo ──
// Come il divisore della vista divisa: pagina e pannello si nascondono e la cornice disegna l'anteprima.
let panelDrag=null;
$('webPanelGrip').onpointerdown=e=>{
 const open=state.webPanelOpen;if(!open||e.button!==0)return;
 e.preventDefault();
 const grip=$('webPanelGrip');grip.setPointerCapture(e.pointerId);
 const r=open.rect,right=r.x+r.width;
 panelDrag={right,width:r.width,top:r.y-40,height:r.height+40};
 act('webPanelDragging',{on:true});
 const ghost=$('webPanelGhost');ghost.hidden=false;
 const draw=()=>{Object.assign(ghost.style,{left:(panelDrag.right-panelDrag.width)+'px',top:panelDrag.top+'px',width:panelDrag.width+'px',height:panelDrag.height+'px'});
   ghost.textContent=panelDrag.width+' px';grip.style.left=(panelDrag.right-panelDrag.width-10)+'px';};
 draw();
 grip.onpointermove=ev=>{
   if(!panelDrag)return;
   const max=Math.min(1400,Math.max(280,window.innerWidth-420));
   panelDrag.width=Math.round(Math.min(max,Math.max(280,panelDrag.right-ev.clientX)));
   draw();
 };
};
const endPanelDrag=async()=>{
 if(!panelDrag)return;
 const {width}=panelDrag;panelDrag=null;
 $('webPanelGrip').onpointermove=null;$('webPanelGhost').hidden=true;
 await act('webPanelResize',{width});
 act('webPanelDragging',{on:false});
};
window.addEventListener('pointerup',endPanelDrag);
window.addEventListener('blur',endPanelDrag);
$('webPanelGrip').ondblclick=()=>{const id=state.webPanelOpen?.id;if(id)act('webPanelSize',{id,size:'medio'});};
$('webPanelReload').onclick=()=>act('webPanelReload');
$('webPanelTab').onclick=()=>act('webPanelOpenInTab');
$('webPanelClose').onclick=()=>act('webPanelClose');
$('addWebPanel').onclick=()=>act('toggleSidePanel',{panel:'addWebPanel'});
const WEB_PANEL_SUGGESTIONS=[['WhatsApp','https://web.whatsapp.com/'],['Discord','https://discord.com/app'],['Telegram','https://web.telegram.org/'],
 ['Spotify','https://open.spotify.com/'],['YouTube Music','https://music.youtube.com/'],['ChatGPT','https://chatgpt.com/'],['Claude','https://claude.ai/'],
 ['Gmail','https://mail.google.com/'],['Google Calendar','https://calendar.google.com/'],['Notion','https://www.notion.so/']];
let renderedAddPanel=false;
function renderAddWebPanel(){
 $('sidePanelTitle').textContent='Nuovo pannello web';
 const list=$('sidePanelItems');
 if(renderedAddPanel&&list.querySelector('.web-panel-form'))return;
 renderedAddPanel=true;
 const have=new Set((state.webPanels||[]).map(p=>p.url));
 const error=el('p',{className:'panel-error',role:'alert'});
 const add=async(url,title)=>{const r=await act('webPanelAdd',{url,title});if(r?.result?.ok===false)error.textContent=r.result.error;};
 const grid=el('div',{className:'web-panel-suggest'},...WEB_PANEL_SUGGESTIONS.map(([title,url])=>{
   const b=el('button',{type:'button',textContent:title,disabled:have.has(url),title:have.has(url)?'Già aggiunto':url});
   b.onclick=()=>add(url,title);return b;
 }));
 const input=el('input',{type:'text',placeholder:'Oppure un indirizzo, es. app.slack.com',autocomplete:'off',spellcheck:false});
 const form=el('form',{className:'link-form web-panel-form'},input,el('button',{type:'submit',textContent:'Aggiungi'}));
 form.onsubmit=e=>{e.preventDefault();if(input.value.trim())add(input.value);};
 list.replaceChildren(el('p',{className:'panel-hint',textContent:'Un sito sempre a portata in una colonna a destra: resta carico anche quando lo chiudi, senza occupare schede.'}),
   grid,form,error,
   el('p',{className:'panel-hint',textContent:'Clic destro su un pannello nella barra laterale: larghezza, versione mobile, rimuovi.'}));
}
// ── Trascinamento delle schede (Beta 0.28) ───────────────────────────────
let dropTarget=null;
function markDrop(node,kind){
 if(dropTarget&&dropTarget!==node){delete dropTarget.dataset.drop;}
 dropTarget=node;
 if(node)node.dataset.drop=kind;
}
function startTabDrag(id){dragTabId=id;openSplitDrop(id);}
// Negli spazi tra le schede resta valido l'ultimo segno; uscendo dalla striscia sparisce.
$('tabs').addEventListener('dragover',event=>{if(dragTabId!==null&&event.target===$('tabs'))event.preventDefault();});
$('tabs').addEventListener('dragleave',event=>{if(!$('tabs').contains(event.relatedTarget))markDrop(null);});
$('tabs').addEventListener('drop',event=>{
 if(event.target!==$('tabs')||!dropTarget||dragTabId===null)return;
 event.preventDefault();
 const targetId=Number(String(dropTarget.dataset.key||'').slice(2)),kind=dropTarget.dataset.drop,fromId=dragTabId;
 markDrop(null);
 if(!Number.isInteger(targetId)||targetId===fromId)return;
 if(kind==='stack')act('stackTabs',{fromId,targetId});else act('reorderTab',{id:fromId,beforeId:targetId,after:kind==='after'});
});
function endTabDrag(){markDrop(null);document.body.classList.remove('tab-dragging');dragTabId=null;closeSplitDrop();}
let dragTabId=null;
// Homepage lives inside a tab; it is displayed only when that tab is active.
// ── Stack compatto (Beta 0.18) ───────────────────────────────────────────
// Uno stack compresso diventa una sola "pillola": le icone delle sue schede una accanto
// all'altra (clic su un'icona = vai a quella scheda) e il titolo della scheda attiva.
function compactStack(entry){
 const pill=el('div',{className:'stack-pill'+(entry.active?' active':'')});
 const expand=iconButton(pill,'stack-closed','Espandi lo stack «'+entry.group+'»',()=>act('toggleGroup',{group:entry.group}),'stack-expand');
 expand.setAttribute('aria-expanded','false');
 const icons=el('span',{className:'stack-icons'});
 const members=entry.members||[];
 for(const m of members.slice(0,5)){
   const b=el('button',{className:'stack-icon'+(m.active?' active':''),title:m.title});
   if(m.loading)b.append(el('span',{className:'tab-spinner'}));
   else if(m.favicon)b.append(el('img',{src:m.favicon,alt:''}));
   else if(m.isHome)b.append(icon('home-tab'));
   else b.append(el('span',{className:'stack-letter',textContent:(m.title||'?').trim().charAt(0).toUpperCase()}));
   b.onclick=()=>act('activateTab',{id:m.id});
   b.oncontextmenu=e=>{e.preventDefault();act('tabContextMenu',{id:m.id});};
   icons.append(b);
 }
 if(members.length>5)icons.append(el('span',{className:'stack-more',textContent:'+'+(members.length-5)}));
 const current=members.find(m=>m.active);
 const label=el('span',{className:'stack-label',textContent:current?current.title:entry.group,title:entry.group+' · '+members.length+' schede'});
 // Clic sul titolo: la scheda attiva dello stack, altrimenti la prima.
 label.onclick=()=>act('activateTab',{id:(current||members[0]).id});
 pill.append(icons,label);
 pill.oncontextmenu=e=>{if(e.target===pill||e.target===label){e.preventDefault();act('tabContextMenu',{id:(current||members[0]).id});}};
 pill.ondragover=e=>e.preventDefault();
 pill.ondrop=e=>{
   e.preventDefault();
   const fromId=Number(e.dataTransfer.getData('text/plain'));
   if(Number.isInteger(fromId)&&!entry.tabIds.includes(fromId))act('stackTabs',{fromId,targetId:entry.tabIds[0]});
 };
 return pill;
}

