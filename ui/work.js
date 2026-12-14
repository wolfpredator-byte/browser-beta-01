// Cornice di VARCO — Giochi, progetto, ambiente di lavoro e JARVIS nel pannello laterale.
// Beta 0.47.3: parte di quello che era renderer.js. Script normale (non modulo): condivide le variabili
// globali con le altre parti, caricate da index.html in ordine. Vedi renderer.js.
 let gamesView={mode:'list'},renderedGames=null;
 const el=(tag,props={},...children)=>{const node=Object.assign(document.createElement(tag),props);node.append(...children);return node;};
 function checkRow(text,checked,onchange){
   const box=el('input',{type:'checkbox',checked});box.onchange=()=>onchange(box.checked);
   return el('label',{className:'check-row'},box,el('span',{textContent:text}));
 }
 // ── Giochi e programmi installati (Beta 0.23) ───────────────────────────
 // Elenco trovato sul PC (Steam, Epic, menu Start, cartelle tue) con ricerca: niente più percorsi a memoria.
 // Lo stato sta fuori dal riquadro, così sopravvive quando il pannello si ricostruisce.
 const pickerUi={games:{query:'',items:null,folders:[],pending:null,error:''},apps:{query:'',items:null,folders:[],pending:null,error:'',open:false}};
 function appPicker(kind,onPick){
   const ui=pickerUi[kind];
   const list=el('div',{className:'app-picker-list'});
   const folders=el('div',{className:'app-picker-folders'});
   const search=el('input',{type:'text',value:ui.query,placeholder:kind==='games'?'Cerca un gioco…':'Cerca un programma…',autocomplete:'off',spellcheck:false});
   const load=refresh=>{
     ui.pending=act('scanApps',{kind,refresh}).then(r=>{ui.items=r?.result?.items||[];ui.folders=r?.result?.folders||[];ui.pending=null;});
     draw();ui.pending.then(draw);
   };
   const button=(label,fn,title='')=>{const b=el('button',{type:'button',textContent:label,title});b.onclick=fn;return b;};
   function draw(){
     const q=ui.query.trim().toLowerCase();
     const items=(ui.items||[]).filter(i=>!q||i.name.toLowerCase().includes(q)||i.path.toLowerCase().includes(q));
     list.replaceChildren(...(ui.pending?[el('p',{className:'panel-hint',textContent:'Cerco sul PC…'})]:
       items.length?items.slice(0,200).map(item=>{
         const b=el('button',{type:'button',className:'app-picker-item',title:item.path},
           el('span',{className:'app-name',textContent:item.name}),el('span',{className:'app-source',textContent:item.source}));
         b.onclick=()=>onPick(item);return b;
       }):[el('p',{className:'panel-hint',textContent:q?'Nessun risultato.':'Non ho trovato niente: aggiungi una cartella qui sotto.'})]));
     folders.replaceChildren(
       el('span',{className:'panel-hint',textContent:kind==='games'?'Steam ed Epic Games li trovo da solo. Altre cartelle:':'Il menu Start lo leggo da solo. Altre cartelle:'}),
       ...ui.folders.map(dir=>el('span',{className:'folder-chip',title:dir},el('span',{textContent:dir}),
         button('×',async()=>{await act('removeScanFolder',{path:dir});load(true);},'Togli la cartella'))),
       button('＋ Cartella…',async()=>{
         const r=await act('addScanFolder');
         ui.error=r?.result?.ok===false?r.result.error:'';
         if(r?.result?.ok&&!r.result.cancelled)load(true);else draw();
       }),
       button('Aggiorna',()=>load(true),'Cerca di nuovo'),
       ...(ui.error?[el('p',{className:'panel-error',textContent:ui.error})]:[]));
   }
   search.oninput=()=>{ui.query=search.value;draw();};
   if(ui.items===null&&!ui.pending)load(false);
   else{draw();ui.pending?.then(draw);}
   return el('div',{className:'app-picker'},search,list,folders);
 }
 function renderGames(){
   $('sidePanelTitle').textContent=gamesView.mode==='edit'?(gamesView.id?'Modifica gioco':'Nuovo gioco'):'Giochi';
   if(gamesView.mode==='edit'){
     // Il modulo non si ricostruisce a ogni aggiornamento: perderesti ciò che scrivi.
     const key='edit:'+gamesView.id;
     if(renderedGames!==key){renderedGames=key;renderGameForm(gamesView.id);}
     return;
   }
   renderedGames='list';
   const list=$('sidePanelItems');list.replaceChildren();
   if(!state.platformSupported)list.append(el('p',{className:'panel-error',textContent:'Il rilevamento dei giochi funziona solo su Windows.'}));
   list.append(checkRow('Rilevamento giochi attivo',state.gameWatcher,enabled=>act('setGameWatcher',{enabled})));
   for(const game of state.games||[]){
     const title=el('div',{className:'game-title',textContent:game.name});
     if(game.running)title.append(el('span',{className:'game-badge',textContent:'in gioco'}));
     const meta=el('div',{className:'game-meta',
       textContent:`${game.exe} · ${game.workspace} · ${game.sites.length} ${game.sites.length===1?'sito':'siti'}`});
     const actions=el('div',{className:'game-actions'},
       checkRow('Attivo',game.enabled,enabled=>act('setGameEnabled',{id:game.id,enabled})));
     addButton(actions,'Pagina',()=>act('gamePageOpen',{id:game.id})).title='Pagina del gioco: obiettivi, timer, catture, storico delle partite e board'; // Beta 0.43.3
     addButton(actions,'Modifica',()=>{gamesView={mode:'edit',id:game.id};renderGames();});
     addButton(actions,'Prova',()=>act('testGame',{id:game.id})).title='Apre il companion come se il gioco fosse partito';
     list.append(el('div',{className:'game-row'+(game.enabled?'':' disabled')},title,meta,actions));
   }
   if(!(state.games||[]).length)list.append(el('p',{className:'panel-hint',
     textContent:'Aggiungi un gioco: quando lo avvii, il browser apre da solo i siti che scegli (mappa, inventario, build).'}));
   addButton(list,'＋ Aggiungi gioco',()=>{gamesView={mode:'edit',id:null};renderGames();},'game-add');
   list.append(el('p',{className:'panel-hint',textContent:'Controllo ogni 5 secondi, solo per i giochi attivi. Nessun gioco attivo = nessun controllo.'}));
 }
 function renderGameForm(id){
   const game=(state.games||[]).find(g=>g.id===id)||{name:'',exe:'',sites:[],display:null,alwaysOnTop:false,closeOnExit:false,
     workspace:state.workspaces.some(w=>w.name==='Gaming')?'Gaming':state.activeWorkspace};
   const list=$('sidePanelItems');list.replaceChildren();
   const back=()=>{gamesView={mode:'list'};renderGames();};
   const field=(label,input)=>el('label',{className:'field'},el('span',{textContent:label}),input);
   const name=el('input',{value:game.name,maxLength:60,placeholder:'Es. Destiny 2',autocomplete:'off'});
   const exe=el('input',{value:game.exe,maxLength:84,placeholder:'Es. destiny2.exe',autocomplete:'off'});
   const processes=el('select',{hidden:true});
   processes.onchange=()=>{if(processes.value)exe.value=processes.value;};
   const exeTools=el('div',{className:'inline-buttons'});
   addButton(exeTools,'Sfoglia…',async()=>{const r=await act('chooseGameExe');if(r?.result?.ok)exe.value=r.result.exe;});
   addButton(exeTools,'Programmi aperti',async()=>{
     // Comodo con il gioco avviato: lo scegli dall'elenco invece di cercare il file.
     const r=await act('listUserProcesses');
     processes.replaceChildren(el('option',{value:'',textContent:'Scegli un programma aperto…'}),
       ...(r?.result?.names||[]).map(n=>el('option',{value:n,textContent:n})));
     processes.hidden=false;processes.focus();
   });
   // Beta 0.23: scegli dai giochi installati; il nome si compila da solo se è vuoto.
   let picker=null;
   addButton(exeTools,'Giochi installati…',()=>{
     if(picker){picker.remove();picker=null;return;}
     picker=appPicker('games',item=>{
       exe.value=item.path.split(/[\\/]/).pop();
       if(!name.value.trim())name.value=item.name;
       picker.remove();picker=null;
     });
     exeTools.after(picker);
   });
   const workspace=el('select');
   for(const w of state.workspaces)workspace.append(el('option',{value:w.name,textContent:w.name,selected:w.name===game.workspace}));
   const sites=el('textarea',{value:game.sites.join('\n'),rows:5,
     placeholder:'Un indirizzo per riga, es.\napp.destinyitemmanager.com\nlight.gg'});
   const display=el('select');
   display.append(el('option',{value:'',textContent:'Dove l’hai lasciato l’ultima volta'}));
   for(const d of state.displays||[])display.append(el('option',{value:String(d.id),textContent:d.label,selected:d.id===game.display}));
   // Beta 0.43: lato e dimensione del companion sul monitor scelto (il monitor si ricorda per impronta fisica).
   const place=game.place||{};
   const side=el('select');for(const [v,l] of [['full','Tutto lo schermo'],['left','Metà sinistra'],['right','Metà destra'],['top','Metà in alto'],['bottom','Metà in basso'],['center','Al centro']])side.append(el('option',{value:v,textContent:l,selected:(place.side==='custom'?'full':place.side||'full')===v}));
   const size=el('select');for(const [v,l] of [[100,'100%'],[75,'75%'],[67,'2/3'],[60,'60%'],[50,'Metà'],[40,'40%'],[33,'1/3'],[25,'25%']])size.append(el('option',{value:String(v),textContent:l,selected:(place.size||100)===v}));
   if(place.side==='custom')side.prepend(el('option',{value:'custom',textContent:'Dove l’hai fissato tu («Apri sempre qui»)',selected:true}));
   let alwaysOnTop=game.alwaysOnTop,closeOnExit=game.closeOnExit;
   // Beta 0.43.4: companion compatto (widget e pagine del preset) o finestra completa del workspace.
   const kind=el('select',{},el('option',{value:'compatto',textContent:'Compatto: widget e pagine del preset'}),el('option',{value:'finestra',textContent:'Finestra di VARCO (workspace del gioco)'}));kind.value=game.companionKind==='finestra'?'finestra':'compatto';
   const error=el('p',{className:'panel-error',role:'alert'});
   const submit=el('button',{type:'submit',textContent:'Salva'});
   const buttons=el('div',{className:'inline-buttons'},submit);
   addButton(buttons,'Annulla',back);
   if(id){
     // Due click per eliminare: confirm() non è adatto a una cornice senza menu.
     const remove=addButton(buttons,'Elimina',async()=>{
       if(remove.dataset.armed){await act('deleteGame',{id});back();return;}
       remove.dataset.armed='1';remove.textContent='Conferma eliminazione';remove.classList.add('danger');
     });
   }
   const form=el('form',{className:'panel-form'},
     field('Nome',name),field('Eseguibile',exe),exeTools,processes,field('Workspace da aprire',workspace),
     field('Siti da aprire',sites),field('Companion',kind),field('Monitor',display),field('Lato dello schermo',side),field('Dimensione',size),
     checkRow('Sempre in primo piano mentre giochi',alwaysOnTop,v=>{alwaysOnTop=v;}),
     checkRow('Chiudi la finestra quando esci dal gioco',closeOnExit,v=>{closeOnExit=v;}),
     error,buttons);
   form.onkeydown=event=>{if(event.key==='Escape')back();};
   form.oninput=()=>{error.textContent='';};
   form.onsubmit=async event=>{
     event.preventDefault();error.textContent='';submit.disabled=true;
     const args={name:name.value,exe:exe.value,workspace:workspace.value,sites:sites.value,alwaysOnTop,closeOnExit,companionKind:kind.value};
     if(id)args.id=id;
     if(display.value)args.display=Number(display.value);
     if(side.value!=='custom'){args.side=side.value;args.size=Number(size.value);}else{args.side='full';args.size=100;}
     const response=await act('saveGame',args);
     submit.disabled=false;
     if(response?.ok&&response.result?.ok)back();
     else{error.textContent=response?.result?.error||response?.error||'Salvataggio non riuscito';}
   };
   list.append(form);
   name.focus();
 }

 // ── Pannello Progetto (Beta 0.7) ────────────────────────────────────────
 // Si ricostruisce solo quando i dati cambiano davvero (nuove righe di log,
 // stato di un comando) e mai mentre stai scrivendo in un suo campo.
 let renderedProject=null;
 const projectUi={openLogs:new Set(),editingSecret:null};
 const STATUS_LABELS={idle:'Fermo',running:'In esecuzione',stopped:'Fermato',exited:'Terminato',error:'Errore'};
 function timeAgo(ms){
   if(!ms)return 'mai';
   const minutes=Math.round((Date.now()-ms)/60000);
   return minutes<1?'adesso':minutes<60?minutes+' min fa':Math.round(minutes/60)+' h fa';
 }
 function section(title,...children){return el('section',{className:'project-section'},el('h4',{textContent:title}),...children);}
 function projectButtons(...specs){
   const row=el('div',{className:'inline-buttons'});
   for(const [label,fn,cls] of specs)addButton(row,label,fn,cls||'');
   return row;
 }
 async function runAndReport(command,args,errorBox){
   const response=await act(command,args);
   const error=response?.ok?response.result?.ok===false&&response.result.error:response?.error;
   if(error&&errorBox)errorBox.textContent=error;
   return !error;
 }
 /** Beta 0.43.1: sezione «Tipo di progetto». */
 function projectKindSection(k,error){
   const box=el('div',{className:'project-kind'});
   const choose=el('select',{className:'kind-select','aria-label':'Tipo di progetto'});
   if(!k.type)choose.append(el('option',{value:'',textContent:'Scegli il tipo…',selected:true}));
   for(const t of k.types)choose.append(el('option',{value:t.id,textContent:t.label+(!k.chosen&&k.detected?.type===t.id?' (proposto)':''),selected:t.id===k.type}));
   choose.onchange=()=>runAndReport('projectSetType',{type:choose.value},error);
   box.append(el('div',{className:'kind-head'},el('span',{className:'kind-label',textContent:'Tipo'}),choose,
     ...(k.scanning?[el('span',{className:'kind-scan',textContent:'leggo la cartella…'})]:[])));
   box.append(el('p',{className:'panel-hint',textContent:k.broad?'La cartella è un disco intero o la cartella utente: scegli una cartella di progetto per i file importanti.':
     (!k.chosen&&k.detected?.reason?k.detected.reason+' ':'')+k.hint}));
   if(k.actions.length)box.append(projectButtons(...k.actions.map(a=>[a.label,()=>runAndReport('projectTypeAction',{id:a.id},error)])));
   if(k.panels.length){
     const chips=el('div',{className:'kind-panels'});
     for(const pn of k.panels){
       const b=el('button',{type:'button',className:'kind-chip'+(pn.added?' added':''),textContent:(pn.added?'✓ ':'＋ ')+pn.title,title:pn.added?'Già tra i tuoi pannelli web':'Aggiungi come pannello web: '+pn.url,disabled:pn.added});
       b.onclick=()=>runAndReport('webPanelAdd',{url:pn.url,title:pn.title},error);
       chips.append(b);
     }
     box.append(el('div',{className:'kind-sub',textContent:'Pannelli consigliati'}),chips);
   }
   const fileList=files=>el('ul',{className:'kind-files'},...files.map(f=>{
     const name=f.rel.split('/').pop(),dir=f.rel.split('/').slice(0,-1).join('/');
     const li=el('li',{title:f.rel},el('span',{className:'kf-name',textContent:name}),el('span',{className:'kf-meta',textContent:(dir?dir+' · ':'')+f.ago}));
     li.onclick=()=>runAndReport('projectOpenRel',{rel:f.rel},error);return li;}));
   for(const g of k.important){box.append(el('div',{className:'kind-sub',textContent:`${g.label} · ${g.count}`}),fileList(g.files));}
   if(k.recent.length)box.append(el('div',{className:'kind-sub',textContent:'Modificati di recente'}),fileList(k.recent.slice(0,6)));
   return section('Tipo di progetto',box);
 }
 function renderProject(){
   const p=state.project;
   $('sidePanelTitle').textContent=p?.config?.nome||'Progetto';
   const list=$('sidePanelItems');
   if(list.contains(document.activeElement)&&document.activeElement.matches('input,textarea'))return;
   const key=JSON.stringify([p,state.workenv,[...projectUi.openLogs],projectUi.editingSecret]);
   if(key===renderedProject)return;
   renderedProject=key;
   // Conserviamo lo scorrimento del pannello e dei log tra una ricostruzione e l'altra.
   const panel=$('sidePanel'),scroll=panel.scrollTop;
   const logScroll={};
   for(const pre of list.querySelectorAll('pre.log'))logScroll[pre.dataset.index]={top:pre.scrollTop,atEnd:pre.scrollTop+pre.clientHeight>=pre.scrollHeight-4};
   list.replaceChildren();
   const error=el('p',{className:'panel-error',role:'alert'});
   list.append(workEnvSection());
   // Beta 0.43.1: tipo di progetto (anche senza progetto.browser.json): azioni rapide, pannelli, file importanti.
   // Beta 0.43.2: la pagina del progetto (tela con stato, attività, note, screenshot e collegamenti).
   if(state.workspaces.find(x=>x.name===state.activeWorkspace)?.projectPath)list.append(el('div',{className:'project-page-open'},el('button',{className:'primary',textContent:'Apri la pagina del progetto',onclick:()=>act('projectPageOpen')}),
     el('span',{className:'muted',textContent:'Tela con riquadri e collegamenti, salvata in .varco'})));
   if(p?.kind)list.append(projectKindSection(p.kind,error));
   if(!p||p.status==='none'){
     list.append(el('p',{className:'panel-hint',textContent:'Collega la cartella del progetto: il browser leggerà progetto.browser.json da lì.'}),
       projectButtons(['Collega cartella',()=>act('projectFolder')]));
     return;
   }
   list.append(el('p',{className:'project-folder',textContent:p.folder,title:p.folder}));
   if(p.status==='missing'&&p.kind?.type&&p.kind.type!=='web'){
     // Per un progetto non web i comandi (dev server, script) sono facoltativi.
     list.append(el('p',{className:'panel-hint',textContent:'Comandi del progetto (facoltativi): crea progetto.browser.json se vuoi avviare script o un server da qui.'}),
       projectButtons(['Crea il file dei comandi',()=>runAndReport('projectCreateFile',{},error)]),error);
     return;
   }
   if(p.status==='missing'){
     list.append(el('p',{className:'panel-hint',textContent:'Nella cartella non c’è progetto.browser.json. Questa è la proposta, ricavata da package.json:'}),
       el('pre',{className:'json-preview',textContent:JSON.stringify(p.proposal,null,2)}),
       projectButtons(['Crea il file',()=>runAndReport('projectCreateFile',{},error)]),error,
       el('p',{className:'panel-hint',textContent:'Puoi modificarlo quando vuoi: il browser lo rilegge da solo.'}));
     return;
   }
   if(p.status==='invalid'){
     list.append(el('p',{className:'panel-error',textContent:'Il file ha degli errori:'}),
       el('ul',{className:'project-errors'},...p.errors.map(e=>el('li',{textContent:e}))),
       projectButtons(['Apri il file',()=>act('projectOpenFile')],['Rileggi',()=>act('projectReload')]));
     return;
   }
   const c=p.config;
   if(!p.trusted){
     // Un file scaricato con un progetto altrui potrebbe contenere comandi dannosi:
     // mostriamo esattamente cosa farà prima di permetterlo.
     const items=[...c.avvio.map(x=>el('li',{},'Comando: ',el('code',{textContent:x.comando}))),
       ...(c.editor?[el('li',{},'Editor: ',el('code',{textContent:c.editor}))]:[]),
       ...c.monitor.map(m=>el('li',{},`Monitor «${m.nome}» → ${new URL(m.url).host}`+
         (Object.keys(m.header).length?` (header: ${Object.keys(m.header).join(', ')})`:'')))];
     list.append(el('div',{className:'trust-box'},
       el('strong',{textContent:'Ti fidi di questo progetto?'}),
       el('p',{textContent:'Questo file può avviare comandi sul tuo PC e inviare i segreti a questi indirizzi:'}),
       el('ul',{},...items),
       projectButtons(['Mi fido',()=>act('projectTrust'),'primary'],['Apri il file',()=>act('projectOpenFile')]),
       el('p',{className:'panel-hint',textContent:'Se comandi o monitor cambiano, te lo chiederò di nuovo.'})));
     return;
   }
   // Beta 0.43: stato del server in testa (avvio → in attesa → pronto / errore) e i comandi principali.
   const live=p.commands.filter(x=>x.status==='running');
   const server=p.commands.find(x=>x.url&&x.status==='running')||p.commands.find(x=>x.status==='running'&&(x.phase==='waiting'||x.phase==='starting'))||null;
   const tone=server?(server.phase==='ready'?'ready':server.phase==='error'?'error':'busy'):p.commands.some(x=>x.phase==='error')?'error':'idle';
   const lastErr=(server||p.commands.find(x=>x.phase==='error'))?.error;
   list.append(el('div',{className:'project-state '+tone},
     el('span',{className:'dot'}),
     el('div',{className:'ps-text'},el('b',{textContent:server?server.phaseLabel:(lastErr?lastErr.text:live.length?'In esecuzione':'Server spento')}),
       ...(server?.url?[el('a',{href:'#',textContent:server.url.replace(/\/$/,''),onclick:e=>{e.preventDefault();act('projectOpenPreview');}})]:[]),
       ...(server?.network?[el('span',{className:'ps-net',textContent:'Dalla rete (telefono): '+server.network.replace(/\/$/,'')})]:[]),
       ...(server?.ports?.length?[el('span',{className:'ps-net',textContent:'Porte in ascolto: '+server.ports.join(', ')})]:[]),
       ...(server?.warning?[el('span',{className:'ps-warn',textContent:server.warning.text})]:[]))));
   const serverCmd=server||p.commands.find(x=>/\b(dev|serve|server|start|preview|watch)\b/i.test(x.name+' '+x.command))||p.commands[0];
   list.append(projectButtons(
     ...(p.commands.length||c.anteprima?[[server?.phase==='ready'?'Apri anteprima':server?'Apri quando è pronto':'Avvia e apri anteprima',()=>runAndReport('projectOpenPreview',{},error),'primary']]:[]),
     ...(server&&serverCmd?[['Riavvia',()=>runAndReport('projectRestart',{index:serverCmd.index},error)],['Ferma',()=>runAndReport('projectStop',{index:serverCmd.index},error)]]:[]),
     ...(live.length>1||(live.length&&!server)?[['Termina tutto',()=>runAndReport('projectStopAll',{},error)]]:[]),
     ...(c.editor?[['Apri in '+c.editor,()=>runAndReport('projectOpenEditor',{},error)]]:[]),
     ['Apri cartella',()=>act('projectOpenFolder')],
     ['Modifica file',()=>act('projectOpenFile')]),error);

   if(p.commands.length){
     const rows=p.commands.map(cmd=>{
       const running=cmd.status==='running';
       const status=(running||cmd.phase==='error'?cmd.phaseLabel:STATUS_LABELS[cmd.status])+(cmd.status==='exited'&&cmd.exitCode!==null&&cmd.phase!=='error'?` (${cmd.exitCode})`:'');
       const head=el('div',{className:'command-head'},el('span',{className:'command-name',textContent:cmd.name}),
         el('span',{className:'command-status '+(cmd.phase==='error'?'error':cmd.phase==='ready'?'running':running?'busy':cmd.status),textContent:status,title:status}));
       const buttons=projectButtons(
         running?['■ Ferma',()=>runAndReport('projectStop',{index:cmd.index},error)]:['▶ Avvia',()=>{projectUi.openLogs.add(cmd.index);runAndReport('projectRun',{index:cmd.index},error);}],
         ...(running?[['↻ Riavvia',()=>runAndReport('projectRestart',{index:cmd.index},error)]]:[]),
         [projectUi.openLogs.has(cmd.index)?'Nascondi log':'Log',()=>{
           projectUi.openLogs.has(cmd.index)?projectUi.openLogs.delete(cmd.index):projectUi.openLogs.add(cmd.index);renderProject();}],
         ...(cmd.lines.length?[['Svuota',()=>act('projectClearLog',{index:cmd.index})]]:[]));
       const row=el('div',{className:'command-row'},head,el('code',{className:'command-text',textContent:cmd.command}),
         ...(cmd.error&&cmd.phase==='error'?[el('p',{className:'panel-error',textContent:cmd.error.text})]:[]),buttons);
       if(projectUi.openLogs.has(cmd.index)){
         const pre=el('pre',{className:'log',textContent:cmd.lines.join('\n')||'Nessun output.'});
         pre.dataset.index=cmd.index;row.append(pre);
       }
       return row;
     });
     list.append(section('Comandi',...rows));
   }

   if(p.secrets.length){
     const rows=p.secrets.map(s=>{
       const row=el('div',{className:'secret-row'},el('code',{textContent:s.name}),
         el('span',{className:s.set?'secret-ok':'secret-missing',textContent:s.set?'impostato':'mancante'}));
       if(projectUi.editingSecret===s.name){
         const input=el('input',{type:'password',placeholder:'Valore di '+s.name,autocomplete:'off'});
         const form=el('form',{className:'secret-form'},input,el('button',{type:'submit',textContent:'Salva'}));
         form.onsubmit=async e=>{
           e.preventDefault();
           if(await runAndReport('projectSetSecret',{name:s.name,value:input.value},error)){projectUi.editingSecret=null;input.blur();renderedProject=null;renderProject();}
         };
         input.onkeydown=e=>{if(e.key==='Escape'){projectUi.editingSecret=null;input.blur();renderedProject=null;renderProject();}};
         row.append(form);
         setTimeout(()=>input.focus());
       }else row.append(projectButtons([s.set?'Cambia':'Imposta',()=>{projectUi.editingSecret=s.name;renderProject();}],
         ...(s.set?[['Rimuovi',()=>act('projectRemoveSecret',{name:s.name})]]:[])));
       return row;
     });
     list.append(section('Segreti',...rows,el('p',{className:'panel-hint',
       textContent:'Cifrati con il tuo account Windows. Arrivano ai comandi come variabili d’ambiente e ai monitor come {{NOME}}.'})));
   }

   if(p.monitors.length){
     const rows=p.monitors.map(m=>{
       const changed=m.changedAt&&Date.now()-m.changedAt<24*3600000;
       const title=el('div',{className:'command-head'},el('span',{className:'command-name',textContent:m.name}),
         changed?el('span',{className:'game-badge',textContent:'cambiato'}):'');
       const value=m.error?el('div',{className:'panel-error',textContent:m.error}):
         el('div',{className:'monitor-value',textContent:m.value??'—'});
       const meta=el('div',{className:'game-meta',textContent:
         `${m.host}${m.field?' · '+m.field:''} · ogni ${m.minutes} min · ${m.checking?'controllo…':'controllato '+timeAgo(m.checkedAt)}`+
         (changed&&m.previous?` · prima: ${m.previous}`:'')});
       return el('div',{className:'command-row'},title,value,meta,projectButtons(['Controlla ora',()=>runAndReport('projectCheckMonitor',{name:m.name},error)]));
     });
     list.append(section('Monitor',...rows));
   }

   const searches=Object.entries(c.ricerche);
   if(searches.length)list.append(section('Ricerche rapide',
     ...searches.map(([k,t])=>el('div',{className:'game-meta'},el('code',{textContent:k}),' → '+new URL(t.replace('%s','x')).host)),
     el('p',{className:'panel-hint',textContent:`Scrivi «${searches[0][0]} testo» nella barra degli indirizzi.`})));
   if(c.link.length)list.append(section('Link',...c.link.map(l=>addButton(el('div'),l.nome,()=>act('resource',{url:l.url}),'item'))));

   panel.scrollTop=scroll;
   for(const pre of list.querySelectorAll('pre.log')){
     const saved=logScroll[pre.dataset.index];
     pre.scrollTop=!saved||saved.atEnd?pre.scrollHeight:saved.top;
   }
 }

 // ── Ambiente di lavoro (Beta 0.19) ───────────────────────────────────────
 // Programmi da avviare per lavorare al progetto: il companion dei giochi al contrario.
 let workSuggestions=null;
 function workEnvSection(){
   const env=state.workenv||{programs:[],autoStart:false};
   const box=section('Ambiente di lavoro');
   if(!env.programs.length)box.append(el('p',{className:'panel-hint',textContent:'Scegli i programmi che usi per questo progetto (VS Code, Visual Studio, Unity…): partono con un clic, o da soli quando apri il workspace.'}));
   env.programs.forEach(p=>{
     const row=el('div',{className:'work-row'+(p.missing?' missing':'')},
       el('div',{className:'command-name',textContent:p.name}),
       el('div',{className:'game-meta',textContent:p.missing?'File non trovato: '+p.path:p.path,title:p.path}));
     if(env.hasFolder)row.append(checkRow('Apri la cartella del progetto',p.openFolder,enabled=>act('workSetOpenFolder',{index:p.index,enabled})));
     row.append(projectButtons(['Togli',()=>act('workRemoveProgram',{index:p.index})]));
     box.append(row);
   });
   const error=el('p',{className:'panel-error',role:'alert'});
   box.append(projectButtons(
     ...(env.programs.length?[['▶ Inizia a lavorare',()=>runAndReport('workStart',{},error),'primary']]:[]),
     ['＋ Programma…',()=>runAndReport('workChooseProgram',{},error)],
     // Beta 0.23: dai programmi installati, con ricerca.
     [pickerUi.apps.open?'Chiudi l’elenco':'＋ Dai programmi installati…',()=>{pickerUi.apps.open=!pickerUi.apps.open;renderedProject=null;renderProject();}]),error);
   if(pickerUi.apps.open)box.append(appPicker('apps',async item=>{
     pickerUi.apps.open=false;
     const file=item.path.split(/[\\/]/).pop();
     await runAndReport('workAddSuggested',{path:item.path,name:item.name,openFolder:/code|cursor|devenv|rider|idea/i.test(file)},error);
     renderedProject=null;renderProject();
   }));
   // Programmi noti trovati su questo PC, non ancora aggiunti.
   const known=(workSuggestions||[]).filter(s=>!env.programs.some(p=>p.path.toLowerCase()===s.path.toLowerCase()));
   if(known.length)box.append(el('div',{className:'inline-buttons suggest-row'},el('span',{className:'panel-hint',textContent:'Trovati sul PC:'}),
     ...known.map(s=>{const b=el('button',{textContent:'＋ '+s.name,title:s.path});b.onclick=()=>act('workAddSuggested',{path:s.path,name:s.name,openFolder:s.openFolder});return b;})));
   if(workSuggestions===null){workSuggestions=[];act('workSuggestions').then(r=>{workSuggestions=r?.result||[];renderedProject=null;renderProject();});}
   if(env.programs.length)box.append(checkRow('Avvia da solo quando apro il workspace',env.autoStart,enabled=>act('workSetAutoStart',{enabled})));
   return box;
 }

 // ── Pannello JARVIS (Beta 0.9) ──────────────────────────────────────────
 let renderedJarvis=null;
 function renderJarvis(){
   const j=state.jarvis;
   $('sidePanelTitle').textContent='JARVIS';
   const key=JSON.stringify(j)+Math.floor(Date.now()/30000); // aggiorna anche "x min fa"
   if(key===renderedJarvis)return;
   renderedJarvis=key;
   const list=$('sidePanelItems');list.replaceChildren();
   if(!j)return;
   const error=el('p',{className:'panel-error',role:'alert'});
   list.append(checkRow('Server MCP attivo',j.enabled,enabled=>act('setJarvisEnabled',{enabled})));
   const status=j.error?el('p',{className:'panel-error',textContent:'Non avviato: '+j.error}):
     j.url?el('p',{className:'game-meta'},'In ascolto su ',el('code',{textContent:j.url})):
     el('p',{className:'panel-hint',textContent:'Spento: nessun programma può comandare il browser.'});
   list.append(status);
   if(j.enabled&&j.url){
     list.append(el('p',{className:'game-meta',textContent:j.lastSeen?
       `Ultimo client: ${j.clientName||'sconosciuto'} · ${timeAgo(j.lastSeen)}`:'Nessun client collegato finora.'}));
     list.append(checkRow('Può leggere il testo delle pagine',j.readPages,enabled=>act('setJarvisReadPages',{enabled})));
     const regen=addButton(el('span'),'Rigenera token',async()=>{
       if(!regen.dataset.armed){regen.dataset.armed='1';regen.textContent='Conferma: i client andranno riconfigurati';regen.classList.add('danger');return;}
       await act('regenerateJarvisToken');renderedJarvis=null;renderJarvis();
     });
     list.append(projectButtons(['Copia configurazione',async()=>{
       if(await runAndReport('copyJarvisConfig',{},error)){error.textContent='';copied.textContent='Copiata negli appunti.';}
     }],['Mostra file',()=>act('showJarvisConfigFile')]),el('div',{className:'inline-buttons'},regen));
     const copied=el('p',{className:'panel-hint'});
     list.append(copied,error,el('p',{className:'panel-hint',
       textContent:'JARVIS legge url e token da jarvis-mcp.json (vedi examples/jarvis_browser.py). Avviare comandi del progetto chiede sempre la tua conferma.'}));
     list.append(section('Strumenti',el('div',{className:'tool-chips'},...j.tools.map(name=>el('code',{textContent:name})))));
     list.append(section('Attività',...(j.activity.length?j.activity.map(a=>el('div',{className:'activity-row'+(a.ok?'':' failed')},
       el('span',{textContent:new Date(a.time).toLocaleTimeString('it-IT')}),el('code',{textContent:a.tool}),
       el('span',{textContent:a.ok?'ok':a.error||'errore',title:a.error||''}))):[el('p',{className:'panel-hint',textContent:'Nessuna richiesta.'})])));
   }else list.append(el('p',{className:'panel-hint',textContent:
     'Attivalo per permettere a JARVIS (o a un altro client MCP, come Claude Code) di usare il browser. '+
     'Ascolta solo su questo PC (127.0.0.1) e richiede un token.'}));
 }
 // La sfera segue JARVIS quando è collegato; altrimenti resta la demo con i pulsanti.
 // Beta 0.13: al centro della Home c'è il logo VARCO; quando JARVIS è collegato
 // al suo posto compare la sfera, che segue i suoi stati (idle, pensa, parla).
 function renderOrb(){
   const connected=!!state.jarvisConnected;
   $('jarvisMini').dataset.mode=connected?state.orb.mode:'idle';
   $('jarvisMini').classList.toggle('connected',connected);
   $('heroLogo').hidden=connected;$('orbStage').hidden=!connected;
   const message=document.querySelector('.offline');
   message.hidden=!connected;
   if(connected){setOrb(state.orb.mode);message.textContent=state.orb.message||`JARVIS connesso · ${state.jarvisClient||'client MCP'}`;}
   // Riquadro JARVIS
   $('jarvisCardTitle').textContent=connected?'Pronto ad aiutarti.':state.jarvisEnabled?'In attesa di JARVIS…':'JARVIS è spento.';
   $('jarvisCardText').textContent=connected?`Collegato: ${state.jarvisClient||'client MCP'}`:
     state.jarvisEnabled?'Il server è acceso: avvia JARVIS sul PC.':'Accendilo per permettere a JARVIS di usare il browser.';
   document.querySelector('.jarvis-card').classList.toggle('connected',connected);
 }
 // Riquadri della Home: progetti (workspace con una cartella) e cartelle di Windows.
