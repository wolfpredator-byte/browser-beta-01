'use strict';
// Finestra finta, comandi dell'anteprima e pannello Personalizza (questo sì, è una proposta per VARCO).
(function(){
  const $=id=>document.getElementById(id),A=module.exports,root=document.documentElement;
  const ico=n=>"url('data:image/svg+xml,"+encodeURIComponent(ICONS[n]).replace(/'/g,'%27')+"')";
  const o={sc:'quotidiano',mode:'scuro',theme:'varco',width:0,compact:false,panel:false,cfg:HomeDemo.defaults()};
  let timer;
  const say=t=>{$('toast').textContent='Anteprima: '+t;$('toast').classList.add('on');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('on'),2600);};
  const lum=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];};
  function look(){
    const v=A.cssVariables(A.effectiveAppearance({...A.defaultAppearance(),theme:o.theme,mode:o.mode},''));
    for(const [k,x] of Object.entries(v))root.style.setProperty(k,k==='--v-wallpaper'&&x.startsWith('url(')?x.replace('url(','url(../../../'):x);
    const l=lum(v['--v-accent']);root.style.setProperty('--v-on-accent',1.05/(l+.05)>=(l+.05)/.0535?'#fff':'#07070e');
    document.body.dataset.mode=o.mode;
    o.logo='../../../'+((A.themeAssets(o.theme)||A.themeAssets('varco')).logo);
  }
  // Ridisegna solo la Home: la posizione della pagina e il fuoco nel pannello restano dove sono.
  function drawHome(){
    const page=$('page'),top=page.scrollTop;
    HomeDemo.render($('home'),DEMO.scenario(o.sc),o,say);
    page.scrollTop=top;measure();
  }
  function draw(){
    look();
    const stage=$('stage');stage.dataset.w=o.width||'';stage.dataset.compact=o.compact;stage.dataset.panel=o.panel;
    const D=DEMO.scenario(o.sc);
    $('tabs').innerHTML=`<em class="ws">${D.ws.name}</em><em class="on">Home</em>`+D.open.slice(0,4).map(t=>`<em>${t.title}</em>`).join('');
    drawHome();
  }
  function measure(){const p=$('page'),home=$('home');$('m').textContent=`${Math.round(home.scrollHeight)} px · ${(home.scrollHeight/p.clientHeight).toFixed(1)} schermate`;}

  // ── Pannello Personalizza ──────────────────────────────────
  const el=(tag,attrs={},...kids)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k.includes('-'))n.setAttribute(k,v);else n[k]=v;}n.append(...kids.filter(k=>k!=null));return n;};
  function countSelect(s,def,key,list,unit){
    const sel=el('select',{'aria-label':def.label+': quante '+unit});
    for(const v of list)sel.append(el('option',{value:v,textContent:v===0?'Tutte':String(v),selected:s[key]===v}));
    sel.onchange=()=>{s[key]=+sel.value;drawHome();};
    return el('label',{className:'cnt'},sel,el('span',{textContent:unit}));
  }
  function buildPanel(){
    const p=$('custom');p.replaceChildren();
    p.append(el('div',{className:'ph'},el('h2',{id:'cust-t',textContent:'Personalizza la Home'}),el('button',{className:'x',textContent:'Fatto',onclick:togglePanel})),
      el('p',{className:'pnote',textContent:'Le modifiche si vedono subito. Valgono per tutti i workspace; una sezione senza niente da mostrare non compare.'}));
    // Logo, nome e motto
    const heroBox=el('fieldset',{className:'seg'},el('legend',{textContent:'Logo, nome e motto'}));
    for(const [v,t] of [['grande','Grandi'],['medio','Medi'],['piccolo','In una riga'],['nascosto','Nascosti']]){
      const r=el('input',{type:'radio',name:'hero',value:v,checked:o.cfg.hero===v});r.onchange=()=>{o.cfg.hero=v;drawHome();};
      heroBox.append(el('label',{},r,el('span',{textContent:t})));
    }
    p.append(heroBox,el('h3',{textContent:'Sezioni'}));
    const list=el('ol',{className:'secs'});
    for(const s of o.cfg.sections)list.append(row(s));
    p.append(list,el('button',{className:'reset',textContent:'Torna come all’inizio',onclick:()=>{o.cfg=HomeDemo.defaults();buildPanel();drawHome();say('Home come all’inizio');}}));
    // Spostare una riga: si riordina il nodo (niente ridisegno) e il fuoco torna sul pulsante usato.
    function row(s){
      const def=HomeDemo.SECTIONS.find(x=>x.id===s.id);
      const cb=el('input',{type:'checkbox',checked:s.on});cb.onchange=()=>{s.on=cb.checked;li.classList.toggle('off',!s.on);drawHome();};
      const move=dir=>{const arr=o.cfg.sections,i=arr.indexOf(s),j=i+dir;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];
        const btn=document.activeElement;if(dir<0)list.insertBefore(li,li.previousSibling);else list.insertBefore(li.nextSibling,li);btn.focus();drawHome();say(def.label+(dir<0?' sale':' scende'));};
      const li=el('li',{className:s.on?'':'off'},
        el('label',{className:'name'},cb,el('span',{},def.label,def.note?el('small',{textContent:def.note}):null)),
        el('div',{className:'opts'},def.count?countSelect(s,def,'n',def.count,def.unit):null,def.count2?countSelect(s,def,'n2',def.count2,def.unit2):null),
        el('div',{className:'mv'},el('button',{textContent:'↑','aria-label':'Sposta '+def.label+' più su',onclick:()=>move(-1)}),el('button',{textContent:'↓','aria-label':'Sposta '+def.label+' più giù',onclick:()=>move(1)})));
      return li;
    }
  }
  function togglePanel(){
    o.panel=!o.panel;$('custom').hidden=!o.panel;$('stage').dataset.panel=o.panel;
    if(o.panel){buildPanel();$('custom').querySelector('input').focus();}
    drawHome();if(!o.panel)$('customize').focus();
  }
  o.togglePanel=togglePanel;

  // ── Barra dell'anteprima ───────────────────────────────────
  const opt=(id,label,list,key)=>`<label>${label}<select id="${id}">${list.map(([v,t])=>`<option value="${v}"${String(o[key])===String(v)?' selected':''}>${t}</option>`).join('')}</select></label>`;
  $('bar').innerHTML=`<b>A · Riprendi, round 2</b>`+
    opt('sc','Situazione',Object.entries(DEMO.SCENARIOS).map(([k,s])=>[k,s.label]),'sc')+
    opt('mode','Tema',[['scuro','Scuro'],['chiaro','Chiaro'],['oled','OLED']],'mode')+
    opt('theme','Colori',Object.entries(A.THEMES).map(([k,t])=>[k,t.label]),'theme')+
    opt('width','Finestra',[[0,'Larga'],[1100,'1100 px'],[780,'780 px'],[560,'Vista divisa (560)']],'width')+
    `<label><input type="checkbox" id="compact"> Compatta (F11)</label><output id="m"></output>`;
  for(const k of ['sc','mode','theme'])$(k).onchange=e=>{o[k]=e.target.value;draw();};
  $('width').onchange=e=>{o.width=+e.target.value;draw();};
  $('compact').onchange=e=>{o.compact=e.target.checked;draw();};
  document.addEventListener('keydown',e=>{
    if(e.target.closest('#bar,#custom'))return;
    if(e.key==='F1'){e.preventDefault();say('apre il command center');return;}
    if(e.key==='F11'){e.preventDefault();$('compact').click();return;}
    if(e.altKey&&/^[1-9]$/.test(e.key)){const l=DEMO.SCENARIOS[o.sc].links.find(x=>x.key===+e.key);say(l?'apre '+l.name+' (Alt+'+e.key+')':'Alt+'+e.key+': nessun fast link');e.preventDefault();return;}
    if(e.key.length===1&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.matches('input,textarea,select'))$('q')?.focus();
    if(e.key==='Escape'&&e.target.id==='q')e.target.value='';
  });
  $('custom').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();togglePanel();}});
  $('top').innerHTML=`<i style="--i:${ico('logo')}"></i><b>VARCO</b><span>Cerca o inserisci un indirizzo web</span>`;
  $('side').innerHTML=['menu','home','ws-personal','ws-project','workspace-add','bookmarks','history','tabs','downloads','notes','games','settings'].map(n=>`<i style="--i:${ico(n)}"></i>`).join('');
  new ResizeObserver(measure).observe($('page'));
  draw();
  window.demo={o,draw,togglePanel};
})();
