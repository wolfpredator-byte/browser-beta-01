'use strict';
/* Tutte le impostazioni della nuova pagina, con dati finti. Le regole di temi e colori sono quelle vere
   (lib/appearance-rules.cjs). Le scelte cambiano davvero lo stato `S`, quindi si può provare tutto. */
(function(root){
  const A=root.module.exports,h=SettingsPage.h;
  const plural=(n,a,b)=>`${n.toLocaleString('it-IT')} ${n===1?a:b}`;
  const HOSTS='github.com discord.com google.com steamcommunity.com reddit.com amazon.it netflix.com twitch.tv notion.so figma.com nexusmods.com epicgames.com paypal.com ilpost.it poste.it spotify.com youtube.com light.gg linkedin.com openai.com'.split(' ');
  const PERMS={camera:'Fotocamera',microphone:'Microfono',notifications:'Notifiche',geolocation:'Posizione','clipboard-read':'Lettura degli appunti'};

  function fresh(){return {ap:A.defaultAppearance(),motion:'auto',ws:'Personale',wsPreset:'',wsWall:'',presets:[{name:'Notte in gioco',ap:{...A.defaultAppearance(),theme:'ember'}}],
    layout:{tabs:'bottom',sidebar:'left',merge:true,compact:false,edge:'medio'},home:{hero:true,search:true,enter:true,background:true,hover:true},
    engine:'google',bangs:[{key:'lg',label:'light.gg'}],sugg:true,launcher:true,hotkey:'Control+Alt+Space',profiles:[['Destiny 2',6],['Photoshop',4]],
    sleep:30,tabAnim:true,pip:true,archive:false,archiveDays:7,group:false,
    history:1284,styles:['reddit.com','ilpost.it'],perms:[['https://discord.com',{microphone:'allow',notifications:'allow',camera:'deny'}],['https://maps.google.com',{geolocation:'allow'}],['https://ilpost.it',{notifications:'deny'}]],
    apps:[['store.steampowered.com','steam'],['discord.com','discord'],['epicgames.com','com.epicgames.launcher']],
    ad:{on:true,auto:true,lists:{ads:true,trk:true,ck:true,soc:false,fix:true},ex:[['twitch.tv','Compatibile · sempre'],['poste.it','Spento · fino alle 18:20']],log:null,filter:'all',rejected:false},
    bw:true,bwHint:true,pw:[],pwExported:false,pwShown:{},
    link:{on:true,relay:true,error:'',pairing:false,devices:[['Pixel 8','visto 4 minuti fa']]},
    ext:[['uBlock Origin Lite','2026.12.1','Blocca gli annunci con le regole di Chrome','all',true],['Dark Reader','4.9.110','Tema scuro per tutti i siti','all',true],['SteamDB','4.20','Prezzi e dati nelle pagine di Steam','declared',false]],
    watch:true,comp:{mon:'',side:'full',size:100},jarvis:false,jarvisRead:true,
    bg:true,login:false,toasts:{download:true,sito:true,jarvis:true,sistema:true},
    upd:'latest',updAuto:true,hints:true,imp:null,impParts:{bookmarks:true,search:false,startup:false},impExt:[]};}

  const LAYOUTS={classico:['Classico','bottom','left',true],'schede-alto':['Schede in alto','top','left',true],colonna:['Colonna unica','left','left',true],'icone-colonna':['Icone e colonna','left','left',false],
    'workspace-basso':['Workspace in basso','left','bottom',true],destra:['Tutto a destra','right','right',true],'barra-unica':['Una barra sola','bottom','bottom',true]};
  const SIDES=[['bottom','In basso'],['top','In alto'],['left','A sinistra'],['right','A destra']];
  const BANGS={yt:'YouTube',w:'Wikipedia',we:'Wikipedia (inglese)',gh:'GitHub',r:'Reddit',a:'Amazon',m:'Google Maps',i:'Google Immagini',tr:'Google Traduttore',so:'Stack Overflow',npm:'npm',mdn:'MDN',x:'X',tw:'Twitch'};
  const LISTS=[['ads','Pubblicità','EasyList, uBlock filters, Peter Lowe',112840],['trk','Tracker','EasyPrivacy, uBlock privacy',58210],['ck','Banner dei cookie','EasyList Cookie, uBlock cookie',28826],['soc','Social e fastidi','Pulsanti social, popup, «iscriviti»',31044],['fix','Correzioni per siti','Sistemano i siti che il blocco rompe',2310]];
  const LOG=[['16:02:11','youtube.com','googlevideo.com/ads/stats','ads'],['16:01:58','reddit.com','events.redditmedia.com/v1','trk'],['16:01:40','ilpost.it','iubenda.com/cookie_solution.js','ck'],['16:00:03','twitch.tv','Passato a modalità compatibile','warn'],['15:58:27','amazon.it','amazon-adsystem.com/aax2/apstag.js','ads'],['15:57:12','github.com','collector.github.com/collect','trk']];
  const KINDS=[['all','Tutti'],['ads','Pubblicità'],['trk','Tracker'],['ck','Cookie'],['soc','Social'],['warn','Avvisi']];

  function scenario(name){
    const S=fresh();
    if(name==='fix'){S.link.error='la porta 47800 è già usata da un altro programma';S.ad.rejected=true;S.upd='error';}
    if(name==='many'){
      S.pw=Array.from({length:120},(_,i)=>[(i>=HOSTS.length?`account${i}.`:'')+HOSTS[i%HOSTS.length],i===7?'':['wolfpredator','nobel.gaming','wolf_dev'][i%3]+(i>=HOSTS.length?i:'')]);
      S.perms=Array.from({length:40},(_,i)=>['https://'+(i>=HOSTS.length?'app.':'')+HOSTS[i%HOSTS.length],{[Object.keys(PERMS)[i%5]]:i%3?'allow':'deny',...(i%4?{}:{notifications:'deny'})}]);
      S.ext=Array.from({length:25},(_,i)=>[['Dark Reader','SteamDB','Traduttore','Violentmonkey','Wappalyzer'][i%5]+(i>4?' '+i:''),`${1+i%4}.${i}`,'Descrizione dell’estensione, a volte molto lunga e poco utile da leggere per intero qui','all',i%2===0]);
      S.ad.ex=Array.from({length:14},(_,i)=>[HOSTS[i],i%2?'Compatibile · sempre':'Spento · sempre']);S.history=9921;
      S.link.devices=[['Pixel 8','visto 4 minuti fa'],['Galaxy Tab','visto 3 giorni fa'],['Telefono con un nome davvero lunghissimo di prova','mai visto · 2 schede in attesa']];}
    if(name==='empty'){Object.assign(S,{bw:false,ext:[],perms:[],apps:[],styles:[],bangs:[],profiles:[],presets:[],history:0});S.ad.ex=[];S.link.devices=[];}
    if(name==='ws'){S.ws='Gaming';S.wsPreset='theme:ember';}
    return S;
  }

  /** Categorie → gruppi → righe. `say` mostra un messaggio per le azioni che qui non si possono fare davvero. */
  function build(S,set,say){
    const a=S.ap,ap=(k,v)=>set(()=>{a[k]=v;}),wall=(k,v)=>set(()=>{a.wallpaper={...a.wallpaper,[k]:v};});
    const T=A.THEMES,theme=T[a.theme],mode={scuro:'scuro',chiaro:'chiaro',oled:'OLED'}[a.mode];
    const url=p=>'../../../'+p;
    const sw=(id,label,desc,get,fn,x={})=>({id,kind:'switch',label,desc,value:get,set:v=>set(()=>fn(v)),...x});
    const sel=(id,label,desc,value,options,fn,x={})=>({id,kind:'select',label,desc,value,options,set:v=>set(()=>fn(v)),...x});
    const act=(id,label,desc,buttons,x={})=>({id,kind:'act',label,desc,buttons,...x});
    const todo=t=>()=>{say(t);};
    const del=(list,i)=>set(()=>{list.splice(i,1);});
    const custom=!!(a.accent||a.accent2);
    const card=(key,label,on,bg,run,extra)=>h('button',{class:'st-card','data-f':key,'aria-pressed':String(on),onclick:run},bg,h('span',{text:label},extra));
    const thumb=(img,top)=>{const n=h('span');n.style.backgroundImage=img;if(top){n.style.backgroundSize='165%';n.style.backgroundPosition='50% 0';}return n;};
    const mini=([,t,s,m])=>{const n=h('span',{class:'st-mini'}),v=x=>x==='left'||x==='right',add=(c,side,size,off=0)=>{const b=h('b',{class:c});b.style[side]=off+'%';
        if(v(side)){b.style.top='14%';b.style.bottom=0;b.style.width=size+'%';}else{b.style.left=0;b.style.right=0;b.style.height=size+'%';}n.append(b);};
      if(t===s&&(m||!v(t)))add('t',t,v(t)?26:13);else if(t===s){add('',s,9);add('t',t,22,9);}else{add('',s,v(s)?9:11);add('t',t,v(t)?22:11);}
      n.append(h('b',{class:'top'}));return n;};
    const L=S.layout,layout=Object.entries(LAYOUTS).find(([,[,t,s,m]])=>t===L.tabs&&s===L.sidebar&&(t!==s||m===L.merge||!['left','right'].includes(t)))?.[0];
    const checks=(id,entries)=>h('div',{class:'st-checks'},entries.map(([k,label,on,fn])=>h('label',{},h('input',{class:'st-ck',type:'checkbox','data-f':id+k,checked:on,onchange:e=>set(()=>fn(e.target.checked))}),label)));
    const chips=(id,items,rm)=>h('div',{class:'st-chips'},items.map(([k,label,fix],i)=>h('span',{class:'st-chip'+(fix?'':' rm')},k?h('code',{text:k}):null,label,fix?null:h('button',{class:'st-x','data-f':id+i,'aria-label':`Togli ${label}`,title:'Togli',text:'×',onclick:()=>rm(i)}))));
    const item=(p,id,key,title,small,buttons,more)=>h('li',{},h('span',{class:'t'},h('b',{text:title,title}),small?h('small',{text:small,title:small}):null),more,buttons.length?h('span',{class:'st-ctl'},p.buttons(id,buttons,key)):null);
    const wallNow={default:theme.assets?'Dal preset '+theme.label:'VARCO',image:'La tua immagine',gradient:'Generato · '+A.GRADIENTS[a.wallpaper.gradient],none:'Tinta unita'}[a.wallpaper.kind];
    const wsName=S.wsPreset.startsWith('theme:')?T[S.wsPreset.slice(6)].label:S.wsPreset.slice(5);
    const lists=LISTS.filter(l=>S.ad.lists[l[0]]&&l[0]!=='fix').reduce((n,l)=>n+l[3],0),sides=L.tabs===L.sidebar&&['left','right'].includes(L.tabs);

    return [
    {id:'aspetto',title:'Aspetto',icon:'logo',status:[custom?'Colori tuoi':theme.label,'tema '+mode].join(' · '),
      notice:S.wsPreset?{text:`«${S.ws}» ha un suo preset, ${wsName}. Colori e sfondo scelti qui valgono per gli altri workspace.`,buttons:[{t:`Usa lo stesso aspetto anche in «${S.ws}»`,run:()=>set(()=>{S.wsPreset='';})}]}:null,
      groups:[
      {title:'Tema e colori',rows:[
        {id:'mode',kind:'seg',label:'Tema',words:'dark light notte giorno nero modalità chiara scura',value:a.mode,options:[['scuro','Scuro'],['chiaro','Chiaro'],['oled','OLED']],set:v=>ap('mode',v)},
        {id:'theme',label:'Preset',desc:'Colori, sfondo, logo e icona della finestra insieme.',words:['tema','skin','grafica',...Object.values(T).filter(t=>t.group==='preset').map(t=>t.label)],sig:[a.theme,custom],make:()=>h('div',{class:'st-cards'},Object.entries(T).filter(([,t])=>t.group==='preset').map(([id,t])=>
          card('th-'+id,t.label,a.theme===id&&!custom,thumb(`url(${url(A.themeAssets(id).thumb)})`,!!t.assets),()=>set(()=>{Object.assign(a,{theme:id,accent:'',accent2:''});a.wallpaper.kind='default';}),[t.accent,t.accent2].map(c=>{const i=h('i');i.style.background=c;return i;}))))},
        {id:'tint',label:'Tinte',desc:'Cambiano solo i colori: lo sfondo resta quello che hai.',words:Object.values(T).filter(t=>t.group!=='preset').map(t=>t.label),sig:[a.theme,custom],make:()=>h('div',{class:'st-cards tint'},Object.entries(T).filter(([,t])=>t.group!=='preset').map(([id,t])=>{
          const i=h('i');i.style.background=t.accent;return h('button',{class:'st-tint','data-f':'ti-'+id,'aria-pressed':String(a.theme===id&&!custom),onclick:()=>set(()=>Object.assign(a,{theme:id,accent:'',accent2:''}))},i,t.label);}))},
        {id:'accent',kind:'color',label:'Colore d’accento',desc:a.accent?'Scelto da te.':'Quello del tema.',words:'colori evidenziazione',value:a.accent||theme.accent,reset:!!a.accent,set:v=>ap('accent',v)},
        {id:'accent2',kind:'color',label:'Secondo colore',desc:a.accent2?'Scelto da te.':'Quello del tema.',words:'colori sfumature',value:a.accent2||theme.accent2||'#6fd3ff',reset:!!a.accent2,set:v=>ap('accent2',v)},
        act('pickcolors','Prendi i colori dallo sfondo','Ricava i due colori dall’immagine in uso.',[{t:'Prendi i colori',run:()=>{set(()=>Object.assign(a,{accent:'#e0607f',accent2:'#5fb7d6'}));return 'Colori presi: #e0607f e #5fb7d6.';}}],{words:'palette immagine accento'}),
        sel('wspreset',`Preset di «${S.ws}»`,'Un workspace può avere un aspetto tutto suo.',S.wsPreset,[['','Come gli altri workspace'],...Object.entries(T).map(([k,t])=>['theme:'+k,t.label]),...S.presets.map(p=>['user:'+p.name,p.name+' (tuo)'])],v=>{S.wsPreset=v;},{words:'tema workspace diverso'})]},
      {title:'Sfondo',rows:[
        act('wall','Sfondo di tutti i workspace',wallNow,[{t:'Scegli un’immagine…',run:()=>{set(()=>{a.wallpaper.kind='image';});return 'Nell’anteprima non si aprono file: faccio finta che tu abbia scelto un’immagine.';}},{t:'Quello del preset',run:()=>wall('kind','default')},{t:'Nessuno',run:()=>wall('kind','none')}],{words:'wallpaper background immagine foto tinta unita'}),
        {id:'grad',label:'Sfondi generati',desc:'Sfumature con i colori del tema.',words:['gradiente','wallpaper',...Object.values(A.GRADIENTS)],sig:[a.wallpaper.kind,a.wallpaper.gradient,a.theme,a.accent,a.accent2,a.mode],make:()=>h('div',{class:'st-cards'},Object.entries(A.GRADIENTS).map(([g,label])=>
          card('gr-'+g,label,a.wallpaper.kind==='gradient'&&a.wallpaper.gradient===g,thumb(A.gradientWallpaper(g,a.accent||theme.accent,a.accent2||theme.accent2||'#6fd3ff',theme.bg)),()=>set(()=>Object.assign(a.wallpaper,{kind:'gradient',gradient:g})))))},
        act('wallws',`Solo «${S.ws}»`,S.wsWall||'Come gli altri workspace.',[{t:'Scegli un’immagine…',run:()=>set(()=>{S.wsWall='nebulosa.jpg';})},...(S.wsWall?[{t:'Togli',run:()=>set(()=>{S.wsWall='';})}]:[])],{words:'sfondo workspace wallpaper'}),
        {id:'blur',kind:'range',label:'Sfocatura',words:'sfondo blur',value:a.wallpaper.blur,min:0,max:40,unit:' px',set:v=>wall('blur',v)},
        {id:'bright',kind:'range',label:'Luminosità',words:'sfondo scurire brightness',value:a.wallpaper.brightness,min:20,max:100,unit:'%',set:v=>wall('brightness',v)},
        {id:'grain',kind:'range',label:'Grana',desc:'Un velo di rumore, come una pellicola.',words:'sfondo',value:a.grain,min:0,max:100,unit:'%',set:v=>ap('grain',v)}],
        how:'VARCO copia l’immagine nella sua cartella dei dati: puoi spostare o cancellare l’originale.'},
      {title:'Testo e movimento',rows:[
        {id:'scale',kind:'range',label:'Dimensione del testo',desc:'Pannelli, Home e Impostazioni. Le pagine web hanno il loro zoom: Ctrl e +.',words:'zoom grande piccolo ingrandire font',value:a.fontScale,min:85,max:130,unit:'%',set:v=>ap('fontScale',v)},
        sel('font','Carattere','',a.font,Object.entries(A.FONTS).map(([k,f])=>[k,f.label]),v=>{a.font=v;},{words:'font tipografia'}),
        {id:'density',kind:'seg',label:'Densità',desc:'Quanto spazio c’è tra le righe.',words:'compatto spaziatura',value:a.density,options:[['compatta','Compatta'],['normale','Normale'],['ariosa','Ariosa']],set:v=>ap('density',v)},
        sel('motion','Animazioni','',S.motion,[['auto','Come Windows'],['full','Complete'],['reduced','Ridotte'],['off','Spente']],v=>{S.motion=v;},{words:'movimento effetti transizioni'}),
        {id:'glass',kind:'range',label:'Opacità delle barre',desc:'Più bassa: lo sfondo si vede attraverso.',words:'trasparenza vetro',value:a.glass,min:0,max:90,unit:'%',set:v=>ap('glass',v)},
        {id:'radius',kind:'range',label:'Angoli delle pagine',words:'arrotondati bordi',value:a.radius,min:0,max:20,unit:' px',set:v=>ap('radius',v)}]},
      {title:'I tuoi preset',rows:[
        {id:'mine',desc:'Salvano colori, sfondo, testo, angoli e densità. Al massimo 30.',label:'Preset salvati',words:'tema salvare esportare importare skin',sig:S.presets.map(p=>p.name),make:p=>h('div',{},p.list('mine',S.presets,{text:x=>x.name,empty:'Ancora nessuno. Regola l’aspetto come ti piace e salvalo qui sotto.',render:x=>item(p,'mine',x.name,x.name,'',[
            {t:'Usa',run:()=>{set(()=>{S.ap=structuredClone(x.ap);});return `«${x.name}» in uso.`;}},{t:'Aggiorna',run:()=>{x.ap=structuredClone(a);return `«${x.name}» aggiornato con l’aspetto di adesso.`;}},
            {t:'Elimina',ask:`Eliminare «${x.name}»?`,yes:'Elimina',run:()=>del(S.presets,S.presets.indexOf(x))}])}),
          h('form',{class:'st-form',style:'margin-top:8px',onsubmit:e=>{e.preventDefault();const i=e.target.querySelector('input'),name=i.value.trim();if(!name)return;e.target.reset();set(()=>S.presets.push({name,ap:structuredClone(a)}));p.note('mine',`Preset «${name}» salvato.`);}},
            h('input',{class:'st-in',type:'text',placeholder:'Nome del nuovo preset','aria-label':'Nome del nuovo preset',maxlength:40,'data-f':'mine-name'}),h('button',{class:'st-btn',text:'Salva l’aspetto di adesso'})))},
        act('presetfile','Su file','Comprende gli sfondi: puoi portarlo su un altro PC.',[{t:'Importa…',run:todo('Apre la finestra per scegliere un file di preset.')},{t:'Esporta…',off:!S.presets.length,run:todo('Chiede dove salvare i tuoi preset.')}],{words:'preset importa esporta backup tema'}),
        act('resetlook','Aspetto predefinito','Riporta colori, sfondo, testo e Home a com’erano. I tuoi preset e gli sfondi dei workspace restano.',[{t:'Ripristina…',ask:'Tornare all’aspetto di VARCO?',yes:'Ripristina',run:()=>{set(()=>{S.ap=A.defaultAppearance();S.home={...S.home,hero:true,search:true};});return 'Aspetto ripristinato.';}}],{words:'reset tornare default'})]}]},

    {id:'finestra',title:'Finestra e Home',icon:'sidebar-toggle',gap:true,status:(layout?LAYOUTS[layout][0]:'Su misura')+(L.compact?' · compatta':''),groups:[
      {title:'Disposizione',rows:[
        {id:'layout',label:'Pronte',desc:'In colore le schede, in grigio la barra laterale.',words:['barre','posizione','verticali',...Object.values(LAYOUTS).map(l=>l[0])],sig:[layout],make:()=>h('div',{class:'st-cards'},Object.entries(LAYOUTS).map(([id,l])=>card('la-'+id,l[0],layout===id,mini(l),()=>set(()=>Object.assign(L,{tabs:l[1],sidebar:l[2],merge:l[3]})))))},
        sel('tabside','Schede','',L.tabs,SIDES,v=>{L.tabs=v;},{words:'barra posizione lato verticali'}),
        sel('barside','Barra laterale','Workspace e strumenti.',L.sidebar,SIDES,v=>{L.sidebar=v;},{words:'posizione lato'}),
        sides?sw('merge','Una colonna sola','Workspace in alto, schede al centro, strumenti in basso.',L.merge,v=>{L.merge=v;},{child:true,words:'unisci arc zen'}):null]},
      {title:'Modalità compatta',rows:[
        sw('compact','Pagina a tutta finestra','Le barre compaiono quando porti il mouse sul bordo. Ctrl+Maiusc+K.',L.compact,v=>{L.compact=v;},{words:'compatta nascondi barre schermo intero'}),
        sel('edge','Bordo che le richiama','',L.edge,[['stretto','Stretto (3 px)'],['medio','Medio (12 px)'],['ampio','Ampio (24 px)']],v=>{L.edge=v;},{child:true,off:!L.compact,words:'compatta'})]},
      {title:'Pulsanti visibili',rows:Object.entries(A.HIDEABLE).map(([k,list])=>({id:'btn-'+k,label:k==='sidebar'?'Barra laterale':'Barre in alto e in basso',desc:k==='sidebar'?'Quelli che nascondi restano in F1 e nelle scorciatoie.':'',words:['icone','nascondi','mostra',...Object.values(list)],sig:a.hidden,
        make:()=>checks('bt',Object.entries(list).map(([id,label])=>[id,label,!a.hidden.includes(id),v=>{a.hidden=v?a.hidden.filter(x=>x!==id):[...a.hidden,id];}]))}))},
      {title:'Home',rows:[
        act('homeedit','Riquadri e widget','Link, progetti, meteo, note, orologio: si aggiungono, spostano e tolgono sulla Home.',[{t:'Personalizza la Home',run:todo('Apre la Home in modalità Personalizza.')}],{words:'widget orologio meteo link rapidi cartelle jarvis pannello workspace pagina iniziale'}),
        sw('hhero','Logo e motto','',S.home.hero,v=>{S.home.hero=v;},{words:'home'}),sw('hsearch','Casella di ricerca','',S.home.search,v=>{S.home.search=v;},{words:'home'}),
        {id:'homefx',label:'Animazioni della Home',words:'movimento effetti sfondo animato',sig:S.home,make:()=>checks('hm',[['enter','Entrata dei riquadri'],['background','Sfondo animato'],['hover','Al passaggio del mouse']].map(([k,l])=>[k,l,S.home[k],v=>{S.home[k]=v;}]))}]}]},

    {id:'ricerca',title:'Ricerca e comandi',icon:'search',status:{google:'Google',duckduckgo:'DuckDuckGo',bing:'Bing',brave:'Brave Search',startpage:'Startpage',ecosia:'Ecosia'}[S.engine]+(S.launcher?' · launcher acceso':' · launcher spento'),groups:[
      {title:'Barra degli indirizzi',rows:[
        sel('engine','Motore di ricerca','Per le frasi scritte nella barra e nella Home.',S.engine,[['google','Google'],['duckduckgo','DuckDuckGo'],['bing','Bing'],['brave','Brave Search'],['startpage','Startpage'],['ecosia','Ecosia']],v=>{S.engine=v;},{words:'cercare predefinito'}),
        {id:'bangs',label:'Scorciatoie di ricerca',desc:'Scrivi «!yt gatti» per cercare direttamente su quel sito.',words:['bang','chiave',...Object.values(BANGS)],sig:S.bangs,make:p=>h('div',{},chips('bang',[...Object.entries(BANGS).map(([k,l])=>['!'+k,l,true])]),
          S.bangs.length?h('div',{style:'margin-top:8px'},chips('mybang',S.bangs.map(b=>['!'+b.key,b.label]),i=>del(S.bangs,i))):null,
          h('form',{class:'st-form',style:'margin-top:12px',onsubmit:e=>{e.preventDefault();const [k,l,u]=[...e.target.querySelectorAll('input')].map(i=>i.value.trim()),key=k.replace(/^!/,'').toLowerCase();
              if(!/^[a-z0-9]{1,12}$/.test(key)||!/^https:\/\/\S+$/.test(u)||!u.includes('%s'))return p.note('bangs','Serve una chiave di lettere o numeri e un indirizzo https con %s al posto del testo cercato.',true);
              if(BANGS[key])return p.note('bangs',`!${key} esiste già.`,true);e.target.reset();set(()=>S.bangs.push({key,label:l||key}));p.note('bangs',`!${key} aggiunta.`);}},
            h('input',{class:'st-in',type:'text',placeholder:'Chiave, es. lg','aria-label':'Chiave','data-f':'bk'}),h('input',{class:'st-in',type:'text',placeholder:'Nome, es. light.gg','aria-label':'Nome','data-f':'bl'}),h('input',{class:'st-in wide',type:'text',placeholder:'https://…?q=%s','aria-label':'Indirizzo con %s al posto del testo','data-f':'bu'}),h('button',{class:'st-btn',text:'Aggiungi'})))}]},
      {title:'Command center',rows:[sw('sugg','Suggerimenti dal motore di ricerca','Dopo 2 lettere manda al motore quello che scrivi. Indirizzi e percorsi non partono mai.',S.sugg,v=>{S.sugg=v;},{words:'f1 web privacy suggest ctrl+shift+p'})]},
      {title:'Launcher',rows:[
        sw('launcher','Launcher anche fuori da VARCO','Con una scorciatoia, sul desktop e nei giochi.',S.launcher,v=>{S.launcher=v;},{words:'anello fast link globale'}),
        sel('hotkey','Scorciatoia','',S.hotkey,[['Control+Alt+Space','Ctrl + Alt + Spazio'],['Alt+Shift+Space','Alt + Maiusc + Spazio'],['Control+Shift+Space','Ctrl + Maiusc + Spazio']],v=>{S.hotkey=v;},{child:true,off:!S.launcher,words:'launcher tasti hotkey combinazione'}),
        S.profiles.length?{id:'profiles',label:'Profili per programma',desc:'Ognuno ha i suoi fast link. Si creano dal launcher con F2.',words:'launcher giochi',sig:S.profiles,make:()=>chips('prof',S.profiles.map(([n,c])=>['',`${n} · ${c}`]),i=>del(S.profiles,i))}:null],
        how:['La prima pressione apre l’anello con i fast link del programma in primo piano; sul desktop, quelli generali.','La seconda apre il command center, lo stesso di F1, sulla finestra di VARCO usata per ultima. Nell’anello i tasti 1–8 aprono i posti ed Esc chiude.']}]},

    {id:'schede',title:'Schede',icon:'tabs',status:[S.sleep?`Sospese dopo ${S.sleep<60?S.sleep+' min':S.sleep/60+(S.sleep===60?' ora':' ore')}`:'Mai sospese',S.archive?`archivio ${plural(S.archiveDays,'giorno','giorni')}`:''].filter(Boolean).join(' · '),groups:[
      {title:'Quando non le guardi',rows:[
        sel('sleep','Sospendi le schede','Liberano memoria e si ricaricano quando ci torni.',S.sleep,[[0,'Mai'],[15,'Dopo 15 minuti'],[30,'Dopo 30 minuti'],[60,'Dopo 1 ora'],[120,'Dopo 2 ore']],v=>{S.sleep=+v;},{words:'addormenta dormono ram memoria'}),
        sw('archive','Archivia da sole','Si chiudono e restano in Schede → Archivio.',S.archive,v=>{S.archive=v;},{words:'chiudi vecchie automatico'}),
        S.archive?sel('archivedays','Dopo','',S.archiveDays,[[1,'1 giorno'],[3,'3 giorni'],[7,'7 giorni'],[14,'14 giorni']],v=>{S.archiveDays=+v;},{child:true,words:'archivio'}):null],
        how:['Non si sospendono mai: la scheda che guardi, quelle fissate, quelle che suonano e quelle con i DevTools aperti.','Non si archiviano mai: quelle fissate, negli stack o nella vista divisa.']},
      {title:'Comportamento',rows:[
        sw('group','Raggruppa da sole','Quando sono tante, quelle dello stesso sito diventano uno stack.',S.group,v=>{S.group=v;},{words:'stack gruppi sito'}),
        sw('pip','Video in finestrella','Il video continua in un angolo quando cambi scheda.',S.pip,v=>{S.pip=v;},{words:'pip picture in picture youtube'}),
        sw('tabanim','Scorrimento quando cambi scheda','',S.tabAnim,v=>{S.tabAnim=v;},{words:'animazione'})]}]},

    {id:'siti',title:'Siti e privacy',icon:'lock',gap:false,status:plural(S.perms.length,'sito con permessi','siti con permessi'),groups:[
      {title:'Dati di navigazione',rows:[
        act('history','Cronologia',S.history?plural(S.history,'pagina','pagine')+' e le schede chiuse di recente.':'Vuota.',[{t:'Cancella…',off:!S.history,ask:'Cancellare tutta la cronologia?',yes:'Cancella',run:()=>{set(()=>{S.history=0;});return 'Cronologia cancellata.';}}],{words:'elimina svuota visite'}),
        act('cookies','Cookie e dati dei siti','Esci da tutti gli account: Google, Discord e gli altri.',[{t:'Cancella…',ask:'Uscire da tutti i siti?',yes:'Cancella ed esci',run:()=>'Cookie, dati dei siti e cache cancellati. Le pagine aperte sono state ricaricate.'}],{words:'cache svuota logout elimina'})]},
      {title:'Permessi dei siti',rows:[{id:'perms',desc:'I siti a cui hai detto sì o no. Gli altri chiedono quando serve.',words:['autorizzazioni','microfono','fotocamera','webcam','posizione','notifiche','appunti',...S.perms.map(p=>p[0])],sig:S.perms,
        make:p=>p.list('perms',S.perms,{word:'siti',text:x=>x[0],empty:'Nessun permesso salvato.',render:([o,k])=>h('li',{},h('span',{class:'t'},h('b',{text:o.replace('https://','')})),h('span',{class:'st-ctl'},Object.entries(k).map(([kind,v])=>h('label',{class:'st-chip',style:'padding-right:2px'},PERMS[kind],
          p.select({f:`pm-${o}-${kind}`,label:`${PERMS[kind]} per ${o}`,value:v,options:[['allow','Consenti'],['deny','Blocca'],['ask','Chiedi']],set:val=>set(()=>{if(val==='ask'){delete k[kind];if(!Object.keys(k).length)S.perms.splice(S.perms.findIndex(x=>x[0]===o),1);}else k[kind]=val;})}))))) })}]},
      {title:'Link verso le app',rows:[{id:'apps',desc:'Siti che aprono un programma senza chiedere. Togli un sito e VARCO tornerà a chiedere.',words:['protocolli','steam','discord','programmi','esterni',...S.apps.map(x=>x[0])],sig:S.apps,
        make:p=>p.list('apps',S.apps,{word:'siti',text:x=>x.join(' '),empty:'Nessuno. Compaiono qui quando scegli «Consenti sempre per questo sito».',render:x=>item(p,'apps',x[0],x[0],`Link ${x[1]}:`,[{t:'Togli',label:'Togli '+x[0],run:()=>del(S.apps,S.apps.indexOf(x))}])})}]},
      {title:'Stili dei siti',rows:[{id:'styles',desc:'Per aggiungerne uno: tasto destro su una pagina, «Stile per questo sito…».',words:['css','aspetto','tema',...S.styles],sig:S.styles,make:()=>S.styles.length?chips('sty',S.styles.map(s=>['',s]),i=>del(S.styles,i)):h('p',{class:'st-empty',text:'Nessuno stile.'})}]}]},

    {id:'blocco',title:'Blocco annunci',icon:'shield',problems:S.ad.on&&S.ad.rejected?[{row:'adupd',text:'Liste del blocco non aggiornate'}]:[],
      status:!S.ad.on?'Spento':S.ad.rejected?'Aggiornamento scartato':`${lists.toLocaleString('it-IT')} regole`,groups:[
      {title:'Blocco',rows:[
        sw('adon','Blocca pubblicità e tracker','Su tutti i siti. Un sito solo si cambia dallo scudo accanto all’indirizzo.',S.ad.on,v=>{S.ad.on=v;},{words:'adblock annunci ublock tracciamento youtube'}),
        S.ad.on?act('adupd',S.ad.rejected?'Ultimo aggiornamento scartato':'Liste del 17 dicembre, verificate',S.ad.rejected?'EasyPrivacy ha perso più di metà delle regole. Restano in uso le liste del 16 dicembre.':S.ad.auto?'Prossimo controllo il 18 dicembre.':'Solo quando premi «Aggiorna ora».',
          [{t:'Torna a quelle del 16',ask:'Tornare alle liste del 16 dicembre?',yes:'Torna indietro',run:()=>'Tornato alle liste del 16 dicembre.'},{t:'Aggiorna ora',main:S.ad.rejected,run:()=>{set(()=>{S.ad.rejected=false;});return 'Liste aggiornate e verificate.';}}],{words:'adblock filtri aggiornamento'}):null,
        S.ad.on?sw('adauto','Aggiorna ogni giorno','',S.ad.auto,v=>{S.ad.auto=v;},{words:'adblock liste automatico'}):null],
        how:'Prima di usare un aggiornamento VARCO controlla che venga dagli indirizzi delle liste, che si legga senza errori e che nessun tipo perda più di metà delle regole. Le liste di prima restano come scorta.'},
      ...(S.ad.on?[{title:'Liste',rows:LISTS.map(([k,l,d,n])=>sw('ls-'+k,l,`${d} · ${n.toLocaleString('it-IT')} regole`,S.ad.lists[k],v=>{S.ad.lists[k]=v;},{words:'adblock filtri lista annunci'}))},
      {title:'Siti con eccezioni',rows:[{id:'adex',desc:'Dove il blocco è spento o più leggero.',words:['adblock','whitelist','escludi','consentiti',...S.ad.ex.map(x=>x[0])],sig:S.ad.ex,make:p=>p.list('adex',S.ad.ex,{word:'siti',text:x=>x[0],empty:'Nessuna. Si aggiungono dallo scudo accanto all’indirizzo.',render:x=>item(p,'adex',x[0],x[0],x[1],[{t:'Togli',label:'Togli '+x[0],run:()=>del(S.ad.ex,S.ad.ex.indexOf(x))}])})}]},
      {title:'Registro',rows:[{id:'adlog',desc:'Ultimi 2.000 eventi, solo su questo PC. Si cancellano dopo 7 giorni; in incognito non si scrive niente.',words:'adblock bloccati log eventi',sig:[S.ad.log,S.ad.filter],make:p=>{
        if(!S.ad.log)return h('div',{},p.buttons('adlog',[{t:'Mostra il registro',run:()=>set(()=>{S.ad.log=LOG;})}]));
        const rows=S.ad.log.filter(e=>S.ad.filter==='all'||e[3]===S.ad.filter);
        return h('div',{},h('div',{class:'st-tools'},p.select({f:'adf',label:'Tipo di evento',value:S.ad.filter,options:KINDS,set:v=>set(()=>{S.ad.filter=v;})}),p.buttons('adlog',[{t:'Aggiorna',run:()=>{}},{t:'Svuota',run:()=>set(()=>{S.ad.log=[];})}])),
          rows.length?h('ul',{class:'st-list st-log'},rows.map(([t,s,u,k])=>h('li',{},h('time',{text:t}),h('span',{class:'t'},h('b',{text:s}),h('span',{text:u,title:u})),h('span',{class:'st-chip',text:KINDS.find(x=>x[0]===k)[1]})))):h('p',{class:'st-empty',text:'Niente da mostrare.'}));}}]}]:[])]},

    {id:'password',title:'Password',icon:'ws-personal',gap:true,status:S.bw?'Bitwarden 2026.11.1'+(S.pw.length?` · ${S.pw.length} ancora in VARCO`:''):'Bitwarden non installato',groups:[
      {title:S.pw.length?'Bitwarden':'',rows:[
        act('bw',S.bw?'Bitwarden è installato':'Bitwarden non è installato',S.bw?'L’icona è nella barra in alto. Ctrl+Maiusc+L lo apre sulla pagina.':'Estensione ufficiale e gratuita, dal Chrome Web Store.',[S.bw?{t:'Apri Bitwarden',main:true,run:todo('Apre il pannello di Bitwarden.')}:{t:'Installa Bitwarden',main:true,run:()=>{set(()=>{S.bw=true;});return 'Bitwarden installato.';}}],{words:'password gestore login accesso credenziali'}),
        act('bwlinks','Vault web e app','Si aprono nel browser di sistema: i loro cookie non restano in VARCO.',[{t:'Vault web ↗',run:todo('Apre il Vault nel browser di sistema.')},{t:'App Bitwarden ↗',run:todo('Apre l’app Bitwarden.')}],{words:'bitwarden password'}),
        S.bw?null:sw('bwhint','Proponi Bitwarden nelle pagine di accesso','',S.bwHint,v=>{S.bwHint=v;},{words:'password'})],
        how:['VARCO non salva la master password né i dati del Vault, e tiene le pagine di Bitwarden fuori da cronologia, screenshot, JARVIS e schede da riaprire.','Nei workspace con account separati Bitwarden è a parte: puoi entrarci con un altro account.']},
      S.pw.length?{title:'Password rimaste in VARCO',rows:[
        act('pwout',plural(S.pw.length,'password','password')+' in sola lettura',S.pwExported?'Esportate oggi. Importale in Bitwarden (Vault web → Strumenti → Importa dati), controlla, poi cancellale da qui.':'VARCO non ne salva di nuove. Esportale per Bitwarden, poi cancellale da qui. Il file le contiene in chiaro: eliminalo dopo.',
          [{t:'Esporta per Bitwarden…',main:!S.pwExported,run:()=>{set(()=>{S.pwExported=true;});return `${S.pw.length} password esportate in bitwarden-import.csv.`;}},{t:'Cancella da VARCO…',off:!S.pwExported,ask:`Cancellare ${S.pw.length} password da VARCO?`,yes:'Cancella tutte',run:()=>{set(()=>{S.pw=[];});}}],{words:'csv migrazione'}),
        {id:'pwlist',label:'Elenco',words:'password salvate siti',sig:[S.pw,S.pwShown],make:p=>p.list('pwlist',S.pw,{word:'password',text:x=>x.join(' '),empty:'',render:x=>item(p,'pwlist',x[0],x[0],x[1]||'(senza nome utente)',[{t:S.pwShown[x[0]]?'Nascondi':'Mostra',label:'Mostra la password di '+x[0],run:()=>set(()=>{S.pwShown[x[0]]=!S.pwShown[x[0]];})},
          {t:'Copia',run:()=>'Copiata: resta negli appunti 30 secondi.'},{t:'Elimina',ask:'Eliminarla?',yes:'Elimina',run:()=>del(S.pw,S.pw.indexOf(x))}],h('code',{text:S.pwShown[x[0]]?'esempio-finto':'••••••••'}))})}]}:null].filter(Boolean)},

    {id:'telefono',title:'Telefono',icon:'phone',problems:S.link.on&&S.link.error?[{row:'linkstate',text:'Il telefono non può collegarsi'}]:[],
      status:!S.link.on?'Collegamento spento':S.link.error?'Non in ascolto':S.link.devices.length===1?`${S.link.devices[0][0]} · ${S.link.devices[0][1]}`:S.link.devices.length?plural(S.link.devices.length,'telefono','telefoni'):'Nessun telefono',
      lead:'Manda le schede dal telefono al PC e viceversa. I preferiti si sincronizzano da soli sulla stessa Wi-Fi.',groups:[
      {title:'Collegamento',rows:[
        sw('linkon','Collegamento in casa','Telefono e PC sulla stessa Wi-Fi.',S.link.on,v=>{S.link.on=v;},{words:'android smartphone cellulare sincronizza wifi'}),
        S.link.on&&S.link.error?act('linkstate','Il PC non riesce a mettersi in ascolto','Motivo: '+S.link.error+'.',[{t:'Riprova',main:true,run:()=>{set(()=>{S.link.error='';});return 'Ora il PC è in ascolto.';}}],{words:'telefono errore'}):null,
        S.link.on?sw('linkrelay','Anche fuori casa','Le schede passano da ntfy.sh, cifrate.',S.link.relay,v=>{S.link.relay=v;},{words:'telefono internet'}):null],
        how:['In casa passa tutto sulla rete locale. Fuori casa le schede passano da ntfy.sh, un servizio pubblico che le tiene al massimo 12 ore: sono cifrate con la chiave del QR, quindi ntfy non può leggerle.','Dal telefono: Menu → Manda al PC. Dal PC: tasto destro su una scheda o su una pagina → Manda a….','La prima volta Windows chiede il permesso del firewall: consenti sulle reti private. Le password non si sincronizzano: sul telefono usa l’app Bitwarden.']},
      S.link.on?{title:'Telefoni',rows:[{id:'phones',words:'telefono abbina collega qr codice scollega dispositivi',label:'',sig:[S.link.devices,S.link.pairing],make:p=>h('div',{},
        p.list('phones',S.link.devices,{word:'telefoni',text:x=>x[0],empty:'Nessun telefono collegato.',render:x=>item(p,'phones',x[0],x[0],x[1],[{t:'Scollega',ask:`Scollegare «${x[0]}»?`,yes:'Scollega',run:()=>del(S.link.devices,S.link.devices.indexOf(x))}])}),
        h('div',{style:'margin-top:10px'},S.link.pairing?h('div',{class:'st-qr'},qr(),h('div',{},h('b',{text:'Inquadra il QR con VARCO sul telefono'}),h('p',{text:'Menu → Collega al PC → Inquadra il QR. Vale 10 minuti.'}),h('div',{class:'st-chips'},p.buttons('phones',[{t:'Copia il codice',run:()=>'Codice copiato: sul telefono, Collega al PC → Incolla il codice.'},{t:'Annulla',run:()=>set(()=>{S.link.pairing=false;})}],'qr')))):
          p.buttons('phones',[{t:S.link.devices.length?'Collega un altro telefono':'Collega un telefono',main:!S.link.devices.length,run:()=>set(()=>{S.link.pairing=true;})}],'add')))}]}:null].filter(Boolean)},

    {id:'estensioni',title:'Estensioni',icon:'commands',status:S.ext.length?plural(S.ext.length,'estensione','estensioni'):'Nessuna',groups:[
      {title:'',rows:[
        act('extadd','Aggiungi un’estensione','Nel Chrome Web Store il pulsante «Aggiungi» funziona anche in VARCO.',[{t:'Apri il Chrome Web Store',main:!S.ext.length,run:todo('Apre il Chrome Web Store in una scheda.')},{t:'Da file…',run:todo('Chiede un file .crx o .zip.')},{t:'Da cartella…',run:todo('Chiede una cartella.')}],{words:'plugin addon componenti crx zip installa'}),
        {id:'exts',label:'Installate',words:['plugin','addon','rimuovi','accesso ai siti',...S.ext.map(e=>e[0])],sig:S.ext,make:p=>p.list('exts',S.ext,{word:'estensioni',text:x=>x[0],empty:'Nessuna estensione.',render:x=>item(p,'exts',x[0],`${x[0]} ${x[1]}`,x[2],[{t:'Rimuovi',ask:`Rimuovere ${x[0]}?`,yes:'Rimuovi',run:()=>del(S.ext,S.ext.indexOf(x))}],
          [x[4]?p.button({t:'Opzioni',f:'eo-'+x[0],label:'Opzioni di '+x[0],run:todo('Apre le opzioni di '+x[0]+'.')}):null,p.select({f:'ex-'+x[0],label:'Siti su cui agisce '+x[0],value:x[3],options:[['all','Su tutti i siti'],['declared','Solo i siti dichiarati']],set:v=>set(()=>{x[3]=v;})})])})}],
        how:['Alcune estensioni in Chrome agiscono su un sito solo quando clicchi la loro icona. VARCO non può concedere l’accesso un sito alla volta: «Su tutti i siti» funziona come in Chrome, «Solo i siti dichiarati» è più chiuso ma alcune potrebbero non fare nulla.','Quelle che usano funzioni rare di Chrome possono funzionare solo in parte.']}]},

    {id:'giochi',title:'Giochi',icon:'games',status:S.watch?'Rileva l’avvio':'Non rileva l’avvio',groups:[
      {title:'',rows:[sw('watch','Rileva quando parte un gioco','VARCO propone il companion e la pagina del gioco.',S.watch,v=>{S.watch=v;},{words:'steam avvio automatico game'})]},
      {title:'Posizione del companion',rows:[
        sel('cmon','Monitor','Per i giochi che non ne hanno uno scelto.',S.comp.mon,[['','Principale'],['2','LG 27" (2560 × 1440)']],v=>{S.comp.mon=v;},{words:'companion schermo gioco display'}),
        sel('cside','Lato','',S.comp.side,[['full','Tutto lo schermo'],['left','Metà sinistra'],['right','Metà destra'],['top','Metà in alto'],['bottom','Metà in basso'],['center','Al centro']],v=>{S.comp.side=v;},{words:'companion gioco posizione'}),
        sel('csize','Dimensione','',S.comp.size,[[100,'100%'],[75,'75%'],[67,'2/3'],[60,'60%'],[50,'Metà'],[40,'40%'],[33,'1/3'],[25,'25%']],v=>{S.comp.size=+v;},{words:'companion gioco'})],
        how:'VARCO riconosce il monitor anche se Windows gli cambia numero. Se non è collegato usa il principale. Dal companion, in F1, trovi «Apri sempre qui», «Sposta sull’altro monitor» e «Ricorda la posizione».'}]},

    {id:'jarvis',title:'JARVIS',icon:'jarvis',gap:true,status:S.jarvis?'Acceso':'Spento',groups:[{title:'',rows:[
        sw('jarvison','Permetti a JARVIS di usare VARCO','Server MCP, solo su questo PC e con un token. Vale anche per altri client, come Claude Code.',S.jarvis,v=>{S.jarvis=v;},{words:'mcp ia assistente intelligenza artificiale claude'}),
        sw('jarvisread','Può leggere il testo delle pagine','',S.jarvisRead,v=>{S.jarvisRead=v;},{child:true,off:!S.jarvis,words:'mcp privacy'}),
        act('jarvispanel','Configurazione, token e attività','Nel pannello laterale di JARVIS.',[{t:'Apri il pannello JARVIS',run:todo('Apre il pannello JARVIS a destra.')}],{words:'mcp strumenti rigenera'})]}]},

    {id:'avvio',title:'Avvio e notifiche',icon:'info',status:S.login?'Parte con Windows':S.bg?'Resta vicino all’orologio':'Si chiude del tutto',groups:[
      {title:'Avvio',rows:[
        sw('login','Avvia con Windows','Solo l’icona vicino all’orologio, nessuna finestra.',S.login,v=>{S.login=v;},{words:'startup accensione automatico'}),
        sw('bg','Resta attivo quando chiudi le finestre','L’icona rimane vicino all’orologio.',S.bg,v=>{S.bg=v;},{words:'background tray area di notifica sfondo'}),
        act('defapp','Browser e file predefiniti','VARCO può aprire link, PDF, immagini, video, codice e modelli 3D. Si sceglie nelle impostazioni di Windows.',[{t:'Apri le App predefinite ↗',run:todo('Apre le App predefinite di Windows.')}],{words:'default browser principale apri con'})]},
      {title:'Notifiche',rows:[{id:'toasts',desc:'Quelle spente restano nel centro notifiche. Le domande compaiono sempre.',words:'toast avvisi popup download silenzia',sig:S.toasts,make:()=>checks('to',[['download','Download'],['sito','Siti: permessi, preferiti'],['jarvis','JARVIS'],['sistema','Sistema: aggiornamenti, telefono']].map(([k,l])=>[k,l,S.toasts[k],v=>{S.toasts[k]=v;}]))}]}]},

    {id:'dati',title:'Aggiornamenti e dati',icon:'settings',problems:S.upd==='error'?[{row:'upd',text:'Controllo aggiornamenti non riuscito'}]:[],status:S.upd==='ready'?'0.49.0 pronta':S.upd==='error'?'Controllo non riuscito':'VARCO 0.48.1',groups:[
      {title:'Aggiornamenti',rows:[
        act('upd',{latest:'VARCO 0.48.1 è l’ultima versione',ready:'VARCO 0.49.0 è pronta',error:'Controllo non riuscito'}[S.upd],{latest:'Controllato 12 minuti fa.',ready:'Si installa riavviando. Schede e dati restano.',error:'GitHub non risponde. La versione in uso è la 0.48.1.'}[S.upd],
          [{t:'Novità',run:todo('Apre la pagina della versione.')},...(S.upd==='ready'?[{t:'Riavvia e aggiorna',main:true,run:todo('VARCO si riavvia e installa la 0.49.0.')}]:[{t:S.upd==='error'?'Riprova':'Controlla ora',main:S.upd==='error',run:()=>set(()=>{S.upd=S.upd==='error'?'latest':'ready';})}])],{words:'versione update novità'}),
        sw('updauto','Controlla e scarica da solo','All’avvio e ogni 6 ore. Non installa mai senza di te.',S.updAuto,v=>{S.updAuto=v;},{words:'automatico versione'})]},
      {title:'Importa da un altro browser',rows:[{id:'import',desc:'Preferiti, estensioni, motore e pagine di avvio da Chrome, Edge, Opera, Brave o Vivaldi.',words:'chrome edge opera brave vivaldi preferiti segnalibri migrazione',sig:[S.imp,S.impParts,S.impExt],make:p=>{
        if(!S.imp)return h('div',{},p.buttons('import',[{t:'Cerca i browser installati',run:()=>set(()=>{S.imp='chrome';})}]));
        return h('div',{},h('div',{class:'st-tools'},p.select({f:'impb',label:'Da quale browser',value:S.imp,options:[['chrome','Chrome'],['edge','Edge · Lavoro']],set:v=>set(()=>{S.imp=v;})})),
          checks('ip',[['bookmarks','Preferiti (214)'],['search','Motore di ricerca (Google)'],['startup','Pagine di avvio (3)']].map(([k,l])=>[k,l,S.impParts[k],v=>{S.impParts[k]=v;}])),
          h('p',{class:'st-kicker',text:'Estensioni. Quelle che usano funzioni rare di Chrome potrebbero restare ferme.'}),
          checks('ie',['Traduttore','SponsorBlock','Violentmonkey'].map(n=>[n,n,S.impExt.includes(n),v=>{S.impExt=v?[...S.impExt,n]:S.impExt.filter(x=>x!==n);}])),
          h('div',{class:'st-chips',style:'margin-top:12px'},p.buttons('import',[{t:'Importa',main:true,off:!Object.values(S.impParts).some(Boolean)&&!S.impExt.length,run:()=>{set(()=>{S.imp=null;});return 'Importazione finita. Il browser di origine non è stato modificato.';}},{t:'Annulla',run:()=>set(()=>{S.imp=null;})}])));}}],
        how:'Le password non si possono leggere da altri browser: esportale come CSV dal browser di origine e importale in Bitwarden.'},
      {title:'Backup',rows:[
        act('backup','Copia dei dati','Workspace, preferiti, cronologia, giochi, permessi e impostazioni. Non contiene segreti dei progetti né password.',[{t:'Esporta…',run:()=>'Backup salvato: Documenti\\varco-backup-2026-12-17.json'},{t:'Importa…',run:todo('Chiede un file, poi una conferma: sostituisce i dati e riavvia VARCO.')}],{words:'esporta importa salvataggio ripristina json'}),
        act('folder','Cartella dei dati','',[{t:'Apri la cartella',run:todo('Apre la cartella dei dati.')}],{words:'file profilo percorso'})]},
      {title:'Guida',rows:[
        act('tour','Tour di VARCO','3–5 minuti sui pulsanti veri. Esc lo chiude e riprende da lì.',[{t:'Riprendi dal passo 3 di 8',run:todo('Riprende il tour.')},{t:'Ricomincia',run:todo('Ricomincia il tour.')}],{words:'tutorial aiuto imparare'}),
        act('setup','Setup iniziale','Workspace, tema, telefono, JARVIS e preferiti. Circa 1 minuto.',[{t:'Apri il setup',run:todo('Apre il setup.')}],{words:'tutorial primo avvio configurazione'}),
        sw('hints','Suggerimenti la prima volta','Una breve spiegazione quando usi una funzione nuova.',S.hints,v=>{S.hints=v;},{words:'tutorial consigli aiuto'})]},
      {title:'Informazioni',rows:[
        act('about','VARCO 0.48.1','Electron 45.5.0 · Chromium 156 · nessun errore in questa sessione.',[{t:'Copia la diagnostica',run:()=>'Copiata negli appunti. Non contiene token né segreti.'}],{words:'versione errori memoria supporto'})]}]}
    ];
  }
  function qr(){ // disegno finto, non un codice vero
    const n=29,c=[];for(let y=0;y<n;y++)for(let x=0;x<n;x++){const f=(a,b)=>x>=a&&x<a+7&&y>=b&&y<b+7,corner=f(1,1)||f(21,1)||f(1,21);
      const e=(a,b)=>f(a,b)&&(x===a||x===a+6||y===b||y===b+6||(x>a+1&&x<a+5&&y>b+1&&y<b+5));if(corner?e(1,1)||e(21,1)||e(1,21):(x*7+y*13+x*y*3)%5<2&&x>0&&y>0&&x<28&&y<28)c.push(`M${x} ${y}h1v1h-1z`);}
    const t=document.createElement('template');t.innerHTML=`<svg viewBox="0 0 29 29" role="img" aria-label="QR di esempio"><path d="${c.join('')}" fill="#000"/></svg>`;return t.content.firstChild;
  }
  root.DEMO={scenario,build,LAYOUTS};
})(window);
