// Cornice di VARCO — Home (Beta 0.57: rifatta a sezioni, brief in design/BRIEF-home.md).
// Script normale (non modulo): condivide le variabili globali con le altre parti, caricate da index.html in ordine.
// Un foglio solo: logo, nome e motto (in quattro misure), ricerca, riga del workspace, poi le sezioni accese
// in Personalizza, ognuna con «quanti elementi». Dati: lib/home-widgets.cjs (state.homeWidgets, state.home).
 // Elementi con attributi veri (aria-*, data-*): el() di work.js usa Object.assign e non li scrive.
 function hx(tag,attrs,...kids){
   const n=document.createElement(tag);
   for(const [k,v] of Object.entries(attrs||{})){
     if(v==null||v===false)continue;
     if(k==='class')n.className=v;else if(k==='text')n.textContent=v;else if(k.startsWith('on'))n[k]=v;
     else if(k.includes('-')||k==='role'||k==='for')n.setAttribute(k,v===true?'':v);else n[k]=v;
   }
   for(const c of kids.flat())if(c!=null&&c!==false)n.append(c instanceof Node?c:document.createTextNode(c));
   return n;
 }
 const hostLabel=url=>{try{return new URL(url).hostname.replace(/^www\./,'');}catch{return url;}};
 const agoText=at=>{if(!at)return '';const ms=Date.now()-at;return ms<90e3?'adesso':ms<3600e3?Math.round(ms/60e3)+' min fa':ms<86400e3?Math.round(ms/3600e3)+' h fa':Math.round(ms/86400e3)+(ms<2*86400e3?' giorno fa':' giorni fa');};
 const take=(list,n)=>n?list.slice(0,n):list; // 0 = tutti
 let homeEditing=false,wsActionsOpen=false;
 const widgetNodes=new Map(),expanded=new Set();

 // ── Anteprima del sito al passaggio del mouse (Beta 0.36) ────────────
 let previewTimer=null,previewOn=false;
 const hidePreview=()=>{clearTimeout(previewTimer);previewTimer=null;if(previewOn){previewOn=false;act('sitePreviewHide');}};
 function withPreview(b,url){
   const show=()=>{clearTimeout(previewTimer);previewTimer=setTimeout(()=>{const r=b.getBoundingClientRect();
     previewOn=true;act('sitePreview',{url,x:Math.round(r.left+r.width/2),y:Math.round(r.bottom+6)});},previewOn?120:500);};
   b.addEventListener('mouseenter',show);b.addEventListener('mouseleave',hidePreview);b.addEventListener('click',hidePreview);
   return b;
 }
 window.addEventListener('blur',hidePreview);
 // Icona del sito: quella vera se c'è, altrimenti la lettera.
 function siteBadge(url,img,name){
   if(img)return hx('span',{class:'home-fav has-icon','aria-hidden':'true'},hx('img',{src:img,alt:''}));
   return hx('span',{class:'home-fav','aria-hidden':'true',text:((name||hostLabel(url)).match(/[\p{L}\p{N}]/u)||['?'])[0].toUpperCase()});
 }
 const tile=(item,onclick,extra)=>withPreview(hx('button',{class:'home-tile',title:item.url,onclick},siteBadge(item.url,item.icon,item.title),hx('span',{class:'home-tile-name',text:item.title||hostLabel(item.url)}),extra),item.url);
 const head=(id,title,right)=>hx('div',{class:'home-bhead'},hx('h3',{id:'home-h-'+id,text:title}),right||null);
 const more=(label,fn)=>hx('button',{class:'home-more',onclick:fn,text:label});
 const empty=text=>hx('p',{class:'home-empty',text});
 const row=({icon:img,url,title,sub,when,onclick,ico})=>hx('button',{class:'home-row',title:url||'',onclick},
   ico?icon(ico):url!==undefined?siteBadge(url,img,title):null,
   hx('span',{class:'home-row-main'},hx('span',{class:'home-row-title',text:title}),sub?hx('span',{class:'home-row-sub',text:sub}):null),
   when?hx('span',{class:'home-row-when',text:when}):null);
 function openSettingsAt(cat,rowId){act('openSettings').then(()=>setTimeout(()=>{try{getSettingsPage().open(cat,rowId);}catch{}},80));}

 // ── Sezioni ───────────────────────────────────────────────────────────
 const H=()=>state.home||{};
 function linksSection(w){
   const links=state.appearance?.homeLinks||[],icons=H().linkIcons||{};
   const all=expanded.has('links'),list=all?links:take(links,w.n),rest=links.length-list.length;
   const grid=hx('div',{class:'home-tiles'});
   links.forEach((link,index)=>{
     if(!list.includes(link))return;
     // La × è per il mouse; da tastiera Canc toglie il link che ha il fuoco.
     const remove=hx('span',{class:'home-tile-x','aria-hidden':'true',title:'Togli dai fast link',text:'×',
       onclick:e=>{e.stopPropagation();act('removeHomeLink',{index});}});
     const b=tile({url:link.url,title:link.title,icon:icons[link.url]},()=>act('navigate',{url:link.url}),
       [link.key?hx('kbd',{class:'home-key','aria-hidden':'true',text:'Alt+'+link.key}):null,remove]);
     b.setAttribute('aria-label',link.title+(link.key?', Alt+'+link.key:'')+'. Canc lo toglie dai fast link');
     b.onkeydown=e=>{if(e.key==='Delete'){e.preventDefault();(b.nextElementSibling||b.previousElementSibling)?.focus();act('removeHomeLink',{index});}};
     grid.append(b);
   });
   if(rest>0)grid.append(hx('button',{class:'home-tile',onclick:()=>{expanded.add('links');renderHomeWidgets(true);}},hx('span',{class:'home-fav plus','aria-hidden':'true',text:'+'+rest}),hx('span',{class:'home-tile-name',text:'Tutti'})));
   // «Aggiungi»: il campo compare al posto del pulsante, Invio aggiunge, Esc chiude.
   const form=hx('form',{class:'home-linkform',hidden:true});
   const input=hx('input',{placeholder:'Indirizzo (es. github.com)',maxLength:2000,autocomplete:'off',spellcheck:false,'aria-label':'Indirizzo del fast link'});
   const error=hx('p',{class:'home-error',hidden:true});
   form.append(input,hx('button',{type:'submit',text:'Aggiungi'}));
   form.onsubmit=async e=>{e.preventDefault();if(!input.value.trim())return;
     const r=await act('addHomeLink',{url:input.value});
     if(r?.result?.ok===false){error.textContent=r.result.error;error.hidden=false;input.focus();}};
   input.onkeydown=e=>{if(e.key==='Escape'){form.hidden=true;error.hidden=true;add.focus();}};
   const add=hx('button',{class:'home-tile',onclick:()=>{form.hidden=false;input.focus();}},hx('span',{class:'home-fav plus','aria-hidden':'true',text:'+'}),hx('span',{class:'home-tile-name',text:'Aggiungi'}));
   grid.append(add);
   return [head('links','Fast link',links.some(l=>l.key)?hx('span',{class:'home-aside',text:'Alt+1…9 li apre da ogni pagina'}):null),grid,form,error,
     !links.length?empty('I siti che usi di più in questo workspace, a un clic. Gli stessi del launcher e del command center.'):null];
 }
 function firstSteps(){
   const step=(n,t,s,label,fn)=>hx('li',{},hx('span',{class:'home-num',text:n}),hx('span',{class:'home-row-main'},hx('span',{class:'home-row-title',text:t}),hx('span',{class:'home-row-sub',text:s})),hx('button',{class:'home-btn',text:label,onclick:fn}));
   return [head('start','Per cominciare'),hx('ol',{class:'home-steps'},
     step(1,'Porta i tuoi preferiti','Da Chrome, Edge, Opera, Brave o Vivaldi.','Importa',()=>openSettingsAt('dati','import')),
     step(2,'Collega una cartella','Il workspace diventa un progetto, con la sua pagina.','Scegli la cartella',()=>act('projectFolder')),
     step(3,'Abbina il telefono','Le schede passano dal PC al telefono e indietro.','Mostra il QR',()=>openSettingsAt('telefono')),
     step(4,'Prova F1','Tutto VARCO da tastiera: scrivi cosa vuoi fare.','Apri',()=>act('openPalette'))),
     hx('p',{class:'home-row-sub'},'Oppure ',hx('button',{class:'home-more',text:'fai il tour',onclick:()=>window.Tour?.restart('tour')}),' (3–5 minuti).')];
 }
 function resumeSection(w){
   const h=H(),recent=h.recent||[],closed=h.closed||[];
   if(!recent.length&&!closed.length&&!(state.appearance?.homeLinks||[]).length)return firstSteps();
   const total=h.ws?.tabs||0;
   const out=[head('resume','Riprendi',total>w.n?more(`Tutte le ${total} schede`,()=>act('openSidePanel',{panel:'tabs'})):null)];
   if(!recent.length&&!closed.length)return [...out,empty('Le schede di questo workspace compariranno qui, con quelle chiuse da poco.')];
   if(recent.length)out.push(hx('div',{class:'home-rows'},recent.slice(0,w.n).map(t=>withPreview(row({url:t.url,icon:t.favicon,title:t.title,sub:hostLabel(t.url),when:agoText(t.at),onclick:()=>act('activateTab',{id:t.id})}),t.url))));
   if(closed.length)out.push(hx('h4',{text:'Chiuse da poco'}),hx('div',{class:'home-rows'},closed.map(t=>row({url:t.url,icon:t.icon,title:t.title,sub:hostLabel(t.url),when:t.at?'chiusa '+agoText(t.at):'',onclick:()=>act('resource',{url:t.url})}))));
   return out;
 }
 function projectSection(w){
   const p=H().project;if(!p)return null;
   const on=p.commands.filter(c=>c.status==='running');
   return [head('project','Progetto',p.type?hx('span',{class:'home-aside',text:p.type}):null),
     hx('p',{class:'home-state'+(on.length?' on':'')},hx('b',{text:on.length?(on.length===1?'Un comando acceso':on.length+' comandi accesi'):p.total?'Tutto fermo':'Nessun comando di avvio'}),p.url?' · '+hostLabel(p.url)+(p.url.match(/:\d+/)?.[0]||''):''),
     p.commands.length?hx('div',{class:'home-rows'},p.commands.map(c=>row({ico:'project',title:c.name||c.command,when:c.status==='running'?(c.ready?'acceso':c.phase||'in avvio'):c.status==='error'?'errore':'fermo',onclick:()=>act('openSidePanel',{panel:'project'})}))):null,
     hx('p',{class:'home-row-sub home-path',text:p.folder}),
     hx('div',{class:'home-btns'},hx('button',{class:'home-btn primary',text:'Pagina del progetto',onclick:()=>act('projectPageOpen')}),
       p.url?hx('button',{class:'home-btn',text:'Apri il sito',onclick:()=>act('newTab',{url:p.url})}):null,
       hx('button',{class:'home-btn',text:'Cartella',onclick:()=>act('openFolder')}))];
 }
 function notesSection(w){
   const text=(H().notes||'').trim();
   if(!text)return [head('wsnotes','Note'),row({ico:'notes',title:'Scrivi una nota',sub:'Restano in questo workspace.',onclick:()=>act('openSidePanel',{panel:'notes'})})];
   const lines=text.split(/\r?\n/).filter(l=>l.trim()),shown=take(lines,w.n);
   return [head('wsnotes','Note',more('Apri',()=>act('openSidePanel',{panel:'notes'}))),hx('ul',{class:'home-notes'},shown.map(l=>hx('li',{text:l.replace(/^\s*[-*•]\s*/,'')}))),
     lines.length>shown.length?hx('p',{class:'home-row-sub',text:lines.length-shown.length===1?'e un’altra riga':`e altre ${lines.length-shown.length} righe`}):null];
 }
 function sessionsSection(w){
   const list=H().sessions||[];if(!list.length)return null;
   return [head('sessions','Sessioni salvate'),hx('div',{class:'home-rows'},take(list,w.n).map(s=>row({ico:'tabs',title:s.name,when:s.tabs===1?'1 scheda':s.tabs+' schede',onclick:()=>act('homeSessionOpen',{index:s.index})})))];
 }
 function resourcesSection(w){
   const list=state.workspaces.find(x=>x.name===state.activeWorkspace)?.resources||[];if(!list.length)return null;
   return [head('resources','Risorse salvate',more('Aggiungi',()=>act('toggleSidePanel',{panel:'addResource'}))),
     hx('div',{class:'home-rows'},take(list,w.n).map(url=>withPreview(row({url,title:hostLabel(url),sub:url.replace(/^https?:\/\/(www\.)?/,'').slice(0,80),onclick:()=>act('resource',{url})}),url)))];
 }
 // «Anche in VARCO»: quello che VARCO sa fare oltre il web, con lo stato vero. Una riga ciascuno.
 function abilities(){
   const h=H(),p=h.phone||{},g=h.games||{},dl=state.downloads||[],run=dl.find(d=>d.state==='progressing');
   const pct=d=>d.total>0?' · '+Math.round(100*d.received/d.total)+'%':'';
   return [
     {ico:'phone',title:'Telefono',text:!p.paired?'Abbinalo: le schede passano dal PC al telefono e indietro.':p.waiting?`${p.name} · ${p.waiting===1?'una cosa aspetta':p.waiting+' cose aspettano'} di arrivare`:`${p.name} · visto ${agoText(p.lastSeen)||'mai'}`,
       go:()=>openSettingsAt('telefono')},
     dl.length?{ico:'downloads',title:'Download',text:run?run.name+pct(run):dl[0].name,go:()=>act('toggleDownloads')}:null,
     {ico:'jarvis',title:'JARVIS',text:state.jarvisConnected?'Collegato · '+(state.jarvisClient||'client MCP'):state.jarvisEnabled?'Acceso, in attesa di JARVIS sul PC.':'Spento. Usa il browser con te quando lo accendi.',go:()=>act('openSidePanel',{panel:'jarvis'})},
     {ico:'games',title:'Giochi',text:g.running?g.running.name+' in corso':g.count?`${g.count===1?'Un gioco':g.count+' giochi'}: il companion si apre quando ne parte uno.`:'Aggiungi un gioco: il companion si apre quando parte.',
       go:()=>g.running?act('gamePageOpen',{id:g.running.id}):act('openSidePanel',{panel:'games'})},
     {ico:'commands',title:'Command center',text:'Schede, comandi, note e impostazioni da tastiera.',key:'F1',go:()=>act('openPalette')},
     h.launcher?{ico:'menu',title:'Launcher',text:'L’anello dei fast link, anche sopra un gioco o il desktop.',key:h.launcher,go:()=>act('launcherOpen')}:null
   ].filter(Boolean);
 }
 function moreSection(w){
   return [head('more','Anche in VARCO'),hx('div',{class:'home-abilities'},abilities().slice(0,w.n||undefined).map(x=>
     hx('button',{class:'home-row home-ability',onclick:x.go},icon(x.ico),hx('span',{class:'home-row-main'},hx('span',{class:'home-row-title',text:x.title}),hx('span',{class:'home-row-sub',text:x.text})),x.key?hx('kbd',{class:'home-key-inline',text:x.key}):null)))];
 }
 const sitesSection=(id,title,list,emptyText,extra)=>[head(id,title,extra),list.length?hx('div',{class:'home-tiles'},list.map(item=>tile(item,()=>act('resource',{url:item.url})))):empty(emptyText)];
 const QUICK_FOLDERS=[['downloads','Download','downloads'],['documents','Documenti','folder'],['pictures','Immagini','folder'],['desktop','Desktop','folder']];
 const SECTION_RENDER={
   links:linksSection,resume:resumeSection,project:projectSection,wsnotes:notesSection,sessions:sessionsSection,resources:resourcesSection,more:moreSection,
   bookmarks:w=>sitesSection('bookmarks','Preferiti',H().bookmarks||[],'Ancora nessun preferito: la stellina nella barra degli indirizzi.',more('Tutti',()=>act('openSidePanel',{panel:'bookmarks'}))),
   top:w=>sitesSection('top','Più visitati',H().top||[],'I siti che visiti di più compariranno qui.'),
   quick:()=>[head('quick','Cartelle'),hx('div',{class:'home-rows'},QUICK_FOLDERS.map(([name,label,ic])=>row({ico:ic,title:label,onclick:()=>act('openKnownFolder',{name})})))]
 };
 // Dati che fanno cambiare una sezione: se non cambiano, il nodo resta quello (e la pagina non salta).
 const SECTION_DATA={
   links:()=>[state.appearance?.homeLinks,H().linkIcons,expanded.has('links')],resume:()=>[H().recent,H().closed,H().ws,(state.appearance?.homeLinks||[]).length,Math.floor(Date.now()/60e3)],
   project:()=>H().project,wsnotes:()=>H().notes,sessions:()=>H().sessions,resources:()=>[state.activeWorkspace,state.workspaces.find(x=>x.name===state.activeWorkspace)?.resources],
   more:()=>[H().phone,H().games,H().launcher,state.jarvisConnected,state.jarvisEnabled,state.jarvisClient,(state.downloads||[]).slice(0,3).map(d=>[d.name,d.state,d.total>0?Math.round(10*d.received/d.total):0]),Math.floor(Date.now()/60e3)],
   bookmarks:()=>H().bookmarks,top:()=>H().top,quick:()=>0
 };

 // ── Widget (Beta 0.36): orologio, meteo, note veloci, pagina web ─────
 function clockText(w){
   const now=new Date();
   return {time:now.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit',...(w.seconds?{second:'2-digit'}:{})}),
     date:now.toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'})};
 }
 function weatherBody(w){
   const box=hx('div',{class:'widget-weather'});
   const form=hx('form',{class:'home-linkform'});
   const input=hx('input',{type:'text',placeholder:'Città (es. Milano)',value:w.city||'',autocomplete:'off',spellcheck:false,'aria-label':'Città del meteo'});
   const msg=hx('p',{class:'home-row-sub'});
   form.append(input,hx('button',{type:'submit',text:'Imposta'}));
   form.onsubmit=async e=>{e.preventDefault();if(!input.value.trim())return;msg.textContent='Cerco…';
     const r=await act('homeWidgetCity',{id:w.id,city:input.value.trim()});
     if(!r?.result?.ok)msg.textContent=r?.result?.error||r?.error||'Non riuscito.';};
   if(!w.place||homeEditing){box.append(form,msg);if(!w.place)return box;}
   if(w.weatherError){box.append(hx('p',{class:'home-error',text:w.weatherError}));return box;}
   if(!w.weather){box.append(hx('p',{class:'home-row-sub',text:'Carico il meteo di '+w.place+'…'}));return box;}
   const x=w.weather;
   box.append(hx('div',{class:'widget-weather-now'},hx('span',{class:'widget-weather-icon',text:x.icon}),
     hx('span',{class:'widget-weather-temp',text:x.temp+'°'}),hx('span',{class:'widget-weather-text',text:x.text})),
     hx('div',{class:'home-row-sub',text:w.place}),
     hx('div',{class:'widget-weather-days'},x.days.map(d=>hx('div',{class:'widget-weather-day'},
       hx('span',{text:new Date(d.date).toLocaleDateString('it-IT',{weekday:'short'})}),hx('span',{text:d.icon}),hx('span',{text:`${d.max}° / ${d.min}°`})))));
   return box;
 }
 function webBody(w){
   const box=hx('div',{class:'widget-web'});
   if(homeEditing||!w.url){
     const form=hx('form',{class:'home-linkform'});
     const input=hx('input',{type:'text',placeholder:'Indirizzo (es. calendar.google.com)',value:w.url||'',autocomplete:'off',spellcheck:false,'aria-label':'Indirizzo della pagina web'});
     form.append(input,hx('button',{type:'submit',text:'Mostra'}));
     form.onsubmit=e=>{e.preventDefault();if(input.value.trim())act('homeWidgetSet',{id:w.id,url:input.value.trim()});};
     box.append(form);
     if(!w.url)return box;
   }
   // Beta 0.37: l'avviso compare solo mentre il modulo per i contenuti protetti si prepara o se non è arrivato.
   if(w.drm)box.append(hx('p',{class:'widget-drm',text:w.drmState==='preparing'
     ?`Sto preparando il modulo per i contenuti protetti: tra poco ${w.drm} potrà riprodurre. Poi ricarica il riquadro.`
     :`${w.drm} non può ancora riprodurre: il modulo per i contenuti protetti (Widevine) non è disponibile. Controlla la connessione e riavvia VARCO.`}));
   const view=document.createElement('webview');
   view.setAttribute('src',w.url);view.className='widget-webview';
   view.style.height=(w.height||380)+'px';
   box.append(view);
   return box;
 }
 /** Beta 0.36: l'angolo in basso a destra del widget web si trascina: mezza riga o riga intera, altezza 160–1000 px. */
 function webResizer(card,w){
   const grip=hx('div',{class:'widget-resize',title:'Trascina per cambiare larghezza e altezza'});
   grip.onpointerdown=e=>{
     if(e.button!==0)return;
     e.preventDefault();grip.setPointerCapture(e.pointerId);
     const grid=$('homeWidgets'),view=card.querySelector('.widget-webview');
     const two=getComputedStyle(grid).gridTemplateColumns.split(' ').length>1,colW=grid.getBoundingClientRect().width/2;
     const left=card.getBoundingClientRect().left,top=view?view.getBoundingClientRect().top:e.clientY;
     let cols=w.cols>=2?3:1,height=w.height||380;
     const label=hx('span',{class:'widget-size-label'});card.append(label);
     card.classList.add('widget-resizing');
     const show=()=>{label.textContent=`${cols===1?'mezza riga':'riga intera'} · ${height} px`;card.classList.toggle('wide',cols>1||!two);if(view)view.style.height=height+'px';};
     show();
     grip.onpointermove=ev=>{
       if(two)cols=(ev.clientX-left)>colW*1.4?3:1;
       height=Math.round(Math.min(1000,Math.max(160,ev.clientY-top)));
       show();
     };
     grip.onpointerup=grip.onpointercancel=()=>{
       grip.onpointermove=grip.onpointerup=grip.onpointercancel=null;
       label.remove();card.classList.remove('widget-resizing');
       act('homeWidgetSet',{id:w.id,cols,height});
     };
   };
   return grip;
 }
 function widgetBody(w){
   if(w.type==='clock'){
     const t=clockText(w);
     const box=hx('div',{class:'widget-clock'},hx('div',{class:'widget-clock-time',text:t.time}),hx('div',{class:'widget-clock-date',text:t.date}));
     box.dataset.clock=w.id;
     if(homeEditing)box.append(checkRow('Secondi',!!w.seconds,seconds=>act('homeWidgetSet',{id:w.id,seconds})));
     return box;
   }
   if(w.type==='weather')return weatherBody(w);
   if(w.type==='webframe')return webBody(w);
   if(w.type==='notes'){
     const area=hx('textarea',{class:'widget-notes',placeholder:'Scrivi qui… (si salva da solo)',maxLength:4000,spellcheck:true,'aria-label':'Note veloci'});
     area.value=w.text||'';
     let t=null;area.oninput=()=>{clearTimeout(t);t=setTimeout(()=>act('homeWidgetNotes',{id:w.id,text:area.value}),400);};
     return area;
   }
   return hx('div');
 }
 const isWide=w=>state.homeMeta?.sections?.[w.type]?.wide||(w.type==='webframe'&&w.cols>=2);
 function widgetNode(w){
   const meta=state.homeMeta||{sections:{},widgets:{}};
   if(meta.sections[w.type]){
     const kids=SECTION_RENDER[w.type]?.(w);
     if(!kids)return null; // niente da mostrare qui (es. Progetto in un workspace senza cartella)
     return hx('section',{class:'home-block'+(isWide(w)?' wide':''),id:w.type==='links'?'linksCard':null,'aria-labelledby':'home-h-'+(w.type==='resume'&&kids[0]?.querySelector?.('h3')?.id==='home-h-start'?'start':w.type)},kids);
   }
   const title=w.type==='webframe'&&w.url?hostLabel(w.url):meta.widgets[w.type]||w.type;
   const tools=w.type==='webframe'&&w.url?hx('button',{class:'home-more',text:'Apri in una scheda',onclick:()=>act('newTab',{url:w.url})}):null;
   const card=hx('section',{class:'home-block widget widget--'+w.type+(isWide(w)?' wide':''),'aria-labelledby':'home-h-'+w.id},head(w.id,title,tools),widgetBody(w));
   if(w.type==='webframe'&&w.url)card.append(webResizer(card,w));
   return card;
 }

 // ── Disegno della Home ───────────────────────────────────────────────
 function renderHomeWidgets(force){
   const box=$('homeWidgets');if(!box)return;
   const m=state.homeMotion||{};
   document.body.dataset.homeEnter=m.enter===false?'false':'true';
   document.body.dataset.homeHero=state.homeHero||'medio';
   if(!state.homeActive)hidePreview();
   const onHome=state.homeActive&&state.internalPage==='home';
   if(!onHome&&homeEditing)setEditing(false,{quiet:true});
   $('homeCustomize').setAttribute('aria-expanded',String(homeEditing));
   $('homeCustomize').lastChild.textContent=homeEditing?'Fatto':'Personalizza';
   // Riga del workspace: tipo e schede aperte.
   const ws=state.workspaces.find(x=>x.name===state.activeWorkspace),tabs=state.home?.ws?.tabs;
   $('homeWsInfo').textContent=' · '+(ws?.projectPath?'Progetto':'Workspace')+(tabs?` · ${tabs} ${tabs===1?'scheda aperta':'schede aperte'}`:'');
   $('homeWsActions').hidden=!wsActionsOpen;$('homeWsToggle').setAttribute('aria-expanded',String(wsActionsOpen));
   renderCustomPanel();
   if(!onHome)return;
   // Mentre scrivi (note, città, indirizzo) non si ricostruisce nulla.
   if(!force&&box.contains(document.activeElement)&&document.activeElement.matches('input,textarea,select'))return;
   const wanted=[];
   for(const w of (state.homeWidgets||[]).filter(x=>x.on)){
     const data=SECTION_DATA[w.type]?SECTION_DATA[w.type]():w.type==='webframe'?null:w;
     const key=JSON.stringify([w,data,homeEditing,w.type==='resume'||w.type==='links'?state.activeWorkspace:'']);
     let entry=widgetNodes.get(w.id);
     if(!entry||entry.key!==key){
       const had=entry?.node,focusKey=had?.contains(document.activeElement)?document.activeElement.textContent:null;
       entry={key,node:widgetNode(w)};widgetNodes.set(w.id,entry);
       // Il fuoco resta sull'elemento con lo stesso testo (es. dopo «Tutti» o un aggiornamento).
       if(focusKey&&entry.node)requestAnimationFrame(()=>[...entry.node.querySelectorAll('button')].find(b=>b.textContent===focusKey)?.focus());
     }
     if(entry.node)wanted.push(entry.node);
   }
   for(const [id] of widgetNodes)if(!(state.homeWidgets||[]).some(w=>w.id===id&&w.on))widgetNodes.delete(id);
   // Riordina senza staccare i nodi che restano (un webview staccato si ricaricherebbe).
   [...box.children].forEach(n=>{if(!wanted.includes(n))n.remove();});
   wanted.forEach((n,i)=>{if(box.children[i]!==n)box.insertBefore(n,box.children[i]||null);});
 }
 // Compatibilità: frame.js chiama ancora renderHomeCards (i riquadri Progetti e Accesso rapido ora sono sezioni).
 function renderHomeCards(){}

 // ── Personalizza (Beta 0.57): pannello a destra ──────────────────────
 let customKey='',resetArmed=null;
 function setEditing(on,{quiet}={}){
   homeEditing=on;widgetNodes.clear();
   $('homeCustomPanel').hidden=!on;document.body.classList.toggle('home-customizing',on);
   if(quiet)return;
   renderHomeWidgets(true);
   if(on)$('homeCustomPanel').querySelector('input,button')?.focus();else $('homeCustomize').focus();
 }
 function renderCustomPanel(){
   const panel=$('homeCustomPanel');
   if(!homeEditing){panel.hidden=true;return;}
   panel.hidden=false;
   const meta=state.homeMeta||{sections:{},widgets:{}},list=state.homeWidgets||[];
   const key=JSON.stringify([list.map(w=>[w.id,w.type,w.on,w.n,w.n2,w.url,w.place]),state.homeHero,!!resetArmed]);
   if(key===customKey)return;
   customKey=key;
   // Si ridisegna tutto, poi il fuoco torna al controllo che stavi usando e il pannello resta dove l'avevi lasciato.
   const focused=panel.contains(document.activeElement)?document.activeElement.dataset.f:null,top=panel.scrollTop;
   const sel=(w,f,label,options,value,unit,arg)=>{
     const s=hx('select',{'data-f':f,'aria-label':label+': quanti '+unit});
     for(const v of options)s.append(hx('option',{value:String(v),text:v===0?'Tutti':String(v),selected:v===value}));
     s.onchange=()=>act('homeSectionSet',{id:w.id,[arg]:Number(s.value)});
     return hx('label',{class:'hc-count'},s,hx('span',{text:unit}));
   };
   const heroBox=hx('fieldset',{class:'hc-seg'},hx('legend',{text:'Logo, nome e motto'}));
   for(const [v,t] of [['grande','Grandi'],['medio','Medi'],['piccolo','In una riga'],['nascosto','Nascosti']]){
     const r=hx('input',{type:'radio',name:'homeHero',value:v,checked:(state.homeHero||'medio')===v,'data-f':'hero-'+v});
     r.onchange=()=>act('homeHero',{hero:v});
     heroBox.append(hx('label',{},r,hx('span',{text:t})));
   }
   const rows=hx('ol',{class:'hc-list'});
   list.forEach((w,i)=>{
     const sec=meta.sections[w.type],label=sec?sec.label:(meta.widgets[w.type]||w.type)+(w.type==='webframe'&&w.url?' · '+hostLabel(w.url):w.type==='weather'&&w.place?' · '+w.place.split(',')[0]:'');
     const cb=hx('input',{type:'checkbox',checked:w.on,'data-f':'on-'+w.id});
     cb.onchange=()=>act('homeSectionSet',{id:w.id,on:cb.checked});
     const btn=(f,text,aria,fn,disabled)=>hx('button',{'data-f':f+'-'+w.id,text,'aria-label':aria,title:aria,onclick:fn,disabled});
     rows.append(hx('li',{class:w.on?'':'off'},
       hx('label',{class:'hc-name'},cb,hx('span',{},label,sec?.note?hx('small',{text:sec.note}):null)),
       w.on&&sec?.count?hx('div',{class:'hc-opts'},sel(w,'n-'+w.id,sec.label,sec.count,w.n,sec.unit,'n'),sec.count2?sel(w,'n2-'+w.id,sec.label,sec.count2,w.n2,sec.unit2,'n2'):null):null,
       hx('div',{class:'hc-move'},
         btn('up','Su','Sposta '+label+' più su',()=>act('homeWidgetMove',{id:w.id,dir:-1}),i===0),
         btn('down','Giù','Sposta '+label+' più giù',()=>act('homeWidgetMove',{id:w.id,dir:1}),i===list.length-1),
         sec?null:btn('x','×','Togli il widget '+label,()=>act('homeWidgetRemove',{id:w.id})))));
   });
   const adds=hx('div',{class:'hc-add'},Object.entries(meta.widgets).map(([type,label])=>hx('button',{'data-f':'add-'+type,text:'+ '+label,onclick:()=>act('homeWidgetAdd',{type})})));
   const reset=hx('button',{class:'hc-reset'+(resetArmed?' armed':''),'data-f':'reset',text:resetArmed?'Conferma: note veloci e widget si perdono':'Torna come all’inizio',onclick:()=>{
     if(!resetArmed){resetArmed=setTimeout(()=>{resetArmed=null;customKey='';renderCustomPanel();},5000);customKey='';renderCustomPanel();return;}
     clearTimeout(resetArmed);resetArmed=null;act('homeReset');}});
   panel.replaceChildren(
     hx('div',{class:'hc-head'},hx('h2',{id:'homeCustomTitle',text:'Personalizza la Home'}),hx('button',{'data-f':'done',text:'Fatto',onclick:()=>setEditing(false)})),
     hx('p',{class:'hc-note',text:'Le modifiche si vedono subito e valgono per tutti i workspace. Una sezione senza niente da mostrare non compare.'}),
     heroBox,hx('h3',{text:'Sezioni e widget'}),rows,hx('h3',{text:'Aggiungi un widget'}),adds,
     hx('p',{class:'hc-note',text:'I widget web si allargano e si allungano trascinando l’angolo in basso a destra. Animazioni e casella di ricerca: Impostazioni → Finestra.'}),
     reset);
   panel.scrollTop=top;
   if(focused){const n=panel.querySelector(`[data-f="${CSS.escape(focused)}"]`);(n&&!n.disabled?n:panel.querySelector('[data-f="done"]'))?.focus();}
 }
 $('homeCustomize').onclick=()=>setEditing(!homeEditing);
 $('homeCustomPanel').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();setEditing(false);}});
 $('homeWsToggle').onclick=()=>{wsActionsOpen=!wsActionsOpen;renderHomeWidgets();};
 document.querySelector('.home-content').addEventListener('scroll',()=>hidePreview(),{passive:true});

 // Scrivendo sulla Home si finisce nella ricerca (senza Ctrl o Alt, fuori dai campi).
 document.addEventListener('keydown',e=>{
   if(!state.homeActive||state.internalPage!=='home'||e.ctrlKey||e.altKey||e.metaKey||e.key.length!==1||e.isComposing)return;
   const t=document.activeElement;
   if(t&&(t.matches('input,textarea,select,[contenteditable],webview')||t.closest('#homeCustomPanel,#sidePanel,#cc,#suggest')))return;
   if(t&&t!==document.body&&!t.closest('.home-content'))return;
   $('homeQuery').focus();
 });
 // L'orologio si aggiorna da solo, solo quando la Home si vede.
 setInterval(()=>{
   if(!state.homeActive)return;
   for(const node of document.querySelectorAll('[data-clock]')){
     const w=(state.homeWidgets||[]).find(x=>x.id===node.dataset.clock);if(!w)continue;
     const t=clockText(w);node.firstChild.textContent=t.time;node.children[1].textContent=t.date;
   }
 },1000);
