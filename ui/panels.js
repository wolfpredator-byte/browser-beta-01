// Cornice di VARCO — Pannelli: file, note, mini lettore, notifiche, cronologia, download.
// Beta 0.47.3: parte di quello che era renderer.js. Script normale (non modulo): condivide le variabili
// globali con le altre parti, caricate da index.html in ordine. Vedi renderer.js.
 const FILE_ICONS={folder:'folder',code:'commands',markdown:'notes',text:'notes',json:'commands',csv:'tabs',image:'external',
   video:'tabs',audio:'jarvis',pdf:'notes',docx:'notes',sheet:'tabs',pptx:'tabs',model:'ws-project',zip:'downloads',font:'notes',binary:'ws-default'};
 let renderedFiles=null;
 const filesUi={workspace:null,root:null,open:new Set(),cache:new Map(),error:''};
 async function loadDir(dir){
   const r=await act('listDir',dir?{path:dir}:{});
   const res=r?.result;
   if(!res?.ok){filesUi.error=res?.error||r?.error||'Cartella non leggibile.';return null;}
   filesUi.cache.set(res.dir,res);
   return res;
 }
 async function renderFiles(force=false){
   $('sidePanelTitle').textContent='File · '+state.activeWorkspace;
   const list=$('sidePanelItems');
   if(filesUi.workspace!==state.activeWorkspace){Object.assign(filesUi,{workspace:state.activeWorkspace,root:null,open:new Set(),cache:new Map(),error:''});}
   if(renderedFiles===state.activeWorkspace&&!force)return;
   renderedFiles=state.activeWorkspace;
   if(!filesUi.root){filesUi.error='';const res=await loadDir(null);filesUi.root=res?.dir||null;}
   list.replaceChildren();
   list.append(projectButtons(['Apri un file… (Ctrl+O)',()=>act('openFileDialog')]));
   if(!filesUi.root){
     list.append(el('p',{className:'panel-hint',textContent:filesUi.error||'Collega una cartella al workspace.'}),
       projectButtons(['Collega cartella',()=>act('projectFolder')]),
       el('p',{className:'panel-hint',textContent:'Puoi anche trascinare un file qualsiasi sulla finestra, o scrivere il suo percorso nella barra degli indirizzi.'}));
     return;
   }
   list.append(el('p',{className:'project-folder',textContent:filesUi.root,title:filesUi.root}));
   const tree=el('div',{className:'file-tree'});
   const draw=(dir,depth)=>{
     const res=filesUi.cache.get(dir);if(!res)return;
     for(const item of res.items){
       const row=el('button',{className:'file-row'+(item.dir?' is-dir':'')+(item.heavy?' heavy':''),title:item.path});
       row.style.paddingLeft=(6+depth*14)+'px';
       const open=item.dir&&filesUi.open.has(item.path);
       row.append(el('span',{className:'file-caret',textContent:item.dir?(open?'▾':'▸'):''}),icon(FILE_ICONS[item.kind]||'notes'),el('span',{className:'file-name',textContent:item.name}));
       row.onclick=async()=>{
         if(!item.dir){act('openLocalFile',{path:item.path});return;}
         if(open)filesUi.open.delete(item.path);
         else{filesUi.open.add(item.path);if(!filesUi.cache.has(item.path))await loadDir(item.path);}
         renderFiles(true);
       };
       tree.append(row);
       if(open)draw(item.path,depth+1);
     }
     if(res.truncated)tree.append(el('p',{className:'panel-hint',textContent:'…e altri file (ne mostro 500).'}));
   };
   draw(filesUi.root,0);
   list.append(tree);
 }

 // ── Note del workspace (Beta 0.17) ───────────────────────────────────────
 // Un blocco note per ogni workspace: si salva da solo mentre scrivi.
 let renderedNotes=null,notesTimer=null;
 function renderNotes(){
   $('sidePanelTitle').textContent='Note · '+state.activeWorkspace;
   const list=$('sidePanelItems');
   // Non ricostruire mentre scrivi (lo stato arriva di continuo).
   if(renderedNotes===state.activeWorkspace)return;
   renderedNotes=state.activeWorkspace;
   const note=state.notes||{text:'',updatedAt:null};
   const area=el('textarea',{className:'notes-area',value:note.text,placeholder:'Appunti, cose da fare, idee per questo workspace…',spellcheck:true});
   area.maxLength=100000;
   const status=el('p',{className:'panel-hint notes-status',textContent:note.updatedAt?'Salvato '+timeAgo(note.updatedAt):'Si salva da solo mentre scrivi.'});
   area.oninput=()=>{
     status.textContent='Sto salvando…';
     clearTimeout(notesTimer);
     notesTimer=setTimeout(async()=>{
       const r=await act('saveNotes',{text:area.value});
       status.textContent=r?.result?.updatedAt?'Salvato alle '+new Date(r.result.updatedAt).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}):'Note vuote.';
     },600);
   };
   list.replaceChildren(area,status);
   setTimeout(()=>area.focus());
 }

 // ── Lettore multimediale (Beta 0.37.1, barra "minima") ──────────────────
 // Nella barra delle schede: una copertina con l'anello di avanzamento per ogni sorgente che suona (fino a 4, poi "+N").
 // Clic sulla copertina = play/pausa. Passando il mouse compare la scheda della sorgente, con tutti i comandi del sito,
 // volume e chiudi: è una vista sopra la pagina (lib/media-overlay.cjs, media-overlay.js), come il lettore completo.
 const mediaPosition=m=>{let p=m.position||0;if(m.playing&&!m.live)p+=Math.max(0,(Date.now()-m.at)/1000)*(m.rate||1);return m.duration>0?Math.min(p,m.duration):p;};
 const MINI_MAX=4;
 function renderMiniPlayer(){
   const box=$('miniPlayer'),list=state.media||[];
   const playing=list.filter(m=>m.playing);
   const shown=(playing.length?playing:list.slice(0,1)).slice(0,MINI_MAX);
   box.hidden=!shown.length;
   if(!shown.length){box.dataset.sig='';return;}
   const sig=JSON.stringify([shown.map(m=>[m.key,m.artwork,m.playing,m.title]),list.length]);
   if(box.dataset.sig===sig)return;
   box.dataset.sig=sig;
   const items=shown.map(m=>{
     const b=el('button',{type:'button',className:'mini-src'+(m.playing?' playing':''),title:(m.playing?'Pausa':'Riproduci')+' · '+m.title,ariaLabel:(m.playing?'Pausa':'Riproduci')+': '+m.title});
     b.dataset.key=m.key;
     const ring=el('span',{className:'mini-ring'});
     const art=el('span',{className:'mini-art'});
     if(m.artwork)art.append(el('img',{src:m.artwork,alt:''}));else art.append(icon(m.video?'pip':'media'));
     ring.append(art,el('span',{className:'mini-ov'},icon(m.playing?'pause':'play')));
     b.append(ring);
     b.onclick=()=>act('mediaControl',{key:m.key,action:'toggle'});
     b.onmouseenter=()=>{const r=b.getBoundingClientRect();act('mediaCard',{key:m.key,x:Math.round(r.right)});};
     b.onmouseleave=()=>act('mediaCardLeave');
     return b;
   });
   const more=list.length-shown.length;
   if(more>0){const c=el('button',{type:'button',className:'mini-more',textContent:'+'+more,title:'Apri il lettore'});c.onclick=()=>act('openMediaPlayer');items.push(c);}
   box.replaceChildren(...items);
   updateMiniRings();
 }
 /** L'anello di ogni copertina segue la posizione (stimata qui, senza aggiornamenti continui). */
 function updateMiniRings(){
   for(const b of document.querySelectorAll('#miniPlayer .mini-src')){
     const m=(state.media||[]).find(x=>x.key===b.dataset.key);if(!m)continue;
     b.style.setProperty('--p',(m.duration>0?mediaPosition(m)/m.duration*100:m.live&&m.playing?100:0)+'%');
   }
 }
 setInterval(updateMiniRings,1000);
 // ── Centro notifiche (Beta 0.15, mock-up "Notification System") ─────────
 const NOTIFY_FILTERS=[['all','Tutte'],['download','Download'],['sito','Sito'],['jarvis','JARVIS'],['sistema','Sistema']];
 const NOTIFY_ICONS={download:'download',success:'check',error:'warning',undo:'tab-reopen',bookmark:'bookmark-filled',info:'info'};
 let notifyFilter='all',renderedNotify=null;
 function renderNotifications(){
   $('sidePanelTitle').textContent='Centro notifiche';
   const all=state.notifications||[];
   const key=JSON.stringify([all,notifyFilter])+Math.floor(Date.now()/30000);
   if(key===renderedNotify)return;
   renderedNotify=key;
   const list=$('sidePanelItems');list.replaceChildren();
   const filters=el('div',{className:'notify-filters'});
   for(const [k,label] of NOTIFY_FILTERS){
     const b=el('button',{className:'filter'+(notifyFilter===k?' chosen':''),textContent:label});
     b.onclick=()=>{notifyFilter=k;renderNotifications();};filters.append(b);
   }
   list.append(filters);
   const shown=all.filter(n=>notifyFilter==='all'||n.category===notifyFilter);
   for(const n of shown){
     const row=el('div',{className:'notify-row '+n.kind});
     const badge=el('span',{className:'download-badge'},icon(NOTIFY_ICONS[n.kind]||'info'));
     const text=el('div',{className:'download-text'},
       el('div',{className:'notify-head'},el('span',{className:'download-name',textContent:n.title}),el('span',{className:'notify-time',textContent:timeAgo(n.time)})),
       ...(n.text?[el('div',{className:'download-state',textContent:n.text})]:[]));
     if(n.actions.length){const row2=el('div',{className:'inline-buttons'});for(const a of n.actions)addButton(row2,a.label,()=>act(a.command,a.args||{}));text.append(row2);}
     row.append(badge,text);
     iconButton(row,'close','Togli dall’elenco',()=>act('removeNotification',{id:n.id}),'download-action');
     list.append(row);
   }
   if(!shown.length)list.append(el('p',{className:'panel-hint',textContent:all.length?'Niente in questa categoria.':'Nessuna notifica in questa sessione.'}));
   if(all.length)list.append(projectButtons(['Cancella tutto',()=>act('clearNotifications')]));
 }
 // ── Cronologia (Beta 0.36): ricerca, giorni, selezione, elimina un sito o un periodo ──
 let renderedHistory=null,historySelected=new Set(),historyRangeOpen=false;
 const historyKey=h=>h.url+'|'+h.time;
 function renderHistory(){
   const v=state.historyView;
   $('sidePanelTitle').textContent='Cronologia';
   if(!v)return;
   const key=JSON.stringify([v.query,v.total,v.items.length,v.items[0]?.time,v.items.at(-1)?.time,[...historySelected],historyRangeOpen]);
   if(key===renderedHistory)return;
   renderedHistory=key;
   const list=$('sidePanelItems');
   // La casella di ricerca resta la stessa (non perde il cursore mentre scrivi).
   let search=list.querySelector('.history-search');
   if(!search){
     list.replaceChildren();
     search=el('input',{className:'history-search',type:'search',placeholder:'Cerca nella cronologia',value:v.query});
     let t=null;search.oninput=()=>{clearTimeout(t);t=setTimeout(()=>act('historySearch',{query:search.value}),160);};
     list.append(search);
   }
   while(search.nextSibling)search.nextSibling.remove();
   const visible=new Set(v.items.map(historyKey));
   for(const k of [...historySelected])if(!visible.has(k))historySelected.delete(k);
   // Barra: elimina i selezionati, oppure un periodo.
   const bar=el('div',{className:'history-bar'});
   if(historySelected.size){
     addButton(bar,`Elimina selezionati (${historySelected.size})`,async()=>{
       const items=v.items.filter(h=>historySelected.has(historyKey(h))).map(h=>({url:h.url,time:h.time}));
       historySelected.clear();await act('historyRemove',{items});
     },'danger');
     addButton(bar,'Annulla selezione',()=>{historySelected.clear();renderedHistory=null;renderHistory();});
   }else{
     addButton(bar,'Elimina un periodo…',()=>{historyRangeOpen=!historyRangeOpen;renderedHistory=null;renderHistory();});
   }
   list.append(bar);
   if(historyRangeOpen&&!historySelected.size){
     const ranges=el('div',{className:'notify-filters'});
     for(const [range,label] of Object.entries(v.ranges)){
       const b=el('button',{className:'filter',textContent:label});
       b.onclick=async()=>{
         if(b.dataset.confirm!=='1'){b.dataset.confirm='1';b.textContent='Conferma: '+label.toLowerCase();b.classList.add('chosen');return;}
         historyRangeOpen=false;await act('historyRemoveRange',{range});
       };
       ranges.append(b);
     }
     list.append(ranges);
   }
   let day=null;
   for(const h of v.items){
     if(h.day!==day){day=h.day;list.append(el('div',{className:'history-day',textContent:day}));}
     const k=historyKey(h);
     const row=el('div',{className:'history-row'+(historySelected.has(k)?' selected':'')});
     const check=el('input',{type:'checkbox',checked:historySelected.has(k),title:'Seleziona'});
     check.onchange=()=>{check.checked?historySelected.add(k):historySelected.delete(k);renderedHistory=null;renderHistory();};
     const time=new Date(h.time).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});
     const open=el('button',{className:'history-open',title:h.url},
       el('span',{className:'history-title',textContent:h.title||h.url}),
       el('span',{className:'history-meta',textContent:time+' · '+h.host}));
     open.onclick=()=>act('resource',{url:h.url});
     row.append(check,open);
     iconButton(row,'close','Elimina questa visita',()=>act('historyRemove',{items:[{url:h.url,time:h.time}]}),'history-action');
     if(h.host)iconButton(row,'trash','Elimina tutto di '+h.host,()=>{
       if(row.dataset.confirm!==h.host){row.dataset.confirm=h.host;row.querySelector('.history-meta').textContent='Clic di nuovo per eliminare tutto di '+h.host;return;}
       act('historyRemoveSite',{host:h.host});
     },'history-action');
     list.append(row);
   }
   if(!v.items.length)list.append(el('p',{className:'panel-hint',textContent:v.query?'Nessuna pagina trovata.':'La cronologia è vuota.'}));
   else if(v.items.length<v.total&&!v.query)list.append(el('p',{className:'panel-hint',textContent:`Le ${v.items.length} visite più recenti su ${v.total}. Cerca per trovare le altre.`}));
 }
 function renderNotifyBadge(){
   const n=state.notificationsUnread||0,badge=$('notifyBadge');
   badge.hidden=!n;badge.textContent=n>9?'9+':String(n);
 }
 // Crea un pannello realmente visibile sui siti (i siti sono WebContentsView).
 // L'interfaccia del pannello non dipende dall'esistenza della homepage.
 function renderSidePanel(){
   const mode=state.sidePanelOpen;
   // Beta 0.27: chiudendo, il pannello esce scorrendo prima di sparire.
   const panel=$('sidePanel');
   clearTimeout(panelCloseTimer);
   if(mode){panel.classList.remove('closing');panel.hidden=false;}
   else if(!panel.hidden&&!panel.classList.contains('closing')){
     panel.classList.add('closing');
     panelCloseTimer=setTimeout(()=>{panel.hidden=true;panel.classList.remove('closing');},130);
   }
   if(mode!=='site')renderedSite=null;
   else return renderSite();
   if(mode!=='notifications')renderedNotify=null;
   else return renderNotifications();
   if(mode!=='notes')renderedNotes=null;
   else return renderNotes();
   if(mode!=='files')renderedFiles=null;
   else return renderFiles();
   if(mode!=='tabs')tabManager=null;
   else return renderTabManager();
   if(mode==='addWebPanel')return renderAddWebPanel();
   if(mode!=='siteStyle')renderedStyleHost=null;
   else return renderSiteStyle();
   renderedAddPanel=false;
   if(mode!=='jarvis')renderedJarvis=null;
   else return renderJarvis();
   if(mode!=='project')renderedProject=null;
   else return renderProject();
   if(mode!=='games'){gamesView={mode:'list'};renderedGames=null;}
   else return renderGames();
   if(mode!=='history')renderedHistory=null;
   else return renderHistory();
   if(FORMS[mode])return renderForm(mode);
   renderedForm=null;
   if(!mode)return;
   const title=mode==='bookmarks'?'Preferiti':mode==='history'?'Cronologia':'Schede';
   $('sidePanelTitle').textContent=title;
   const list=$('sidePanelItems');list.replaceChildren();
   const items=mode==='bookmarks'?state.bookmarks:mode==='history'?state.history:state.tabs;
   for(const item of (items||[]).slice(0,100)){
     const url=item.url||'';
     const label=item.title||url;
     const button=document.createElement('button');button.className='panel-item';button.textContent=label;
     button.title=url;button.onclick=()=>mode==='tabs'?act('activateTab',{id:item.id}):act('resource',{url});
     list.appendChild(button);
   }
   if(!list.childElementCount)list.textContent='Nessun elemento da mostrare.';
 }
 $('closeSidePanel').onclick=()=>act('toggleSidePanel',{panel:state.sidePanelOpen});
 // ── Pannello Download (Beta 0.15): schede In corso / Completati / Annullati / Errori ──
 const DOWNLOAD_STATES={waiting:'In attesa di conferma',progressing:'In corso',completed:'Completato',cancelled:'Annullato',interrupted:'Errore'};
 const DOWNLOAD_FILTERS=[['all','Tutti',()=>true],['running','In corso',d=>['waiting','progressing'].includes(d.state)],
   ['completed','Completati',d=>d.state==='completed'],['cancelled','Annullati',d=>d.state==='cancelled'],['error','Errori',d=>d.state==='interrupted']];
 let downloadFilter='all';
 const sizeText=bytes=>bytes>=1073741824?(bytes/1073741824).toFixed(1)+' GB':bytes>=1048576?(bytes/1048576).toFixed(1)+' MB':Math.max(1,Math.round(bytes/1024))+' KB';
 function renderDownloads(){
 $('downloadDrawer').hidden=!state.downloadsOpen;
 const downloads=state.downloads||[];
 // Schede con il conteggio; quelle vuote restano visibili ma spente.
 const filters=$('downloadFilters');filters.replaceChildren();
 for(const [key,label,test] of DOWNLOAD_FILTERS){
   const count=downloads.filter(test).length;
   const b=el('button',{className:'filter'+(downloadFilter===key?' chosen':''),textContent:count&&key!=='all'?`${label} (${count})`:label});
   b.disabled=!count&&key!=='all';
   b.onclick=()=>{downloadFilter=key;renderDownloads();};
   filters.append(b);
 }
 const test=DOWNLOAD_FILTERS.find(f=>f[0]===downloadFilter)[2];
 const list=$('downloadList');list.replaceChildren();
 for(const item of downloads.filter(test)){
  const running=['waiting','progressing'].includes(item.state);
  const kind=item.state==='completed'?'done':item.state==='interrupted'?'error':item.state==='cancelled'?'cancelled':'running';
  const row=el('div',{className:'download-row '+kind,title:item.path||item.name});
  const percent=item.total>0?Math.min(100,Math.round(100*item.received/item.total)):null;
  const meta=running?(percent===null?sizeText(item.received):`${sizeText(item.received)} di ${sizeText(item.total)} · ${percent}%`):
    (item.state==='completed'?sizeText(item.total||item.received)+' · Completato':DOWNLOAD_STATES[item.state]);
  const text=el('div',{className:'download-text'},el('div',{className:'download-name',textContent:item.name}),
    el('div',{className:'download-state',textContent:meta}));
  if(item.error)text.append(el('div',{className:'panel-error',textContent:item.error}));
  if(running&&item.total>0){const bar=el('div',{className:'download-bar'},el('i'));bar.firstChild.style.width=percent+'%';text.append(bar);}
  const badge=el('span',{className:'download-badge'},icon(kind==='done'?'check':kind==='error'?'warning':kind==='cancelled'?'close':'download'));
  row.append(badge,text);
  if(item.state==='completed')iconButton(row,'downloads','Mostra nella cartella',()=>act('downloadShow',{id:item.id}),'download-action');
  else if(running)iconButton(row,'close','Annulla download',()=>act('downloadCancel',{id:item.id}),'download-action danger');
  else if(item.url)iconButton(row,'reload','Riprova',()=>act('downloadRetry',{id:item.id}),'download-action');
  // Doppio clic apre il file; click destro: menu VARCO del file.
  if(item.state==='completed')row.ondblclick=()=>act('downloadOpen',{id:item.id});
  row.oncontextmenu=e=>{e.preventDefault();act('downloadContextMenu',{id:item.id});};
  list.appendChild(row);
 }
 if(!list.childElementCount)list.append(el('p',{className:'panel-hint',textContent:downloads.length?'Niente in questa scheda.':'Nessun download in questa sessione.'}));
 $('clearDownloads').hidden=!downloads.some(d=>!['waiting','progressing'].includes(d.state));
 // Pallino sul pulsante ↓ mentre qualcosa si sta scaricando.
 $('showDownloads').classList.toggle('busy',downloads.some(d=>['waiting','progressing'].includes(d.state)));
}
$('clearDownloads').onclick=()=>act('downloadsClear');
$('closeDownloads').onclick=()=>act('toggleDownloads');
$('openDownloadsFolder').onclick=()=>act('showDownloadsFolder');
$('downloadCurrentFile').onclick=()=>act('downloadCurrentFile');
