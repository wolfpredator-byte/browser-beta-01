'use strict';
/* Righe della pagina Impostazioni (Beta 0.49): categorie → gruppi → righe, collegate ai comandi veri.
   È un elenco, non disegno: ui/settings-page.js lo disegna e lo cerca. Solo le funzioni `make` usano il DOM,
   quindi i test di Node possono leggere tutte le righe (test/settings-rows.test.cjs).
   Una riga: id, label, desc, words (sinonimi per la ricerca), kind (switch|select|seg|range|color|act) oppure make + sig. */
(function(root){
  const R=typeof module!=='undefined'&&module.exports?require('../settings-rules.js'):root.settingsRules;
  const {plural,LAYOUTS}=R;
  const SIDES=[['bottom','In basso'],['top','In alto'],['left','A sinistra'],['right','A destra']];
  const LOG_KINDS=[['all','Tutti'],['ads','Pubblicità'],['trk','Tracker'],['ck','Cookie'],['soc','Social'],['warn','Avvisi']];
  const PERMS={camera:'Fotocamera',microphone:'Microfono',notifications:'Notifiche',geolocation:'Posizione','clipboard-read':'Appunti'};
  const day=t=>t?new Date(t).toLocaleDateString('it-IT',{day:'numeric',month:'long'}):'—';

  /**
   * @param {object} x st() stato della cornice · run(comando,argomenti,testo) esegue e dà il messaggio da mostrare ·
   *   act(comando,argomenti) · ui (stato solo di questa pagina) · refresh() ridisegna · ago(ms) ·
   *   h(tag,props,…figli) · editHome() · tour() · steps (passi di tour e setup)
   */
  function settingsRows(x){
    const st=x.st(),{run,act,ui,refresh,h}=x,s=st.settings,a=st.appearanceSettings;
    if(!s||!a)return [];
    const L=st.frame?.config||{},p=st.passwords,bw=p?.bitwarden,l=st.link,e=st.extensions||{list:[]},u=st.update||{},ab=s.adblock,ws=a.workspace;

    // ── Righe ──
    const sw=(id,label,desc,value,set,more={})=>({id,kind:'switch',label,desc,value:!!value,set,...more});
    const sel=(id,label,desc,value,options,set,more={})=>({id,kind:'select',label,desc,value,options,set,...more});
    const range=(id,label,desc,key,value,unit,more={})=>({id,kind:'range',label,desc,value,min:a.limits[key][0],max:a.limits[key][1],unit,set:v=>run('setAppearanceValue',{key,value:v}),...more});
    const button=(id,label,desc,buttons,more={})=>({id,kind:'act',label,desc,buttons,...more});

    // ── Pezzi disegnati, usati solo dentro `make` ──
    const card=(key,label,on,bg,onclick,extra)=>h('button',{class:'st-card','data-f':key,'aria-pressed':String(on),onclick},bg,h('span',{text:label},extra));
    const thumb=(image,crop)=>{const n=h('span');n.style.backgroundImage=image;if(crop){n.style.backgroundSize='165%';n.style.backgroundPosition='50% 0';}return n;};
    const dot=color=>{const i=h('i');i.style.background=color;return i;};
    const checks=(id,list)=>h('div',{class:'st-checks'},list.map(([key,label,on,fn])=>h('label',{},h('input',{class:'st-ck',type:'checkbox','data-f':id+key,checked:on,onchange:ev=>fn(ev.target.checked)}),label)));
    const chips=(id,list,remove)=>h('div',{class:'st-chips'},list.map(([key,label,value])=>h('span',{class:'st-chip'+(remove?' rm':'')},key?h('code',{text:key}):null,label,
      remove?h('button',{class:'st-x','data-f':id+value,'aria-label':`Togli ${label}`,title:'Togli',text:'×',onclick:()=>remove(value)}):null)));
    const item=(page,id,key,title,small,buttons,more)=>h('li',{},h('span',{class:'t'},h('b',{text:title,title}),small?h('small',{text:small,title:small}):null),more,
      buttons.length?h('span',{class:'st-ctl'},page.buttons(id,buttons,key)):null);
    const input=(f,placeholder,label,cls='',max=500)=>h('input',{class:'st-in '+cls,type:'text',placeholder,'aria-label':label,'data-f':f,maxlength:max,autocomplete:'off',spellcheck:'false'});
    const mini=([,tabs,side,merge])=>{ // schema della finestra: schede in colore, barra in grigio
      const n=h('span',{class:'st-mini'}),v=z=>z==='left'||z==='right';
      const add=(cls,where,size,off=0)=>{const b=h('b',{class:cls});b.style[where]=off+'%';
        if(v(where)){b.style.top='14%';b.style.bottom=0;b.style.width=size+'%';}else{b.style.left=0;b.style.right=0;b.style.height=size+'%';}
        n.append(b);};
      if(tabs===side&&(merge||!v(tabs)))add('t',tabs,v(tabs)?26:13);
      else if(tabs===side){add('',side,9);add('t',tabs,22,9);}
      else{add('',side,v(side)?9:11);add('t',tabs,v(tabs)?22:11);}
      n.append(h('b',{class:'top'}));return n;};

    const theme=a.themes.find(t=>t.id===a.theme)||a.themes[0],custom=!!(a.accent||a.accent2);
    const presets=a.themes.filter(t=>t.group==='preset'),tints=a.themes.filter(t=>t.group!=='preset');
    const ownWall=theme.group==='preset'&&a.theme!=='varco';
    const wall={default:ownWall?`Dal preset ${theme.label}.`:'Quello di VARCO.',image:`La tua immagine: ${a.wallpaperName}.`,
      gradient:`Generato: ${a.gradients.find(g=>g.id===a.wallpaper.gradient)?.label||''}.`,none:'Tinta unita.'}[a.wallpaper.kind];
    const wsPreset=a.workspacePreset.startsWith('theme:')?a.themes.find(t=>t.id===a.workspacePreset.slice(6))?.label:a.workspacePreset.slice(5);
    const comp=s.companionDefault||{},motion=st.homeMotion||{};
    /** Posizione del companion: le altre due scelte si leggono adesso, non quando la riga è stata disegnata. */
    const companion=change=>{const c=x.st().settings.companionDefault||{},v={display:c.displayId,side:c.side==='custom'?'full':c.side||'full',size:c.size||100,...change};
      return run('setCompanionDefault',{...(v.display!=null?{display:v.display}:{}),side:v.side,size:v.size});};
    /** Un tour lasciato a metà si riprende dal passo salvato. */
    const tourButtons=(k,start,again)=>{const t=s.tour?.[k],half=t?.idx>0&&!t.finished&&!s.tour.never;
      return [...(half?[{t:`Riprendi dal passo ${t.idx+1} di ${x.steps[k]}`,run:()=>x.tour()?.start(k)}]:[]),{t:half?'Ricomincia':t?.finished?again:start,run:()=>x.tour()?.restart(k)}];};

    const look=()=>[
      {title:'Tema e colori',rows:[
        {id:'mode',kind:'seg',label:'Tema',words:'dark light notte giorno nero modalità chiara scura',value:a.mode,options:[['scuro','Scuro'],['chiaro','Chiaro'],['oled','OLED']],set:mode=>run('setMode',{mode})},
        {id:'theme',label:'Preset',desc:'Colori, sfondo, logo e icona della finestra insieme.',words:['tema skin grafica',...presets.map(t=>t.label)],sig:[a.theme,custom],
          make:()=>h('div',{class:'st-cards'},presets.map(t=>card('th-'+t.id,t.label,a.theme===t.id&&!custom,thumb(`url(${t.thumb})`,t.id!=='varco'),()=>act('setTheme',{theme:t.id}),[t.accent,t.accent2].filter(Boolean).map(dot))))},
        {id:'tint',label:'Tinte',desc:'Cambiano solo i colori: lo sfondo resta quello che hai.',words:tints.map(t=>t.label),sig:[a.theme,custom],
          make:()=>h('div',{class:'st-cards tint'},tints.map(t=>h('button',{class:'st-tint','data-f':'ti-'+t.id,'aria-pressed':String(a.theme===t.id&&!custom),onclick:()=>act('setTheme',{theme:t.id})},dot(t.accent),t.label)))},
        {id:'accent',kind:'color',label:'Colore d’accento',desc:a.accent?'Scelto da te.':'Quello del tema.',words:'colori evidenziazione',value:a.accent||theme.accent,reset:!!a.accent,set:color=>run('setAccent',{color})},
        {id:'accent2',kind:'color',label:'Secondo colore',desc:a.accent2?'Scelto da te.':'Quello del tema.',words:'colori sfumature',value:a.accent2||theme.accent2||'#6fd3ff',reset:!!a.accent2,set:color=>run('setAccent2',{color})},
        button('pickcolors','Prendi i colori dallo sfondo','Ricava i due colori dall’immagine in uso, o da una che scegli.',[{t:'Prendi i colori',run:()=>run('accentFromWallpaper',{},r=>r.accent?`Colori presi: ${r.accent} e ${r.accent2}.`:'')}],{words:'palette immagine accento'}),
        sel('wspreset',`Preset di «${ws}»`,'Un workspace può avere un aspetto tutto suo.',a.workspacePreset,[['','Come gli altri workspace'],...a.themes.map(t=>['theme:'+t.id,t.label]),...a.presets.map(z=>['user:'+z.name,z.name+' (tuo)'])],preset=>run('setWorkspacePreset',{preset}),{words:'tema workspace diverso'})]},
      {title:'Sfondo',rows:[
        button('wall','Sfondo di tutti i workspace',wall,[{t:'Scegli un’immagine…',run:()=>run('chooseWallpaper',{scope:'all'})},
          {t:ownWall?'Quello del preset':'Quello di VARCO',run:()=>run('setWallpaperKind',{kind:'default'})},{t:'Nessuno',run:()=>run('setWallpaperKind',{kind:'none'})}],{words:'wallpaper background immagine foto tinta unita'}),
        {id:'grad',label:'Sfondi generati',desc:'Sfumature con i colori del tema.',words:['gradiente wallpaper',...a.gradients.map(g=>g.label)],sig:[a.wallpaper.kind,a.wallpaper.gradient,a.gradients],
          make:()=>h('div',{class:'st-cards'},a.gradients.map(g=>card('gr-'+g.id,g.label,a.wallpaper.kind==='gradient'&&a.wallpaper.gradient===g.id,thumb(g.css),()=>act('setGradientWallpaper',{gradient:g.id}))))},
        button('wallws',`Solo «${ws}»`,a.workspaceWallpaper?a.workspaceWallpaper+'.':'Come gli altri workspace.',[{t:'Scegli un’immagine…',label:`Scegli un’immagine per ${ws}`,run:()=>run('chooseWallpaper',{scope:'workspace'})},
          ...(a.workspaceWallpaper?[{t:'Togli',run:()=>run('clearWorkspaceWallpaper')}]:[])],{words:'sfondo workspace wallpaper'}),
        range('blur','Sfocatura','','blur',a.wallpaper.blur,' px',{words:'sfondo blur'}),
        range('bright','Luminosità','','brightness',a.wallpaper.brightness,'%',{words:'sfondo scurire brightness'}),
        range('grain','Grana','Un velo di rumore, come una pellicola.','grain',a.grain,'%',{words:'sfondo'})],
        how:'VARCO copia l’immagine nella sua cartella dei dati: puoi spostare o cancellare l’originale.'},
      {title:'Testo e movimento',rows:[
        range('scale','Dimensione del testo','Pannelli, Home e Impostazioni. Le pagine web hanno il loro zoom: Ctrl e +.','fontScale',a.fontScale,'%',{words:'zoom grande piccolo ingrandire font'}),
        sel('font','Carattere','',a.font,a.fonts.map(f=>[f.id,f.label]),font=>run('setFont',{font}),{words:'font tipografia'}),
        {id:'density',kind:'seg',label:'Densità',desc:'Quanto spazio c’è tra le righe.',words:'compatto spaziatura',value:a.density,options:a.densities.map(d=>[d,d[0].toUpperCase()+d.slice(1)]),set:density=>run('setDensity',{density})},
        sel('motion','Animazioni','',st.appearance?.motion||'auto',[['auto','Come Windows'],['full','Complete'],['reduced','Ridotte'],['off','Spente']],v=>run('setMotion',{motion:v}),{words:'movimento effetti transizioni'}),
        range('glass','Opacità delle barre','Più bassa: lo sfondo si vede attraverso.','glass',a.glass,'%',{words:'trasparenza vetro'}),
        range('radius','Angoli delle pagine','','radius',a.radius,' px',{words:'arrotondati bordi'})]},
      {title:'I tuoi preset',rows:[
        {id:'mine',label:'Preset salvati',desc:`Salvano colori, sfondo, testo, angoli e densità. Al massimo ${a.maxPresets}.`,words:['tema salvare skin',...a.presets.map(z=>z.name)],sig:a.presets,make:page=>h('div',{},
          page.list('mine',a.presets,{text:z=>z.name,word:'preset',empty:'Ancora nessuno. Regola l’aspetto come ti piace e salvalo qui sotto.',render:({name})=>item(page,'mine',name,name,'',[
            {t:'Usa',label:`Usa ${name}`,run:()=>run('applyPreset',{name},`«${name}» in uso.`)},
            {t:'Aggiorna',label:`Aggiorna ${name} con l’aspetto di adesso`,run:()=>run('savePreset',{name},`«${name}» aggiornato con l’aspetto di adesso.`)},
            {t:'Elimina',label:`Elimina ${name}`,ask:`Eliminare «${name}»?`,run:()=>run('deletePreset',{name},`«${name}» eliminato.`)}])}),
          page.form('mine',[input('mine-name','Nome del nuovo preset','Nome del nuovo preset','',40)],'Salva l’aspetto di adesso',
            ([name])=>name?run('savePreset',{name},r=>r.updated?`«${name}» aggiornato.`:`Preset «${name}» salvato.`):{bad:'Scrivi un nome.'}))},
        button('presetfile','Su file','Comprende gli sfondi: puoi portarlo su un altro PC.',[{t:'Importa…',label:'Importa preset',run:()=>run('importPresets',{},r=>plural(r.count,'preset importato.','preset importati.'))},
          {t:'Esporta…',label:'Esporta preset',off:!a.presets.length,run:()=>run('exportPresets',{},r=>plural(r.count,'preset esportato.','preset esportati.'))}],{words:'preset importa esporta backup tema'}),
        button('resetlook','Aspetto predefinito','Riporta colori, sfondo, testo, pulsanti visibili e Home a com’erano. I tuoi preset e gli sfondi dei workspace restano.',
          [{t:'Ripristina…',ask:'Tornare all’aspetto di VARCO?',yes:'Ripristina',run:()=>run('resetAppearance',{},'Aspetto ripristinato.')}],{words:'reset tornare default'})]}];

    const frame=()=>[
      {title:'Disposizione',rows:[
        {id:'layout',label:'Pronte',desc:'In colore le schede, in grigio la barra laterale.',words:['barre posizione verticali',...Object.values(LAYOUTS).map(z=>z[0])],sig:st.frame?.preset,
          make:()=>h('div',{class:'st-cards'},Object.entries(LAYOUTS).map(([id,z])=>card('la-'+id,z[0],st.frame?.preset===id,mini(z),()=>act('applyLayoutPreset',{preset:id}))))},
        sel('tabside','Schede','',L.tabs,SIDES,tabs=>run('setLayout',{tabs}),{words:'barra posizione lato verticali'}),
        sel('barside','Barra laterale','Workspace e strumenti.',L.sidebar,SIDES,sidebar=>run('setLayout',{sidebar}),{words:'posizione lato'}),
        L.tabs===L.sidebar&&['left','right'].includes(L.tabs)?sw('merge','Una colonna sola','Workspace in alto, schede al centro, strumenti in basso.',L.merge,merge=>run('setLayout',{merge}),{child:true,words:'unisci arc zen'}):null]},
      {title:'Modalità compatta',rows:[
        sw('compact','Pagina a tutta finestra','In tutte le finestre, Home e Impostazioni comprese. Le barre compaiono quando porti il mouse sul bordo. F11.',L.compact,on=>{if(!!x.st().frame?.config?.compact!==on)return run('toggleCompact');},{words:'compatta nascondi barre schermo intero'}),
        sel('edge','Bordo che le richiama','',L.compactEdge||'medio',Object.entries(st.frame?.compactEdges||{}),edge=>run('setCompactEdge',{edge}),{child:true,off:!L.compact,words:'compatta'})]},
      {title:'Pulsanti visibili',rows:Object.entries(a.hideable).map(([where,list])=>({id:'btn-'+where,label:where==='sidebar'?'Barra laterale':'Barre in alto e in basso',
        desc:where==='sidebar'?'Quelli che nascondi restano in F1 e nelle scorciatoie.':'',words:['icone nascondi mostra',...Object.values(list)],sig:a.hidden,
        make:()=>checks('bt-',Object.entries(list).map(([id,label])=>[id,label,!a.hidden.includes(id),on=>act('setButtonHidden',{id,hidden:!on})]))}))},
      {title:'Home',rows:[
        // Beta 0.57: Home a sezioni. Quali parti, in che ordine e quanti elementi si sceglie sulla Home (Personalizza).
        button('homeedit','Sezioni e widget','Quali parti vedi, in che ordine e quanti elementi mostra ognuna. Si sceglie sulla Home, con l’anteprima dal vivo.',[{t:'Personalizza la Home',run:()=>x.editHome()}],{words:'widget orologio meteo fast link rapidi cartelle preferiti più visitati riprendi note sessioni pagina iniziale quanti elementi'}),
        sel('hhero','Logo, nome e motto','Grandi come prima, medi, in una riga oppure nascosti.',st.homeHero||'medio',[['grande','Grandi'],['medio','Medi'],['piccolo','In una riga'],['nascosto','Nascosti']],hero=>run('homeHero',{hero}),{words:'home logo varco motto marchio'}),
        sw('hsearch','Casella di ricerca','',a.home.search,visible=>run('setHomeCard',{card:'search',visible}),{words:'home'}),
        {id:'homefx',label:'Animazioni della Home',words:'movimento effetti entrata',sig:motion,make:()=>checks('hm-',[['enter','Entrata morbida quando apri la Home']]
          .map(([key,label])=>[key,label,motion[key]!==false,enabled=>act('setHomeMotion',{key,enabled})]))}]}];

    const searching=()=>{const b=st.bangSettings||{builtIn:[],custom:[]},k=s.launcher||{profiles:[],hotkeys:[]},on=k.enabled!==false,taken=on&&!k.registered;return [
      {title:'Barra degli indirizzi',rows:[
        sel('engine','Motore di ricerca','Per le frasi scritte nella barra e nella Home.',s.searchEngine,s.engines.map(z=>[z.id,z.label]),engine=>run('setSearchEngine',{engine}),{words:'cercare predefinito'}),
        {id:'bangs',label:'Scorciatoie di ricerca',desc:'Scrivi «!yt gatti» per cercare direttamente su quel sito.',words:['bang chiave',...[...b.builtIn,...b.custom].map(z=>z.label)],sig:b.custom,
          make:page=>h('div',{},chips('bang',b.builtIn.map(z=>['!'+z.key,z.label])),
            b.custom.length?h('div',{class:'st-gap'},chips('bang-',b.custom.map(z=>['!'+z.key,z.label,z.key]),key=>act('removeBang',{key}))):null,
            page.form('bangs',[input('bk','Chiave, es. lg','Chiave','',12),input('bl','Nome, es. light.gg','Nome','',30),input('bu','https://…?q=%s','Indirizzo con %s al posto del testo cercato','wide')],'Aggiungi',
              ([key,label,url])=>run('addBang',{key,label,url},`!${key.replace(/^!/,'').toLowerCase()} aggiunta.`)))}]},
      {title:'Command center',rows:[sw('sugg','Suggerimenti dal motore di ricerca','Dopo 2 lettere manda al motore quello che scrivi. Indirizzi e percorsi non partono mai.',s.commandCenter?.webSuggestions!==false,enabled=>run('ccSetWebSuggestions',{enabled}),{words:'f1 web privacy suggest ctrl+shift+p'})]},
      {title:'Launcher',rows:[
        sw('launcher','Launcher anche fuori da VARCO','Con una scorciatoia, sul desktop e nei giochi.',on,enabled=>run('launcherSettings',{enabled}),{words:'anello fast link globale'}),
        sel('hotkey','Scorciatoia',taken?'È già usata da un altro programma: scegline un’altra.':'',k.hotkey,k.hotkeys.map(z=>[z.value,z.label]),hotkey=>run('launcherSettings',{hotkey}),{child:true,off:!on,bad:taken,words:'launcher tasti hotkey combinazione'}),
        k.profiles.length?{id:'profiles',label:'Profili per programma',desc:'Ognuno ha i suoi fast link. Si creano dal launcher con F2.',words:['launcher giochi',...k.profiles.map(z=>z.app)],sig:k.profiles,
          make:page=>page.list('profiles',k.profiles,{word:'profili',text:z=>z.app,empty:'',render:z=>item(page,'profiles',z.exe,z.app,`${z.count} fast link`,
            [{t:'Elimina',label:`Elimina il profilo di ${z.app}`,ask:`Eliminare il profilo di ${z.app}?`,run:()=>run('launcherDeleteProfile',{exe:z.exe})}])})}:null],
        how:['La prima pressione apre l’anello con i fast link del programma in primo piano; sul desktop, quelli generali.','La seconda apre il command center, lo stesso di F1, sulla finestra di VARCO usata per ultima. Nell’anello i tasti 1–8 aprono i posti ed Esc chiude.']}];};

    const tabs=()=>[
      {title:'Quando non le guardi',rows:[
        sel('sleep','Sospendi le schede','Liberano memoria e si ricaricano quando ci torni.',s.sleepAfterMinutes,[[0,'Mai'],[15,'Dopo 15 minuti'],[30,'Dopo 30 minuti'],[60,'Dopo 1 ora'],[120,'Dopo 2 ore']],v=>run('setSleepMinutes',{minutes:+v}),{words:'addormenta dormono ram memoria'}),
        sw('archive','Archivia da sole','Si chiudono e restano in Schede → Archivio.',s.autoArchive.enabled,enabled=>run('setAutoArchive',{enabled}),{words:'chiudi vecchie automatico'}),
        s.autoArchive.enabled?sel('archivedays','Dopo','',s.autoArchive.days,[[1,'1 giorno'],[3,'3 giorni'],[7,'7 giorni'],[14,'14 giorni']],v=>run('setAutoArchive',{days:+v}),{child:true,words:'archivio'}):null],
        how:['Non si sospendono mai: la scheda che guardi, quelle fissate, quelle che suonano e quelle con i DevTools aperti.','Non si archiviano mai: quelle fissate, negli stack o nella vista divisa.']},
      {title:'Comportamento',rows:[
        sw('group','Raggruppa da sole','Quando sono tante, quelle dello stesso sito diventano uno stack.',s.autoGroupTabs,enabled=>run('setAutoGroupTabs',{enabled}),{words:'stack gruppi sito'}),
        sw('pip','Video in finestrella','Il video continua in un angolo quando cambi scheda.',s.autoPip,enabled=>run('setAutoPip',{enabled}),{words:'pip picture in picture youtube'}),
        sw('tabanim','Scorrimento quando cambi scheda','',s.tabAnimations,enabled=>run('setTabAnimations',{enabled}),{words:'animazione'})]}];

    const sites=()=>{
      const styles=st.siteStyleHosts||[],perms=Object.entries(s.sitePermissions||{}),short=o=>o.replace('https://','');
      const apps=Object.entries(s.appLinks||{}).flatMap(([origin,list])=>list.map(scheme=>({origin,scheme})));return [
      {title:'Dati di navigazione',rows:[
        button('history','Cronologia',s.historyCount?plural(s.historyCount,'pagina','pagine')+' e le schede chiuse di recente.':'Vuota.',[{t:'Cancella…',label:'Cancella la cronologia',off:!s.historyCount,ask:'Cancellare tutta la cronologia?',yes:'Cancella',run:()=>run('clearHistory',{},'Cronologia cancellata.')}],{words:'elimina svuota visite'}),
        button('cookies','Cookie e dati dei siti','Esci da tutti gli account: Google, Discord e gli altri.',[{t:'Cancella…',label:'Cancella cookie e dati dei siti',ask:'Uscire da tutti i siti?',yes:'Cancella ed esci',
          run:()=>run('clearSiteData',{},'Cookie, dati dei siti e cache cancellati. Le pagine aperte sono state ricaricate.')}],{words:'cache svuota logout elimina'})]},
      {title:'Permessi dei siti',rows:[{id:'perms',desc:'I siti a cui hai detto sì o no. Gli altri chiedono quando serve.',words:['autorizzazioni microfono fotocamera webcam posizione notifiche appunti',...perms.map(z=>z[0])],sig:perms,
        make:page=>page.list('perms',perms,{word:'siti',text:z=>z[0],empty:'Nessun permesso salvato.',render:([origin,kinds])=>item(page,'perms',origin,short(origin),'',[],h('span',{class:'st-ctl'},Object.entries(kinds).map(([kind,value])=>h('span',{class:'st-kv'},PERMS[kind]||kind,
          page.select({f:`pm-${origin}-${kind}`,label:`${PERMS[kind]||kind} per ${short(origin)}`,value,options:[['allow','Consenti'],['deny','Blocca'],['ask','Chiedi']],set:v=>page.say('perms',run('setSitePermission',{origin,kind,value:v},v==='ask'?`${short(origin)} tornerà a chiedere.`:''))})))))})}]},
      {title:'Link verso le app',rows:[{id:'apps',desc:'Siti che aprono un programma del PC senza chiedere. Se ne togli uno, VARCO torna a chiedere.',words:['protocolli steam discord launcher programmi esterni',...apps.map(z=>z.origin)],sig:apps,
        make:page=>page.list('apps',apps,{word:'link',text:z=>z.origin+' '+z.scheme,empty:'Nessuno. Compaiono qui quando scegli di consentire sempre a un sito di aprire un’app.',render:z=>item(page,'apps',z.origin+'|'+z.scheme,short(z.origin),`Apre i link ${z.scheme}:`,
          [{t:'Togli',label:`Togli ${short(z.origin)}, link ${z.scheme}`,run:()=>run('removeAppLink',z,`${short(z.origin)} tornerà a chiedere prima di aprire ${z.scheme}:`)}])})}]},
      {title:'Stili dei siti',rows:[{id:'styles',desc:'Per aggiungerne uno: tasto destro su una pagina, «Stile per questo sito…».',words:['css aspetto tema',...styles],sig:styles,
        make:()=>styles.length?chips('sty-',styles.map(host=>['',host,host]),host=>act('removeSiteStyle',{host})):h('p',{class:'st-empty',text:'Nessuno stile.'})}]}];};

    const blocking=()=>{
      const bad=ab.state==='error',rejected=!!ab.lastCheck&&!ab.lastCheck.ok,busy=!!ab.updating;
      const title=busy?'Controllo le liste…':bad?'Liste non disponibili':ab.state==='loading'?'Preparo le liste…':rejected?'Ultimo aggiornamento scartato':`Liste del ${day(ab.updatedAt)}, verificate`;
      const desc=bad?String(ab.error||'Controlla la connessione e riprova.'):rejected?`${(ab.lastCheck.problems||[]).slice(0,3).join(' · ')}. Restano in uso le liste del ${day(ab.updatedAt)}.`
        :ab.autoUpdate?(ab.nextCheck?`Prossimo controllo il ${day(ab.nextCheck)}.`:'Si aggiornano da sole ogni giorno.'):'Solo quando premi «Aggiorna ora».';
      const out=[{title:'Blocco',rows:[
        sw('adon','Blocca pubblicità e tracker','Su tutti i siti. Un sito solo si cambia dallo scudo accanto all’indirizzo.',ab.enabled,enabled=>run('setAdblockEnabled',{enabled}),{words:'adblock annunci ublock tracciamento youtube'}),
        ab.enabled?button('adupd',title,desc,[...(ab.canRollback?[{t:`Torna a quelle del ${day(ab.prevDate)}`,ask:`Tornare alle liste del ${day(ab.prevDate)}?`,yes:'Torna indietro',run:()=>run('adblockRollback',{},'Tornato alle liste di prima.')}]:[]),
          {t:busy?'Controllo…':'Aggiorna ora',label:'Aggiorna ora le liste',main:bad||rejected,off:busy,run:()=>run('adblockUpdateNow',{},'Liste aggiornate e verificate.')}],{bad:(bad||rejected)&&!busy,words:'adblock filtri liste aggiornamento'}):null,
        ab.enabled?sw('adauto','Aggiorna ogni giorno','',ab.autoUpdate,enabled=>run('adblockSetAutoUpdate',{enabled}),{words:'adblock liste automatico'}):null],
        how:'Prima di usare un aggiornamento VARCO controlla che venga dagli indirizzi delle liste, che si legga senza errori e che nessun tipo perda più di metà delle regole. Le liste di prima restano come scorta.'}];
      if(!ab.enabled)return out;
      const exceptions=[...ab.exceptions.map(z=>({host:z.site,text:(z.mode==='off'?'Spento':'Compatibile')+' · '+z.untilText,t:'Togli',run:()=>run('adblockSiteMode',{host:z.site,mode:'normal'})})),
        ...ab.quiet.map(host=>({host,text:'Filtri tenuti, niente avvisi',t:'Riattiva gli avvisi',run:()=>run('adblockKeepFilters',{host,undo:true})}))];
      const load=async()=>{const r=await act('adblockLog');ui.log.items=r?.result?.log||[];refresh();};
      out.push({title:'Liste',rows:ab.lists.map(z=>sw('ls-'+z.id,z.label,z.desc+(z.rules?' · '+z.rules.toLocaleString('it-IT')+' regole':''),z.on,enabled=>run('adblockSetList',{list:z.id,enabled}),{words:'adblock filtri lista annunci'})),
        how:'In modalità compatibile si usano solo Pubblicità e Tracker, e solo per bloccare le richieste.'},
      {title:'Siti con eccezioni',rows:[{id:'adex',desc:'Dove il blocco è spento o più leggero.',words:['adblock whitelist escludi consentiti',...exceptions.map(z=>z.host)],sig:exceptions.map(z=>[z.host,z.text]),
        make:page=>page.list('adex',exceptions,{word:'siti',text:z=>z.host,empty:'Nessuna. Si aggiungono dallo scudo accanto all’indirizzo.',render:z=>item(page,'adex',z.host+z.t,z.host,z.text,[{t:z.t,label:`${z.t}: ${z.host}`,run:z.run}])})}]},
      {title:'Registro',rows:[{id:'adlog',desc:'Ultimi 2.000 eventi, solo su questo PC. Si cancellano dopo 7 giorni; in incognito non si scrive niente.',words:'adblock bloccati log eventi',sig:ui.log,make:page=>{
        if(!ui.log.items)return h('div',{},page.buttons('adlog',[{t:'Mostra il registro',run:load}]));
        const shown=ui.log.items.filter(z=>ui.log.filter==='all'||(ui.log.filter==='warn'?['warn','mode','upd'].includes(z.cat):z.cat===ui.log.filter)).slice(0,200);
        return h('div',{},h('div',{class:'st-tools'},page.select({f:'adf',label:'Tipo di evento',value:ui.log.filter,options:LOG_KINDS,set:v=>{ui.log.filter=v;refresh();}}),
          page.buttons('adlog',[{t:'Aggiorna',label:'Aggiorna il registro',run:load},{t:'Svuota',label:'Svuota il registro',off:!ui.log.items.length,run:async()=>{await act('adblockClearLog');ui.log.items=[];refresh();}}])),
          shown.length?h('ul',{class:'st-list st-log'},shown.map(z=>h('li',{},h('time',{text:new Date(z.t).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}),
            h('span',{class:'t'},h('b',{text:z.site||'—'}),h('span',{text:z.text||z.url,title:z.text||z.url})),
            h('span',{class:'st-chip',text:LOG_KINDS.find(k=>k[0]===z.cat)?.[1]||(z.cat==='upd'?'Liste':'Avviso')})))):h('p',{class:'st-empty',text:'Niente da mostrare.'}));}}]});
      return out;
    };

    const passwords=()=>{
      if(!p)return [];
      const n=p.entries.length,apart=(bw?.workspaces||[]).filter(w=>w.isolated).map(w=>w.name),old=p.mode==='varco';
      const list={id:'pwlist',label:'Elenco',words:'password salvate siti',sig:[p.entries,Object.keys(ui.pw)],make:page=>page.list('pwlist',p.entries,{word:'password',text:z=>z.host+' '+z.username,empty:'Nessuna password.',render:z=>{
        const secret=ui.pw[z.id];return item(page,'pwlist',z.id,z.host,z.username||'(senza nome utente)',[
          {t:secret!=null?'Nascondi':'Mostra',label:`${secret!=null?'Nascondi':'Mostra'} la password di ${z.host}`,run:async()=>{
            if(ui.pw[z.id]!=null){delete ui.pw[z.id];refresh();return;}
            const r=await act('passwordReveal',{id:z.id});if(!r?.result?.ok)return {bad:r?.result?.error||'Password non leggibile.'};
            ui.pw[z.id]=r.result.password;refresh();setTimeout(()=>{delete ui.pw[z.id];refresh();},30000);}}, // visibile 30 secondi, e mai dopo che esci
          {t:'Copia',label:`Copia la password di ${z.host}`,run:()=>run('passwordCopy',{id:z.id},'Copiata: resta negli appunti 30 secondi.')},
          {t:'Elimina',label:`Elimina la password di ${z.host}`,ask:`Eliminare la password di ${z.host}?`,run:()=>run('passwordDelete',{id:z.id},`Password di ${z.host} eliminata.`)}],h('code',{text:secret??'••••••••'}));}})};
      const out=[{title:n||old?'Bitwarden':'',rows:[
        button('bw',bw?.installed?'Bitwarden è installato':'Bitwarden non è installato',bw?.installed?'L’icona è nella barra in alto. Ctrl+Maiusc+L lo apre sulla pagina.':'Estensione ufficiale e gratuita, dal Chrome Web Store.',
          [bw?.installed?{t:'Apri Bitwarden',main:true,run:()=>run('bitwardenOpen')}:{t:'Installa Bitwarden',main:true,run:()=>run('bitwardenInstall',{},'Bitwarden installato.')}],{words:'password gestore login accesso credenziali'}),
        button('bwlinks','Vault web e app','Si aprono fuori da VARCO: i loro cookie non restano qui.',[{t:'Vault web ↗',run:()=>run('bitwardenWebVault')},{t:bw?.appInstalled?'App Bitwarden ↗':'Scarica l’app ↗',run:()=>run('bitwardenApp')}],{words:'bitwarden password'}),
        bw?.installed?null:sw('bwhint','Proponi Bitwarden nelle pagine di accesso','',bw?.hint,on=>run(on?'bitwardenHintOn':'bitwardenHintOff'),{words:'password'})],
        how:['VARCO non salva la master password né i dati del Vault, e tiene le pagine di Bitwarden fuori da cronologia, screenshot, JARVIS e schede da riaprire.',
          `Nei workspace con account separati${apart.length?` (${apart.join(', ')})`:''} Bitwarden è a parte: puoi entrarci con un altro account.`]}];
      if(old)out.push({title:'Password di VARCO',rows:p.available?[
        sw('pwsave','Proponi di salvare le password dopo un accesso','Cifrate con la protezione dati di Windows: solo il tuo account può leggerle.',p.enabled,enabled=>run('setPasswordSaving',{enabled})),
        button('pwimport','Importa da un altro browser','Da un file CSV di Chrome, Edge o Firefox.',[{t:'Importa…',label:'Importa password',run:()=>run('passwordImport',{},r=>`${r.added} nuove e ${r.updated} aggiornate${r.skipped?`, ${r.skipped} righe saltate`:''}.`)}],{words:'csv'}),
        p.never.length?{id:'pwnever',label:'Mai salvare per',sig:p.never,make:()=>chips('pn-',p.never.map(z=>['',z.host,z.origin]),origin=>act('passwordNeverRemove',{origin}))}:null,list]
        :[button('pwnone','Le password non si possono salvare su questo PC','La cifratura di Windows non è disponibile.',null)]});
      else if(n)out.push({title:'Password rimaste in VARCO',rows:[
        button('pwout',`${n} password in sola lettura`,p.exportedAt?`Esportate il ${day(p.exportedAt)}. Importale in Bitwarden (Vault web → Strumenti → Importa dati → «Bitwarden (csv)»), controlla, poi cancellale da qui.`
          :'VARCO non ne salva di nuove. Esportale per Bitwarden, poi cancellale da qui. Il file le contiene in chiaro: eliminalo dopo.',
          [{t:'Esporta per Bitwarden…',main:!p.exportedAt,run:()=>run('passwordExportBitwarden',{},r=>`${r.count} password esportate in ${r.file}. Importale in Bitwarden, poi elimina il file.`)},
            {t:'Cancella da VARCO…',off:!p.exportedAt,ask:`Cancellare ${n===1?'la password':`tutte le ${n} password`} da VARCO?`,yes:'Cancella tutte',run:()=>run('passwordDeleteAll')}],{words:'csv migrazione'}),list]});
      return out;
    };

    const phone=()=>{
      if(!l)return [];
      const where=!l.enabled||l.error?'Telefono e PC sulla stessa Wi-Fi.':l.listening?`In ascolto su ${l.hosts.join(', ')||'nessuna rete trovata'}, porta ${l.port}.`:'Avvio…';
      const relay=l.relay&&l.devices.length&&!l.relayOk?(l.relayError?`Non collegato a ${l.relayServer}: ${l.relayError}`:`Mi collego a ${l.relayServer}…`):`Le schede passano da ${l.relayServer}, cifrate.`;
      const seen=d=>(d.lastSeen?'visto '+x.ago(d.lastSeen):'mai visto')+(d.waiting?` · ${plural(d.waiting,'scheda','schede')} in attesa`:'');
      const out=[{title:'Collegamento',rows:[
        sw('linkon','Collegamento in casa',where,l.enabled,enabled=>run('linkSetEnabled',{enabled}),{words:'android smartphone cellulare sincronizza wifi rete'}),
        l.enabled&&l.error?button('linkstate','Il PC non riesce a mettersi in ascolto',`Motivo: ${l.error}`,[{t:'Riprova',main:true,run:()=>run('linkSetEnabled',{enabled:true})}],{bad:true,words:'telefono errore'}):null,
        l.enabled?sw('linkrelay','Anche fuori casa',relay,l.relay,enabled=>run('linkSetRelay',{enabled}),{words:'telefono internet ntfy'}):null],
        how:['In casa passa tutto sulla rete locale. Fuori casa le schede passano da ntfy.sh, un servizio pubblico che le tiene al massimo 12 ore: sono cifrate con la chiave del QR, quindi ntfy non può leggerle.','Dal telefono: Menu → Manda al PC, oppure Condividi → «Manda al PC» da qualunque app. Dal PC: tasto destro su una scheda o su una pagina → Manda a….',
          'Testo, foto e file passano solo sulla Wi-Fi di casa. Quelli dal telefono finiscono in Download\\VARCO dal telefono.',
          'La prima volta Windows chiede il permesso del firewall: consenti sulle reti private. Le password non si sincronizzano: sul telefono usa l’app Bitwarden.']}];
      if(l.enabled)out.push({title:'Telefoni',rows:[{id:'phones',words:['telefono abbina collega qr codice scollega dispositivi',...l.devices.map(d=>d.name)],sig:[l.devices.map(d=>[d.id,d.name,seen(d)]),l.pairing?.qr],make:page=>h('div',{},
        page.list('phones',l.devices,{word:'telefoni',text:d=>d.name,empty:'Nessun telefono collegato.',render:d=>item(page,'phones',d.id,d.name,seen(d),[{t:'Manda gli appunti',label:'Manda gli appunti a '+d.name,run:()=>run('linkSendClipboard',{device:d.id})},
          {t:'Manda un file…',label:'Manda un file a '+d.name,run:()=>run('linkSendFile',{device:d.id})},{t:'Scollega',label:'Scollega '+d.name,ask:`Scollegare «${d.name}»?`,run:()=>run('linkRemoveDevice',{id:d.id},`«${d.name}» scollegato.`)}])}),
        h('div',{class:'st-gap'},l.pairing?h('div',{class:'st-qr'},h('img',{src:l.pairing.qr,alt:'QR per collegare il telefono'}),h('div',{},h('b',{text:'Inquadra il QR con VARCO sul telefono'}),h('p',{text:'Menu → Collega al PC → Inquadra il QR, sulla stessa Wi-Fi. Vale 10 minuti.'}),
          h('div',{class:'st-chips'},page.buttons('phones',[{t:'Copia il codice',run:()=>run('linkCopyCode',{},'Codice copiato: sul telefono, Collega al PC → Incolla il codice.')},{t:'Annulla',run:()=>run('linkStopPairing')}],'qr'))))
          :h('div',{class:'st-chips'},page.buttons('phones',[{t:l.devices.length?'Collega un altro telefono':'Collega un telefono',main:!l.devices.length,run:()=>run('linkStartPairing')}],'add'))))}]});
      return out;
    };

    const addons=()=>[{title:'',rows:[
      button('extadd','Aggiungi un’estensione','Nel Chrome Web Store il pulsante «Aggiungi» funziona anche in VARCO.',[{t:'Apri il Chrome Web Store',main:!e.list.length,run:()=>run('openWebStore')},
        {t:'Da file…',label:'Installa da un file .crx o .zip',run:()=>run('extensionInstallFile',{},r=>r.name?`«${r.name}» installata.`:'')},
        {t:'Da cartella…',label:'Installa da una cartella',run:()=>run('extensionInstallFile',{folder:true},r=>r.name?`«${r.name}» installata.`:'')}],{words:'plugin addon componenti crx zip installa'}),
      {id:'exts',label:'Installate',words:['plugin addon rimuovi accesso ai siti',...e.list.map(z=>z.name)],sig:e.list,make:page=>page.list('exts',e.list,{word:'estensioni',text:z=>z.name,empty:'Nessuna estensione.',
        render:z=>item(page,'exts',z.id,`${z.name} ${z.version}${z.local?' · da file':''}`,z.description||z.id,[{t:'Rimuovi',label:'Rimuovi '+z.name,ask:`Rimuovere ${z.name}?`,run:()=>run('extensionRemove',{id:z.id},`«${z.name}» rimossa.`)}],
          [z.options?page.button({t:'Opzioni',f:'eo-'+z.id,label:'Opzioni di '+z.name,run:()=>act('extensionOptions',{id:z.id})}):null,
            z.siteAccess?page.select({f:'ex-'+z.id,label:'Siti su cui agisce '+z.name,value:z.siteAccess,options:[['all','Su tutti i siti'],['declared','Solo i siti dichiarati']],
              set:mode=>page.say('exts',run('extensionSetAccess',{id:z.id,mode},mode==='all'?`«${z.name}» ora agisce su tutti i siti.`:`«${z.name}» ora agisce solo sui siti dichiarati.`))}):null])})}],
      how:['Le icone compaiono accanto alla barra degli indirizzi. VARCO chiede sempre prima di installare.',
        'Alcune estensioni in Chrome agiscono su un sito solo quando clicchi la loro icona. VARCO non può concedere l’accesso un sito alla volta: «Su tutti i siti» funziona come in Chrome, «Solo i siti dichiarati» è più chiuso ma alcune potrebbero non fare nulla.',
        'Quelle che usano funzioni rare di Chrome possono funzionare solo in parte.']}];

    const games=()=>[
      {title:'',rows:[sw('watch','Rileva quando parte un gioco','VARCO propone il companion e la pagina del gioco.',s.gameWatcher,enabled=>run('setGameWatcher',{enabled}),{words:'steam avvio automatico game'})]},
      {title:'Posizione del companion',rows:[
        sel('cmon','Monitor','Per i giochi che non ne hanno uno scelto.',comp.displayId!=null?String(comp.displayId):'',[['','Principale'],...(s.displays||[]).map(d=>[String(d.id),d.label])],v=>companion({display:v?Number(v):null}),{words:'companion schermo gioco display'}),
        sel('cside','Lato','',comp.side==='custom'?'full':comp.side||'full',[['full','Tutto lo schermo'],['left','Metà sinistra'],['right','Metà destra'],['top','Metà in alto'],['bottom','Metà in basso'],['center','Al centro']],side=>companion({side}),{words:'companion gioco posizione'}),
        sel('csize','Dimensione','',comp.size||100,[[100,'100%'],[75,'75%'],[67,'2/3'],[60,'60%'],[50,'Metà'],[40,'40%'],[33,'1/3'],[25,'25%']],v=>companion({size:+v}),{words:'companion gioco'})],
        how:'VARCO riconosce il monitor anche se Windows gli cambia numero. Se non è collegato usa il principale. Dal companion, in F1, trovi «Apri sempre qui», «Sposta sull’altro monitor» e «Ricorda la posizione».'}];

    const jarvis=()=>[{title:'',rows:[
      sw('jarvison','Permetti a JARVIS di usare VARCO','Server MCP, solo su questo PC e con un token. Vale anche per altri client, come Claude Code.',s.jarvis.enabled,enabled=>run('setJarvisEnabled',{enabled}),{words:'mcp ia assistente intelligenza artificiale claude'}),
      sw('jarvisread','Può leggere il testo delle pagine','',s.jarvis.readPages,enabled=>run('setJarvisReadPages',{enabled}),{child:true,off:!s.jarvis.enabled,words:'mcp privacy'}),
      button('jarvispanel','Configurazione, token e attività','Nel pannello laterale di JARVIS.',[{t:'Apri il pannello JARVIS',run:()=>run('openSidePanel',{panel:'jarvis'})}],{words:'mcp strumenti rigenera'})]}];

    const startup=()=>[
      {title:'Avvio',rows:[
        sw('login','Avvia con Windows','Solo l’icona vicino all’orologio, nessuna finestra.',s.openAtLogin,enabled=>run('setOpenAtLogin',{enabled}),{words:'startup accensione automatico'}),
        sw('bg','Resta attivo quando chiudi le finestre','L’icona rimane vicino all’orologio.',s.runInBackground,enabled=>run('setRunInBackground',{enabled}),{words:'background tray area di notifica sfondo'}),
        button('defapp','Browser e file predefiniti','VARCO può aprire link, PDF, immagini, video, codice e modelli 3D. Si sceglie nelle impostazioni di Windows.',[{t:'Apri le App predefinite ↗',run:()=>run('openDefaultApps')}],{words:'default browser principale apri con'})]},
      {title:'Notifiche',rows:[{id:'toasts',desc:'Quelle spente restano nel centro notifiche. Le domande compaiono sempre.',words:['toast avvisi popup silenzia',...Object.values(s.toastLabels||{})],sig:s.toasts||{},
        make:()=>checks('to-',Object.entries(s.toastLabels||{}).map(([category,label])=>[category,label,s.toasts?.[category]!==false,enabled=>act('setToastCategory',{category,enabled})]))}]}];

    const updates=()=>{
      const now=u.current||s.versions.app,busy=['checking','downloading','installing'].includes(u.state),words='versione update novità';
      if(!u.supported)return [button('upd','VARCO '+now,'Gli aggiornamenti funzionano con VARCO installato, non avviato da npm start.',null,{words})];
      const [label,desc]={checking:['Controllo…','Guardo le versioni pubblicate su GitHub.'],downloading:[`Scarico VARCO ${u.version}`,`${u.percent||0}%`],
        ready:[`VARCO ${u.version} è pronta`,'Si installa riavviando. Schede e dati restano.'],installing:[`Installo VARCO ${u.version}`,'VARCO si chiude da solo fra poco.'],
        error:['Controllo non riuscito',`${u.error||'GitHub non risponde'}. La versione in uso è la ${now}.`]}[u.state]
        ||[u.state==='latest'?`VARCO ${now} è l’ultima versione`:'VARCO '+now,u.checkedAt?`Controllato ${x.ago(u.checkedAt)}.`:''];
      return [button('upd',label,desc,[...(u.page?[{t:'Novità',label:'Novità della versione',run:()=>run('navigate',{url:u.page})}]:[]),
          ...(u.state==='ready'?[{t:'Riavvia e aggiorna',main:true,run:()=>run('installUpdate')}]:[]),
          ...(busy||u.state==='ready'?[]:[{t:u.state==='error'?'Riprova':'Controlla ora',main:u.state==='error',run:()=>run('checkUpdates')}])],{bad:u.state==='error',words}),
        u.state==='ready'&&u.notes?{id:'updnotes',label:`Novità della ${u.version}`,words,sig:u.notes,make:()=>h('pre',{class:'st-notes',tabindex:'0',text:u.notes})}:null,
        sw('updauto','Controlla e scarica da solo','All’avvio e ogni 6 ore. Non installa mai senza di te.',u.auto,enabled=>run('setAutoUpdate',{enabled}),{words:'aggiornamenti automatico versione'})];
    };

    const importer=page=>{
      const im=ui.imp;
      const scan=async()=>{im.scanning=true;refresh();const r=await act('importScan');im.scanning=false;im.browsers=r?.ok?r.result?.browsers||[]:null;
        const first=im.browsers?.[0];im.pick=first?first.key+'|'+first.profiles[0].dir:'';im.ext=[];refresh();
        if(!r?.ok)return {bad:r?.error||'Ricerca dei browser non riuscita.'};};
      if(!im.browsers)return h('div',{},page.buttons('import',[{t:im.scanning?'Cerco i browser…':'Cerca i browser installati',off:im.scanning,run:scan}]));
      const close=()=>{im.browsers=null;refresh();};
      if(!im.browsers.length)return h('div',{},h('p',{class:'st-empty',text:'Nessun browser trovato su questo PC.'}),h('div',{class:'st-chips'},page.buttons('import',[{t:'Cerca di nuovo',run:scan},{t:'Chiudi',run:close}])));
      const [browser,profile]=im.pick.split('|'),prof=im.browsers.find(b=>b.key===browser)?.profiles.find(z=>z.dir===profile);
      const found=prof?.extensions||[],store=found.filter(z=>z.store==='chrome'&&!z.installed),have=found.filter(z=>z.store==='chrome'&&z.installed),other=found.filter(z=>z.store!=='chrome'),names=list=>list.map(z=>z.name).join(', ');
      const go=async()=>{im.running=true;refresh();const r=await act('importRun',{browser,profile,...im.parts,extensions:im.ext});Object.assign(im,{running:false,browsers:null,ext:[]});refresh();
        return r?.result?.ok?'Fatto: '+r.result.summary.join(' · ')+'.':{bad:r?.result?.error||r?.error||'Importazione non riuscita.'};};
      return h('div',{},h('div',{class:'st-tools'},page.select({f:'impb',label:'Da quale browser',value:im.pick,options:im.browsers.flatMap(b=>b.profiles.map(z=>[b.key+'|'+z.dir,b.profiles.length>1?`${b.label} · ${z.name}`:b.label])),set:v=>{im.pick=v;im.ext=[];refresh();}})),
        prof?checks('ip-',[['bookmarks',`Preferiti (${prof.bookmarks})`],['search',`Motore di ricerca (${prof.search||'non riconosciuto'})`],['startup',`Pagine di avvio, nei link della Home (${prof.startup})`]]
          .map(([k,label])=>[k,label,im.parts[k],on=>{im.parts[k]=on;refresh();}])):null,
        store.length?h('p',{class:'st-kicker',text:'Estensioni'}):null,
        store.length?checks('ie-',store.map(z=>[z.id,z.name+(z.enabled?'':' (spenta in quel browser)'),im.ext.includes(z.id),on=>{im.ext=on?[...im.ext,z.id]:im.ext.filter(i=>i!==z.id);refresh();}])):null,
        have.length?h('p',{class:'st-kicker',text:`Già in VARCO: ${names(have)}.`}):null,
        other.length?h('p',{class:'st-kicker',text:`Non disponibili, perché non sono del Chrome Web Store: ${names(other)}.`}):null,
        h('div',{class:'st-chips st-gap'},page.buttons('import',[{t:im.running?'Importo…':'Importa',main:true,off:im.running||!prof||(!Object.values(im.parts).some(Boolean)&&!im.ext.length),run:go},{t:'Annulla',off:im.running,run:close}])));
    };

    const data=()=>[
      {title:'Aggiornamenti',rows:updates()},
      {title:'Importa da un altro browser',rows:[{id:'import',desc:'Preferiti, estensioni, motore e pagine di avvio da Chrome, Edge, Opera, Brave o Vivaldi.',words:'chrome edge opera brave vivaldi preferiti segnalibri migrazione',sig:ui.imp,make:importer}],
        how:['Le password non si possono leggere da altri browser: esportale come CSV dal browser di origine e importale in Bitwarden. Il browser di origine non viene modificato.',
          'Alcune estensioni usano funzioni di Chrome che VARCO non ha ancora: si installano, ma possono restare ferme. In quel caso toglile da Estensioni.']},
      {title:'Backup',rows:[
        button('backup','Copia dei dati','Workspace, preferiti, cronologia, giochi, permessi e impostazioni. Non contiene segreti dei progetti né password.',[{t:'Esporta…',label:'Esporta i dati',run:()=>run('exportData',{},r=>'Backup salvato: '+r.file)},{t:'Importa…',label:'Importa un backup',run:()=>run('importData')}],{words:'esporta importa salvataggio ripristina json'}),
        button('folder','Cartella dei dati',s.dataFolder,[{t:'Apri la cartella',run:()=>run('showDataFolder')}],{words:'file profilo percorso'})]},
      {title:'Guida',rows:[
        button('tour','Tour di VARCO','3–5 minuti sui pulsanti veri. Esc lo chiude e riprende da lì.',tourButtons('tour','Inizia il tour','Ripeti il tour'),{words:'tutorial aiuto imparare'}),
        button('setup','Setup iniziale','Workspace, tema, telefono, JARVIS e preferiti. Circa 1 minuto.',tourButtons('setup','Apri il setup','Ripeti il setup'),{words:'tutorial primo avvio configurazione'}),
        sw('hints','Suggerimenti la prima volta',s.tour?.never?'«Non mostrare più» è attivo: tour e suggerimenti restano spenti finché non riapri il tour o il setup.':'Una breve spiegazione quando usi una funzione nuova.',
          s.tour?.hints!==false&&!s.tour?.never,on=>run('tourEvent',{type:'hints',on}),{off:!!s.tour?.never,words:'tutorial consigli aiuto'})]},
      {title:'Informazioni',rows:[
        button('about','VARCO '+s.versions.app,`Electron ${s.versions.electron} · Chromium ${s.versions.chrome} · ${s.errors?plural(s.errors,'errore','errori'):'nessun errore'} in questa sessione.`,
          [{t:'Copia la diagnostica',run:()=>run('copyDiagnostics',{},'Copiata negli appunti. Non contiene token né segreti.')}],{words:'versione errori memoria supporto'})]}];

    const groups={aspetto:look,finestra:frame,ricerca:searching,schede:tabs,siti:sites,blocco:blocking,password:passwords,telefono:phone,estensioni:addons,giochi:games,jarvis,avvio:startup,dati:data};
    const status=R.summaries(st,x.ago),bad=R.problems(st);
    return R.CATEGORIES.map(c=>({...c,status:status[c.id],problems:bad.filter(b=>b.id===c.id),groups:groups[c.id](),
      lead:c.id==='telefono'?'Manda le schede dal telefono al PC e viceversa. I preferiti si sincronizzano da soli sulla stessa Wi-Fi.':'',
      notice:c.id==='aspetto'&&a.workspacePreset?{text:`«${ws}» ha un suo preset, ${wsPreset}. Colori e sfondo scelti qui valgono per gli altri workspace.`,
        buttons:[{t:`Usa lo stesso aspetto anche in «${ws}»`,run:()=>run('setWorkspacePreset',{preset:''})}]}:null}));
  }

  if(typeof module!=='undefined'&&module.exports)module.exports={settingsRows};
  else root.settingsRows=settingsRows;
})(typeof window!=='undefined'?window:globalThis);
