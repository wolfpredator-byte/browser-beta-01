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

 // ── Pagina Impostazioni (Beta 0.11, rifatta nella 0.49) ─────────────────
 // Righe in settings-rows.js, disegno in settings-page.js, regole e ricerca in ../settings-rules.js.
 // Qui si collegano allo stato e ai comandi della cornice.
 let settingsPage=null;
 const settingsUi={pw:{},log:{items:null,filter:'all'},imp:{browsers:null,scanning:false,running:false,pick:'',parts:{bookmarks:true,search:false,startup:false},ext:[]}};
 /** Esegue un comando e dice com'è andata: il testo da mostrare, {bad:errore} o niente (annullato). */
 async function settingsRun(command,args={},text){
   const response=await act(command,args),r=response?.result;
   if(!response?.ok)return {bad:response?.error||'Operazione non riuscita.'};
   if(r?.cancelled||r?.canceled)return;
   if(r?.ok===false)return {bad:r.error||'Operazione non riuscita.'};
   return typeof text==='function'?text(r||{}):text;
 }
 function getSettingsPage(){
   const steps=window.TourRules?.STEPS||{};
   return settingsPage||=new window.SettingsPage($('st'),{cats:()=>window.settingsRows({st:()=>state,run:settingsRun,act,ui:settingsUi,refresh:()=>{if(settingsPage?.shown)settingsPage.render();},
     ago:timeAgo,h:window.SettingsPage.h,tour:()=>window.Tour,steps:{tour:steps.tour?.length,setup:steps.setup?.length},
     editHome:()=>act('home').then(()=>{if(!homeEditing)$('homeCustomize').click();})})});
 }
 function renderSettings(){if(state.settings&&state.appearanceSettings)getSettingsPage().show();}
 /** Fuori dalle Impostazioni una password mostrata non resta visibile. */
 function leaveSettings(){if(settingsPage?.shown){settingsUi.pw={};settingsPage.leave();}}
 /** Apre una categoria e, se c'è, porta a una riga: tutorial, scudo, notifiche. */
 function openSettingsCategory(id,row){getSettingsPage().open(id,row);}
 window.openSettingsCategory=openSettingsCategory;
