'use strict';
// Finestra finta e comandi dell'anteprima: non fanno parte di VARCO.
(function(){
  const $=id=>document.getElementById(id),A=module.exports,root=document.documentElement;
  const ico=n=>"url('data:image/svg+xml,"+encodeURIComponent(ICONS[n]).replace(/'/g,'%27')+"')";
  const o={dir:'A',sc:'quotidiano',mode:'scuro',theme:'varco',width:0,compact:false,widgets:false};
  let timer;
  const say=t=>{$('toast').textContent='Anteprima: '+t;$('toast').classList.add('on');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('on'),2600);};
  const lum=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];};
  function look(){
    const ap={...A.defaultAppearance(),theme:o.theme,mode:o.mode};
    const v=A.cssVariables(A.effectiveAppearance(ap,''));
    for(const [k,x] of Object.entries(v))root.style.setProperty(k,k==='--v-wallpaper'&&x.startsWith('url(')?x.replace('url(','url(../../../'):x);
    const l=lum(v['--v-accent']);root.style.setProperty('--v-on-accent',1.05/(l+.05)>=(l+.05)/.0535?'#fff':'#07070e');
    document.body.dataset.mode=o.mode;
  }
  function draw(){
    look();
    const stage=$('stage');stage.dataset.w=o.width||'';stage.dataset.compact=o.compact;
    const width=o.width||$('win').clientWidth;
    const D=DEMO.scenario(o.sc);
    $('tabs').innerHTML=`<em class="ws">${D.ws.name}</em><em class="on">Home</em>`+D.open.slice(0,4).map(t=>`<em>${t.title}</em>`).join('');
    HomeDemo.render($('home'),D,{...o,width},say);
    measure();
  }
  // Quanto è alta la Home e quanto ci sta nel primo schermo: lo scriviamo nella barra.
  function measure(){
    const p=$('page'),home=$('home');
    $('m').textContent=`${Math.round(home.scrollHeight)} px · ${(home.scrollHeight/p.clientHeight).toFixed(1)} schermate`;
  }
  const opt=(id,label,list,key)=>`<label>${label}<select id="${id}">${list.map(([v,t])=>`<option value="${v}"${String(o[key])===String(v)?' selected':''}>${t}</option>`).join('')}</select></label>`;
  $('bar').innerHTML=
    `<div class="dirs" role="radiogroup" aria-label="Direzione">${[['A','A · Riprendi'],['B','B · Calma'],['C','C · Plancia']].map(([v,t])=>`<button role="radio" data-dir="${v}" aria-checked="${o.dir===v}">${t}</button>`).join('')}</div>`+
    opt('sc','Situazione',Object.entries(DEMO.SCENARIOS).map(([k,s])=>[k,s.label]),'sc')+
    opt('mode','Tema',[['scuro','Scuro'],['chiaro','Chiaro'],['oled','OLED']],'mode')+
    opt('theme','Colori',Object.entries(A.THEMES).map(([k,t])=>[k,t.label]),'theme')+
    opt('width','Finestra',[[0,'Larga'],[1100,'1100 px'],[780,'780 px'],[560,'Vista divisa (560)']],'width')+
    `<label><input type="checkbox" id="compact"> Compatta (F11)</label><label><input type="checkbox" id="widgets"> Con widget</label><output id="m"></output>`;
  for(const b of document.querySelectorAll('[data-dir]'))b.onclick=()=>{o.dir=b.dataset.dir;document.querySelectorAll('[data-dir]').forEach(x=>x.setAttribute('aria-checked',x===b));draw();};
  for(const k of ['sc','mode','theme'])$(k).onchange=e=>{o[k]=e.target.value;draw();};
  $('width').onchange=e=>{o.width=+e.target.value;draw();};
  $('compact').onchange=e=>{o.compact=e.target.checked;draw();};
  $('widgets').onchange=e=>{o.widgets=e.target.checked;draw();};
  // Tastiera come in VARCO: scrivendo sulla Home si finisce nella ricerca; Alt+1…9 apre un fast link; F1 il command center.
  document.addEventListener('keydown',e=>{
    if(e.target.closest('#bar'))return;
    if(e.key==='F1'){e.preventDefault();say('apre il command center');return;}
    if(e.key==='F11'){e.preventDefault();$('compact').click();return;}
    if(e.altKey&&/^[1-9]$/.test(e.key)){const l=DEMO.SCENARIOS[o.sc].links.find(x=>x.key===+e.key);say(l?'apre '+l.name+' (Alt+'+e.key+')':'Alt+'+e.key+': nessun fast link');e.preventDefault();return;}
    if(e.key.length===1&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.matches('input,textarea,select')){const q=$('q');if(q){q.focus();}}
    if(e.key==='Escape'&&e.target.id==='q'){e.target.value='';}
  });
  $('top').innerHTML=`<i style="--i:${ico('logo')}"></i><b>VARCO</b><span>Cerca o inserisci un indirizzo web</span>`;
  $('side').innerHTML=['menu','home','ws-personal','ws-project','workspace-add','bookmarks','history','tabs','downloads','notes','games','settings'].map(n=>`<i style="--i:${ico(n)}"></i>`).join('');
  new ResizeObserver(measure).observe($('page'));
  draw();
  window.demo={o,draw};
})();
