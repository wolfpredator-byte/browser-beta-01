// Cornice di VARCO — Pannello del sito, blocco annunci e pagina Impostazioni.
// Beta 0.47.3: parte di quello che era renderer.js. Script normale (non modulo): condivide le variabili
// globali con le altre parti, caricate da index.html in ordine. Vedi renderer.js.
 let renderedSite=null;
 const PERMISSION_CHOICES=[['ask','Chiedi'],['allow','Consenti'],['deny','Blocca']];
 function renderSite(){
   const s=state.site;
   $('sidePanelTitle').textContent=s?.host||'Sito';
   const list=$('sidePanelItems');
   // Non ricostruire mentre scegli in un menu a tendina: perderebbe la scelta.
   if(list.contains(document.activeElement)&&document.activeElement.matches('select'))return;
   const key=JSON.stringify(s);
   if(key===renderedSite)return;
   renderedSite=key;
   list.replaceChildren();
   if(!s){list.append(el('p',{className:'panel-hint',textContent:'Apri un sito per vederne permessi e blocco pubblicità.'}));return;}
   list.append(el('p',{className:s.secure?'site-secure':'site-insecure',textContent:s.secure?
     '🔒 Connessione protetta':'⚠ Connessione non protetta (http): non inserire password o dati personali.'}));
   // Blocco pubblicità
   // Beta 0.45: contatori per tipo, modo del sito (normale, compatibile, spento) con durata, i più bloccati.
   list.append(section('Pubblicità e tracker',...adblockSiteRows(s)));
   // Permessi
   if(s.origin){
     const rows=s.permissions.map(p=>{
       const select=el('select',{className:'permission-select'});
       for(const [value,label] of PERMISSION_CHOICES)select.append(el('option',{value,textContent:label,selected:p.value===value}));
       select.onchange=()=>{select.blur();act('setSitePermission',{origin:s.origin,kind:p.kind,value:select.value});};
       return el('label',{className:'permission-row'},el('span',{textContent:p.label[0].toUpperCase()+p.label.slice(1)}),select);
     });
     list.append(section('Permessi di questo sito',...rows,
       projectButtons(['Dimentica questo sito',()=>act('forgetSite',{origin:s.origin})])));
   }
   const others=s.sites.filter(x=>x.origin!==s.origin);
   if(others.length)list.append(section('Altri siti con scelte salvate',...others.map(x=>el('div',{className:'command-row'},
     el('div',{className:'command-name',textContent:new URL(x.origin).host}),el('div',{className:'game-meta',textContent:x.summary}),
     projectButtons(['Dimentica',()=>act('forgetSite',{origin:x.origin})])))));
 }
 const AB_CAT={ads:'Pubblicità',trk:'Tracker',ck:'Cookie',soc:'Social'};
 const AB_HINT={normal:'Tutte le liste attive. Se la pagina non va, prova «Compatibile».',
   compat:'Blocca solo le richieste di pubblicità e tracker, senza toccare la pagina (niente script né riquadri nascosti). Risolve quasi sempre i video che non partono.',
   off:'Nessun blocco su questo sito.'};
 function adblockModeRows(a,host){
   const seg=el('div',{className:'ab-seg',role:'group'});
   for(const [m,label] of [['normal','Normale'],['compat','Compatibile'],['off','Spento']]){
     const b=el('button',{type:'button',className:a.mode===m?'on':'',textContent:label});
     b.onclick=()=>{if(a.mode!==m)act('adblockSiteMode',{host,mode:m,duration:m==='compat'?'session':m==='off'?'1h':'always'});};
     seg.append(b);
   }
   const rows=[seg,el('p',{className:'panel-hint',textContent:AB_HINT[a.mode]})];
   if(a.mode!=='normal'){
     const until=el('div',{className:'ab-until'},el('span',{textContent:'Per:'}));
     for(const [k,label] of [['1h','1 ora'],['session','Questa sessione'],['always','Sempre']]){
       const on=a.until==='session'?k==='session':a.until===null?k==='always':k==='1h';
       const b=el('button',{type:'button',className:'ab-chip'+(on?' on':''),textContent:label});
       b.onclick=()=>{if(!on)act('adblockSiteMode',{host,mode:a.mode,duration:k});};until.append(b);
     }
     rows.push(until);
   }
   return rows;
 }
 function adblockSiteRows(s){
   const a=s.adblock;
   const rows=[checkRow('Blocca su tutti i siti',a.enabled,enabled=>act('setAdblockEnabled',{enabled}))];
   if(a.enabled){
     const b=a.blocked;
     rows.push(el('div',{className:'ab-big'},...[['ads',b.ads,'pubblicità'],['trk',b.trk,'tracker'],['oth',b.ck+b.soc,'cookie e social']]
       .map(([c,n,label])=>el('div',{className:c},el('strong',{textContent:String(n)}),el('span',{textContent:label})))));
     rows.push(...adblockModeRows(a,s.host));
     rows.push(el('p',{className:'panel-hint',textContent:a.state==='loading'?'Preparo le liste di blocco…':a.state==='error'?'Liste non disponibili: '+a.error:
       `Liste del ${new Date(a.updatedAt).toLocaleDateString('it-IT')}`}));
     if(a.mode!=='off'&&a.domains.length){
       rows.push(el('h5',{className:'import-sub',textContent:'Bloccati in questa pagina'}));
       for(const d of a.domains.slice(0,12))rows.push(el('div',{className:'ab-dom'},el('span',{className:'d',textContent:d.host}),
         el('span',{className:'ab-tag '+d.cat,textContent:AB_CAT[d.cat]||d.cat}),el('span',{className:'n',textContent:String(d.n)})));
     }
   }
   rows.push(projectButtons(['Liste, eccezioni e registro',()=>act('adblockOpenSettings')]));
   return rows;
 }
 // Scudo accanto alla barra: numero di elementi bloccati e avviso per le pagine http.
 function renderSiteButton(){
   const button=$('siteButton'),s=state.site;
   button.hidden=!s;
   if(!s)return;
   button.classList.toggle('insecure',!s.secure);
   button.classList.toggle('ab-compat',s.abMode==='compat');button.classList.toggle('ab-off',s.abMode==='off');
   button.title=(s.secure?'':'Connessione non protetta · ')+(s.abMode==='off'?'blocco spento qui':s.abMode==='compat'?`modalità compatibile · ${s.blocked} bloccati`:`${s.blocked} elementi bloccati`)+' · blocco e permessi del sito';
   $('siteBlocked').textContent=s.blocked>0?(s.blocked>99?'99+':String(s.blocked)):'';
 }

 // ── Pannello Impostazioni (Beta 0.11) ───────────────────────────────────
 let renderedSettings=null;
 const settingsUi={status:'',statusError:false,
   // Beta 0.36: import da altri browser (stato della procedura guidata).
   importer:{browsers:null,scanning:false,pick:'',parts:{bookmarks:true,search:false,startup:false},extensions:[],running:false,result:null}};
 const importerRerender=()=>{renderedSettings=null;renderSettings();};
 async function importerScan(){
   const im=settingsUi.importer;im.scanning=true;im.result=null;importerRerender();
   const r=await act('importScan');
   im.scanning=false;im.browsers=r?.result?.browsers||[];
   if(!r?.ok)im.result={ok:false,text:r?.error||'Ricerca dei browser non riuscita.'};
   const first=im.browsers[0];im.pick=first?first.key+'|'+first.profiles[0].dir:'';im.extensions=[];
   importerRerender();
 }
 function importerSection(){
   const im=settingsUi.importer;
   const hintEl=text=>el('p',{className:'panel-hint',textContent:text});
   if(!im.browsers)return section('Importa da un altro browser',
     hintEl('Preferiti, estensioni, motore di ricerca e pagine di avvio da Chrome, Edge, Opera, Brave o Vivaldi. Scegli tu cosa importare.'),
     projectButtons([im.scanning?'Cerco i browser…':'Cerca i browser installati',()=>{if(!im.scanning)importerScan();}]));
   if(!im.browsers.length)return section('Importa da un altro browser',hintEl('Nessun browser trovato su questo PC.'),
     ...(im.result?[el('p',{className:'panel-error',textContent:im.result.text})]:[]),projectButtons(['Cerca di nuovo',importerScan]));
   const options=im.browsers.flatMap(b=>b.profiles.map(p=>[b.key+'|'+p.dir,b.profiles.length>1?`${b.label} · ${p.name}`:b.label]));
   const [bkey,pdir]=im.pick.split('|');
   const prof=im.browsers.find(b=>b.key===bkey)?.profiles.find(p=>p.dir===pdir);
   const parts=[];
   if(prof){
     const part=(key,label)=>checkRow(label,!!im.parts[key],v=>{im.parts[key]=v;importerRerender();});
     parts.push(part('bookmarks',`Preferiti (${prof.bookmarks})`));
     parts.push(part('search',prof.search?`Motore di ricerca (${prof.search})`:'Motore di ricerca (non riconosciuto)'));
     parts.push(part('startup',`Pagine di avvio → link della Home (${prof.startup})`));
     const store=prof.extensions.filter(e=>e.store==='chrome');
     if(store.length){
       parts.push(el('h5',{className:'import-sub',textContent:'Estensioni dal Chrome Web Store'}));
       parts.push(hintEl('Attenzione: alcune estensioni potrebbero non funzionare in VARCO. Usano funzioni di Chrome che VARCO non ha ancora (es. cookie o notifiche delle estensioni): si installano, ma possono restare ferme. Se una non va, toglila da Impostazioni → Estensioni.'));
       for(const e of store)parts.push(e.installed?el('p',{className:'panel-hint',textContent:`✓ ${e.name} (già in VARCO)`}):
         checkRow(e.name+(e.enabled?'':' (spenta in quel browser)'),im.extensions.includes(e.id),v=>{im.extensions=v?[...im.extensions,e.id]:im.extensions.filter(x=>x!==e.id);importerRerender();}));
     }
     const other=prof.extensions.filter(e=>e.store!=='chrome');
     if(other.length)parts.push(hintEl(`Non disponibili (non sono del Chrome Web Store): ${other.map(e=>e.name).join(', ')}.`));
   }
   const nothing=!Object.values(im.parts).some(Boolean)&&!im.extensions.length;
   const go=projectButtons([im.running?'Importo…':'Importa',async()=>{
     if(im.running||nothing||!prof)return;
     im.running=true;im.result=null;importerRerender();
     const r=await act('importRun',{browser:bkey,profile:pdir,...im.parts,extensions:im.extensions});
     im.running=false;
     im.result=r?.result?.ok?{ok:true,text:'Fatto: '+r.result.summary.join(' · ')+'.'}:{ok:false,text:r?.result?.error||r?.error||'Importazione non riuscita.'};
     im.extensions=[];
     await importerScan();
     settingsUi.importer.result=im.result;importerRerender();
   }],['Chiudi',()=>{im.browsers=null;im.result=null;importerRerender();}]);
   return section('Importa da un altro browser',
     el('label',{className:'permission-row'},el('span',{textContent:'Da'}),selectBox(options,im.pick,v=>{im.pick=v;im.extensions=[];im.result=null;importerRerender();})),
     ...parts,go,
     ...(im.result?[el('p',{className:im.result.ok?'game-meta':'panel-error',textContent:im.result.text})]:[]),
     hintEl('Le password non si possono leggere da altri browser: esportale come CSV (es. Chrome → Impostazioni → Password → Esporta) e usa Privacy e sicurezza → Password → Importa. Il browser d’origine non viene modificato.'));
 }
 const SLEEP_LABELS=[[0,'Mai'],[15,'Dopo 15 minuti'],[30,'Dopo 30 minuti'],[60,'Dopo 1 ora'],[120,'Dopo 2 ore']];
 function selectBox(options,value,onchange){
   const select=el('select',{className:'permission-select'});
   for(const [v,label] of options)select.append(el('option',{value:String(v),textContent:label,selected:String(v)===String(value)}));
   select.onchange=()=>{select.blur();onchange(select.value);};
   return select;
 }
 // Azioni che non si possono annullare: il primo clic chiede conferma, il secondo esegue.
 function confirmButton(label,confirmLabel,fn){
   const button=addButton(el('span'),label,async()=>{
     if(!button.dataset.armed){button.dataset.armed='1';button.textContent=confirmLabel;button.classList.add('danger');return;}
     await fn();
   });
   return button;
 }
 function settingsStatus(text,isError=false){settingsUi.status=text;settingsUi.statusError=isError;renderedSettings=null;renderSettings();}
 async function settingsAction(command,okText,args){
   const response=await act(command,args);
   const r=response?.result;
   if(!response?.ok)settingsStatus(response?.error||'Operazione non riuscita',true);
   else if(r?.cancelled)return;
   else if(r?.ok===false)settingsStatus(r.error||'Operazione non riuscita',true);
   else if(okText)settingsStatus(typeof okText==='function'?okText(r):okText);
 }
 // Aggiornamenti (Beta 0.23): stato, controllo manuale e "Riavvia e aggiorna".
 // Password (Beta 0.25): elenco con ricerca, mostra/copia/elimina, siti esclusi, importazione.
 // Una password mostrata resta visibile 30 secondi, e mai dopo che esci dalle Impostazioni.
 const pwUi={query:'',shown:{}};
 function passwordSection(hint){
   const p=state.passwords;
   if(!p)return el('span');
   if(!p.available)return section('Password',hint('La cifratura di Windows non è disponibile: VARCO non salva password su questo PC.'));
   const search=el('input',{type:'text',className:'tab-search',placeholder:'Cerca sito o nome utente…',value:pwUi.query,autocomplete:'off',spellcheck:false});
   const box=el('div',{className:'pw-list'});
   const button=(label,fn,cls='')=>{const b=el('button',{type:'button',textContent:label,className:cls});b.onclick=fn;return b;};
   const draw=()=>{
     const q=pwUi.query.trim().toLowerCase();
     const shown=p.entries.filter(e=>!q||e.host.toLowerCase().includes(q)||e.username.toLowerCase().includes(q));
     box.replaceChildren(...shown.map(e=>{
       const secret=pwUi.shown[e.id];
       const remove=confirmButton('Elimina','Conferma',()=>settingsAction('passwordDelete',`Password di ${e.host} eliminata.`,{id:e.id}));
       return el('div',{className:'pw-row'},
         el('div',{className:'pw-site'},el('span',{className:'pw-host',textContent:e.host,title:e.origin}),el('span',{className:'pw-user',textContent:e.username||'(senza nome utente)'})),
         el('code',{className:'pw-secret',textContent:secret??'••••••••'}),
         el('span',{className:'inline-buttons'},
           button(secret?'Nascondi':'Mostra',async()=>{
             if(secret){delete pwUi.shown[e.id];draw();return;}
             const r=await act('passwordReveal',{id:e.id});
             if(r?.result?.ok){pwUi.shown[e.id]=r.result.password;draw();setTimeout(()=>{delete pwUi.shown[e.id];draw();},30000);}
           }),
           button('Copia',()=>settingsAction('passwordCopy','Copiata: resta negli appunti 30 secondi.',{id:e.id})),remove));
     }));
     if(!shown.length)box.append(hint(q?'Nessuna password trovata.':'Ancora nessuna password: VARCO te le propone dopo un accesso.'));
   };
   search.oninput=()=>{pwUi.query=search.value;draw();};
   draw();
   // Beta 0.46: con Bitwarden le password di VARCO restano in sola lettura: esporta, importa, cancella.
   if(p.mode==='bitwarden'){
     if(!p.entries.length)return section('Password',hint('Nessuna password salvata in VARCO. Le password stanno solo in Bitwarden.'));
     const exported=!!p.exportedAt;
     const step=(n,done,title,text)=>el('li',{className:'bw-step'+(done?' done':'')},el('span',{className:'bw-num',textContent:done?'✓':String(n)}),
       el('div',{},el('strong',{textContent:title}),el('span',{className:'panel-hint',textContent:text})));
     return section('Password',
       el('div',{className:'bw-ro'},el('b',{textContent:'Sola lettura'}),el('span',{textContent:`${p.entries.length} ${p.entries.length===1?'password salvata':'password salvate'} in VARCO. Non ne salva più di nuove e non riempie più i campi.`})),
       el('ol',{className:'bw-steps'},
         step(1,exported,'Esporta per Bitwarden',exported?`Esportate il ${new Date(p.exportedAt).toLocaleDateString('it-IT')}. Il file contiene le password in chiaro: cancellalo dopo l’importazione.`:'Un file CSV nel formato di Bitwarden. Contiene le password in chiaro: cancellalo dopo.'),
         step(2,false,'Importa in Bitwarden','Vault web → Strumenti → Importa dati → «Bitwarden (csv)».'),
         step(3,false,'Cancella le password di VARCO','Quando hai controllato che in Bitwarden ci sono tutte.')),
       el('div',{className:'inline-buttons'},
         Object.assign(el('button',{type:'button',className:'primary',textContent:'Esporta per Bitwarden…'}),
           {onclick:()=>settingsAction('passwordExportBitwarden',r=>r.canceled?'':`${r.count} password esportate in ${r.file}. Importale in Bitwarden, poi cancella il file.`)}),
         exported?confirmButton('Cancella le password di VARCO…','Conferma: cancella tutte',()=>settingsAction('passwordDeleteAll',r=>`${r.count} password cancellate da VARCO.`)):
           el('button',{type:'button',disabled:true,textContent:'Cancella le password di VARCO…',title:'Prima esporta le password'})),
       search,box);
   }
   return section('Password',
     checkRow('Proponi di salvare le password dopo un accesso',p.enabled,enabled=>act('setPasswordSaving',{enabled})),
     ...(p.entries.length?[el('p',{className:'game-meta',textContent:`${p.entries.length} ${p.entries.length===1?'password salvata':'password salvate'}`}),search]:[]),
     box,
     ...(p.never.length?[el('p',{className:'settings-sub',textContent:'Mai salvare per'}),
       el('div',{className:'tab-tools'},...p.never.map(n=>el('span',{className:'folder-chip',title:n.origin},el('span',{textContent:n.host}),
         button('×',()=>act('passwordNeverRemove',{origin:n.origin})))))]:[]),
     projectButtons(['Importa da Chrome, Edge o Firefox (CSV)…',()=>settingsAction('passwordImport',
       r=>`Importate ${r.added} nuove e ${r.updated} aggiornate${r.skipped?` (${r.skipped} righe saltate)`:''}.`)]),
     hint('Cifrate con la protezione dati di Windows: solo il tuo account può leggerle. Le pagine ricevono una password solo quando scegli un account dall’elenco sotto il campo. Per esportare da Chrome: Impostazioni → Password → Esporta password.'));
 }
 // Beta 0.46: Bitwarden gestisce le password. VARCO fa da interfaccia: installa, apre, protegge.
 function bitwardenSection(hint){
   const b=state.passwords?.bitwarden;
   if(!b)return el('span');
   const logo=el('div',{className:'bw-logo'},el('span',{className:'i i-shield','aria-hidden':'true'}));
   const card=el('div',{className:'bw-card'},logo,el('div',{className:'t'},
     el('strong',{},el('span',{className:'bw-dot'+(b.installed?'':' off')}),document.createTextNode(b.installed?`Bitwarden ${b.version} installato`:'Bitwarden non è installato')),
     el('span',{className:'panel-hint',textContent:b.installed?'L’icona è nella barra in alto · Ctrl+Shift+L apre Bitwarden sulla pagina':'Estensione ufficiale dal Chrome Web Store, gratuita'})));
   const isolated=b.workspaces.filter(w=>w.isolated);
   return section('Bitwarden',card,
     projectButtons(b.installed?['Apri Bitwarden',()=>act('bitwardenOpen'),'primary']:['Installa Bitwarden',()=>settingsAction('bitwardenInstall',r=>r.canceled?'':'Bitwarden installato.'),'primary'],
       ['Vault web ↗',()=>act('bitwardenWebVault')],[b.appInstalled?'App Bitwarden ↗':'Scarica l’app Bitwarden ↗',()=>act('bitwardenApp')]),
     ...(b.installed&&isolated.length?[el('div',{className:'bw-ws'},...b.workspaces.map(w=>el('div',{},el('span',{className:'n',textContent:w.name+(w.isolated?' · account separati':'')}),
       el('span',{className:'panel-hint',textContent:w.isolated?'Bitwarden a parte: puoi entrare con un altro account':'usa il Bitwarden principale'}))))]:[]),
     el('div',{className:'bw-shield'},el('b',{textContent:'VARCO non tiene i tuoi segreti.'}),document.createTextNode(' Le password stanno in Bitwarden, cifrate. VARCO:'),
       el('ul',{},...['non salva la master password né i dati del Vault;','apre il Vault web nel browser di sistema, così i suoi cookie non restano qui;',
         'tiene le pagine di Bitwarden fuori da cronologia, screenshot, JARVIS e schede da riaprire.'].map(t=>el('li',{textContent:t})))),
     ...(!b.installed?[checkRow('Proponi Bitwarden sulle pagine di accesso',b.hint,enabled=>enabled?act('bitwardenHintOn'):act('bitwardenHintOff'))]:[]));
 }
 // Estensioni Chrome (Beta 0.26): si aggiungono dal Chrome Web Store, qui si gestiscono.
 function extensionSection(hint){
   const x=state.extensions;
   if(!x)return el('span');
   const rows=x.list.map(e=>el('div',{className:'pw-row'},
     el('div',{className:'pw-site'},el('span',{className:'pw-host',textContent:`${e.name} ${e.version}${e.local?' · da file':''}`}),
       el('span',{className:'pw-user',textContent:e.description||e.id,title:e.id})),
     el('span',{className:'inline-buttons'},
       // Beta 0.37.2: accesso ai siti, per le estensioni che in Chrome agiscono al clic o chiedendo i siti.
       ...(e.siteAccess?[selectBox([['all','Su tutti i siti'],['declared','Solo i siti dichiarati']],e.siteAccess,v=>settingsAction('extensionSetAccess',
         v==='all'?`«${e.name}» ora agisce su tutti i siti.`:`«${e.name}» ora agisce solo sui siti dichiarati.`,{id:e.id,mode:v}))]:[]),
       ...(e.options?[addButton(el('span'),'Impostazioni',()=>act('extensionOptions',{id:e.id}))]:[]),
       confirmButton('Rimuovi','Conferma',()=>settingsAction('extensionRemove',`«${e.name}» rimossa.`,{id:e.id})))));
   return section('Estensioni',
     ...(x.list.length?rows:[hint('Nessuna estensione. Aprile dal Chrome Web Store: il pulsante «Aggiungi» funziona anche in VARCO.')]),
     projectButtons(['Apri il Chrome Web Store',()=>act('openWebStore'),'primary'],
       ['Installa da file .crx o .zip…',()=>settingsAction('extensionInstallFile',r=>r.cancelled?'':`«${r.name}» installata.`,{})],
       ['Da una cartella…',()=>settingsAction('extensionInstallFile',r=>r.cancelled?'':`«${r.name}» installata.`,{folder:true})]),
     hint('«Accesso ai siti»: alcune estensioni in Chrome agiscono su un sito solo quando clicchi la loro icona. VARCO non può concedere l’accesso un sito alla volta: con «Su tutti i siti» funzionano come in Chrome, con «Solo i siti dichiarati» sono più chiuse ma potrebbero non fare nulla.'),
     hint('Le icone delle estensioni compaiono accanto alla barra degli indirizzi; un clic apre il loro menu. Funzionano quasi tutte le estensioni comuni (blocchi, temi scuri, gestori di password, traduttori); quelle che usano funzioni rare di Chrome possono funzionare solo in parte. VARCO chiede sempre prima di installare.'));
 }
 // Telefono collegato (Beta 0.31): QR per abbinare, telefoni abbinati, stato del server sulla rete di casa.
 function linkSection(hint){
   const l=state.link;
   if(!l)return el('span');
   const rows=l.devices.map(d=>el('div',{className:'pw-row'},
     el('div',{className:'pw-site'},el('span',{className:'pw-host',textContent:d.name}),
       el('span',{className:'pw-user',textContent:(d.lastSeen?'visto '+timeAgo(d.lastSeen):'mai visto')+(d.waiting?` · ${d.waiting} ${d.waiting===1?'scheda':'schede'} in attesa`:'')})),
     el('span',{className:'inline-buttons'},confirmButton('Scollega','Conferma',()=>settingsAction('linkRemoveDevice',`«${d.name}» scollegato.`,{id:d.id})))));
   const qr=l.pairing?el('div',{className:'link-qr'},
     el('img',{src:l.pairing.qr,alt:'QR per collegare il telefono'}),
     el('div',{className:'link-qr-text'},
       el('strong',{textContent:'Inquadra il QR con VARCO sul telefono'}),
       el('p',{textContent:'Sul telefono: Menu → Collega al PC → Inquadra il QR. Telefono e PC devono essere sulla stessa Wi-Fi. Il QR vale 10 minuti.'}),
       projectButtons(['Copia il codice',()=>settingsAction('linkCopyCode','Codice copiato: mandalo al telefono e incollalo in Collega al PC → Incolla il codice.')],
         ['Annulla',()=>act('linkStopPairing')]))):null;
   const status=!l.enabled?null:el('p',{className:l.error?'panel-error':'game-meta',
     textContent:l.error?`Il PC non riesce a mettersi in ascolto: ${l.error}`:l.listening?`In ascolto sulla rete di casa: ${l.hosts.join(', ')||'nessuna rete trovata'} · porta ${l.port}`:'Avvio…'});
   const relayStatus=!l.enabled||!l.relay||!l.devices.length?null:el('p',{className:'game-meta',
     textContent:l.relayOk?`Fuori casa: in ascolto su ${l.relayServer}`:`Fuori casa: ${l.relayError||'mi collego a '+l.relayServer+'…'}`});
   return section('Telefono',
     checkRow('Collegamento col telefono (VARCO per Android) sulla rete di casa',l.enabled,enabled=>act('linkSetEnabled',{enabled})),
     ...(status?[status]:[]),
     ...(l.enabled?[checkRow('Anche fuori casa (le schede passano da ntfy.sh, cifrate)',l.relay,enabled=>act('linkSetRelay',{enabled}))]:[]),
     ...(relayStatus?[relayStatus]:[]),
     ...(l.enabled?[hint('Le password non si sincronizzano più col telefono: lì usa l’app Bitwarden, che ha già i tuoi dati.')]:[]),
     ...rows,
     ...(qr?[qr]:[]),
     ...(l.enabled&&!l.pairing?[projectButtons([l.devices.length?'Collega un altro telefono':'Collega un telefono',()=>settingsAction('linkStartPairing'),'primary'])]:[]),
     hint('Dal telefono: Menu → Manda al PC, e scegli dove aprirla (scheda nuova, finestra nuova, un workspace, oppure chiedi qui). Dal PC: tasto destro su una scheda o su una pagina → Manda a…. I preferiti si sincronizzano da soli quando telefono e PC sono sulla stessa Wi-Fi. In casa passa tutto sulla rete locale. Fuori casa le schede passano da ntfy.sh, un servizio pubblico che le tiene al massimo 12 ore: sono cifrate con la chiave del QR, quindi ntfy non può leggerle. La prima volta Windows chiede il permesso del firewall: consenti sulle reti private.'));
 }
 function updateSection(row,hint){
   const u=state.update;
   if(!u)return el('span');
   const when=u.checkedAt?' · controllato '+timeAgo(u.checkedAt):'';
   const text={idle:`VARCO ${u.current}`,checking:'Controllo…',latest:`VARCO ${u.current} è l’ultima versione${when}`,
     downloading:`Scarico VARCO ${u.version}… ${u.percent}%`,ready:`VARCO ${u.version} è pronto da installare`,
     installing:`Preparo l’installazione di VARCO ${u.version}: VARCO si chiude da solo fra poco`,
     error:`Controllo non riuscito: ${u.error}`}[u.state]||'';
   if(!u.supported)return section('Aggiornamenti',hint(`VARCO ${u.current}. Gli aggiornamenti automatici funzionano con VARCO installato, non avviato da npm start.`));
   return section('Aggiornamenti',
     el('p',{className:u.state==='error'?'panel-error':'game-meta',textContent:text}),
     ...(u.state==='ready'&&u.notes?[el('pre',{className:'update-notes',textContent:u.notes})]:[]),
     projectButtons(...(u.state==='ready'?[['Riavvia e aggiorna',()=>act('installUpdate'),'primary']]:[]),
       ...(['checking','downloading','installing'].includes(u.state)?[]:[['Controlla ora',()=>settingsAction('checkUpdates')]]),
       ...(u.page?[['Novità della versione',()=>act('navigate',{url:u.page})]]:[])),
     checkRow('Controlla e scarica da solo gli aggiornamenti',u.auto,enabled=>act('setAutoUpdate',{enabled})),
     hint('VARCO guarda le versioni pubblicate su GitHub all’avvio e ogni 6 ore. Si installa solo quando premi «Riavvia e aggiorna»: schede e dati restano.'));
 }
 function renderSettings(){
   const s=state.settings;
   const list=$('settingsBody');
   if((list.contains(document.activeElement)||$('settingsSheet').contains(document.activeElement))&&document.activeElement.matches('select,input[type=range],input[type=color],input[type=text]'))return;
   const key=JSON.stringify([s,settingsUi,state.appearanceSettings,state.update,state.passwords,state.extensions,state.link,state.homeMotion,state.frame?.config]);
   if(key===renderedSettings)return;
   renderedSettings=key;
   const panel=$('settingsPage'),scroll=panel.scrollTop,sheetScroll=$('settingsSheet').scrollTop;
   list.replaceChildren();
   if(!s)return;
   const row=(label,control)=>el('label',{className:'permission-row'},el('span',{textContent:label}),control);
   const hint=text=>el('p',{className:'panel-hint',textContent:text});
   settingsSections=[
     ...appearanceSections(),
     section('Ricerca',
       row('Motore di ricerca',selectBox(s.engines.map(e=>[e.id,e.label]),s.searchEngine,engine=>act('setSearchEngine',{engine}))),
       hint('Per le frasi scritte nella barra degli indirizzi e nella Home. Le ricerche rapide dei progetti non cambiano.')),
     // Beta 0.38: command center (F1, Ctrl+Shift+P).
     section('Command center',
       row('Stile',selectBox([['board','Bacheca: tessere e card'],['ring','Anello: sezioni attorno alla ricerca']],s.commandCenter?.style||'board',style=>act('ccSetStyle',{style}))),
       checkRow('Suggerimenti di ricerca dal motore scelto',s.commandCenter?.webSuggestions!==false,enabled=>act('ccSetWebSuggestions',{enabled})),
       hint('Si apre con F1 o Ctrl+Shift+P. Lo stile si cambia anche dal pulsante in alto nel command center. I suggerimenti mandano al motore di ricerca quello che scrivi (dopo 2 lettere), come fa la barra di Chrome; gli indirizzi e i percorsi non partono mai.')),
     // Beta 0.42: tutorial.
     section('Guida',
       // Un tour lasciato a metà si riprende dal passo salvato; «Ripeti» e «Apri il setup» ricominciano da capo.
       projectButtons(...(()=>{const t=s.tour||{},half=l=>t[l]&&t[l].idx>0&&!t[l].finished&&!t.never,tot={tour:8,setup:7};
         return [...(half('tour')?[[`Riprendi il tour (passo ${t.tour.idx+1} di ${tot.tour})`,()=>window.Tour?.start('tour')]]:[]),['Ripeti il tour',()=>window.Tour?.restart('tour')],
           ...(half('setup')?[[`Riprendi il setup (passo ${t.setup.idx+1} di ${tot.setup})`,()=>window.Tour?.start('setup')]]:[]),['Apri il setup',()=>window.Tour?.restart('setup')]];})()),
       checkRow('Suggerimenti la prima volta che usi una funzione',s.tour?.hints!==false&&!s.tour?.never,on=>act('tourEvent',{type:'hints',on})),
       ...(s.tour?.never?[hint('«Non mostrare più» è attivo: tour e suggerimenti restano spenti finché non premi Ripeti il tour o Apri il setup.')]:[]),
       hint('Il setup (circa 1 minuto) prepara workspace, tema, telefono, JARVIS e preferiti. Il tour (3–5 minuti) mostra workspace, palette, fast link, progetti, pannelli, giochi e sicurezza, evidenziando i pulsanti veri. Si chiude in ogni momento con Esc e riprende dal passo dove eri.')),
     // Beta 0.39: launcher (anche fuori da VARCO).
     section('Launcher',
       checkRow('Launcher con la scorciatoia di sistema (funziona anche fuori da VARCO, in gioco e sul desktop)',s.launcher?.enabled!==false,enabled=>act('launcherSettings',{enabled})),
       row('Scorciatoia',selectBox((s.launcher?.hotkeys||[]).map(h=>[h.value,h.label]),s.launcher?.hotkey||'Control+Alt+Space',hotkey=>act('launcherSettings',{hotkey}))),
       ...(s.launcher?.enabled!==false&&s.launcher&&!s.launcher.registered?[hint('La scorciatoia scelta è già usata da un altro programma: scegline un’altra.')]:[]),
       ...((s.launcher?.profiles||[]).length?[el('div',{className:'tab-tools'},...s.launcher.profiles.map(p=>el('span',{className:'folder-chip',title:p.exe},el('span',{textContent:`${p.app} · ${p.count}`}),
         (()=>{const x=el('button',{type:'button',textContent:'×',title:'Elimina il profilo'});x.onclick=()=>act('launcherDeleteProfile',{exe:p.exe});return x;})())))]:[]),
       hint('Premila ovunque: si apre il Fast launcher con i fast link del programma in primo piano (un profilo per gioco o programma; sul desktop quelli generali). Premila di nuovo per girare sul Command center. Dentro: F2 modifica il profilo, 1–8 aprono i posti, Esc chiude.')),
     bangSection(hint),
     ...(state.siteStyleHosts?.length?[section('Stili dei siti',
       el('div',{className:'tab-tools'},...state.siteStyleHosts.map(host=>el('span',{className:'folder-chip'},el('span',{textContent:host}),
         (()=>{const x=el('button',{type:'button',textContent:'×',title:'Togli lo stile'});x.onclick=()=>act('removeSiteStyle',{host});return x;})()))),
       hint('Per aggiungerne uno: tasto destro su una pagina → Stile per questo sito…'))]:[]),
     linkSection(hint),
     updateSection(row,hint),
     bitwardenSection(hint),
     passwordSection(hint),
     extensionSection(hint),
     section('Browser e file',
       projectButtons(['Apri le App predefinite di Windows',()=>act('openDefaultApps')]),
       hint('VARCO compare in "Apri con" per i file che sa mostrare (PDF, immagini, video, codice, modelli 3D…). Per aprirli sempre con VARCO, o per usarlo come browser, sceglilo lì per ogni tipo.')),
     // Beta 0.43: posizione predefinita del companion (per i giochi senza un monitor scelto).
     section('Companion dei giochi',
       row('Monitor predefinito',selectBox([['','Principale'],...((state.displays||[]).map(d=>[String(d.id),d.label]))],
         s.companionDefault?.displayId!=null?String(s.companionDefault.displayId):'',v=>act('setCompanionDefault',{...(v?{display:Number(v)}:{}),side:s.companionDefault?.side||'full',size:s.companionDefault?.size||100}))),
       row('Lato',selectBox([['full','Tutto lo schermo'],['left','Metà sinistra'],['right','Metà destra'],['top','Metà in alto'],['bottom','Metà in basso'],['center','Al centro']],s.companionDefault?.side==='custom'?'full':s.companionDefault?.side||'full',v=>act('setCompanionDefault',{...(s.companionDefault?.displayId!=null?{display:s.companionDefault.displayId}:{}),side:v,size:s.companionDefault?.size||100}))),
       row('Dimensione',selectBox([[100,'100%'],[75,'75%'],[67,'2/3'],[60,'60%'],[50,'Metà'],[40,'40%'],[33,'1/3'],[25,'25%']].map(([v,l])=>[String(v),l]),String(s.companionDefault?.size||100),v=>act('setCompanionDefault',{...(s.companionDefault?.displayId!=null?{display:s.companionDefault.displayId}:{}),side:s.companionDefault?.side==='custom'?'full':s.companionDefault?.side||'full',size:Number(v)}))),
       hint('Vale per i giochi che non hanno un monitor scelto. Il monitor si riconosce anche se Windows gli cambia numero; se non è collegato si usa il principale. Dal companion, nella palette (F1): «Apri sempre qui», «Sposta sull’altro monitor», «Ricorda la posizione».')),
     section('Avvio e background',
       checkRow('Resta nell’area di notifica quando chiudo le finestre',s.runInBackground,enabled=>act('setRunInBackground',{enabled})),
       checkRow('Avvia con Windows (solo l’icona, nessuna finestra)',s.openAtLogin,enabled=>act('setOpenAtLogin',{enabled})),
       checkRow('Rileva l’avvio dei giochi',s.gameWatcher,enabled=>act('setGameWatcher',{enabled}))),
     section('Schede',
       row('Sospendi le schede non guardate',selectBox(SLEEP_LABELS,s.sleepAfterMinutes,v=>act('setSleepMinutes',{minutes:Number(v)}))),
       checkRow('Animazione a scorrimento quando cambi scheda',s.tabAnimations,enabled=>act('setTabAnimations',{enabled})),
       checkRow('Video in finestrella quando cambi scheda',s.autoPip,enabled=>act('setAutoPip',{enabled})),
       checkRow('Archivia da sole le schede non usate',s.autoArchive.enabled,enabled=>act('setAutoArchive',{enabled})),
       ...(s.autoArchive.enabled?[row('Dopo',selectBox([[1,'1 giorno'],[3,'3 giorni'],[7,'7 giorni'],[14,'14 giorni']],s.autoArchive.days,v=>act('setAutoArchive',{days:Number(v)})))]:[]),
       hint('Le schede archiviate si chiudono e restano in Schede → Archivio. Mai archiviate: fissate, negli stack, nella vista divisa.'),
       hint('Mai sospese: la scheda che guardi, quelle fissate, quelle che suonano e quelle con i DevTools aperti.')),
     section('Privacy e sicurezza',
       checkRow('Blocca pubblicità e tracker',s.adblock.enabled,enabled=>act('setAdblockEnabled',{enabled})),
       hint(`${s.adblock.exceptionCount} ${s.adblock.exceptionCount===1?'sito con eccezione':'siti con eccezioni'} nel blocco · ${s.sitesWithPermissions} ${s.sitesWithPermissions===1?'sito':'siti'} con permessi salvati. Si gestiscono dallo scudo ⛉ accanto alla barra degli indirizzi; liste e registro in «Blocco annunci».`),
       el('div',{className:'inline-buttons'},
         confirmButton(`Cancella la cronologia (${s.historyCount})`,'Conferma: cancella la cronologia',()=>settingsAction('clearHistory','Cronologia cancellata.')),
         confirmButton('Cancella cookie e dati dei siti','Conferma: esci da tutti i siti',()=>settingsAction('clearSiteData','Cookie, dati dei siti e cache cancellati. Le pagine aperte sono state ricaricate.'))),
       hint('Cancellare i cookie ti fa uscire da tutti gli account (Google, Discord…).')),
     ...adblockSettingsSections(s.adblock),
     section('Notifiche',
       ...Object.entries(s.toastLabels||{}).map(([category,label])=>checkRow(label,s.toasts?.[category]!==false,enabled=>act('setToastCategory',{category,enabled}))),
       hint('Le categorie spente non mostrano toast, ma le notifiche restano nel centro notifiche. Le domande (es. "Salvare la password?") compaiono sempre.')),
     section('JARVIS',
       hint(s.jarvisEnabled?'Server MCP attivo.':'Server MCP spento: nessun programma può comandare il browser.'),
       projectButtons(['Apri il pannello JARVIS',()=>act('openSidePanel',{panel:'jarvis'})])),
     importerSection(),
     section('Dati',
       projectButtons(['Esporta…',()=>settingsAction('exportData',r=>'Backup salvato: '+r.file)],
         ['Importa…',()=>settingsAction('importData')],['Apri la cartella dei dati',()=>act('showDataFolder')]),
       hint('Il backup contiene workspace, preferiti, cronologia, giochi, disposizioni, permessi e impostazioni. Non contiene i segreti dei progetti né le password dei siti.')),
     section('Informazioni',
       el('p',{className:'game-meta',textContent:`VARCO ${s.versions.app} · Electron ${s.versions.electron} · Chromium ${s.versions.chrome}`}),
       el('p',{className:s.errors?'panel-error':'game-meta',textContent:s.errors?`${s.errors} ${s.errors===1?'errore registrato':'errori registrati'} in questa sessione.`:'Nessun errore in questa sessione.'}),
       projectButtons(['Copia la diagnostica',()=>settingsAction('copyDiagnostics','Diagnostica copiata negli appunti: incollala dove ti serve.')]),
       hint('Versioni, memoria, impostazioni e ultimi errori. Non contiene token né segreti.'))
   ].filter(n=>n.matches('section'));
   layoutSettings();
   panel.scrollTop=scroll;$('settingsSheet').scrollTop=sheetScroll;
 }
 // Beta 0.45: Impostazioni → Blocco annunci: stato e aggiornamenti verificati, liste, eccezioni, registro.
 settingsUi.adblock={log:null,filter:'all',loading:false};
 const abRerender=()=>{renderedSettings=null;renderSettings();};
 async function adblockLoadLog(){
   const ui=settingsUi.adblock;ui.loading=true;abRerender();
   const r=await act('adblockLog');ui.log=r?.result?.log||[];ui.loading=false;abRerender();
 }
 function adblockSettingsSections(a){
   const ui=settingsUi.adblock,hintEl=text=>el('p',{className:'panel-hint',textContent:text});
   const day=t=>t?new Date(t).toLocaleDateString('it-IT',{day:'numeric',month:'long'}):'—';
   const ok=a.state==='ready',err=a.state==='error';
   const title=!a.enabled?'Blocco spento su tutti i siti':a.updating?'Controllo le liste…':err?'Liste non disponibili':a.state==='loading'?'Preparo le liste…':`Liste del ${day(a.updatedAt)}, verificate`;
   const sub=!a.enabled?'':a.autoUpdate?(a.nextCheck?`Prossimo controllo il ${day(a.nextCheck)} · automatico`:'Automatico ogni giorno'):'Solo quando premi «Aggiorna ora»';
   const upd=el('div',{className:'ab-upd'},el('span',{className:'ab-dot'+(err?' bad':ok?'':' wait')}),
     el('div',{className:'t'},el('strong',{textContent:title}),el('span',{className:'panel-hint',textContent:sub})));
   if(a.enabled){const b=el('button',{type:'button',textContent:a.updating?'Controllo…':'Aggiorna ora',disabled:!!a.updating});
     b.onclick=()=>settingsAction('adblockUpdateNow','Liste aggiornate e verificate.');upd.append(b);}
   const check=a.lastCheck&&!a.lastCheck.ok?[el('p',{className:'panel-error',textContent:`Ultimo aggiornamento scartato (${new Date(a.lastCheck.t).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}): ${a.lastCheck.problems.slice(0,3).join(' · ')}. Restano in uso le liste di prima.`})]:[];
   const out=[section('Blocco di pubblicità e tracker',
     checkRow('Blocca pubblicità e tracker',a.enabled,enabled=>act('setAdblockEnabled',{enabled})),
     upd,...check,
     checkRow('Aggiorna da solo ogni giorno',a.autoUpdate,enabled=>act('adblockSetAutoUpdate',{enabled})),
     hintEl('Ogni aggiornamento viene controllato prima di usarlo: si scarica solo dagli indirizzi delle liste, ogni lista deve leggersi senza errori e nessun tipo deve perdere più di metà delle regole. Le liste di prima restano come scorta.'),
     ...(a.canRollback?[projectButtons([`Torna alle liste del ${day(a.prevDate)}`,()=>settingsAction('adblockRollback','Tornato alle liste di prima.')])]:[]))];
   out.push(section('Liste di blocco',
     ...a.lists.map(l=>el('div',{className:'ab-list'},checkRow(l.label,l.on,enabled=>act('adblockSetList',{list:l.id,enabled})),
       hintEl(l.desc+(l.rules?' · '+l.rules.toLocaleString('it-IT')+' regole':'')))),
     hintEl('In modalità compatibile si usano solo Pubblicità e Tracker, e solo per bloccare le richieste.')));
   const ex=a.exceptions.map(e=>el('div',{className:'ab-exc'},el('div',{},el('strong',{textContent:e.site}),
       el('span',{className:'panel-hint',textContent:(e.mode==='off'?'Spento':'Compatibile')+' · '+e.untilText})),
     Object.assign(el('button',{type:'button',textContent:'Togli'}),{onclick:()=>act('adblockSiteMode',{host:e.site,mode:'normal'})})));
   const quiet=a.quiet.map(h=>el('div',{className:'ab-exc'},el('div',{},el('strong',{textContent:h}),el('span',{className:'panel-hint',textContent:'Filtri tenuti · niente avvisi'})),
     Object.assign(el('button',{type:'button',textContent:'Riattiva gli avvisi'}),{onclick:()=>act('adblockKeepFilters',{host:h,undo:true})})));
   out.push(section('Siti con eccezioni',...(ex.length||quiet.length?[...ex,...quiet]:[hintEl('Nessuna. Si aggiungono dallo scudo accanto all’indirizzo, o dall’avviso quando un sito sembra rotto.')])));
   const kinds=[['all','Tutti'],['ads','Pubblicità'],['trk','Tracker'],['ck','Cookie'],['soc','Social'],['warn','Avvisi']];
   const chips=el('div',{className:'ab-filters'},...kinds.map(([k,label])=>Object.assign(el('button',{type:'button',className:'ab-chip'+(ui.filter===k?' on':''),textContent:label}),
     {onclick:()=>{ui.filter=k;abRerender();}})));
   const rows=[];
   if(ui.log){
     const items=ui.log.filter(e=>ui.filter==='all'||(ui.filter==='warn'?['warn','mode','upd'].includes(e.cat):e.cat===ui.filter)).slice(0,200);
     if(!items.length)rows.push(hintEl('Niente da mostrare.'));
     for(const e of items){
       const time=new Date(e.t).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
       const tag=AB_CAT[e.cat]?el('span',{className:'ab-tag '+e.cat,textContent:AB_CAT[e.cat]}):el('span',{className:'ab-tag warn',textContent:e.cat==='upd'?'Liste':'Avviso'});
       rows.push(el('div',{className:'ab-log'},el('span',{className:'tm',textContent:time}),el('span',{className:'st',textContent:e.site||'—'}),
         el('span',{className:'u',textContent:e.text||e.url,title:e.text||e.url}),tag));
     }
   }
   out.push(section('Registro del blocco',
     ...(ui.log?[chips,...rows]:[]),
     projectButtons([ui.loading?'Carico…':ui.log?'Aggiorna':'Mostra il registro',()=>{if(!ui.loading)adblockLoadLog();}],
       ...(ui.log?[['Svuota',async()=>{await act('adblockClearLog');ui.log=[];abRerender();}]]:[])),
     hintEl('Ultimi 2.000 eventi, solo su questo PC (niente in incognito). Si cancellano da soli dopo 7 giorni.')));
   return out;
 }
 // Beta 0.34: panoramica a riquadri (settings-rules.js). Ogni riquadro dice in parole com'è messa
 // la categoria; un clic la apre nel pannello a destra. Le sezioni restano quelle di sempre:
 // cambia solo dove stanno. Con un testo nella ricerca si vedono intere tutte quelle che lo contengono.
 let settingsSections=[];
 const settingsView={category:null};
 // Fino a due interruttori per riquadro, con gli stessi comandi delle sezioni.
 function quickToggles(id){
   const s=state.settings,p=state.passwords,l=state.link,u=state.update,a=state.appearanceSettings;
   const rows={
     aspetto:[a&&['Tema chiaro',a.mode==='chiaro',v=>act('setMode',{mode:v?'chiaro':'scuro'})]],
     schede:[['Video in finestrella',s.autoPip,enabled=>act('setAutoPip',{enabled})],['Archivio automatico',s.autoArchive.enabled,enabled=>act('setAutoArchive',{enabled})]],
     privacy:[['Blocca pubblicità e tracker',s.adblock.enabled,enabled=>act('setAdblockEnabled',{enabled})],
       p?.available&&p.mode!=='bitwarden'&&['Proponi di salvare le password',p.enabled,enabled=>act('setPasswordSaving',{enabled})]],
     telefono:[l&&['Collegamento in casa',l.enabled,enabled=>act('linkSetEnabled',{enabled})],l?.enabled&&['Anche fuori casa',l.relay,enabled=>act('linkSetRelay',{enabled})]],
     sistema:[['Avvia con Windows',s.openAtLogin,enabled=>act('setOpenAtLogin',{enabled})],u?.supported&&['Aggiornamenti automatici',u.auto,enabled=>act('setAutoUpdate',{enabled})]],
   }[id]||[];
   return rows.filter(Boolean).map(([text,checked,fn])=>checkRow(text,checked,fn));
 }
 function openSettingsCategory(id,{problem=false}={}){
   settingsView.category=id;$('settingsSearch').value='';
   layoutSettings();$('settingsSheet').scrollTop=0;
   if(problem){
     const sec=$('settingsSheet').querySelector('.panel-error')?.closest('section');
     if(sec){sec.scrollIntoView({block:'center'});sec.classList.remove('flash');void sec.offsetWidth;sec.classList.add('flash');}
   }
 }
 window.openSettingsCategory=openSettingsCategory; // Beta 0.42: il tutorial apre Impostazioni → Telefono, Sistema, Privacy
 function closeSettingsCategory(){settingsView.category=null;layoutSettings();}
 function layoutSettings(){
   const list=$('settingsBody'),sheet=$('settingsSheet');
   const q=$('settingsSearch').value.trim().toLowerCase();
   const open=!q&&settingsView.category;
   const status=settingsUi.status?el('p',{className:settingsUi.statusError?'panel-error':'settings-status',role:'status',textContent:settingsUi.status}):'';
   const rules=window.settingsRules;
   $('settingsPage').classList.toggle('searching',!!q);
   $('settingsPage').classList.toggle('sheet-open',!!open);
   sheet.classList.toggle('open',!!open);
   if(q){
     const hits=settingsSections.filter(sec=>sec.textContent.toLowerCase().includes(q));
     list.replaceChildren(status,...hits);
     $('settingsEmpty').hidden=hits.length>0;
     sheet.replaceChildren();
     return;
   }
   $('settingsEmpty').hidden=true;
   const sum=rules.summaries(state,timeAgo);
   const problems=rules.problems(state);
   const alert=problems.length?el('div',{className:'settings-alert'},el('strong',{textContent:'Da sistemare'}),
     el('ul',{},...problems.map(pr=>{
       const b=el('button',{type:'button'},el('span',{textContent:pr.title}),el('span',{textContent:pr.text}),el('span',{textContent:'Risolvi →'}));
       b.onclick=()=>openSettingsCategory(pr.id,{problem:true});
       return el('li',{},b);
     }))):'';
   const grid=el('div',{className:'settings-grid'},...rules.CATEGORIES.map((c,i)=>{
     const quick=quickToggles(c.id);
     const tile=el('div',{className:'settings-tile'+(sum[c.id]?.error?' error':'')+(i===0||i===3?' wide':''),tabIndex:0,role:'button'},
       el('header',{},icon(sum[c.id]?.error&&c.id==='privacy'?'shield-warning':c.icon),el('span',{textContent:c.title})),
       el('p',{textContent:sum[c.id]?.text||''}),
       ...(quick.length?[el('div',{className:'settings-quick'},...quick)]:[]));
     tile.setAttribute('aria-current',String(c.id===open));
     tile.setAttribute('aria-label',`${c.title}: ${sum[c.id]?.text||''}`);
     tile.onclick=e=>{if(!e.target.closest('.settings-quick'))openSettingsCategory(c.id);};
     tile.onkeydown=e=>{if(e.key==='Enter'&&e.target===tile)openSettingsCategory(c.id);};
     return tile;
   }));
   list.replaceChildren(open?'':status,alert,grid);
   if(!open){sheet.replaceChildren();return;}
   const cat=rules.CATEGORIES.find(c=>c.id===open);
   const close=el('button',{type:'button',className:'settings-sheet-close',textContent:'Chiudi',title:'Chiudi (Esc)'});close.onclick=closeSettingsCategory;
   sheet.replaceChildren(
     el('div',{className:'settings-sheet-head'},icon(cat.icon),el('h2',{textContent:cat.title}),close),
     el('p',{className:'settings-sheet-sum'+(sum[open]?.error?' error':''),textContent:sum[open]?.text||''}),
     status,
     ...settingsSections.filter(sec=>rules.categoryOf(sec.querySelector('h4')?.textContent)===open)
       .sort((x,y)=>cat.sections.indexOf(x.querySelector('h4')?.textContent)-cat.sections.indexOf(y.querySelector('h4')?.textContent)));
 }
 $('settingsSearch').oninput=layoutSettings;
 $('settingsSearch').onkeydown=e=>{if(e.key==='Escape'){$('settingsSearch').value='';layoutSettings();}};
 document.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||!settingsView.category||$('settingsPage').hidden||e.target.closest?.('input,select,textarea'))return;
   closeSettingsCategory();
 });
 // ── Personalizzazione (Beta 0.21) ─────────────────────────────────────────
 // Il processo principale manda le variabili CSS già calcolate (tema, sfondo, testo, angoli):
 // qui le applichiamo e nascondiamo i pulsanti e i riquadri della Home che hai tolto.
