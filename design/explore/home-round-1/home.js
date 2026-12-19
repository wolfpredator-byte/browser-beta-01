'use strict';
// Le tre direzioni della Home. Disegnano dentro #page partendo da una situazione (data.js).
(function(){
  const h=(tag,attrs,...kids)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs||{})){
      if(v==null||v===false)continue;if(k==='class')n.className=v;else if(k.startsWith('on'))n[k]=v;else if(k==='style')n.style.cssText=v;else n.setAttribute(k,v===true?'':v);}
    for(const k of kids.flat()){if(k==null||k===false)continue;n.append(k instanceof Node?k:document.createTextNode(k));}return n;};
  const ico=(n,cls='')=>h('i',{class:'ic '+cls,'aria-hidden':'true',style:`--i:url("data:image/svg+xml,${encodeURIComponent(ICONS[n]||ICONS.search)}")`});
  const ago=ms=>ms<90e3?'adesso':ms<3600e3?Math.round(ms/60e3)+' min fa':ms<86400e3?Math.round(ms/3600e3)+' h fa':Math.round(ms/86400e3)+' giorni fa';
  const kindLabel={personale:'Workspace',progetto:'Progetto',gioco:'Gioco'};
  const badge=s=>h('span',{class:'fav',style:'--c:'+s.color,'aria-hidden':'true'},(s.name.match(/[A-Za-z0-9]/)||['·'])[0].toUpperCase());
  let say=()=>{};
  const act=(label,fn)=>()=>{if(fn)fn();say(label);};

  // ── Pezzi comuni ─────────────────────────────────────────────
  function search(D,size){
    const f=h('form',{class:'search '+size,role:'search',onsubmit:e=>{e.preventDefault();const q=f.q.value.trim();if(q){say('cerca «'+q+'» sul web');f.q.value='';}}},
      ico('search'),h('input',{name:'q',id:'q','aria-label':'Cerca sul web o scrivi un indirizzo',placeholder:'Cerca sul web o scrivi un indirizzo',autocomplete:'off'}),
      h('kbd',{class:'hint'},'Invio'));
    return f;
  }
  function linkTile(l,i){
    return h('button',{class:'tile',title:l.url+(l.key?' · Alt+'+l.key:''),onclick:act('apre '+l.name)},badge(l),h('span',{class:'tile-name'},l.name),
      l.key?h('kbd',{class:'key'},'Alt+'+l.key):null);
  }
  function fastLinks(D,max,{title=true,empty=true}={}){
    const list=D.links.slice(0,max),more=D.links.length-list.length;
    const add=h('button',{class:'tile add',onclick:act('aggiungi un fast link: indirizzo, o la pagina che hai aperto')},h('span',{class:'fav plus','aria-hidden':'true'},'+'),h('span',{class:'tile-name'},'Aggiungi'));
    const row=h('div',{class:'tiles'},list.map(linkTile),more>0?h('button',{class:'tile',onclick:act('mostra tutti i '+D.links.length+' fast link')},h('span',{class:'fav plus','aria-hidden':'true'},'+'+more),h('span',{class:'tile-name'},'Tutti')):null,add);
    return h('section',{class:'block','aria-labelledby':'h-links'},
      title?h('div',{class:'bhead'},h('h2',{id:'h-links'},'Fast link'),D.links.some(l=>l.key)?h('span',{class:'aside'},'Alt+1…9 li apre da ogni pagina'):null):null,
      row,!D.links.length&&empty?h('p',{class:'empty'},'I siti che usi di più, a un clic. Gli stessi del launcher e del command center.'):null);
  }
  const tabRow=(t,closed)=>h('button',{class:'row',onclick:act((closed?'riapre ':'va alla scheda ')+t.title)},badge(t),
    h('span',{class:'row-main'},h('span',{class:'row-title'},t.title),h('span',{class:'row-sub'},t.host)),h('span',{class:'row-when'},closed?'chiusa '+ago(t.ago):ago(t.ago)));
  function resume(D,max){
    const s=h('section',{class:'block','aria-labelledby':'h-resume'},h('div',{class:'bhead'},h('h2',{id:'h-resume'},'Riprendi'),
      D.ws.tabs>max?h('button',{class:'more',onclick:act('apre il gestore delle schede')},'Tutte le '+D.ws.tabs+' schede'):null));
    if(!D.open.length&&!D.closed.length){s.append(h('p',{class:'empty'},'Le schede di questo workspace compariranno qui, con quelle chiuse da poco.'));return s;}
    s.append(h('div',{class:'rows'},D.open.slice(0,max).map(t=>tabRow(t))));
    if(D.closed.length)s.append(h('h3',{},'Chiuse da poco'),h('div',{class:'rows'},D.closed.slice(0,Math.max(2,Math.ceil(max/2))).map(t=>tabRow(t,true))));
    return s;
  }
  function project(D){
    const p=D.project;if(!p)return null;
    return h('section',{class:'block','aria-labelledby':'h-proj'},
      h('div',{class:'bhead'},h('h2',{id:'h-proj'},'Progetto'),h('span',{class:'aside'},p.type)),
      h('p',{class:'state'+(p.server.on?' on':'')},h('b',{},p.server.on?'Server acceso':'Server spento'),' · ',p.server.on?p.server.url:p.server.cmd),
      h('div',{class:'rows'},p.board.map(b=>h('button',{class:'row slim',onclick:act('apre «'+b.t+'» nella pagina del progetto')},h('span',{class:'row-title'},b.t),h('span',{class:'row-when'},b.s)))),
      h('p',{class:'row-sub'},p.git+' · '+p.path),
      h('div',{class:'btns'},h('button',{class:'btn primary',onclick:act('apre la pagina del progetto')},'Pagina del progetto'),
        h('button',{class:'btn',onclick:act(p.server.on?'apre '+p.server.url:'avvia '+p.server.cmd)},p.server.on?'Apri il sito':'Avvia'),
        h('button',{class:'btn',onclick:act('apre la cartella')},'Cartella')));
  }
  function notes(D,lines){
    if(!D.notes)return h('section',{class:'block'},h('div',{class:'bhead'},h('h2',{},'Note')),
      h('button',{class:'row',onclick:act('apre le note del workspace')},ico('notes'),h('span',{class:'row-main'},h('span',{class:'row-title'},'Scrivi una nota'),h('span',{class:'row-sub'},'Restano in questo workspace.'))));
    const all=D.notes.split('\n');
    return h('section',{class:'block','aria-labelledby':'h-notes'},h('div',{class:'bhead'},h('h2',{id:'h-notes'},'Note'),h('button',{class:'more',onclick:act('apre le note del workspace')},'Apri')),
      h('ul',{class:'notes'},all.slice(0,lines).map(l=>h('li',{},l))),all.length>lines?h('p',{class:'row-sub'},'e altre '+(all.length-lines)):null);
  }
  function sessions(D){
    if(!D.sessions.length)return null;
    return h('section',{class:'block','aria-labelledby':'h-sess'},h('div',{class:'bhead'},h('h2',{id:'h-sess'},'Sessioni salvate')),
      h('div',{class:'rows'},D.sessions.map(s=>h('button',{class:'row slim',onclick:act('riapre la sessione «'+s.name+'»')},h('span',{class:'row-title'},s.name),h('span',{class:'row-when'},s.tabs+' schede')))));
  }
  // Stato di quello che VARCO sa fare oltre il web: una riga ciascuno, solo parole vere.
  function abilities(D){
    const p=D.phone,j=D.jarvis,dl=D.downloads,run=dl.find(d=>!d.done);
    return [
      {id:'phone',icon:'phone',title:'Telefono',text:!p.paired?'Abbinalo: le schede passano dal PC al telefono e indietro.':p.inbox.length?p.inbox.length+(p.inbox.length===1?' cosa arrivata':' cose arrivate')+' · '+p.inbox[0].title:p.home?p.name+' collegato in casa':p.name+' · visto '+ago(p.lastSeen*1),
        act:!p.paired?'apre Impostazioni → Telefono con il QR':'apre il pannello Telefono',strong:p.paired&&p.inbox.length>0},
      {id:'dl',icon:'downloads',title:'Download',text:run?run.name+' · '+run.pct+'%':dl.length?dl[0].name+' · '+ago(dl[0].ago):'Nessun download.',act:'apre i download',hide:!dl.length},
      {id:'jarvis',icon:'jarvis',title:'JARVIS',text:j.on?j.state+' · «'+j.last+'»':'Spento. Usa il browser con te quando lo accendi.',act:'apre il pannello JARVIS'},
      {id:'game',icon:'games',title:'Giochi',text:D.game?D.game.name+' · '+D.game.last+' · '+ago(D.game.ago):'Il companion si apre da solo quando parte un gioco.',act:D.game?'apre la pagina di '+D.game.name:'apre il pannello Giochi',hide:!D.game&&!D.firstRun},
      {id:'f1',icon:'command',title:'Command center',text:'Schede, comandi, note e impostazioni da tastiera.',key:'F1',act:'apre il command center'},
      {id:'launcher',icon:'menu',title:'Launcher',text:'L’anello dei fast link, anche sopra un gioco o il desktop.',key:'Ctrl+Shift+Spazio',act:'apre il launcher'}
    ].filter(x=>!x.hide);
  }
  const ability=x=>h('button',{class:'ability'+(x.strong?' strong':''),onclick:act(x.act)},ico(x.icon),h('span',{class:'row-main'},h('span',{class:'row-title'},x.title),h('span',{class:'row-sub'},x.text)),x.key?h('kbd',{class:'key'},x.key):null);
  function firstSteps(){
    const step=(n,t,s,label)=>h('li',{},h('span',{class:'num'},n),h('span',{class:'row-main'},h('span',{class:'row-title'},t),h('span',{class:'row-sub'},s)),h('button',{class:'btn',onclick:act(label)},label));
    return h('section',{class:'block','aria-labelledby':'h-start'},h('div',{class:'bhead'},h('h2',{id:'h-start'},'Per cominciare'),h('button',{class:'more',onclick:act('nasconde «Per cominciare»')},'Nascondi')),
      h('ol',{class:'steps'},
        step(1,'Porta i tuoi preferiti','Da Chrome, Edge, Firefox o Opera, con la cronologia.','Importa'),
        step(2,'Collega una cartella','Il workspace diventa un progetto, con la sua pagina.','Scegli la cartella'),
        step(3,'Abbina il telefono','Le schede passano dal PC al telefono e indietro.','Mostra il QR'),
        step(4,'Prova F1','Tutto VARCO da tastiera: scrivi cosa vuoi fare.','Apri')),
      h('p',{class:'row-sub'},'Oppure ',h('button',{class:'linkish',onclick:act('avvia il giro guidato')},'fai il giro guidato'),' (3 minuti).'));
  }
  function widgets(on){
    if(!on)return null;
    return h('section',{class:'block','aria-labelledby':'h-wid'},h('div',{class:'bhead'},h('h2',{id:'h-wid'},'Widget'),h('span',{class:'aside'},'si aggiungono da Personalizza')),
      h('div',{class:'wid'},h('div',{class:'meteo'},h('b',{},'7°'),h('span',{},'Milano · nuvoloso'),h('span',{class:'row-sub'},'dom 9° / 3° · lun 11° / 4°')),
        h('div',{class:'webw'},h('span',{class:'row-sub'},'Pagina web · calendar.google.com'),h('div',{class:'webw-fake'},'(qui la pagina, alta quanto scegli)'))));
  }
  function wsHead(D,{customize=true}={}){
    const k=D.ws.kind;
    return h('header',{class:'wshead'},
      h('div',{},h('h1',{},D.ws.name),h('p',{class:'row-sub'},kindLabel[k]+(D.project?' · '+D.project.path:'')+(D.ws.tabs?' · '+D.ws.tabs+(D.ws.tabs===1?' scheda aperta':' schede aperte'):''))),
      customize?h('button',{class:'btn ghost',onclick:act('Personalizza: scegli cosa vedere in questa Home')},ico('settings'),'Personalizza'):null);
  }

  // ── A · Riprendi ─────────────────────────────────────────────
  function dirA(D,o){
    const narrow=o.width<900;
    const right=[project(D),notes(D,D.project?2:3),sessions(D)].filter(Boolean);
    return h('div',{class:'A'},
      wsHead(D),search(D,'mid'),fastLinks(D,narrow?6:9),
      D.firstRun?firstSteps():h('div',{class:'cols'},h('div',{class:'col main'},resume(D,narrow?4:6)),h('div',{class:'col side'},right)),
      widgets(o.widgets),
      h('section',{class:'block','aria-labelledby':'h-more'},h('div',{class:'bhead'},h('h2',{id:'h-more'},'Anche in VARCO')),
        h('div',{class:'abilities'},abilities(D).map(ability))));
  }
  // ── B · Calma ────────────────────────────────────────────────
  function dirB(D,o){
    const inbox=D.phone.paired&&D.phone.inbox[0];
    return h('div',{class:'B'},
      h('div',{class:'sheet'},
        h('p',{class:'wsline'},ico('logo'),h('span',{},D.ws.name)),
        search(D,'big'),
        fastLinks(D,8,{title:false}),
        D.open.length?h('div',{class:'pills','aria-label':'Riprendi'},h('span',{class:'aside'},'Riprendi'),
          D.open.slice(0,3).map(t=>h('button',{class:'pill',onclick:act('va alla scheda '+t.title)},badge(t),h('span',{},t.title))),
          D.ws.tabs>3?h('button',{class:'more',onclick:act('apre il gestore delle schede')},'tutte ('+D.ws.tabs+')'):null):null,
        inbox?h('button',{class:'pill wide',onclick:act('apre ciò che è arrivato dal telefono')},ico('phone'),h('span',{},'Dal telefono: '+inbox.title+' · '+ago(inbox.ago))):null,
        D.firstRun?h('p',{class:'row-sub center'},'Aggiungi i siti che usi di più. Il resto di VARCO è a un tasto: F1.'):null),
      h('p',{class:'keys'},h('span',{},h('kbd',{},'F1'),' tutto VARCO'),h('span',{},h('kbd',{},'Alt+1…9'),' fast link'),h('span',{},h('kbd',{},'Ctrl+Shift+Spazio'),' launcher'),
        h('button',{class:'linkish',onclick:act('Personalizza: scegli cosa vedere in questa Home')},'Personalizza')));
  }
  // ── C · Plancia ──────────────────────────────────────────────
  function zone(id,title,icon,kids,extra){return h('section',{class:'zone','aria-labelledby':'z-'+id},h('div',{class:'bhead'},h('h2',{id:'z-'+id},ico(icon),title),extra||null),kids);}
  function dirC(D,o){
    const ab=Object.fromEntries(abilities(D).map(x=>[x.id,x]));
    return h('div',{class:'C'},
      h('div',{class:'ctop'},search(D,'mid'),
        h('nav',{class:'wschips','aria-label':'Workspace'},D.workspaces.map(w=>h('button',{class:'chip'+(w.name===D.ws.name?' on':''),'aria-current':w.name===D.ws.name?'page':null,onclick:act('passa al workspace '+w.name)},ico(w.kind==='progetto'?'ws-project':w.kind==='gioco'?'ws-gaming':'ws-personal'),w.name,w.tabs?h('span',{class:'n'},w.tabs):null)),
          h('button',{class:'chip',onclick:act('crea un workspace')},'+'))),
      h('div',{class:'zones'},
        zone('web','Web','tabs',[fastLinks(D,8,{title:false}),resume(D,4)]),
        zone('lavoro','Lavoro','project',[D.project?project(D):h('p',{class:'empty'},'Collega una cartella a questo workspace: diventa un progetto con la sua pagina, il server e la board.'),notes(D,3),sessions(D)].filter(Boolean)),
        zone('dev','Telefono e file','phone',[ability(ab.phone),D.phone.paired&&D.phone.inbox.length?h('div',{class:'rows'},D.phone.inbox.map(x=>h('button',{class:'row slim',onclick:act('apre '+x.title)},h('span',{class:'row-title'},x.title),h('span',{class:'row-when'},ago(x.ago))))):null,
          ab.dl?ability(ab.dl):null,h('div',{class:'btns'},['Download','Documenti','Desktop'].map(n=>h('button',{class:'btn',onclick:act('apre la cartella '+n)},ico('folder'),n)))]),
        zone('ai','JARVIS e giochi','jarvis',[ability(ab.jarvis),ab.game?ability(ab.game):null,ability(ab.f1),ability(ab.launcher)]),
        o.widgets?zone('wid','Widget','settings',[widgets(true)]):null));
  }

  window.HomeDemo={render(root,D,o,toast){say=toast;root.replaceChildren(({A:dirA,B:dirB,C:dirC})[o.dir](D,o));}};
})();
