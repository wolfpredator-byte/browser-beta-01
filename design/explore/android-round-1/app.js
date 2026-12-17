'use strict';
/* Anteprima interattiva di VARCO per Android. Niente rete: gli invii al PC sono simulati. */
(()=>{
const R=window.module.exports,D=window.DATA,I=window.ICONS,$=s=>document.querySelector(s);
const phone=$('#phone'),panel=$('#panel');
const A=window.ASSET||(p=>'../../../'+p); // nella versione in un file solo le immagini sono incorporate
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ic=n=>(I[n]||'').replace('<svg','<svg aria-hidden="true"');
const letter=h=>esc((/[a-z]/i.exec(h||'')||[(h||'?')[0]])[0].toUpperCase());
const fav=h=>`<span class="fav" aria-hidden="true">${letter(h)}</span>`;

const S={nav:'A',sit:'casa',theme:'varco',mode:'scuro',fs:1,marks:false,view:'tab',sheet:null,ws:'p',active:{p:'t1',l:'t5',g:'t7'},
  tabs:D.tabs.map(t=>({...t})),marksBm:true,desktop:false,ads:true,queue:[],last:'Scheda nuova',snack:null,pageState:'ok',find:null,q:'',closed:null,
  synced:true,hideBar:true,engine:'Google',bitwarden:false,from:null};
let anim=false,timer=0,readingLock=0;

const tabsOf=()=>S.tabs.filter(t=>t.ws===S.ws);
const cur=()=>S.tabs.find(t=>t.id===S.active[S.ws])||tabsOf()[0];
const ws=()=>D.workspaces.find(w=>w.id===S.ws);
const paired=()=>S.sit!=='mai';
const pcText=()=>({casa:'In casa, raggiungibile',fuori:'Fuori casa: le schede passano via internet',spento:'Non raggiungibile',mai:'Non collegato'}[S.sit]);
const pcShort=()=>({casa:'raggiungibile',fuori:'via internet',spento:S.queue.length?S.queue.length+' in coda':'spento'}[S.sit]);
const pcDot=()=>({casa:'ok',fuori:'ok',spento:'warn',mai:'off'}[S.sit]);

/* ── Mattoncini ── */
const row=(icon,text,act,{v='',cls='',n='',sub='',arg='',dis=false,long=''}={})=>`<button class="row ${cls}" data-a="${act}" data-arg="${esc(arg)}" ${long?`data-long="${long}"`:''} ${dis?'disabled':''} ${n?`data-n="${n}"`:''}>${icon}<span class="grow"><span class="cut" style="display:block">${text}</span>${sub?`<span class="cut tiny muted" style="display:block">${sub}</span>`:''}</span>${v?`<span class="v cut">${v}</span>`:''}</button>`;
const toggle=(icon,text,key,{sub='',n=''}={})=>`<button class="row ${S[key]?'on':''}" role="switch" aria-checked="${!!S[key]}" data-a="toggle" data-arg="${key}" ${n?`data-n="${n}"`:''}>${icon}<span class="grow">${text}${sub?`<span class="tiny muted" style="display:block">${sub}</span>`:''}</span><span class="sw" aria-hidden="true"></span></button>`;
const ib=(icon,label,act,{arg='',dis=false,cls='',n=''}={})=>`<button class="ib ${cls}" data-a="${act}" data-arg="${esc(arg)}" aria-label="${label}" title="${label}" ${dis?'disabled':''} ${n?`data-n="${n}"`:''}>${ic(icon)}</button>`;
const head=(t,sub='')=>`<div class="head"><span class="grow"><b class="cut">${t}</b>${sub?`<span class="small muted cut" style="display:block">${sub}</span>`:''}</span>${ib('close','Chiudi','close')}</div>`;

/* ── Barra: tre strutture ── */
function bar(){
  const t=cur(),n=tabsOf().length,home=t.home;
  const addr=`<button class="addr" data-a="edit" aria-label="Cerca o scrivi un indirizzo">${ic(home?'search':'lock')}<span class="grow cut ${home?'muted':''}">${home?'Cerca o scrivi un indirizzo':esc(t.host)}</span></button>`;
  const count=`<button class="ib" data-a="tabs" data-long="newtab" aria-label="${n} schede" title="Schede"><span class="count">${n>99?'99':n}</span></button>`;
  const rel=home?'':ib('reload','Ricarica','reload');
  const load=`<div class="load"></div>`;
  let inner;
  if(S.nav==='A')inner=`<div class="line">${addr}${rel}${count}${ib('menu','Menu','menu')}</div>`;
  else if(S.nav==='B')inner=`<div class="tabsrow"><div class="strip">${tabsOf().map(x=>`<div class="tab ${x===t?'on':''}"><button data-a="select" data-arg="${x.id}" data-long="tabopts" aria-label="${esc(x.title)}" style="display:flex;align-items:center;gap:8px;justify-content:center;min-width:44px;height:44px">${x.home?`<span class="fav">${ic('home')}</span>`:fav(x.host)}<span class="t cut small">${esc(x.title)}</span></button><button class="x" data-a="closetab" data-arg="${x.id}" aria-label="Chiudi scheda">${ic('close')}</button></div>`).join('')}</div>${ib('plus','Nuova scheda','newtab')}</div><div class="line">${addr}${rel}<button class="ib" data-a="tabs" aria-label="Workspace ${esc(ws().name)} e schede" title="Workspace e schede"><span class="dot" style="--c:${ws().color};width:13px;height:13px"></span></button>${ib('menu','Menu','menu')}</div>`;
  else inner=`<div class="line">${addr}${rel}<button class="ib" data-a="cc" aria-label="Apri tutto: ${n} schede e comandi" title="Schede e comandi">${ic('up')}</button></div>`;
  return `<div class="bar">${inner}${load}</div>${home?'':`<button class="mini" data-a="showbar" aria-label="Mostra la barra"><span>${ic('lock')}${esc(t.host)}</span></button>`}`;
}

/* ── Scheda: Home, pagina, errore ── */
const wall=()=>A((R.themeAssets(S.theme)||R.themeAssets('varco')).wallpaper);
function home(){
  const d=new Date(),time=d.toLocaleTimeString('it',{hour:'2-digit',minute:'2-digit'}),date=d.toLocaleDateString('it',{weekday:'long',day:'numeric',month:'long'});
  const first=S.sit==='mai';
  const bms=first?[]:D.bookmarks;
  let pc='';
  if(first)pc=`<div class="onpc">${row(ic('pc'),'Collega VARCO sul PC','pair',{sub:'Preferiti, schede e file da una parte all’altra'})}</div>`;
  else if(S.sit==='casa'){const x=D.onPc[0].tabs[0];pc=`<div class="onpc"><button class="row" data-a="openpc" data-arg="${esc(x.title)}|${x.host}" data-n="0.53">${ic('pc')}<span class="grow"><span class="tiny muted" style="display:block">Sul PC adesso</span><span class="cut" style="display:block">${esc(x.title)}</span></span></button></div>`;}
  else if(S.queue.length)pc=`<div class="onpc">${row(ic('clock'),S.queue.length===1?'1 scheda aspetta il PC':S.queue.length+' schede aspettano il PC','pc',{})}</div>`;
  return `<div class="wall" style="background-image:url('${wall()}')"></div><div class="home">
    ${S.nav==='B'?'':`<button class="ws" data-a="tabs"><span class="dot" style="--c:${ws().color}"></span>${esc(ws().name)}</button>`}
    <div class="clock"><b>${time}</b><span>${date[0].toUpperCase()+date.slice(1)}</span></div>
    ${bms.length?`<div class="icons">${bms.slice(0,8).map(b=>`<button class="tile" data-a="go" data-arg="${esc(b.title)}|${b.host}" data-long="bmopts">${fav(b.title)}<span class="cut">${esc(b.title)}</span></button>`).join('')}</div>`
      :`<p class="muted small" style="margin-top:24px">Qui compaiono i tuoi preferiti. Collegando il PC arrivano da soli.</p>`}
    ${pc}</div>`;
}
const article=()=>`<div class="hero" data-long="image" style="background-image:url('${A('assets/home-bg.jpg')}')" role="img" aria-label="Foto del lago al tramonto"></div><article>
  <h1>Giro dei laghi in due giorni: tappe, rifugi e cosa portare</h1>
  <p style="color:#6b6a62">Aggiornato il 3 dicembre · 9 minuti di lettura</p>
  <p>Il giro parte dal parcheggio della diga e si chiude in due giorni senza fretta. Il primo lago si raggiunge in un’ora e mezza, su un sentiero largo.</p>
  <p>Per la notte c’è il <a data-a="link" data-long="link">rifugio Lago Scuro</a>, che d’inverno apre solo su prenotazione. Porta contanti: il segnale non arriva e il lettore delle carte spesso non va.</p>
  <h2>Primo giorno</h2><p>Dalla diga segui i segnavia bianchi e rossi fino al bivio. A destra si sale al secondo lago, a sinistra si resta in quota. Con la neve è meglio la via di sinistra.</p>
  <p>Il rifugio compare all’ultimo, dietro il dosso. Se arrivi dopo le quattro fai una telefonata dal bivio, dove il telefono prende ancora.</p>
  <h2>Cosa portare</h2><p>Scarponi asciutti, un cambio completo, la mappa di carta. La <a data-a="link" data-long="link">guida alle misure degli scarponi</a> aiuta a scegliere il numero giusto per la discesa.</p>
  <p>Nello zaino tieni anche una lampada frontale con batterie di scorta. D’inverno il sole sparisce dietro la cresta molto prima del tramonto.</p>
  <h2>Secondo giorno</h2><p>Si scende dal versante opposto e si torna alla diga costeggiando il lago grande. È la parte più lunga ma anche la più dolce.</p>
  <p>Al lago grande c’è una spiaggia di sassi dove fermarsi. Da lì al parcheggio mancano quaranta minuti.</p></article>`;
function page(){
  const t=cur();
  if(S.pageState==='errore')return `<div class="err">${ic('warning')}<h2>Non riesco ad aprire ${esc(t.host)}</h2><p class="muted">Il sito non risponde. Può essere spento, oppure la rete del telefono non arriva fin lì.</p><div class="acts"><button class="btn pri" data-a="retry">Riprova</button>${paired()?`<button class="btn" data-a="send" data-arg="${esc(S.last)}">Aprilo sul PC</button>`:''}</div></div>`;
  let body=t.page?article():`<article style="padding-top:30px"><h1>${esc(t.title||t.host)}</h1><p>Pagina finta di ${esc(t.host)}, per provare schede e menu.</p><p>Tieni premuto <a data-a="link" data-long="link">questo link</a> per vedere cosa puoi farne.</p></article>`;
  if(S.find){const q=S.find.q.trim();if(q.length>1){let i=0;body=body.replace(new RegExp('(?<=>[^<]*)('+q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')(?=[^<]*<)','gi'),m=>`<mark class="${i++===S.find.i?'cur':''}">${m}</mark>`);S.find.n=i;}else S.find.n=0;}
  return `<div class="web">${body}</div>`;
}

/* ── Pagine intere ── */
function grid(){
  const list=tabsOf(),t=cur(),q=S.q.toLowerCase(),shown=list.filter(x=>!q||x.title.toLowerCase().includes(q)||(x.host||'').includes(q));
  return `<section class="full"><div class="top"><h1>Schede</h1>${ib('tab-reopen','Riapri l’ultima scheda chiusa','reopen',{dis:!S.closed,n:'0.52'})}${ib('close','Torna alla pagina','back')}</div>
  <div class="chips" style="padding:0 14px 8px;flex:none">${D.workspaces.map(w=>`<button class="chip ${w.id===S.ws?'on':''}" data-a="ws" data-arg="${w.id}" data-long="wsopts"><span class="dot" style="--c:${w.color}"></span>${esc(w.name)} <span class="tiny">${S.tabs.filter(x=>x.ws===w.id).length}</span></button>`).join('')}<button class="chip" data-a="newws" aria-label="Nuovo workspace">${ic('plus')}</button></div>
  ${list.length>8?`<div class="field" style="margin:0 14px 8px;flex:none">${ic('search')}<input id="gq" aria-label="Cerca tra le schede" placeholder="Cerca tra ${list.length} schede" value="${esc(S.q)}"></div>`:''}
  <div class="body"><div class="grid">${shown.map(x=>`<div class="card ${x===t?'on':''}" data-card="${x.id}"><div class="ch"><span class="grow cut small">${esc(x.title)}</span><button class="x" data-a="closetab" data-arg="${x.id}" aria-label="Chiudi ${esc(x.title)}">${ic('close')}</button></div><button class="pv ${x.home||x.page?'':'sleep'}" data-a="select" data-arg="${x.id}" data-long="tabopts" aria-label="Apri ${esc(x.title)}" ${x.home?`style="background-image:url('${wall()}')"`:''}>${x.home?'':x.page?`<b>${esc(x.title)}</b>Il giro parte dal parcheggio della diga e si chiude in due giorni senza fretta. Il primo lago si raggiunge in un’ora e mezza, su un sentiero largo.`:fav(x.host)}</button></div>`).join('')}</div>${shown.length?'':'<p class="note">Nessuna scheda con questo testo.</p>'}</div>
  <div class="foot"><button class="btn pri" data-a="newtab">Nuova scheda</button><button class="btn nar" data-a="closeall">Chiudi tutte</button></div></section>`;
}
function pcPage(){
  const on=S.sit==='casa';
  if(!paired())return pairPage();
  return `<section class="full"><div class="top">${ib('back','Indietro','back')}<h1 class="cut">Il tuo PC</h1></div><div class="body">
   <div class="pcstate"><span class="dot ${pcDot()}"></span><span class="grow"><b>${D.pc}</b><span class="small muted">${pcText()}${S.sit==='spento'?'. Accendi VARCO sul PC: ciò che è in coda parte da solo.':''}</span></span><button class="btn" data-a="check">${S.checking?'<span class="spin" style="display:inline-block"></span>':'Controlla'}</button></div>
   <div class="three"><button data-a="sendfile" ${on?'':'disabled'} data-n="0.53">${ic('image')}<span>Foto</span></button><button data-a="sendfile" ${on?'':'disabled'} data-n="0.53">${ic('folder')}<span>File</span></button><button data-a="sendtext" data-n="0.53">${ic('copy')}<span>Testo copiato</span></button></div>
   ${on?'':`<p class="note">Foto e file passano solo sulla Wi-Fi di casa.</p>`}
   ${S.queue.length?`<div class="h">In coda</div>${S.queue.map((x,i)=>`<div class="row">${ic('clock')}<span class="grow"><span class="cut" style="display:block">${esc(x.title)}</span><span class="tiny muted">${esc(x.target)}</span></span>${ib('close','Togli dalla coda','unqueue',{arg:i})}</div>`).join('')}`:''}
   <div class="h" data-n="0.53">Aperte sul PC</div>
   ${on?D.onPc.map(g=>g.tabs.map(x=>row(fav(x.host),esc(x.title),'openpc',{arg:x.title+'|'+x.host,sub:g.ws+(x.active?' · la stai guardando':'')})).join('')).join(''):`<p class="note">${S.sit==='fuori'?'Si vedono quando sei sulla Wi-Fi di casa.':'Compaiono quando il PC è acceso.'}</p>`}
   <div class="hr"></div>${row(ic('qr'),'Collega di nuovo con un QR','pair')}${row(ic('trash'),'Scollega questo PC','unpair')}
  </div></section>`;
}
const pairPage=()=>`<section class="full"><div class="top">${ib('back','Indietro','back')}<h1>Collega il PC</h1></div><div class="body">
  <div class="qr" aria-label="Riquadro della fotocamera">${ic('qr')}</div>
  <ol class="steps"><li>Sul PC apri VARCO, poi Impostazioni → Telefono.</li><li>Premi «Collega un telefono»: compare il QR.</li><li>Telefono e PC devono essere sulla stessa Wi-Fi.</li></ol>
  <div style="padding:0 12px;display:grid;gap:8px"><button class="btn pri" data-a="paired">Inquadra il QR</button><button class="btn" data-a="paired">Incolla il codice</button></div></div></section>`;
function settings(){
  const modes={scuro:'Scuro',chiaro:'Chiaro',oled:'OLED'};
  return `<section class="full"><div class="top">${ib('back','Indietro','back')}<h1>Impostazioni</h1></div><div class="body">
   <div class="h">Aspetto</div><div class="seg" role="group" aria-label="Modalità">${Object.entries(modes).map(([k,l])=>`<button class="${S.mode===k?'on':''}" aria-pressed="${S.mode===k}" data-a="mode" data-arg="${k}">${l}</button>`).join('')}</div>
   ${row(ic('palette'),'Tema','themes',{v:esc(R.THEMES[S.theme].label)})}
   ${toggle(ic('pc'),'Uguale al PC','synced',{sub:'Tema e colori seguono VARCO sul PC',n:'0.53'})}
   ${toggle(ic('down'),'Riduci la barra mentre leggo','hideBar')}
   <div class="h">Navigazione</div>
   ${row(ic('search'),'Motore di ricerca','todo',{v:'Google'})}
   ${toggle(ic('shield'),'Blocca gli annunci','ads',{n:'0.52'})}
   ${row(ic('mic'),'Permessi dei siti','todo',{n:'0.52',v:'2 siti'})}
   ${row(ic('trash'),'Cancella dati di navigazione','todo',{n:'0.52'})}
   <div class="h">Collegamento</div>
   ${row(ic('pc'),paired()?D.pc:'Collega il PC','pc',{v:paired()?pcShort():''})}
   <div class="h">Password</div>
   ${row(ic('lock'),'Password salvate in VARCO','pwd',{v:'7',n:'0.54'})}
   <div class="h">VARCO</div>${row(ic('downloads'),'Aggiornamenti','todo',{v:'0.51.0'})}
  </div></section>`;
}
const themes=()=>`<section class="full"><div class="top">${ib('back','Indietro','settings')}<h1>Tema</h1></div><div class="body">${[['preset','Con sfondo'],['tinta','Solo colore']].map(([g,l])=>`<div class="h">${l}</div><div class="themes">${Object.entries(R.THEMES).filter(([,t])=>t.group===g).map(([k,t])=>`<button class="${S.theme===k?'on':''}" aria-pressed="${S.theme===k}" data-a="theme" data-arg="${k}"><i style="--c:${t.accent}"></i><span class="cut">${esc(t.label)}</span></button>`).join('')}</div>`).join('')}</div></section>`;
function library(){
  const tab=S.lib||'preferiti',empty=S.sit==='mai';let body='';
  if(tab==='preferiti')body=empty?`<p class="note">Ancora nessun preferito. Dal menu di una pagina tocca la stella; quelli del PC arrivano dopo il collegamento.</p>`:D.bookmarks.map(b=>row(fav(b.title),esc(b.title),'go',{arg:b.title+'|'+b.host,sub:esc(b.host),long:'bmopts'})).join('');
  else if(tab==='cronologia'){let last='';body=empty?`<p class="note">Qui trovi le pagine che apri da questo telefono.</p>`:D.history.map(h=>`${h.d!==last?(last=h.d,`<div class="h">${h.d}</div>`):''}${row(fav(h.host),esc(h.title||h.host),'go',{arg:(h.title||h.host)+'|'+h.host,sub:esc(h.host),v:h.t})}`).join('');}
  else body=empty?`<p class="note">Nessun file scaricato.</p>`:row(ic('notes'),'Rete sentieri, edizione invernale.pdf','todo',{sub:'48 MB · ieri'})+row(ic('image'),'lago-tramonto.jpg','todo',{sub:'2,1 MB · ieri'});
  return `<section class="full"><div class="top">${ib('back','Indietro','back')}<h1>Raccolta</h1></div><div class="seg" style="margin:0 12px 6px">${[['preferiti','Preferiti'],['cronologia','Cronologia'],['download','Download']].map(([k,l])=>`<button class="${tab===k?'on':''}" aria-pressed="${tab===k}" data-a="lib" data-arg="${k}">${l}</button>`).join('')}</div><div class="body">${body}</div></section>`;
}

/* ── Pannelli dal basso ── */
const KB=`<div class="kb" aria-hidden="true"><div>${[...'qwertyuiop'].map(k=>`<i>${k}</i>`).join('')}</div><div>${[...'asdfghjkl'].map(k=>`<i>${k}</i>`).join('')}</div><div>${[...'zxcvbnm'].map(k=>`<i>${k}</i>`).join('')}</div><div><i class="w">123</i><i class="sp"></i><i class="w">Vai</i></div></div>`;
const COMMANDS=()=>[['pc','Manda al PC','sendsheet'],['search','Cerca nella pagina','find'],['bookmark','Preferiti','libp'],['history','Cronologia','libc'],['settings','Impostazioni','settings'],['palette','Tema','themes'],['tab-new','Nuova scheda','newtab']];
function results(){
  const q=S.q.trim().toLowerCase(),has=x=>(x||'').toLowerCase().includes(q),hasAll=x=>has(x.title)||has(x.host);
  const tabs=S.tabs.filter(t=>!t.home&&t!==cur());
  if(!q){
    if(S.sheet==='cc')return `<div class="h" style="padding-top:8px">Schede aperte</div>`+tabsOf().slice(0,6).map(t=>row(t.home?`<span class="fav">${ic('home')}</span>`:fav(t.host),esc(t.title),'select',{arg:t.id,v:t===cur()?'aperta':''})).join('')+(tabsOf().length>6?row(ic('tabs'),`Tutte le ${tabsOf().length} schede`,'tabs'):'');
    if(S.sit==='mai')return `<p class="note">Scrivi un indirizzo o una ricerca. Funzionano anche le scorciatoie: «!yt gatti» cerca su YouTube.</p>`;
    return row(ic('copy'),'Apri il link copiato','go',{arg:'Rifugio Lago Scuro: prezzi e prenotazioni|rifugiolagoscuro.it',sub:'rifugiolagoscuro.it/prenota',cls:'main'})
      +D.history.slice(1,4).map(h=>row(ic('history'),esc(h.title),'go',{arg:h.title+'|'+h.host,sub:esc(h.host),n:'0.52'})).join('');
  }
  let out='';
  if(S.sheet==='cc')out+=COMMANDS().filter(c=>has(c[1])).slice(0,2).map(c=>row(ic(c[0]),c[1],c[2],{v:'comando'})).join('');
  out+=tabs.filter(hasAll).slice(0,2).map(t=>row(ic('tabs'),esc(t.title),'select',{arg:t.id,v:'scheda aperta'})).join('');
  out+=D.bookmarks.filter(hasAll).slice(0,2).map(b=>row(ic('bookmark'),esc(b.title),'go',{arg:b.title+'|'+b.host,v:esc(b.host)})).join('');
  out+=D.history.filter(hasAll).slice(0,2).map(h=>row(ic('history'),esc(h.title||h.host),'go',{arg:(h.title||h.host)+'|'+h.host,v:esc(h.host)})).join('');
  return out+row(ic('search'),`Cerca «${esc(S.q.trim())}»`,'go',{arg:S.q.trim()+'|google.com',v:'Google'});
}
function sheet(){
  const t=cur(),on=!t.home;
  switch(S.sheet){
    case 'menu':case 'ccmenu':return `${head(on?esc(t.title):'Home',on?esc(t.host):esc(ws().name))}
      <div class="quick">${ib('back','Indietro','todo',{dis:!on})}${ib('forward','Avanti','todo',{dis:true})}${ib(S.marksBm&&on?'bookmark-filled':'bookmark',S.marksBm?'Togli dai preferiti':'Aggiungi ai preferiti','star',{dis:!on,cls:S.marksBm&&on?'on':''})}${ib('share','Condividi','todo',{dis:!on})}${ib('home','Home','gohome',{dis:!on})}${ib('tab-new','Nuova scheda','newtab')}</div>
      <div class="body">${paired()?(on?row(ic('pc'),'Manda al PC','sendsheet',{cls:'main',v:S.sit==='spento'?'parte dopo':''}):''):row(ic('pc'),'Collega il PC','pair',{cls:'main'})}
      ${on?row(ic('search'),'Cerca nella pagina','find',{n:'0.52'})+toggle(ic('phone'),'Versione desktop','desktop')+toggle(ic('shield'),'Blocca gli annunci qui','ads',{n:'0.52'}):''}
      <div class="hr"></div>${row(ic('bookmarks'),'Preferiti','libp')}${row(ic('history'),'Cronologia e download','libc',{n:'0.52'})}
      ${paired()?row(ic('pc'),'Il tuo PC','pc',{v:pcShort()}):''}${row(ic('settings'),'Impostazioni','settings')}</div>`;
    case 'edit':return `<div class="body" id="res">${results()}</div><div class="field">${ic('search')}<input id="q" aria-label="Cerca o scrivi un indirizzo" placeholder="Cerca o scrivi un indirizzo" value="${esc(S.q)}" autocomplete="off">${ib('close','Annulla','close')}</div>${KB}`;
    case 'cc':return `<div class="body" id="res">${results()}</div>${on?`<div class="chips" style="padding:8px 2px 4px">${[['pc','Manda al PC',paired()?'sendsheet':'pair'],['bookmark','Preferito','star'],['search','Cerca nella pagina','find'],['share','Condividi','todo']].map(c=>`<button class="chip" data-a="${c[2]}">${ic(c[0])}${c[1]}</button>`).join('')}</div>`:''}
      <div class="chips" style="padding:4px 2px">${D.workspaces.map(w=>`<button class="chip ${w.id===S.ws?'on':''}" data-a="wscc" data-arg="${w.id}"><span class="dot" style="--c:${w.color}"></span>${w.name}</button>`).join('')}</div>
      <div class="field">${ic('search')}<input id="q" aria-label="Cerca schede, pagine e comandi" placeholder="Cerca schede, pagine, comandi" value="${esc(S.q)}" autocomplete="off">${ib('plus','Nuova scheda','newtab')}${ib('settings','Impostazioni','settings')}</div>`;
    case 'send':return `${head('Manda a '+D.pc,pcText())}<div class="body">${[['tab-new','Scheda nuova'],['external','Finestra nuova'],['info','Chiedi sul PC']].sort((a,b)=>(b[1]===S.last)-(a[1]===S.last)).map(x=>row(ic(x[0]),x[1],'send',{arg:x[1],v:x[1]===S.last?'ultima scelta':'',cls:x[1]===S.last?'main':''})).join('')}<div class="h">In un workspace del PC</div>${D.workspaces.map(w=>row(`<span class="dot" style="--c:${w.color};margin:0 5px 0 6px"></span>`,esc(w.name),'send',{arg:'Workspace '+w.name,v:S.last==='Workspace '+w.name?'ultima scelta':''})).join('')}</div>`;
    case 'link':return `${head('Rifugio Lago Scuro','rifugiolagoscuro.it/prenota')}<div class="body">${row(ic('tab-new'),'Apri in una scheda dietro','linkback')}${paired()?row(ic('pc'),'Manda al PC','send',{arg:S.last,v:S.last,cls:'main'}):''}${row(ic('copy'),'Copia il link','say',{arg:'Link copiato'})}${row(ic('share'),'Condividi','todo')}</div>`;
    case 'image':return `${head('lago-tramonto.jpg','sentieridicasa.it')}<div class="body">${row(ic('downloads'),'Scarica l’immagine','say',{arg:'lago-tramonto.jpg scaricata'})}${paired()?row(ic('pc'),'Manda l’immagine al PC','sendfile',{n:'0.53',dis:S.sit!=='casa',sub:S.sit==='casa'?'':'Solo sulla Wi-Fi di casa'}):''}${row(ic('image'),'Apri in una scheda','say',{arg:'Aperta dietro'})}${row(ic('copy'),'Copia l’indirizzo','say',{arg:'Indirizzo copiato'})}</div>`;
    case 'tabopts':{const x=S.tabs.find(y=>y.id===S.opt)||t;return `${head(esc(x.title),esc(x.host||''))}<div class="body">${!x.home&&paired()?row(ic('pc'),'Manda al PC','send',{arg:S.last,v:S.last}):''}${D.workspaces.filter(w=>w.id!==x.ws).map(w=>row(`<span class="dot" style="--c:${w.color};margin:0 5px 0 6px"></span>`,'Sposta in '+w.name,'move',{arg:w.id})).join('')}${row(ic('tabs'),'Chiudi le altre','closeothers')}${row(ic('close'),'Chiudi','closetab',{arg:x.id})}</div>`;}
    case 'bmopts':return `${head(esc(S.opt.split('|')[0]),esc(S.opt.split('|')[1]))}<div class="body">${row(ic('tab-new'),'Apri in una scheda nuova','go',{arg:S.opt})}${row(ic('notes'),'Cambia nome','todo')}${row(ic('trash'),'Togli dai preferiti','say',{arg:'Tolto dai preferiti'})}</div>`;
    case 'wsopts':return `${head(esc(D.workspaces.find(w=>w.id===S.opt)?.name||'Workspace'))}<div class="body">${row(ic('notes'),'Nome e colore','todo')}${row(ic('trash'),'Elimina con le sue schede','todo')}</div>`;
    case 'share':return `${head('Condividi','rifugiolagoscuro.it/prenota')}<div class="share"><button class="vr" data-a="sendshare" data-n="0.53"><i>${ic('pc')}</i>Manda al PC</button><button class="vr" data-a="go" data-arg="Rifugio Lago Scuro: prezzi e prenotazioni|rifugiolagoscuro.it"><i>${ic('tab-new')}</i>Apri in VARCO</button><button data-a="todo"><i>${ic('copy')}</i>Copia</button><button data-a="todo"><i>${ic('more')}</i>Altro</button></div><p class="note">«Manda al PC» non apre VARCO: torni subito alla tua app.</p>`;
    case 'pwd':return `${head('Password salvate in VARCO','7 account, solo su questo telefono')}<div class="body"><p class="note">Dalla 0.46 il PC usa Bitwarden. Queste password non si sincronizzano più: esportale prima di cancellarle.</p>${row(ic('external'),'Esporta per Bitwarden','say',{arg:'File pronto per Bitwarden'})}${row(ic('lock'),'Vedi le password','todo',{v:'chiede l’impronta'})}${row(ic('trash'),'Cancella da VARCO','todo',{dis:true,sub:'Si attiva dopo l’esportazione'})}</div>`;
  }
  return '';
}
const snack=()=>{const s=S.snack;return s?`<div class="snack" role="status">${s.busy?'<span class="spin"></span>':s.icon?ic(s.icon):''}<span class="grow">${esc(s.text)}</span>${s.act?`<button data-a="${s.act}" data-arg="${esc(s.arg||'')}">${s.label}</button>`:''}</div>`:'';};

/* ── Disegno ── */
function colors(){
  const v=R.cssVariables({theme:S.theme,mode:S.mode});
  for(const [k,x] of Object.entries(v))if(/^--s-/.test(k))phone.style.setProperty(k,x);
  const light=S.mode==='chiaro',g=v['--s-ground'];
  phone.style.setProperty('--veil1',R.mix(g,g,0)+(light?'b8':'40'));phone.style.setProperty('--veil2',g+(light?'d8':'99'));
  phone.style.setProperty('--good',light?'#2e7d32':'#58c66b');phone.style.setProperty('--wait',light?'#a66300':'#ffb638');phone.style.setProperty('--bad',light?'#b3261e':'#ff8a80');
  phone.style.setProperty('--fs',S.fs);phone.style.setProperty('--s-on-sig',v['--v-on-accent']);
}
function render(a=false){
  const body=phone.querySelector('.full .body,.web'),top=body?.scrollTop||0,kind=S.view+(S.lib||'')+S.active[S.ws],same=kind===render.kind;render.kind=kind;
  colors();
  phone.className=(S.marks?'marks ':'')+'nav'+S.nav+(a?' anim':'');
  const t=cur();
  const lightPage=S.view==='other'||(S.view==='tab'&&!t.home&&S.pageState!=='errore');
  let main;
  if(S.view==='other')main=`<div class="other"><b>Marta</b><p>Guarda questo, per sabato va bene? rifugiolagoscuro.it/prenota</p></div>`;
  else main=t.home?home():page();
  const full=S.view==='grid'?grid():S.view==='pc'?pcPage():S.view==='pair'?pairPage():S.view==='settings'?settings():S.view==='themes'?themes():S.view==='library'?library():'';
  const find=S.find?`<div class="find">${`<input id="fq" aria-label="Cerca nella pagina" placeholder="Cerca nella pagina" value="${esc(S.find.q)}">`}<span class="small muted" id="fn">${S.find.q.length>1?(S.find.n?`${S.find.i+1} di ${S.find.n}`:'niente'):''}</span>${ib('up','Precedente','findprev')}${ib('down','Successivo','findnext')}${ib('close','Chiudi la ricerca','findclose')}</div>`:'';
  phone.innerHTML=`<div class="sys" style="${lightPage&&!full?'background:#fbfaf7;color:#23231f':''}"><span>${new Date().toLocaleTimeString('it',{hour:'2-digit',minute:'2-digit'})}</span><i></i></div>${main}${S.view==='other'||S.find||full?'':bar()}${find}${full}${S.sheet?`<div class="scrim" data-a="close"></div><div class="sheet" role="dialog" aria-label="Pannello">${sheet()}</div>`:''}${snack()}<span class="handle" style="${lightPage&&!full&&!S.sheet?'background:#23231f':''}"></span>`;
  const nb=phone.querySelector('.full .body,.web');if(nb&&same){readingLock=Date.now()+200;nb.scrollTop=top;}
  if(S.sheet==='edit'){const q=$('#q');q.focus();q.setSelectionRange(99,99);}
  if(S.find){const q=$('#fq');q.focus();q.setSelectionRange(99,99);const m=phone.querySelector('mark.cur'),w=phone.querySelector('.web');if(m&&w){readingLock=Date.now()+200;w.scrollTop+=m.getBoundingClientRect().top-w.getBoundingClientRect().top-w.clientHeight/2;}}
  const tb=phone.querySelector('.tab.on');if(tb)tb.parentNode.scrollLeft=tb.offsetLeft-60;
  bindScroll();drawPanel();
}
function bindScroll(){
  const w=phone.querySelector('.web');if(!w)return;let last=w.scrollTop;
  w.addEventListener('scroll',()=>{const y=w.scrollTop;if(Date.now()<readingLock){last=y;return;}if(Math.abs(y-last)<14)return;phone.classList.toggle('reading',S.hideBar&&y>last&&y>50);last=y;},{passive:true});
}
function say(text,o={}){clearTimeout(timer);S.snack={text,...o};render();if(!o.busy)timer=setTimeout(()=>{S.snack=null;render();},o.ms||4500);}
function load(){const l=phone.querySelector('.load');l?.animate([{width:'5%'},{width:'80%',offset:.7},{width:'100%',opacity:0}],{duration:900,easing:'ease-out'});}
function open(title,host,{behind=false}={}){
  const t=cur();S.pageState='ok';
  if(behind){S.tabs.splice(S.tabs.indexOf(t)+1,0,{id:'n'+Date.now(),ws:S.ws,title,host});return;}
  if(t.home)Object.assign(t,{home:false,title,host,page:host==='sentieridicasa.it'});
  else{const n={id:'n'+Date.now(),ws:S.ws,title,host,page:host==='sentieridicasa.it'};S.tabs.splice(S.tabs.indexOf(t)+1,0,n);S.active[S.ws]=n.id;}
  S.marksBm=D.bookmarks.some(b=>b.host===host);
}
/** L'esito vero: prima «Mando…», poi com'è andata. */
function send(title,target){
  say('Mando al PC…',{busy:true});
  timer=setTimeout(()=>{
    if(S.sit==='casa')say(target==='Chiedi sul PC'?'Arrivata: scegli sul PC dove aprirla':`Aperta sul PC · ${target}`,{icon:'check'});
    else if(S.sit==='fuori')say('Mandata via internet: si apre appena il PC la riceve',{icon:'check'});
    else{S.queue.push({title,target});say('Il PC non risponde. È in coda, parte da sola',{icon:'clock',act:'pc',label:'Vedi',ms:6000});}
  },S.sit==='spento'?1500:900);
}
function closeTab(id){
  const t=S.tabs.find(x=>x.id===id);if(!t)return;const i=S.tabs.indexOf(t),sib=tabsOf(),k=sib.indexOf(t);
  S.tabs.splice(i,1);S.closed={t,i};
  if(!tabsOf().length)S.tabs.push({id:'h'+Date.now(),ws:t.ws,title:'Home',home:true});
  if(S.active[t.ws]===id)S.active[t.ws]=tabsOf()[Math.min(k,tabsOf().length-1)].id;
  say('Scheda chiusa',{act:'reopen',label:'Annulla',ms:5000});
}
const ACT={
  close(){S.sheet=null;S.q='';if(S.view==='other')S.view='tab';},back(){S.view='tab';S.q='';},
  edit(){S.sheet='edit';S.q='';},menu(){S.sheet='menu';},cc(){S.sheet='cc';S.q='';},
  tabs(){S.sheet=null;S.view='grid';S.q='';},showbar(){phone.classList.remove('reading');return true;},
  reload(){load();return true;},retry(){S.pageState='ok';setTimeout(load);},
  select(id){const t=S.tabs.find(x=>x.id===id);S.ws=t.ws;S.active[t.ws]=id;S.view='tab';S.sheet=null;S.q='';S.pageState='ok';S.marksBm=D.bookmarks.some(b=>b.host===t.host);},
  newtab(){const n={id:'n'+Date.now(),ws:S.ws,title:'Home',home:true};S.tabs.splice(S.tabs.indexOf(cur())+1,0,n);S.active[S.ws]=n.id;S.view='tab';S.sheet=S.nav==='C'?'cc':'edit';S.q='';},
  closetab(id){S.sheet=null;closeTab(id);return true;},
  closeothers(){const n=tabsOf().length-1;S.tabs=S.tabs.filter(t=>t.ws!==S.ws||t.id===S.opt);S.active[S.ws]=S.opt;S.sheet=null;say(`${n} schede chiuse`);return true;},
  closeall(){const n=tabsOf().length,old=S.tabs.slice(),act=S.active[S.ws];S.tabs=S.tabs.filter(t=>t.ws!==S.ws);const h={id:'h'+Date.now(),ws:S.ws,title:'Home',home:true};S.tabs.push(h);S.active[S.ws]=h.id;S.undo={old,act,ws:S.ws};say(`${n} schede chiuse`,{act:'undoall',label:'Annulla',ms:6000});return true;},
  undoall(){S.tabs=S.undo.old;S.active[S.undo.ws]=S.undo.act;S.snack=null;},
  reopen(){const c=S.closed;if(c){S.tabs.splice(c.i,0,c.t);S.active[c.t.ws]=c.t.id;S.closed=null;S.snack=null;}},
  ws(id){S.ws=id;S.q='';},wscc(id){S.ws=id;},newws(){say('Qui si crea un workspace, come oggi');return true;},
  move(id){const t=S.tabs.find(x=>x.id===S.opt),from=t.ws;if(S.tabs.filter(x=>x.ws===from).length===1)S.tabs.push({id:'h'+Date.now(),ws:from,title:'Home',home:true});t.ws=id;if(S.active[from]===t.id)S.active[from]=S.tabs.find(x=>x.ws===from).id;S.sheet=null;say('Spostata in '+D.workspaces.find(w=>w.id===id).name);return true;},
  go(arg){const i=arg.lastIndexOf('|');S.sheet=null;S.q='';S.view='tab';open(arg.slice(0,i),arg.slice(i+1));setTimeout(load);},
  gohome(){const t=cur();Object.assign(t,{home:true,title:'Home',page:false});S.sheet=null;},
  star(){S.marksBm=!S.marksBm;S.sheet=null;say(S.marksBm?'Aggiunta ai preferiti':'Tolta dai preferiti',{icon:S.marksBm?'bookmark-filled':''});return true;},
  toggle(k){S[k]=!S[k];if(k==='desktop'&&S.sheet==='menu')setTimeout(load);},
  sendsheet(){S.sheet='send';},send(target){S.last=target;S.sheet=null;send(cur().title,target);return true;},
  sendshare(){S.sheet=null;send('Rifugio Lago Scuro',S.last);return true;},
  sendfile(){S.sheet=null;say('Mando lago-tramonto.jpg…',{busy:true});timer=setTimeout(()=>say('Sul PC, in Download',{icon:'check'}),1100);return true;},
  sendtext(){send('Testo copiato','Appunti');return true;},
  unqueue(i){S.queue.splice(+i,1);},
  check(){S.checking=true;render();setTimeout(()=>{S.checking=false;say(S.sit==='casa'?'Il PC risponde':S.sit==='fuori'?'PC non in casa: si usa internet':'Nessuna risposta dal PC');},1200);return true;},
  openpc(arg){ACT.go(arg);},pc(){S.sheet=null;S.snack=null;S.view='pc';},pair(){S.sheet=null;S.view='pair';},
  paired(){S.sit='casa';S.view='tab';say(`Collegato a ${D.pc}. Arrivano i tuoi preferiti`,{icon:'check'});return true;},
  unpair(){S.sit='mai';S.view='tab';say('PC scollegato');return true;},
  settings(){S.sheet=null;S.view='settings';},themes(){S.sheet=null;S.view='themes';},theme(k){S.theme=k;S.synced=false;},mode(k){S.mode=k;S.synced=false;},
  lib(k){S.lib=k;},libp(){S.sheet=null;S.view='library';S.lib='preferiti';},libc(){S.sheet=null;S.view='library';S.lib='cronologia';},
  link(){S.sheet=null;open('Rifugio Lago Scuro: prezzi e prenotazioni','rifugiolagoscuro.it');setTimeout(load);},
  linkback(){S.sheet=null;open('Rifugio Lago Scuro: prezzi e prenotazioni','rifugiolagoscuro.it',{behind:true});say('Aperta dietro',{icon:'check'});return true;},
  find(){S.sheet=null;S.find={q:'',i:0,n:0};},findnext(){if(S.find.n)S.find.i=(S.find.i+1)%S.find.n;},findprev(){if(S.find.n)S.find.i=(S.find.i-1+S.find.n)%S.find.n;},findclose(){S.find=null;},
  pwd(){S.sheet='pwd';},say(t){S.sheet=null;say(t,{icon:'check'});return true;},todo(){say('In questa anteprima non fa niente');return true;}
};
const LONG={link(){S.sheet='link';},image(){S.sheet='image';},tabopts(e){S.opt=e.dataset.arg;S.sheet='tabopts';},bmopts(e){S.opt=e.dataset.arg;S.sheet='bmopts';},wsopts(e){S.opt=e.dataset.arg;S.sheet='wsopts';},newtab(){ACT.newtab();}};

/* ── Tocchi, pressione lunga, trascinare per chiudere ── */
let press=0,fired=false,drag=null;
const longPress=e=>{const el=e.target.closest?.('[data-long]');if(!el)return false;fired=true;LONG[el.dataset.long](el);render(true);return true;};
phone.addEventListener('pointerdown',e=>{
  fired=false;clearTimeout(press);const x=e.clientX,y=e.clientY;
  if(e.target.closest('[data-long]')&&e.button===0)press=setTimeout(()=>{if(!drag?.moved)longPress(e);},450);
  const c=e.target.closest('[data-card]');drag={x,y,c,moved:false};
});
phone.addEventListener('pointermove',e=>{
  if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>9)clearTimeout(press);
  if(drag.c&&!fired&&e.buttons&&(drag.moved||Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy))){drag.moved=true;drag.dx=dx;drag.c.style.transform=`translateX(${dx}px)`;drag.c.style.opacity=1-Math.min(.7,Math.abs(dx)/200);}
});
const end=()=>{clearTimeout(press);if(drag?.moved){fired=true;if(Math.abs(drag.dx)>80)closeTab(drag.c.dataset.card);else{drag.c.style.transform='';drag.c.style.opacity='';}}if(fired)setTimeout(()=>{fired=false;},60);drag=null;};
phone.addEventListener('pointerup',end);phone.addEventListener('pointercancel',end);
phone.addEventListener('contextmenu',e=>{if(e.target.closest('[data-long]')){e.preventDefault();clearTimeout(press);if(!fired)longPress(e);}});
phone.addEventListener('click',e=>{
  if(fired){fired=false;e.preventDefault();return;}
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const before=S.sheet;const done=ACT[b.dataset.a]?.(b.dataset.arg);
  if(done!==true)render(S.sheet&&S.sheet!==before);
});
phone.addEventListener('input',e=>{
  if(e.target.id==='q'){S.q=e.target.value;$('#res').innerHTML=results();}
  if(e.target.id==='fq'){S.find.q=e.target.value;S.find.i=0;render();render();}
  if(e.target.id==='gq'){S.q=e.target.value;render();const g=$('#gq');if(g){g.focus();g.setSelectionRange(99,99);}}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='q'&&S.q.trim()){ACT.go(S.q.trim()+'|'+(/^\S+\.\S+$/.test(S.q.trim())?S.q.trim():'google.com'));render();}
  else if(e.key==='Enter'&&e.target.id==='fq'){ACT.findnext();render();}
  else if(e.key==='Escape'){if(S.sheet)ACT.close();else if(S.find)S.find=null;else if(S.view!=='tab')ACT.back();else return;render();}
});

/* ── Comandi dell'anteprima ── */
const NAV={A:['A · Una barra','Com’è oggi, più ordinata: indirizzo, schede, menu. È la più semplice e lascia più spazio alla pagina.'],B:['B · Schede in vista','Le schede stanno sopra l’indirizzo, come in VARCO sul PC. Cambi scheda con un tocco, ma la barra è più alta.'],C:['C · Un pannello solo','Come F1: un pulsante apre schede, ricerca e comandi insieme. Meno posti da ricordare, un tocco in più per il menu.']};
const SIT={casa:'In casa',fuori:'Fuori casa',spento:'PC spento',mai:'Mai collegato'};
const SCENES={Home(){base();S.active.p='t4';},Pagina(){base();},Schede(){base();S.view='grid';},'50 schede'(){base();S.view='grid';S.tabs=S.tabs.concat(Array.from({length:46},(_,i)=>({id:'m'+i,ws:'p',title:D.many[i%D.many.length]+(i>=D.many.length?' '+(1+i/D.many.length|0):''),host:'sito'+i+'.it'})));},
  'Manda al PC'(){base();S.sheet=paired()?'send':null;if(!paired())S.view='pair';},'Link premuto'(){base();S.sheet='link';},'Da un’altra app'(){base();S.view='other';S.sheet='share';},'Arriva dal PC'(){base();if(!paired())S.sit='casa';S.snack={text:'Da '+D.pc+': Listino materiali 2027',icon:'pc',act:'openpc',arg:'Listino materiali 2027|forniture-edili.it',label:'Apri'};},
  'Pagina in errore'(){base();S.pageState='errore';},'Cerca nella pagina'(){base();S.find={q:'rifugio',i:0,n:0};},'Il tuo PC'(){base();S.view=paired()?'pc':'pair';},Impostazioni(){base();S.view='settings';}};
function base(){clearTimeout(timer);Object.assign(S,{view:'tab',sheet:null,find:null,q:'',ws:'p',pageState:'ok',snack:null,marksBm:true,closed:null,tabs:D.tabs.map(t=>({...t})),active:{p:'t1',l:'t5',g:'t7'}});}
const grp=(o,key)=>`<div class="g">${Object.entries(o).map(([k,l])=>`<button aria-pressed="${S[key]===k||String(S[key])===k}" data-k="${key}" data-v="${k}">${l}</button>`).join('')}</div>`;
let drawn='';
function drawPanel(){
  const html=`<h1>VARCO per Android</h1><p>Si usa come l’app: tocca, scorri, tieni premuto. I dati sono finti.</p>
  <h2>Struttura</h2>${grp(Object.fromEntries(Object.entries(NAV).map(([k,v])=>[k,v[0]])),'nav')}<p class="why">${NAV[S.nav][1]}</p>
  <h2>Vai a</h2><div class="g">${Object.keys(SCENES).map(k=>`<button data-scene="${k}">${k}</button>`).join('')}</div>
  <h2>Collegamento col PC</h2>${grp(SIT,'sit')}
  <h2>Aspetto</h2>${grp({scuro:'Scuro',chiaro:'Chiaro',oled:'OLED'},'mode')}<div style="height:8px"></div><select data-k="theme" aria-label="Tema">${Object.entries(R.THEMES).filter(([k])=>!window.THEMES_ONLY||window.THEMES_ONLY.includes(k)||R.THEMES[k].group==='tinta').map(([k,t])=>`<option value="${k}" ${S.theme===k?'selected':''}>${t.label}</option>`).join('')}</select>
  <h2>Testo</h2>${grp({1:'Normale',1.3:'Grande'},'fs')}
  <h2>In quale versione arriva</h2>${grp({false:'Nascosto',true:'Mostra'},'marks')}<p class="why">Senza numero: 0.51, la prima.</p>`;
  if(html!==drawn){const f=document.activeElement,k=panel.contains(f)?[f.dataset.k,f.dataset.v,f.dataset.scene]:null,top=panel.scrollTop;panel.innerHTML=drawn=html;panel.scrollTop=top;
    if(k)[...panel.querySelectorAll('button,select')].find(b=>b.dataset.k===k[0]&&b.dataset.v===k[1]&&b.dataset.scene===k[2])?.focus();}
}
panel.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.scene){SCENES[b.dataset.scene]();document.body.classList.remove('showpanel');render(true);if(S.find)render();return;}
  const {k,v}=b.dataset;S[k]=k==='marks'?v==='true':k==='fs'?+v:v;
  if(k==='nav'&&['menu','cc'].includes(S.sheet))S.sheet=null;
  if(k==='sit'){S.snack=null;if(v==='mai'){S.queue=[];if(S.view==='pc')S.view='pair';}if(v==='casa'&&S.queue.length){const n=S.queue.length;S.queue=[];say(n===1?'La scheda in coda è arrivata sul PC':`${n} schede in coda arrivate sul PC`,{icon:'check'});return;}}
  render();
});
panel.addEventListener('change',e=>{if(e.target.dataset.k==='theme'){S.theme=e.target.value;render();}});
$('#openpanel').onclick=e=>{const on=document.body.classList.toggle('showpanel');e.currentTarget.textContent=on?'Chiudi':'Anteprima';};
window.PREVIEW={S,render,SCENES};
const h=new URLSearchParams(location.hash.slice(1));if(h.get('nav'))S.nav=h.get('nav');if(h.get('scena')&&SCENES[h.get('scena')])SCENES[h.get('scena')]();
render();
})();
