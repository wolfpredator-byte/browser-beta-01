'use strict';
/* Dati finti, ma con le stesse forme di lib/command-center.cjs. */
(function(){
  const WS={Personale:'#7c6cff',Gaming:'#ff9d4d',Sviluppo:'#3ccf91',Studio:'#5aa9ff'};
  const TAB=['Vai alla scheda','Affianca','Copia il link','Chiudi la scheda'];
  const tab=(label,host,ws,thumb,hue,ago,x={})=>({sec:'tabs',kind:'tab',label,detail:host,ws,thumb,hue,ago,actions:TAB,...x});
  const cmd=(label,keys,what)=>({sec:'commands',kind:'command',label,keys,what,detail:'',actions:['Esegui','Cambia la scorciatoia']});
  const proj=(label,path,ws,branch,commits)=>({sec:'projects',kind:'project',label,detail:path,ws,branch,commits,actions:['Apri il workspace','Apri la cartella','Apri nell’editor']});
  const link=(label,host,thumb,hue,x={})=>({sec:'links',kind:'link',label,detail:host,thumb,hue,actions:['Apri','Apri in una finestra nuova','Copia il link'],...x});
  const items=[
    tab('Note della release · VARCO','github.com/varco/releases','Personale','code',250,'2 minuti',{now:true}),
    tab('Destiny 2 · confronto armi','light.gg/db/compare','Personale','grid',28,'9 minuti',{now:true}),
    tab('Come funziona CSS Grid','developer.example/css/grid','Personale','article',205,'21 minuti'),
    tab('Trasferimento di stato rappresentativo: principi, vincoli architetturali, storia e differenze rispetto agli altri stili per sistemi distribuiti','it.wikipedia.org','Personale','article',220,'1 ora',{asleep:true}),
    tab('Ricetta: pane a lievitazione lenta','cucina.example/pane','Personale','article',35,'3 ore',{asleep:true}),
    tab('Electron · WebContentsView','electronjs.org/docs','Sviluppo','code',190,'12 minuti'),
    tab('Pannello del progetto','localhost:5173','Sviluppo','chart',155,'4 minuti'),
    tab('Mix per programmare · 3 ore','video.example/watch','Sviluppo','video',320,'30 secondi',{audible:true}),
    tab('Build Titano · Prisma','destinyitemmanager.com','Gaming','grid',45,'40 minuti'),
    tab('Orari del reset settimanale','bungie.example/reset','Gaming','article',20,'2 ore',{asleep:true}),
    tab('Dispensa di analisi, capitolo 4','uni.example/analisi','Studio','doc',215,'ieri',{asleep:true}),
    proj('VARCO','C:\\Projects\\varco','Personale','beta-0.47.7',[['f70e343','Cornice con una barra sola','2 ore fa'],['51fc666','Command center per tastiera','ieri'],['73ee581','Dice le cose come stanno','ieri'],['657998f','Command center rifinito','2 giorni fa'],['6a8696f','Cornice divisa in parti','4 giorni fa']]),
    proj('Destiny Builder','C:\\Projects\\destiny-builder','Sviluppo','main',[['a91c0de','Filtro per elemento','3 giorni fa'],['77b12fa','Import da file','una settimana fa']]),
    {sec:'projects',kind:'server',label:'npm run dev',detail:'Destiny Builder · in esecuzione',ws:'Sviluppo',status:'In esecuzione da 42 minuti',log:['VITE pronto in 312 ms','Locale: http://localhost:5173/','12:04 ricaricata src/App.tsx','12:06 ricaricata src/filters.ts'],actions:['Apri l’anteprima','Riavvia','Ferma']},
    {sec:'projects',kind:'file',label:'GUIDA.md',detail:'C:\\Projects\\varco\\GUIDA.md',ws:'Personale',lines:['# VARCO — Guida delle beta','','Un solo documento per tutte le versioni:','la più recente è in cima.','','## Beta 0.47.7','Una barra sola, icone distinte,','tema chiaro leggibile.'],actions:['Apri','Mostra nella cartella','Copia il percorso']},
    link('light.gg','light.gg','grid',28,{pinned:true,keys:'Alt+1'}),
    link('Destiny Item Manager','app.destinyitemmanager.com','grid',45,{pinned:true,keys:'Alt+2'}),
    link('GitHub','github.com','code',250,{keys:'Alt+3'}),
    link('Posta','mail.example','doc',210,{keys:'Alt+4'}),
    cmd('Nuova scheda','Ctrl+T','Apre una scheda vuota nel workspace attivo.'),
    cmd('Chiudi la scheda','Ctrl+W','Chiude la scheda in cui sei. La ritrovi con Ctrl+Maiusc+T.'),
    cmd('Riapri l’ultima scheda chiusa','Ctrl+Maiusc+T','Riporta la scheda dov’era, con la sua cronologia.'),
    cmd('Nuova finestra in incognito','Ctrl+Maiusc+N','Niente cronologia; i cookie si cancellano alla chiusura.'),
    cmd('Modalità zen','F11','La pagina a schermo intero, senza barre né notifiche.'),
    cmd('Modalità compatta','Ctrl+Maiusc+K','Le barre compaiono solo col mouse sul bordo.'),
    cmd('Cerca nella pagina','Ctrl+F','Trova un testo nella pagina aperta.'),
    cmd('Cattura la pagina','','Salva un’immagine della pagina o di una parte.'),
    cmd('Scurisci questo sito','','Forza il tema scuro solo su questo sito.'),
    cmd('Impostazioni','','Aspetto, tastiera, privacy e aggiornamenti.'),
    {sec:'web',kind:'bookmark',label:'Guida ai selettori CSS',detail:'developer.example/css',thumb:'article',hue:205,actions:['Apri','Copia il link']},
    {sec:'jarvis',kind:'jsum',label:'Riassumi la pagina',detail:'Note della release · VARCO',ai:true,actions:['Riassumi']},
    {sec:'jarvis',kind:'jsave',label:'Salva nel progetto',detail:'Il testo della pagina diventa una nota di VARCO',ai:true,actions:['Salva']}
  ];
  // [tipo, nome, dove finisce, etichetta del campo, conferma, campo lungo]
  const CREATE=[['note','Nota','Nelle note del workspace','Testo della nota','Nota creata',true],['task','Task','Nella lista del workspace','Cosa c’è da fare','Task creato'],
    ['link','Fast link','Dalla pagina aperta','Nome del fast link','Fast link creato'],['workspace','Workspace','Schede e progetto separati','Nome del workspace','Workspace creato'],
    ['session','Sessione','Le schede di questa finestra','Nome della sessione','Sessione salvata'],['prompt','Prompt per JARVIS','Lo ritrovi nella sezione JARVIS','Testo del prompt','Prompt salvato',true]];
  for(const [kind,label,detail,field,done,long] of CREATE)items.push({sec:'create',kind,label,detail,field,done,long,form:true,actions:['Compila']});
  items.forEach((x,i)=>x.id=i+1);
  const many=Array.from({length:104},(_,i)=>tab(['Documentazione','Articolo','Discussione','Ricerca','Video'][i%5]+' '+(i+1),['docs','blog','forum','cerca','video'][i%5]+'.example/'+(i+1),
    Object.keys(WS)[i%4],['code','article','article','grid','video'][i%5],i*37%360,(i+2)+' ore',{id:1000+i,asleep:i%3>0}));
  window.DATA={WS,items,many,CREATE};

  /* "Foto" delle pagine: disegnate, niente siti veri. */
  window.thumb=(kind,h)=>{
    const c=(l,s=45)=>`hsl(${h} ${s}% ${l}%)`;
    const r=(x,y,w,ht,f,rx=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${ht}" rx="${rx}" fill="${f}"/>`;
    const line=(x,y,n,max,f,st=11)=>Array.from({length:n},(_,i)=>r(x,y+i*st,max*[1,.92,.97,.6,.95,.88,.99,.5][i%8],4,f)).join('');
    const top=d=>r(0,0,320,22,d?c(16,25):c(96,30),0)+r(12,8,40,6,c(55))+[210,244,278].map(x=>r(x,8,26,6,d?c(40,15):c(80,15))).join('');
    const body={
      article:()=>r(0,0,320,200,c(98,25),0)+top()+r(40,38,170,12,c(22,30))+r(40,56,110,6,c(60,15))+line(40,76,11,180,c(78,10))+r(236,38,58,74,c(88,35),4)+line(236,122,6,58,c(86,12)),
      doc:()=>r(0,0,320,200,c(90,12),0)+r(70,14,180,200,'#fff')+r(88,34,110,9,c(25,30))+line(88,54,13,144,c(82,8)),
      code:()=>r(0,0,320,200,c(11,25),0)+top(1)+r(20,38,130,9,c(86,20))+r(20,56,200,130,c(15,22),4)+line(32,68,10,150,c(38,20))+r(234,56,66,20,c(48,50),4)+line(234,90,7,66,c(28,15)),
      grid:()=>r(0,0,320,200,c(12,20),0)+top(1)+Array.from({length:15},(_,i)=>r(16+i%5*59,36+Math.floor(i/5)*54,50,44,c(20+i*7%22,35),4)).join(''),
      chart:()=>r(0,0,320,200,c(97,20),0)+top()+r(14,34,64,154,c(93,25),4)+r(90,34,216,90,'#fff',4)+`<path d="M98 108l28-18 28 8 30-34 28 12 34-30 44 14" fill="none" stroke="${c(45,60)}" stroke-width="3"/>`+r(90,132,102,56,'#fff',4)+r(204,132,102,56,'#fff',4),
      video:()=>r(0,0,320,200,c(8,15),0)+top(1)+r(14,34,200,114,c(24,50),4)+`<path d="M104 78l24 14-24 14z" fill="${c(92,30)}"/>`+r(14,156,150,8,c(80,15))+r(14,170,90,5,c(45,10))+Array.from({length:4},(_,i)=>r(226,34+i*40,80,32,c(18+i*4,30),3)).join('')
    }[kind]();
    return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMin slice" role="img" aria-label="Foto della pagina">${body}</svg>`;
  };
})();
