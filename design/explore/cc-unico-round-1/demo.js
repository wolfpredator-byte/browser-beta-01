'use strict';
(function(){
  const $=id=>document.getElementById(id),I=CommandCenter.icons,stage=$('stage'),ring=$('ring'),veil=$('veil');
  const o={scene:'varco',theme:'scuro',acc:'#00d5ee',photos:'si',veil:'nuovo',state:'normale',width:'larga'};
  const CHOICES=[['scene','Dove',[['varco','Dentro VARCO'],['desk','Sul desktop'],['game','Sopra un gioco']]],['photos','Anteprima delle schede',[['si','Con l’ultima foto'],['no','Solo icona e titolo']]],
    ['veil','Sfondo del launcher',[['nuovo','Solo dietro l’anello'],['oggi','Com’è oggi']]],['state','Situazione',[['normale','Normale'],['many','Più di 100 schede'],['jarvis','JARVIS spento'],['closed','VARCO chiuso']]],
    ['theme','Tema',[['scuro','Scuro'],['chiaro','Chiaro'],['oled','OLED']]],['acc','Accento',[['#00d5ee','Ciano'],['#8b7dff','Viola'],['#ff9d4d','Arancio']]],['width','Finestra',[['larga','Larga'],['stretta','Stretta (780)']]]];
  let timer;const toast=t=>{const n=$('toast');n.textContent=t;n.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>n.classList.remove('on'),2600);};
  const cc=new CommandCenter($('cc'),{onClose:()=>$('go').focus({preventScroll:true})});

  const SCENES={
    varco:()=>`<div class="v"><div class="v-top">VARCO<span>github.com/varco/releases</span></div><div class="v-side">${I.web+I.workspace+I.link+I.session+I.note}</div><div class="v-page">${thumb('code',250)}</div><div class="v-tabs"><i>Note della release</i><i>Destiny 2 · confronto armi</i><i>Come funziona CSS Grid</i></div></div>`,
    desk:()=>`<div class="d"><div class="d-win"><p>Relazione.docx</p>${thumb('doc',215)}</div><div class="d-bar"></div></div>`,
    game:()=>`<div class="g"><div class="g-hud g-hp"></div><div class="g-hud g-cross"></div><div class="g-hud g-ammo">24 <small>/ 112</small></div></div>`
  };
  // ── Launcher (semplificato: qui serve solo a mostrare sfondo, colori e passaggio) ──
  const SLOTS={desk:['GitHub','Posta','Destiny Item Manager','VARCO','Note','Calendario',null,null],game:['light.gg','Destiny Item Manager','Reset','Build Titano','Discord','Note',null,null]};
  let sel=0,live=null;
  function drawRing(){
    const a=SLOTS[o.scene],N=8,c=220,Ro=212,Ri=122,pt=(r,d)=>[c+r*Math.cos((d-90)*Math.PI/180),c+r*Math.sin((d-90)*Math.PI/180)].map(v=>v.toFixed(1));
    const prof=o.scene==='game'?['#ff9d4d','Destiny 2']:['#5aa9ff','Generale'];
    const seg=i=>{const s=i*45-21.2,e=i*45+21.2;return `<path class="seg${i===sel?' on':''}" data-s="${i}" d="M${pt(Ro,s)}A${Ro} ${Ro} 0 0 1 ${pt(Ro,e)}L${pt(Ri,e)}A${Ri} ${Ri} 0 0 0 ${pt(Ri,s)}Z"/>`;};
    ring.innerHTML=`<div class="r ${o.scene}" style="--prof:${prof[0]}"><svg viewBox="0 0 440 440">${a.map((_,i)=>seg(i)).join('')}<path class="arc" d="M${pt(219,sel*45-17)}A219 219 0 0 1 ${pt(219,sel*45+17)}"/></svg>${a.map((t,i)=>{const [x,y]=pt(167,i*45);return `<div class="lab${t?'':' free'}" style="left:${x/4.4}%;top:${y/4.4}%">${t?I[/Note/.test(t)?'note':/VARCO/.test(t)?'projects':'link']:''}<span>${t||'Libero'}</span><kbd>${i+1}</kbd></div>`;}).join('')}
      <div class="core"><span class="who"><i></i>${prof[1]}</span><b>${a[sel]||'Posto libero'}</b><span>Invio per ${a[sel]?'aprire':'scegliere'}</span><button data-cc>Command center</button></div></div>`;
    ring.querySelectorAll('[data-s]').forEach(p=>{p.onmousemove=e=>{if(!live){live=[e.screenX,e.screenY,0];return;}if(!live[2]&&Math.hypot(e.screenX-live[0],e.screenY-live[1])<=4)return;live[2]=1;if(sel!==+p.dataset.s){sel=+p.dataset.s;ring.querySelector('.r').style.animation='none';still();}};p.onclick=()=>{sel=+p.dataset.s;pick();};});
    ring.querySelector('[data-cc]').onclick=e=>{e.stopPropagation();press();};
  }
  const still=()=>{drawRing();ring.querySelector('.r').style.animation='none';};
  function pick(){const t=SLOTS[o.scene][sel];hideRing();toast(t?'Apri: '+t:'Qui scegli cosa mettere nel posto '+(sel+1));}
  function hideRing(){ring.hidden=true;veil.hidden=true;$('go').focus({preventScroll:true});}
  function showRing(){sel=0;live=null;ring.hidden=false;veil.hidden=false;veil.className=o.veil+' '+o.scene;ring.tabIndex=-1;drawRing();ring.focus();}
  ring.onclick=e=>{if(e.target===ring)hideRing();};
  ring.onkeydown=e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
    if(d){e.preventDefault();sel=(sel+d+8)%8;still();}else if(e.key==='Enter'&&!e.target.closest('button')){e.preventDefault();pick();}else if(/^[1-8]$/.test(e.key)){sel=+e.key-1;pick();}else if(e.key==='Escape')hideRing();};

  const ctx=()=>({outside:o.scene!=='varco',photos:o.photos==='si',many:o.state==='many',jarvisOff:o.state==='jarvis',closed:o.state==='closed'&&o.scene!=='varco',toast});
  /** La scorciatoia: dentro VARCO apre e chiude; fuori anello → command center → anello. */
  function press(){
    if(o.scene==='varco'){cc.isOpen?cc.close():cc.open(ctx());return;}
    if(cc.isOpen){cc.close();showRing();}else if(!ring.hidden){hideRing();cc.open(ctx());}else showRing();
  }
  addEventListener('keydown',e=>{if(e.key==='F1'||(e.code==='Space'&&e.ctrlKey&&e.altKey)){e.preventDefault();press();}});

  function apply(){
    document.documentElement.dataset.theme=o.theme;document.documentElement.style.setProperty('--acc',o.acc);
    stage.dataset.scene=o.scene;stage.classList.toggle('narrow',o.width==='stretta');
    $('scene').innerHTML=SCENES[o.scene]();
    $('go').innerHTML=(o.scene==='varco'?'Apri il command center':'Premi la scorciatoia')+'<kbd>F1</kbd>';
  }
  $('bar').innerHTML=`<button id="go"></button>`+CHOICES.map(([k,t,l])=>`<label>${t}<select data-k="${k}">${l.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label>`).join('');
  $('go').onclick=press;
  $('bar').querySelectorAll('select').forEach(s=>s.onchange=()=>{
    const was=cc.isOpen?'cc':!ring.hidden?'ring':'';o[s.dataset.k]=s.value;cc.lost=null;
    if(was==='cc'){cc.close();}if(was)hideRing();apply();
    // Cambi un'opzione e resti sulla stessa superficie, così confronti al volo.
    if(s.dataset.k==='veil'&&o.scene!=='varco')showRing();else if(was==='cc'&&s.dataset.k!=='scene')cc.open(ctx());else if(was==='ring'&&o.scene!=='varco')showRing();
    else if(s.dataset.k==='state'&&s.value==='closed'&&o.scene==='varco')toast('Vale fuori da VARCO: scegli «Sul desktop» o «Sopra un gioco»');
  });
  apply();cc.open(ctx());
  window.demo={o,press,cc,apply,ctx};
})();
