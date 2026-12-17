// Cornice di VARCO — Home: scorciatoie, anteprime dei siti e widget.
// Beta 0.47.3: parte di quello che era renderer.js. Script normale (non modulo): condivide le variabili
// globali con le altre parti, caricate da index.html in ordine. Vedi renderer.js.
 const QUICK_FOLDERS=[['downloads','Download','downloads'],['documents','Documenti','project'],['pictures','Immagini','external'],['desktop','Desktop','ws-default']];
 let renderedHomeCards=null;
 function renderHomeCards(){
   const projects=state.workspaces.filter(w=>w.projectPath);
   const list=projects.length?projects:state.workspaces;
   const key=JSON.stringify(list.map(w=>[w.name,w.projectPath,w.name===state.activeWorkspace]));
   if(key===renderedHomeCards)return;
   renderedHomeCards=key;
   const box=$('homeProjects');box.replaceChildren();
   for(const w of list){
     const row=el('div',{className:'card-row'+(w.name===state.activeWorkspace?' current':'')});
     const open=el('button',{className:'card-link',title:w.projectPath||w.name},icon(w.projectPath?'ws-project':'ws-default'),el('span',{textContent:w.name}));
     open.onclick=()=>act('workspace',{name:w.name});
     row.append(open);
     iconButton(row,'external','Apri in una nuova finestra',()=>act('openWorkspaceWindow',{name:w.name}),'card-side');
     box.append(row);
   }
   const quick=$('homeQuick');
   if(!quick.childElementCount)for(const [name,label,ic] of QUICK_FOLDERS){
     const b=el('button',{className:'card-link'},icon(ic),el('span',{textContent:label}));
     b.onclick=()=>act('openKnownFolder',{name});
     quick.append(b);
   }
 }
 // ── Widget della Home (Beta 0.36) ──────────────────────────────────────
 // Ogni widget ha il suo nodo, rifatto solo se i suoi dati cambiano (la pagina web non si ricarica).
 let homeEditing=false;const widgetNodes=new Map();
 const hostLabel=url=>{try{return new URL(url).hostname.replace(/^www\./,'');}catch{return url;}};
 // Beta 0.36: icona vera del sito (se c'è) e anteprima del sito dopo mezzo secondo con il mouse sopra.
 let previewTimer=null,previewOn=false;
 const hidePreview=()=>{clearTimeout(previewTimer);previewTimer=null;if(previewOn){previewOn=false;act('sitePreviewHide');}};
 function siteTile(item,onclick){
   const b=el('button',{className:'widget-site',title:item.url});
   const badge=item.icon?el('span',{className:'widget-site-letter has-icon'},el('img',{src:item.icon,alt:''}))
     :el('span',{className:'widget-site-letter',textContent:(hostLabel(item.url)[0]||'?').toUpperCase()});
   b.append(badge,el('span',{className:'widget-site-name',textContent:item.title||hostLabel(item.url)}));
   b.onclick=()=>{hidePreview();onclick();};
   b.onmouseenter=()=>{
     clearTimeout(previewTimer);
     previewTimer=setTimeout(()=>{
       const r=b.getBoundingClientRect();
       previewOn=true;act('sitePreview',{url:item.url,x:Math.round(r.left+r.width/2),y:Math.round(r.bottom+6)});
     },previewOn?120:500);
   };
   b.onmouseleave=hidePreview;
   return b;
 }
 window.addEventListener('blur',hidePreview);
 function clockText(w){
   const now=new Date();
   return {time:now.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit',...(w.seconds?{second:'2-digit'}:{})}),
     date:now.toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'})};
 }
 function weatherBody(w){
   const box=el('div',{className:'widget-weather'});
   const form=el('form',{className:'link-form'});
   const input=el('input',{type:'text',placeholder:'Città (es. Milano)',value:w.city||'',autocomplete:'off',spellcheck:false});
   const msg=el('p',{className:'panel-hint'});
   form.append(input,el('button',{type:'submit',textContent:'Imposta'}));
   form.onsubmit=async e=>{e.preventDefault();if(!input.value.trim())return;msg.textContent='Cerco…';
     const r=await act('homeWidgetCity',{id:w.id,city:input.value.trim()});
     if(!r?.result?.ok)msg.textContent=r?.result?.error||r?.error||'Non riuscito.';};
   if(!w.place||homeEditing){box.append(form,msg);if(!w.place)return box;}
   if(w.weatherError){box.append(el('p',{className:'panel-error',textContent:w.weatherError}));return box;}
   if(!w.weather){box.append(el('p',{className:'panel-hint',textContent:'Carico il meteo di '+w.place+'…'}));return box;}
   const x=w.weather;
   box.append(el('div',{className:'widget-weather-now'},el('span',{className:'widget-weather-icon',textContent:x.icon}),
     el('span',{className:'widget-weather-temp',textContent:x.temp+'°'}),el('span',{className:'widget-weather-text',textContent:x.text})),
     el('div',{className:'widget-weather-place',textContent:w.place}),
     el('div',{className:'widget-weather-days'},...x.days.map(d=>el('div',{className:'widget-weather-day'},
       el('span',{textContent:new Date(d.date).toLocaleDateString('it-IT',{weekday:'short'})}),el('span',{textContent:d.icon}),el('span',{textContent:`${d.max}° / ${d.min}°`})))));
   return box;
 }
 function webBody(w){
   const box=el('div',{className:'widget-web'});
   if(homeEditing||!w.url){
     const form=el('form',{className:'link-form'});
     const input=el('input',{type:'text',placeholder:'Indirizzo (es. calendar.google.com)',value:w.url||'',autocomplete:'off',spellcheck:false});
     form.append(input,el('button',{type:'submit',textContent:'Mostra'}));
     form.onsubmit=e=>{e.preventDefault();if(input.value.trim())act('homeWidgetSet',{id:w.id,url:input.value.trim()});};
     box.append(form);
     if(!w.url)return box;
   }
   // Spotify & co.: senza Widevine (DRM) la musica e i film non partono. Lo diciamo subito.
   // Beta 0.37: Widevine c'è (Electron di castLabs); l'avviso compare solo mentre il modulo si prepara o se non è arrivato.
   if(w.drm)box.append(el('p',{className:'widget-drm',textContent:w.drmState==='preparing'
     ?`Sto preparando il modulo per i contenuti protetti: tra poco ${w.drm} potrà riprodurre. Poi ricarica il riquadro.`
     :`${w.drm} non può ancora riprodurre: il modulo per i contenuti protetti (Widevine) non è disponibile. Controlla la connessione e riavvia VARCO.`}));
   const view=document.createElement('webview');
   view.setAttribute('src',w.url);view.className='widget-webview';
   view.style.height=(w.height||380)+'px';
   box.append(view);
   return box;
 }
 /**
  * Beta 0.36: l'angolo in basso a destra del widget web si trascina. In orizzontale scatta a 1, 2 o 3 colonne,
  * in verticale l'altezza è libera (160–1000 px). Si salva al rilascio.
  */
 function webResizer(card,w){
   const grip=el('div',{className:'widget-resize',title:'Trascina per cambiare larghezza e altezza'});
   grip.onpointerdown=e=>{
     if(e.button!==0)return;
     e.preventDefault();grip.setPointerCapture(e.pointerId);
     const grid=$('homeWidgets'),view=card.querySelector('.widget-webview');
     const colW=(grid.getBoundingClientRect().width+16)/3;
     const left=card.getBoundingClientRect().left,top=view?view.getBoundingClientRect().top:e.clientY;
     let cols=w.cols||3,height=w.height||380;
     const label=el('span',{className:'widget-size-label'});card.append(label);
     card.classList.add('widget-resizing');
     const show=()=>{label.textContent=`${cols} ${cols===1?'colonna':'colonne'} · ${height} px`;card.style.gridColumn='span '+cols;if(view)view.style.height=height+'px';};
     show();
     grip.onpointermove=ev=>{
       cols=Math.min(3,Math.max(1,Math.round((ev.clientX-left)/colW)));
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
     const box=el('div',{className:'widget-clock'},el('div',{className:'widget-clock-time',textContent:t.time}),el('div',{className:'widget-clock-date',textContent:t.date}));
     box.dataset.clock=w.id;
     if(homeEditing)box.append(checkRow('Secondi',!!w.seconds,seconds=>act('homeWidgetSet',{id:w.id,seconds})));
     return box;
   }
   if(w.type==='weather')return weatherBody(w);
   if(w.type==='webframe')return webBody(w);
   if(w.type==='notes'){
     const area=el('textarea',{className:'widget-notes',placeholder:'Scrivi qui… (si salva da solo)',maxLength:4000,spellcheck:true});
     area.value=w.text||'';
     let t=null;area.oninput=()=>{clearTimeout(t);t=setTimeout(()=>act('homeWidgetNotes',{id:w.id,text:area.value}),400);};
     return area;
   }
   if(w.type==='sites'){
     const s=state.homeSites||{bookmarks:[],top:[]};
     const grid=list=>el('div',{className:'widget-sites'},...list.map(item=>siteTile(item,()=>act('resource',{url:item.url}))));
     return el('div',{},
       ...(s.bookmarks.length?[el('h5',{className:'widget-sub',textContent:'Preferiti'}),grid(s.bookmarks)]:[]),
       ...(s.top.length?[el('h5',{className:'widget-sub',textContent:'Più visitati'}),grid(s.top)]:[]),
       ...(!s.bookmarks.length&&!s.top.length?[el('p',{className:'panel-hint',textContent:'Ancora niente: i preferiti e i siti che visiti di più compariranno qui.'})]:[]));
   }
   if(w.type==='recent'){
     const list=el('div',{className:'widget-recent'});
     for(const t of state.homeRecent||[]){
       const b=el('button',{className:'card-link',title:t.url},t.favicon?el('img',{src:t.favicon,alt:'',className:'widget-favicon'}):icon('tabs'),el('span',{textContent:t.title}));
       b.onclick=()=>act('activateTab',{id:t.id});list.append(b);
     }
     if((state.homeClosed||[]).length){
       list.append(el('h5',{className:'widget-sub',textContent:'Chiuse di recente'}));
       for(const t of state.homeClosed){const b=el('button',{className:'card-link',title:t.url},icon('tab-reopen'),el('span',{textContent:t.title}));b.onclick=()=>act('resource',{url:t.url});list.append(b);}
     }
     if(!list.childElementCount)list.append(el('p',{className:'panel-hint',textContent:'Le schede che apri in questo workspace compariranno qui.'}));
     return list;
   }
   return el('div');
 }
 // Beta 0.36: i riquadri di sempre (link, progetti, accesso rapido, JARVIS, workspace) sono i nodi di index.html,
 // spostati nella griglia dei widget: il loro contenuto lo aggiornano le funzioni di sempre.
 // Scorrendo la Home l'anteprima resterebbe ferma mentre il riquadro si sposta: si chiude.
 document.querySelector('.home-content').addEventListener('scroll',()=>hidePreview(),{passive:true});
 const BUILTIN_NODES={links:()=>$('linksCard'),projects:()=>$('homeProjects').closest('.card'),quick:()=>$('homeQuick').closest('.card'),
   jarvis:()=>document.querySelector('.jarvis-card'),workspace:()=>document.querySelector('.workspace-panel')};
 function builtinNode(w){
   const node=BUILTIN_NODES[w.type]();
   node.classList.add('widget','widget--'+w.type);
   if(w.type==='links'||w.type==='workspace')node.classList.add('widget-full');
   node.querySelector(':scope>.widget-tools')?.remove();
   if(homeEditing){
     const tools=el('div',{className:'widget-tools widget-tools-float'});
     iconButton(tools,'back','Sposta prima',()=>act('homeWidgetMove',{id:w.id,dir:-1}));
     iconButton(tools,'forward','Sposta dopo',()=>act('homeWidgetMove',{id:w.id,dir:1}));
     iconButton(tools,'close','Togli dalla Home',()=>act('homeWidgetRemove',{id:w.id}));
     node.append(tools);
   }
   return node;
 }
 function widgetNode(w){
   if(BUILTIN_NODES[w.type])return builtinNode(w);
   const titles=state.widgetTypes||{};
   const title=w.type==='webframe'&&w.url?hostLabel(w.url):titles[w.type]||w.type;
   const head=el('div',{className:'widget-head'},el('h3',{textContent:title}));
   const tools=el('div',{className:'widget-tools'});
   if(w.type==='webframe'&&w.url&&!homeEditing)iconButton(tools,'external','Apri in una scheda',()=>act('newTab',{url:w.url}));
   if(homeEditing){
     iconButton(tools,'back','Sposta prima',()=>act('homeWidgetMove',{id:w.id,dir:-1}));
     iconButton(tools,'forward','Sposta dopo',()=>act('homeWidgetMove',{id:w.id,dir:1}));
     iconButton(tools,'close','Togli il widget',()=>act('homeWidgetRemove',{id:w.id}));
   }
   head.append(tools);
   const card=el('article',{className:'card glass widget widget--'+w.type+(w.type==='sites'?' widget-wide':'')},head,widgetBody(w));
   if(w.type==='webframe'){card.style.gridColumn='span '+(w.cols||3);if(w.url)card.append(webResizer(card,w));}
   return card;
 }
 function renderHomeWidgets(){
   const box=$('homeWidgets');if(!box)return;
   const m=state.homeMotion||{};
   document.body.dataset.homeEnter=m.enter===false?'false':'true';
   document.body.dataset.homeBg=m.background===false?'false':'true';
   document.body.dataset.homeHover=m.hover===false?'false':'true';
   if(!state.homeActive)hidePreview();
   $('homeCustomize').classList.toggle('chosen',homeEditing);
   $('homeCustomize').lastChild.textContent=homeEditing?'Fatto':'Personalizza la Home';
   // Mentre scrivi (note, città, indirizzo) non si ricostruisce nulla.
   if(box.contains(document.activeElement)&&document.activeElement.matches('input,textarea,select'))return;
   const widgets=state.homeWidgets||[];
   const extra=w=>w.type==='sites'?state.homeSites:w.type==='recent'?[state.homeRecent,state.homeClosed]:null;
   const wanted=[];
   for(const w of widgets){
     const key=JSON.stringify([w,extra(w),homeEditing]);
     let entry=widgetNodes.get(w.id);
     if(!entry||entry.key!==key){entry={key,node:widgetNode(w)};widgetNodes.set(w.id,entry);}
     wanted.push(entry.node);
   }
   for(const [id] of widgetNodes)if(!widgets.some(w=>w.id===id))widgetNodes.delete(id);
   const store=$('homeBuiltinStore');
   if(homeEditing){
     let adder=box.querySelector('.widget-adder');
     const missing=(state.builtinWidgets||[]).filter(t=>!widgets.some(w=>w.type===t));
     const adderKey=JSON.stringify(missing);
     if(!adder||adder.dataset.key!==adderKey){
       adder=el('div',{className:'card glass widget widget-adder widget-full'},el('h3',{textContent:'Aggiungi un widget'}));
       adder.dataset.key=adderKey;
       const row=el('div',{className:'widget-adder-list'});
       for(const [type,label] of Object.entries(state.widgetTypes||{})){
         if((state.builtinWidgets||[]).includes(type)&&!missing.includes(type))continue; // già nella Home
         addButton(row,'+ '+label,()=>act('homeWidgetAdd',{type}));
       }
       adder.append(row,el('p',{className:'panel-hint',textContent:'Frecce: sposta · ×: togli. Il widget Pagina web si allarga e si allunga trascinando l’angolo in basso a destra. Animazioni: Impostazioni → Finestra e Home.'}));
     }
     wanted.push(adder);
   }
   // Riordina senza staccare i nodi che restano (un webview staccato si ricaricherebbe).
   // I riquadri di sempre tolti dalla Home tornano nel deposito nascosto (non si distruggono).
   [...box.children].forEach(n=>{if(!wanted.includes(n)){if(n.matches('#linksCard,.card:has(#homeProjects),.card:has(#homeQuick),.jarvis-card,.workspace-panel'))store.append(n);else n.remove();}});
   wanted.forEach((n,i)=>{if(box.children[i]!==n)box.insertBefore(n,box.children[i]||null);});
   box.hidden=!wanted.length;
 }
 $('homeCustomize').onclick=()=>{
   homeEditing=!homeEditing;widgetNodes.clear();
   // I riquadri di sempre si mettono da parte (non si cancellano), gli altri si rifanno.
   for(const n of [...$('homeWidgets').children]){if(n.matches('#linksCard,.card:has(#homeProjects),.card:has(#homeQuick),.jarvis-card,.workspace-panel'))$('homeBuiltinStore').append(n);else n.remove();}
   renderHomeWidgets();
 };
 // L'orologio si aggiorna da solo, solo quando la Home si vede.
 setInterval(()=>{
   if(!state.homeActive)return;
   for(const node of document.querySelectorAll('[data-clock]')){
     const w=(state.homeWidgets||[]).find(x=>x.id===node.dataset.clock);if(!w)continue;
     const t=clockText(w);node.firstChild.textContent=t.time;node.children[1].textContent=t.date;
   }
 },1000);
 $('jarvisCardButton').onclick=()=>act('openSidePanel',{panel:'jarvis'});

 // ── Pannello del sito (Beta 0.10): permessi e blocco pubblicità ──────────
