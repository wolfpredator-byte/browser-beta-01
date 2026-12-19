'use strict';
// Dati finti delle situazioni da provare. La forma segue lo stato vero della cornice (lib/windows.cjs snapshot).
(function(){
  const min=60e3,hr=60*min;
  const site=(name,host,color)=>({name,host,url:'https://'+host+'/',color});
  const S={
    yt:site('YouTube','youtube.com','#ff3b30'),gh:site('GitHub','github.com','#8b949e'),gm:site('Gmail','mail.google.com','#ea4335'),
    rd:site('Reddit','reddit.com','#ff5700'),cg:site('ChatGPT','chatgpt.com','#10a37f'),am:site('Amazon','amazon.it','#ff9900'),
    lg:site('light.gg','light.gg','#5ad1e6'),dim:site('DIM','dim.gg','#f37423'),so:site('Stack Overflow','stackoverflow.com','#f48024'),
    tw:site('Twitch','twitch.tv','#9146ff'),co:site('Corriere','corriere.it','#3c6db0'),dc:site('Documenti','docs.google.com','#4285f4'),
    lh:site('localhost:5173','localhost:5173','#7c6cff'),bu:site('Bungie.net','bungie.net','#3f8fd2')
  };
  const link=(s,key)=>({...s,key:key||0,pinned:!!key});
  const tab=(s,title,ago,extra={})=>({...s,title,ago,...extra});
  const ws=(name,kind,tabs,extra={})=>({name,kind,tabs,...extra});

  const SCENARIOS={
    nuovo:{label:'Appena installato',
      ws:ws('Personale','personale',0),workspaces:[ws('Personale','personale',0)],
      links:[],open:[],closed:[],notes:'',sessions:[],project:null,game:null,
      phone:{paired:false},jarvis:{on:false},downloads:[],firstRun:true},
    quotidiano:{label:'Uso quotidiano',
      ws:ws('Personale','personale',5),
      workspaces:[ws('Personale','personale',5),ws('Università','personale',3),ws('Destiny Builder','progetto',4)],
      links:[link(S.gm,1),link(S.yt,2),link(S.cg,3),link(S.rd),link(S.am),link(S.co)],
      open:[tab(S.gm,'Posta in arrivo (3)',4*min),tab(S.yt,'Lofi hip hop radio — beats to study',22*min),tab(S.am,'Carrello',hr),tab(S.co,'Ultime notizie',2*hr),tab(S.cg,'Riassunto capitolo 4',3*hr)],
      closed:[tab(S.rd,'r/DestinyTheGame',35*min),tab(S.tw,'Twitch',5*hr)],
      notes:'Rinnovare l’abbonamento entro venerdì\nChiamare il dentista',sessions:[],project:null,game:null,
      phone:{paired:true,name:'Pixel 8',home:true,lastSeen:2*min,inbox:[{kind:'link',title:'Ricetta del tiramisù',ago:40*min}]},
      jarvis:{on:false},downloads:[{name:'bolletta-dicembre.pdf',done:true,ago:hr}]},
    molti:{label:'Molti dati',
      ws:ws('Personale','personale',14),
      workspaces:[ws('Personale','personale',14),ws('Università','personale',9),ws('Lavoro','personale',11),ws('Destiny Builder','progetto',6),ws('Musica','personale',2),ws('Gaming','gioco',3),ws('Viaggi','personale',0)],
      links:[link(S.gm,1),link(S.yt,2),link(S.cg,3),link(S.gh,4),link(S.rd,5),link(S.am),link(S.co),link(S.tw),link(S.so),link(S.dc),link(S.lg),link(S.dim)],
      open:[tab(S.gm,'Posta in arrivo (12)',2*min),tab(S.gh,'Pull request #42 · destiny-builder',9*min),tab(S.yt,'Lofi hip hop radio — beats to study',22*min),tab(S.so,'How to debounce a ResizeObserver callback',40*min),tab(S.dc,'Tesi — capitolo 3',hr),tab(S.am,'Carrello',2*hr),tab(S.co,'Ultime notizie',3*hr),tab(S.cg,'Riassunto capitolo 4',4*hr)],
      closed:[tab(S.rd,'r/DestinyTheGame',35*min),tab(S.tw,'Twitch',5*hr),tab(S.lg,'Fatebringer — light.gg',6*hr),tab(S.bu,'Bungie.net',8*hr)],
      notes:'Rinnovare l’abbonamento entro venerdì\nChiamare il dentista\nRegalo per Marta: libro di fotografia\nPrenotare il treno per Torino\nControllare la garanzia del monitor',
      sessions:[{name:'Ricerca tesi',tabs:7,ago:2*24*hr},{name:'Raid venerdì',tabs:5,ago:5*24*hr},{name:'Regali di Natale',tabs:9,ago:9*24*hr}],
      resources:[tab(S.dc,'Tesi — indice',0),tab(S.gh,'Appunti del corso',0)],project:null,game:{name:'Destiny 2',last:'Raid · Vow of the Disciple',ago:20*hr},
      phone:{paired:true,name:'Pixel 8',home:true,lastSeen:1*min,inbox:[{kind:'file',title:'foto-scontrino.jpg',ago:10*min},{kind:'link',title:'Ricetta del tiramisù',ago:40*min},{kind:'text',title:'«codice portone 4721»',ago:3*hr}]},
      jarvis:{on:true,state:'In ascolto',last:'Riassumi la pagina aperta'},
      downloads:[{name:'Unity-2025.2-setup.exe',done:false,pct:62},{name:'bolletta-dicembre.pdf',done:true,ago:hr},{name:'slide-lezione-7.pdf',done:true,ago:5*hr}]},
    progetto:{label:'Workspace con un progetto',
      ws:ws('Destiny Builder','progetto',6),
      workspaces:[ws('Personale','personale',5),ws('Università','personale',3),ws('Destiny Builder','progetto',6)],
      links:[link(S.lh,1),link(S.gh,2),link(S.lg,3),link(S.dim),link(S.bu),link(S.so)],
      open:[tab(S.lh,'Destiny Builder — dev',1*min),tab(S.gh,'Pull request #42 · stat calculator',9*min),tab(S.so,'How to debounce a ResizeObserver callback',40*min),tab(S.lg,'Fatebringer — light.gg',hr)],
      closed:[tab(S.dim,'DIM — Loadouts',50*min)],
      notes:'Sistemare il calcolo delle stat\nProvare build Titano\nLeggere la issue #17',
      sessions:[{name:'Raid venerdì',tabs:5,ago:5*24*hr}],
      resources:[tab(S.gh,'Repository destiny-builder',0),tab(S.bu,'API di Bungie — documentazione',0),tab(S.dc,'Specifiche delle stat',0)],
      project:{path:'D:\\Progetti\\destiny-builder',type:'Sviluppo web',server:{on:true,url:'localhost:5173',cmd:'npm run dev'},
        board:[{t:'Calcolo delle stat',s:'in corso'},{t:'Pagina armi',s:'da fare'},{t:'Esporta build',s:'fatto'}],git:'main · 3 modifiche'},
      game:{name:'Destiny 2',last:'Raid · Vow of the Disciple',ago:20*hr},
      phone:{paired:true,name:'Pixel 8',home:false,lastSeen:3*hr,inbox:[]},
      jarvis:{on:false},downloads:[]}
  };
  window.DEMO={SCENARIOS,scenario:id=>JSON.parse(JSON.stringify(SCENARIOS[id]))};
})();
