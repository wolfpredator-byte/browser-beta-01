'use strict';
// Round 2: la direzione A (Riprendi) con logo, nome e motto, e una Home fatta di sezioni che scegli tu:
// accese o spente, in che ordine, quanti elementi. Disegna dentro #home partendo da una situazione (data.js).
(function(){
  const h=(tag,attrs,...kids)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs||{})){
      if(v==null||v===false)continue;if(k==='class')n.className=v;else if(k.startsWith('on'))n[k]=v;else if(k==='style')n.style.cssText=v;else n.setAttribute(k,v===true?'':v);}
    for(const k of kids.flat()){if(k==null||k===false)continue;n.append(k instanceof Node?k:document.createTextNode(k));}return n;};
  const ico=(n,cls='')=>h('i',{class:'ic '+cls,'aria-hidden':'true',style:`--i:url("data:image/svg+xml,${encodeURIComponent(ICONS[n]||ICONS.search)}")`});
  const ago=ms=>ms<90e3?'adesso':ms<3600e3?Math.round(ms/60e3)+' min fa':ms<86400e3?Math.round(ms/3600e3)+' h fa':Math.round(ms/86400e3)+' giorni fa';
  const kindLabel={personale:'Workspace',progetto:'Progetto',gioco:'Gioco'};
  const badge=s=>h('span',{class:'fav',style:'--c:'+s.color,'aria-hidden':'true'},(s.name.match(/[A-Za-z0-9]/)||['·'])[0].toUpperCase());
  let say=()=>{};
  const act=label=>()=>say(label);
  const take=(list,n)=>n?list.slice(0,n):list; // 0 = tutti

  /**
   * Le sezioni della Home. count: le scelte di «quanti» (0 = tutti), def: quella di partenza.
   * wide: occupa tutta la larghezza; le altre si affiancano a due a due.
   * Quelle spente di partenza sono quello che c'era già (preferiti, più visitati, cartelle, orologio, widget):
   * non si perde niente, si accende da Personalizza.
   */
  const SECTIONS=[
    {id:'links',label:'Fast link',wide:true,count:[6,9,12,0],def:9,unit:'link'},
    {id:'resume',label:'Riprendi',count:[3,5,8],def:5,unit:'schede aperte',count2:[0,2,4],def2:2,unit2:'chiuse da poco'},
    {id:'project',label:'Progetto',count:[0,3,5],def:3,unit:'attività',note:'solo nei workspace con una cartella collegata'},
    {id:'notes',label:'Note del workspace',count:[3,5,0],def:3,unit:'righe'},
    {id:'sessions',label:'Sessioni salvate',count:[3,5,0],def:3,unit:'sessioni',note:'compare se ne hai salvate'},
    {id:'resources',label:'Risorse salvate',count:[3,6,0],def:3,unit:'risorse',note:'compare se ce ne sono'},
    {id:'more',label:'Anche in VARCO',wide:true,count:[3,6],def:6,unit:'voci'},
    {id:'bookmarks',label:'Preferiti',wide:true,count:[6,12,0],def:6,unit:'siti',off:true},
    {id:'top',label:'Più visitati',wide:true,count:[6,12],def:6,unit:'siti',off:true},
    {id:'folders',label:'Cartelle di Windows',off:true},
    {id:'clock',label:'Orologio',off:true,note:'utile in compatta, dove la barra in basso sparisce'},
    {id:'weather',label:'Meteo',off:true},
    {id:'quicknotes',label:'Note veloci',off:true,note:'una per tutti i workspace'},
    {id:'web',label:'Pagina web',wide:true,off:true,note:'si allarga e si allunga dall’angolo'}
  ];
  const defaults=()=>({hero:'medio',sections:SECTIONS.map(s=>({id:s.id,on:!s.off,n:s.def??0,n2:s.def2??0}))});

  // ── Pezzi ────────────────────────────────────────────────────
  function hero(D,o){
    if(o.cfg.hero==='nascosto')return null;
    const logo=h('img',{class:'logo',src:o.logo,alt:''});
    return h('div',{class:'hero '+o.cfg.hero},logo,h('div',{class:'brand'},h('h1',{class:'wordmark'},'VARCO'),h('p',{class:'motto'},'YOUR SPACE. BEYOND THE WEB.')));
  }
  function search(){
    const f=h('form',{class:'search',role:'search',onsubmit:e=>{e.preventDefault();const q=f.q.value.trim();if(q){say('cerca «'+q+'» sul web');f.q.value='';}}},
      ico('search'),h('input',{name:'q',id:'q','aria-label':'Cerca sul web o scrivi un indirizzo',placeholder:'Cerca sul web o scrivi un indirizzo',autocomplete:'off'}),
      h('kbd',{class:'hint'},'Invio'));
    return f;
  }
  const head=(id,title,right)=>h('div',{class:'bhead'},h('h2',{id:'h-'+id},title),right||null);
  const more=(label,what)=>h('button',{class:'more',onclick:act(what)},label);
  const tile=(l,keyed)=>h('button',{class:'tile',title:l.url+(keyed&&l.key?' · Alt+'+l.key:''),onclick:act('apre '+l.name)},badge(l),h('span',{class:'tile-name'},l.name),keyed&&l.key?h('kbd',{class:'key'},'Alt+'+l.key):null);
  const tabRow=(t,closed)=>h('button',{class:'row',onclick:act((closed?'riapre ':'va alla scheda ')+t.title)},badge(t),
    h('span',{class:'row-main'},h('span',{class:'row-title'},t.title),h('span',{class:'row-sub'},t.host)),t.ago==null?null:h('span',{class:'row-when'},closed?'chiusa '+ago(t.ago):ago(t.ago)));
  const slim=(title,right,what)=>h('button',{class:'row slim',onclick:act(what)},h('span',{class:'row-title'},title),right?h('span',{class:'row-when'},right):null);

  const RENDER={
    links(D,s){
      const list=take(D.links,s.n),rest=D.links.length-list.length;
      return [head('links','Fast link',D.links.some(l=>l.key)?h('span',{class:'aside'},'Alt+1…9 li apre da ogni pagina'):null),
        h('div',{class:'tiles'},list.map(l=>tile(l,true)),
          rest>0?h('button',{class:'tile',onclick:act('mostra tutti i '+D.links.length+' fast link')},h('span',{class:'fav plus','aria-hidden':'true'},'+'+rest),h('span',{class:'tile-name'},'Tutti')):null,
          h('button',{class:'tile',onclick:act('aggiungi un fast link: indirizzo, o la pagina che hai aperto')},h('span',{class:'fav plus','aria-hidden':'true'},'+'),h('span',{class:'tile-name'},'Aggiungi'))),
        !D.links.length?h('p',{class:'empty'},'I siti che usi di più, a un clic. Gli stessi del launcher e del command center.'):null];
    },
    resume(D,s){
      if(D.firstRun&&!D.open.length)return firstSteps();
      const out=[head('resume','Riprendi',D.ws.tabs>s.n?more('Tutte le '+D.ws.tabs+' schede','apre il gestore delle schede'):null)];
      if(!D.open.length&&!D.closed.length)return [...out,h('p',{class:'empty'},'Le schede di questo workspace compariranno qui.')];
      out.push(h('div',{class:'rows'},take(D.open,s.n).map(t=>tabRow(t))));
      if(s.n2&&D.closed.length)out.push(h('h3',{},'Chiuse da poco'),h('div',{class:'rows'},D.closed.slice(0,s.n2).map(t=>tabRow(t,true))));
      return out;
    },
    project(D,s){
      const p=D.project;if(!p)return null;
      return [head('project','Progetto',h('span',{class:'aside'},p.type)),
        h('p',{class:'state'+(p.server.on?' on':'')},h('b',{},p.server.on?'Server acceso':'Server spento'),' · ',p.server.on?p.server.url:p.server.cmd),
        s.n?h('div',{class:'rows'},p.board.slice(0,s.n).map(b=>slim(b.t,b.s,'apre «'+b.t+'» nella pagina del progetto'))):null,
        h('p',{class:'row-sub'},p.git),
        h('div',{class:'btns'},h('button',{class:'btn primary',onclick:act('apre la pagina del progetto')},'Pagina del progetto'),
          h('button',{class:'btn',onclick:act(p.server.on?'apre '+p.server.url:'avvia '+p.server.cmd)},p.server.on?'Apri il sito':'Avvia'),
          h('button',{class:'btn',onclick:act('apre la cartella')},'Cartella'))];
    },
    notes(D,s){
      if(!D.notes)return [head('notes','Note'),h('button',{class:'row',onclick:act('apre le note del workspace')},ico('notes'),h('span',{class:'row-main'},h('span',{class:'row-title'},'Scrivi una nota'),h('span',{class:'row-sub'},'Restano in questo workspace.')))];
      const all=D.notes.split('\n'),shown=take(all,s.n);
      return [head('notes','Note',more('Apri','apre le note del workspace')),h('ul',{class:'notes'},shown.map(l=>h('li',{},l))),
        all.length>shown.length?h('p',{class:'row-sub'},'e altre '+(all.length-shown.length)):null];
    },
    sessions(D,s){
      if(!D.sessions.length)return null;
      return [head('sessions','Sessioni salvate'),h('div',{class:'rows'},take(D.sessions,s.n).map(x=>slim(x.name,x.tabs+' schede','riapre la sessione «'+x.name+'»')))];
    },
    resources(D,s){
      if(!D.resources?.length)return null;
      return [head('resources','Risorse salvate',more('Aggiungi','aggiunge una risorsa al workspace')),h('div',{class:'rows'},take(D.resources,s.n).map(r=>tabRow({...r,ago:null})))];
    },
    more(D,s){return [head('more','Anche in VARCO'),h('div',{class:'abilities'},abilities(D).slice(0,s.n).map(ability))];},
    bookmarks(D,s){return [head('bookmarks','Preferiti',more('Tutti','apre il pannello Preferiti')),D.bookmarks.length?h('div',{class:'tiles'},take(D.bookmarks,s.n).map(l=>tile(l))):h('p',{class:'empty'},'Ancora nessun preferito: la stellina nella barra degli indirizzi.')];},
    top(D,s){return [head('top','Più visitati'),D.top.length?h('div',{class:'tiles'},take(D.top,s.n).map(l=>tile(l))):h('p',{class:'empty'},'I siti che visiti di più compariranno qui.')];},
    folders(){return [head('folders','Cartelle'),h('div',{class:'rows'},[['Download','downloads'],['Documenti','folder'],['Immagini','folder'],['Desktop','folder']].map(([n,i])=>h('button',{class:'row slim',onclick:act('apre la cartella '+n)},ico(i),h('span',{class:'row-title'},n))))];},
    clock(){const d=new Date();return [head('clock','Orologio'),h('div',{class:'clock'},h('b',{},d.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})),h('span',{class:'row-sub'},d.toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'})))];},
    weather(){return [head('weather','Meteo',h('span',{class:'aside'},'Milano')),h('div',{class:'clock'},h('b',{},'7° nuvoloso'),h('span',{class:'row-sub'},'dom 9° / 3° · lun 11° / 4° · mar 10° / 2°'))];},
    quicknotes(){return [head('quicknotes','Note veloci'),h('textarea',{class:'qnotes','aria-label':'Note veloci',placeholder:'Scrivi qui… (si salva da solo)'},'Comprare latte')];},
    web(){return [head('web','Pagina web',h('span',{class:'aside'},'calendar.google.com')),h('div',{class:'webw-fake'},'(qui la pagina, larga e alta quanto scegli)')];}
  };
  function abilities(D){
    const p=D.phone,j=D.jarvis,dl=D.downloads,run=dl.find(d=>!d.done);
    return [
      {id:'phone',icon:'phone',title:'Telefono',text:!p.paired?'Abbinalo: le schede passano dal PC al telefono e indietro.':p.inbox.length?p.inbox.length+(p.inbox.length===1?' cosa arrivata':' cose arrivate')+' · '+p.inbox[0].title:p.home?p.name+' collegato in casa':p.name+' · visto '+ago(p.lastSeen),
        act:!p.paired?'apre Impostazioni → Telefono con il QR':'apre il pannello Telefono',strong:p.paired&&p.inbox.length>0},
      {id:'dl',icon:'downloads',title:'Download',text:run?run.name+' · '+run.pct+'%':dl.length?dl[0].name+' · '+ago(dl[0].ago):'',act:'apre i download',hide:!dl.length},
      {id:'jarvis',icon:'jarvis',title:'JARVIS',text:j.on?j.state+' · «'+j.last+'»':'Spento. Usa il browser con te quando lo accendi.',act:'apre il pannello JARVIS'},
      {id:'game',icon:'games',title:'Giochi',text:D.game?D.game.name+' · '+D.game.last+' · '+ago(D.game.ago):'Il companion si apre da solo quando parte un gioco.',act:D.game?'apre la pagina di '+D.game.name:'apre il pannello Giochi'},
      {id:'f1',icon:'command',title:'Command center',text:'Schede, comandi, note e impostazioni da tastiera.',key:'F1',act:'apre il command center'},
      {id:'launcher',icon:'menu',title:'Launcher',text:'L’anello dei fast link, anche sopra un gioco o il desktop.',key:'Ctrl+Shift+Spazio',act:'apre il launcher'}
    ].filter(x=>!x.hide);
  }
  const ability=x=>h('button',{class:'ability'+(x.strong?' strong':''),onclick:act(x.act)},ico(x.icon),h('span',{class:'row-main'},h('span',{class:'row-title'},x.title),h('span',{class:'row-sub'},x.text)),x.key?h('kbd',{class:'key'},x.key):null);
  function firstSteps(){
    const step=(n,t,s,label)=>h('li',{},h('span',{class:'num'},n),h('span',{class:'row-main'},h('span',{class:'row-title'},t),h('span',{class:'row-sub'},s)),h('button',{class:'btn',onclick:act(label)},label));
    return [head('start','Per cominciare'),
      h('ol',{class:'steps'},
        step(1,'Porta i tuoi preferiti','Da Chrome, Edge, Firefox o Opera.','Importa'),
        step(2,'Collega una cartella','Il workspace diventa un progetto.','Scegli'),
        step(3,'Abbina il telefono','Schede dal PC al telefono e indietro.','Mostra il QR'),
        step(4,'Prova F1','Tutto VARCO da tastiera.','Apri')),
      h('p',{class:'row-sub'},'Oppure ',h('button',{class:'linkish',onclick:act('avvia il giro guidato')},'fai il giro guidato'),'.')];
  }

  function render(root,D,o,toast){
    say=toast;
    D.bookmarks=D.links.slice().reverse();
    D.top=[...new Map([...D.open,...D.closed].map(t=>[t.host,t])).values()];
    const grid=h('div',{class:'grid'});
    for(const s of o.cfg.sections){
      if(!s.on)continue;
      const def=SECTIONS.find(x=>x.id===s.id),kids=RENDER[s.id](D,s);
      if(!kids)continue; // niente da mostrare in questo workspace
      grid.append(h('section',{class:'block'+(def.wide?' wide':''),'aria-labelledby':'h-'+s.id},kids));
    }
    root.replaceChildren(h('div',{class:'A'},hero(D,o),search(),
      h('div',{class:'wsbar'},h('p',{},h('b',{},D.ws.name),h('span',{class:'row-sub'},' · '+kindLabel[D.ws.kind]+(D.ws.tabs?' · '+D.ws.tabs+(D.ws.tabs===1?' scheda aperta':' schede aperte'):''))),
        h('button',{class:'btn ghost',id:'customize','aria-expanded':String(!!o.panel),onclick:()=>o.togglePanel()},ico('settings'),o.panel?'Fatto':'Personalizza')),
      grid));
  }
  window.HomeDemo={SECTIONS,defaults,render};
})();
