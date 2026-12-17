'use strict';
(function(){
  const $=id=>document.getElementById(id),A=module.exports,body=document.body;
  const ico=n=>'"data:image/svg+xml,'+encodeURIComponent(ICONS[n]).replace(/'/g,'%27')+'"';
  let S=DEMO.scenario('normale'),timer;
  const say=t=>{$('toast').textContent='Anteprima: '+t;$('toast').classList.add('on');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('on'),3200);};
  const set=fn=>{fn();apply();page.render();};
  const page=new SettingsPage($('st'),{cats:()=>DEMO.build(S,set,say),icon:ico});
  const lum=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];};
  function apply(){
    const look=A.effectiveAppearance(S.ap,S.wsPreset.startsWith('user:')?'':S.wsPreset),v=A.cssVariables({...look,wallpaper:look.wallpaper.kind==='image'?{...look.wallpaper,kind:'default'}:look.wallpaper});
    for(const [k,x] of Object.entries(v))document.documentElement.style.setProperty(k,k==='--v-wallpaper'&&x.startsWith('url(')?x.replace('url(','url(../../../'):x);
    const l=lum(v['--v-accent']);document.documentElement.style.setProperty('--v-on-accent',1.05/(l+.05)>=(l+.05)/.0535?'#fff':'#07070e');
    body.dataset.mode=S.ap.mode;body.dataset.density=S.ap.density;body.dataset.motion=S.motion;
    // Disposizione vera: barra laterale e schede sui lati scelti.
    const L=S.layout,vert=x=>x==='left'||x==='right',pad={left:8,right:8,top:56,bottom:8},gone=L.compact;
    for(const [id,side,size] of [['side',L.sidebar,vert(L.sidebar)?62:44],['tabs',L.tabs,vert(L.tabs)?178:43]]){
      const n=$(id);n.hidden=gone;n.style.display=gone?'none':'';n.className=vert(side)?'v':'h';n.style.inset='auto';
      const off=side==='top'?pad.top:pad[side]-8;
      if(vert(side)){n.style.top='56px';n.style.bottom=0;n.style[side]=off+'px';}else{n.style.left=0;n.style.right=0;n.style[side]=off+'px';}
      if(!gone)pad[side]+=size;
    }
    $('page').style.inset=`${pad.top}px ${pad.right}px ${pad.bottom}px ${pad.left}px`;
  }
  $('top').innerHTML='<b>VARCO</b><span>Cerca o inserisci un indirizzo web</span>';
  $('side').innerHTML=['menu','home','ws-personal','workspace-add','bookmarks','history','tabs','downloads','notes'].map(n=>`<i style='--i:url(${ico(n)})'></i>`).join('');
  $('tabs').innerHTML='<em>Home</em><em>Note della release</em><em>Impostazioni</em>';
  $('bar').innerHTML='<label>Situazione<select id="sc"><option value="normale">Normale</option><option value="fix">Da sistemare</option><option value="many">Molti dati</option><option value="empty">VARCO appena installato</option><option value="ws">Workspace con un suo preset</option></select></label>'+
    '<label>Finestra<select id="w"><option value="">Larga</option><option value="780">780 px</option><option value="560">Vista divisa</option></select></label><small>Tema, colori e disposizione si cambiano dentro la pagina. Ctrl+F cerca.</small>';
  $('sc').onchange=e=>{const look=S.ap;S=DEMO.scenario(e.target.value);S.ap=look;page.notes={};page.lists={};page.ask='';apply();page.render();};
  $('w').onchange=e=>{$('stage').dataset.w=e.target.value;};
  apply();page.render();page.qIn.focus();
  window.demo={page,get S(){return S;},set};
})();
