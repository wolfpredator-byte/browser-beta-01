'use strict';

/**
 * Regole della pagina Impostazioni (Beta 0.34, riscritte nella 0.49): categorie, stato in parole,
 * cose da sistemare e ricerca. Come palette-rules.js serve sia alla cornice (<script>) sia ai
 * test di Node (module.exports): niente DOM né Electron. Le righe stanno in ui/settings-rows.js.
 */
(function(root){
  /** Categorie nell'ordine dell'indice. `gap`: una linea dopo questa. */
  const CATEGORIES=[
    {id:'aspetto',title:'Aspetto',icon:'logo'},
    {id:'finestra',title:'Finestra e Home',icon:'sidebar-toggle',gap:true},
    {id:'ricerca',title:'Ricerca e comandi',icon:'search'},
    {id:'schede',title:'Schede',icon:'tabs'},
    {id:'siti',title:'Siti e privacy',icon:'lock'},
    {id:'blocco',title:'Blocco annunci',icon:'shield'},
    {id:'password',title:'Password',icon:'ws-personal',gap:true},
    {id:'telefono',title:'Telefono',icon:'phone'},
    {id:'estensioni',title:'Estensioni',icon:'commands'},
    {id:'giochi',title:'Giochi',icon:'games'},
    {id:'jarvis',title:'JARVIS',icon:'jarvis',gap:true},
    {id:'avvio',title:'Avvio e notifiche',icon:'info'},
    {id:'dati',title:'Aggiornamenti e dati',icon:'settings'},
  ];

  /** Disposizioni pronte: nome, lato delle schede, lato della barra, una colonna sola. */
  const LAYOUTS={classico:['Classico','bottom','left',true],'schede-alto':['Schede in alto','top','left',true],
    colonna:['Colonna unica','left','left',true],'icone-colonna':['Icone e colonna','left','left',false],
    'workspace-basso':['Workspace in basso','left','bottom',true],destra:['Tutto a destra','right','right',true],'barra-unica':['Una barra sola','bottom','bottom',true]};

  const plural=(n,one,many)=>`${n.toLocaleString('it-IT')} ${n===1?one:many}`;
  const SLEEP={0:'Mai sospese',15:'Sospese dopo 15 min',30:'Sospese dopo 30 min',60:'Sospese dopo 1 ora',120:'Sospese dopo 2 ore'};

  /**
   * Stato di ogni categoria, in parole.
   * @param {object} st lo stato della cornice (settings, appearanceSettings, frame, passwords, link, extensions, update)
   * @param {(time:number)=>string} [ago] "4 minuti fa"
   * @returns {Record<string,string>}
   */
  function summaries(st,ago=()=>''){
    const s=st.settings||{},a=st.appearanceSettings,f=st.frame,p=st.passwords,l=st.link,x=st.extensions,u=st.update,ab=s.adblock,bw=p?.bitwarden,n=p?.entries?.length||0;
    const join=(...parts)=>parts.filter(Boolean).join(' · ');
    const rules=(ab?.lists||[]).filter(i=>i.on&&i.id!=='fix').reduce((t,i)=>t+(i.rules||0),0);
    const d=l?.devices||[];
    return {
      aspetto:a?join(a.accent||a.accent2?'Colori tuoi':a.themes?.find(t=>t.id===a.theme)?.label,'tema '+({chiaro:'chiaro',oled:'OLED'}[a.mode]||'scuro')):'',
      finestra:f?join(LAYOUTS[f.preset]?.[0]||'Su misura',f.config?.compact&&'compatta'):'',
      ricerca:join(s.engines?.find(e=>e.id===s.searchEngine)?.label,s.launcher&&(s.launcher.enabled===false?'launcher spento':s.launcher.registered?'launcher acceso':'launcher senza scorciatoia')),
      schede:join(SLEEP[s.sleepAfterMinutes],s.autoArchive?.enabled&&`archivio ${plural(s.autoArchive.days,'giorno','giorni')}`),
      siti:s.sitesWithPermissions?plural(s.sitesWithPermissions,'sito con permessi','siti con permessi'):'Nessun permesso salvato',
      blocco:!ab?'':!ab.enabled?'Spento':ab.state==='error'?'Liste non disponibili':ab.lastCheck&&!ab.lastCheck.ok?'Aggiornamento scartato':rules?rules.toLocaleString('it-IT')+' regole':'Preparo le liste…',
      password:!p?'':p.mode==='varco'?`${n} password`:join(bw?.installed?`Bitwarden ${bw.version}`:'Bitwarden non installato',n>0&&`${n} ancora in VARCO`),
      telefono:!l?.enabled?'Collegamento spento':l.error?'Non in ascolto':!d.length?'Nessun telefono':d.length>1?plural(d.length,'telefono','telefoni'):join(d[0].name,d[0].lastSeen?'visto '+ago(d[0].lastSeen):'mai visto'),
      estensioni:x?.list?.length?plural(x.list.length,'estensione','estensioni'):'Nessuna',
      giochi:s.gameWatcher?'Rileva l’avvio':'Non rileva l’avvio',
      jarvis:s.jarvis?.enabled?'Acceso':'Spento',
      avvio:s.openAtLogin?'Parte con Windows':s.runInBackground?'Resta vicino all’orologio':'Si chiude del tutto',
      dati:u?.state==='ready'?`${u.version} pronta`:u?.state==='error'?'Controllo non riuscito':s.versions?.app?`VARCO ${s.versions.app}`:'',
    };
  }

  /** Cose da sistemare: categoria, riga a cui portano e testo, nell'ordine dell'indice. */
  function problems(st){
    const s=st.settings||{},ab=s.adblock,h=s.launcher,out=[];
    if(h&&h.enabled!==false&&h.registered===false)out.push({id:'ricerca',row:'hotkey',text:'Scorciatoia del launcher occupata'});
    if(ab?.enabled&&ab.state==='error')out.push({id:'blocco',row:'adupd',text:'Liste del blocco non disponibili'});
    else if(ab?.enabled&&ab.lastCheck&&!ab.lastCheck.ok)out.push({id:'blocco',row:'adupd',text:'Liste del blocco non aggiornate'});
    if(st.link?.enabled&&st.link.error)out.push({id:'telefono',row:'linkstate',text:'Il telefono non può collegarsi'});
    if(st.update?.supported&&st.update.state==='error')out.push({id:'dati',row:'upd',text:'Controllo aggiornamenti non riuscito'});
    return out;
  }

  // ── Ricerca ────────────────────────────────────────────────────────────
  const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’']/g,' ');
  /** Al massimo un errore di battitura: una lettera in più, in meno, diversa o scambiata. */
  function near(a,b){
    if(Math.abs(a.length-b.length)>1)return false;
    let i=0;while(i<a.length&&a[i]===b[i])i++;
    return a.slice(i+1)===b.slice(i+1)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
  }
  const has=(t,w)=>t.startsWith(w)||t.includes(' '+w)||(w.length>3&&t.includes(w));
  const typo=(t,w)=>w.length>3&&t.split(/[^a-z0-9!]+/).some(x=>near(x,w)||(x.length>w.length&&near(x.slice(0,w.length),w)));
  /**
   * Righe che contengono tutte le parole: prima il nome, poi i sinonimi, poi la descrizione.
   * @returns {{hits:Array<{c:object,g:object,r:object}>,fuzzy:boolean}} fuzzy: trovate correggendo un errore
   */
  function search(cats,query){
    const words=norm(query).split(/\s+/).filter(Boolean);
    if(!words.length)return {hits:[],fuzzy:false};
    const all=cats.flatMap(c=>c.groups.flatMap(g=>g.rows.filter(Boolean).map((r,i)=>({c,g,r,name:norm(r.label||g.title),
      more:norm([g.title,c.title,r.words,(r.options||[]).map(o=>o[1])].flat(2).join(' ')),desc:norm([r.desc,i?'':g.how].flat().join(' '))}))));
    const find=test=>all.map(x=>{
      let s=0;
      for(const w of words){const p=test(x.name,w)?4:test(x.more,w)?2:test(x.desc,w)?1:0;if(!p)return null;s+=p;}
      return {...x,s};
    }).filter(Boolean).sort((a,b)=>b.s-a.s);
    const exact=find(has);
    return exact.length?{hits:exact,fuzzy:false}:{hits:find((t,w)=>has(t,w)||typo(t,w)),fuzzy:true};
  }

  const api={CATEGORIES,LAYOUTS,summaries,problems,norm,near,search,plural};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.settingsRules=api;
})(typeof window!=='undefined'?window:globalThis);
