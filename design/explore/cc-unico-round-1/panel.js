'use strict';
/* Il command center unico: elenco + anteprima. Scritto una volta, usato dentro VARCO e sopra desktop e giochi. */
(function(){
  const R=window.commandCenterRules;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const S=d=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I={
    search:S('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    tabs:S('<rect x="3" y="7" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>'),
    projects:S('<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/>'),
    file:S('<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5"/>'),
    server:S('<rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M8 7.5h.01M8 16.5h.01"/>'),
    commands:S('<path d="M5 7l5 5-5 5M12 18h7"/>'),
    link:S('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    web:S('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5S9.5 6.1 12 3.5z"/>'),
    jarvis:S('<path d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6z"/><path d="M18.5 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>'),
    note:S('<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4M8 9h8M8 13h5"/>'),
    task:S('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>'),
    workspace:S('<rect x="3" y="4" width="8" height="7" rx="1.5"/><rect x="13" y="4" width="8" height="7" rx="1.5"/><rect x="3" y="13" width="8" height="7" rx="1.5"/><rect x="13" y="13" width="8" height="7" rx="1.5"/>'),
    session:S('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    prompt:S('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
    moon:S('<path d="M19.5 14A8 8 0 0 1 10 4.5 8 8 0 1 0 19.5 14z"/>'),
    sound:S('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>')
  };
  const ICON={tab:'tabs',project:'projects',server:'server',file:'file',link:'link',bookmark:'link',command:'commands',web:'search',open:'web',
    jarvis:'jarvis',jsum:'note',jsave:'projects',note:'note',task:'task',workspace:'workspace',session:'session',prompt:'prompt'};
  const ORDER=R.SECTIONS.map(s=>s.id);
  const IN_VARCO=new Set(['tab','project','link','bookmark','web','open','command','jarvis','server']);
  const LOST_MS=15000;

  window.CommandCenter=class{
    constructor(root,opt={}){
      this.root=root;this.opt=opt;this.ws='Personale';
      root.addEventListener('mousedown',e=>{if(e.target===root){if(this.q)this.lost={q:this.q,at:Date.now()};this.close();}});
      // Un puntatore fermo non sceglie: conta dopo 4 px di movimento.
      root.addEventListener('mousemove',e=>{
        if(this.live)return;
        if(!this.m0)this.m0=[e.screenX,e.screenY];
        else if(Math.hypot(e.screenX-this.m0[0],e.screenY-this.m0[1])>4)this.live=true;
      },true);
    }
    get isOpen(){return !this.root.hidden;}
    get cur(){return this.flat[this.sel]?.x;}
    $(q){return this.root.querySelector(q);}
    $$(q){return this.root.querySelectorAll(q);}

    open(ctx){
      Object.assign(this,{ctx,q:'',scope:'all',sel:0,act:0,form:false,expanded:new Set(),live:false,m0:null});
      if(this.lost&&Date.now()-this.lost.at<LOST_MS)this.q=this.lost.q;
      this.lost=null;
      this.root.hidden=false;this.root.className=ctx.outside?'outside':'inside';
      if(ctx.closed)return this.drawClosed();
      this.root.innerHTML=`<section class="p" role="dialog" aria-label="Command center">
        <div class="p-search">${I.search}<input class="p-in" role="combobox" aria-expanded="true" aria-controls="p-list" aria-autocomplete="list" aria-label="Cerca, apri o crea" placeholder="Cerca, apri o crea…" autocomplete="off" spellcheck="false">
          <span class="p-where"><i style="--w:${DATA.WS[this.ws]}"></i>${ctx.outside?'in ':''}${this.ws}</span><kbd>Esc</kbd></div>
        <div class="p-scopes" role="group" aria-label="Dove cercare">${R.SCOPES.map(([id,t],i)=>`<button tabindex="-1" data-scope="${id}" title="Ctrl+${i+1}">${t}</button>`).join('')}</div>
        <div class="p-main"><div class="p-list" id="p-list" role="listbox" aria-label="Risultati" tabindex="-1"></div><aside class="p-side" aria-label="Anteprima e azioni"></aside></div>
        <div class="p-foot"></div><div class="sr" role="status" aria-live="polite"></div></section>`;
      this.in=this.$('.p-in');this.list=this.$('.p-list');this.side=this.$('.p-side');
      this.in.value=this.q;
      this.in.oninput=()=>{this.q=this.in.value;this.reset();};
      this.$('.p').onkeydown=e=>this.key(e);
      this.$$('[data-scope]').forEach(b=>{b.onclick=()=>this.setScope(b.dataset.scope);});
      this.render();this.in.focus();if(this.q)this.in.select();
    }
    drawClosed(){
      this.q='';this.flat=[];
      this.root.innerHTML=`<section class="p p-closed" role="dialog" aria-label="Command center"><h2>VARCO non è aperto</h2><p>Il command center lavora sulle sue finestre. Aprilo e ritrovi schede, progetti e comandi.</p><button class="btn on">Apri VARCO</button></section>`;
      const b=this.$('button'),{toast}=this.ctx;
      b.onclick=()=>{this.close();toast('VARCO si apre e il command center torna qui');};
      b.onkeydown=e=>{if(e.key==='Escape')this.close();};
      b.focus();
    }
    close(){if(this.root.hidden)return;clearTimeout(this.say);this.root.hidden=true;this.root.replaceChildren();this.opt.onClose?.();}
    reset(){this.sel=0;this.act=0;this.form=false;this.render();}
    setScope(id){this.scope=id;this.reset();this.in.focus();}

    // ── Risultati ──
    dynamic(t){
      if(!t)return [];
      const d=(sec,kind,label,detail,actions,x={})=>({id:'d'+kind,sec,kind,label,detail,actions,dynamic:true,always:true,...x});
      const out=[];
      if(/^(https?:\/\/|localhost)/i.test(t)||/^[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(t))out.push(d('web','open','Apri '+t,'Indirizzo',['Apri','Apri in incognito']));
      out.push(d('web','web',`Cerca «${t}»`,'Sul web, con Google',['Cerca','Cerca in incognito']));
      out.push(d('jarvis','jarvis',`Chiedi «${t}»`,'JARVIS risponde qui',['Chiedi'],{ai:true}));
      for(const [k,label,where,field,done,long] of DATA.CREATE.slice(0,2))out.push(d('create',k,`${label}: ${t}`,where,['Crea','Modifica prima'],{form:true,field,done,long,value:t}));
      return out;
    }
    build(){
      const base=DATA.items.concat(this.ctx.many?DATA.many:[]);
      const gs=R.buildGroups(base,this.q,{active:this.ws,scope:this.scope,expanded:[...this.expanded],dynamic:t=>this.dynamic(t)});
      const {text,forced}=R.parseQuery(this.q);
      // Ordine fisso: una domanda non sposta la sezione JARVIS, entra tra i migliori risultati.
      gs.sort((a,b)=>ORDER.indexOf(a.id)-ORDER.indexOf(b.id));
      const now=gs.find(g=>g.id==='now');
      if(now&&text)now.title='Migliori risultati';
      if(text&&!forced&&this.scope==='all'&&R.isQuestion(text)){
        const j=gs.find(g=>g.id==='jarvis'),ask=j?.items.find(x=>x.kind==='jarvis');
        if(ask){
          j.items=j.items.filter(x=>x!==ask);j.shown=j.shown.filter(x=>x!==ask);
          if(now){now.shown=[ask,...now.shown].slice(0,3);now.items=now.shown;}
          else gs.unshift({...R.SECTIONS[0],title:'Migliori risultati',items:[ask],shown:[ask],more:0});
        }
      }
      this.groups=gs.filter(g=>g.shown.length);
      this.flat=this.groups.flatMap(g=>g.shown.map(x=>({x,g:g.id})));
      this.effective=forced||this.scope;
      this.none=!!text&&!['web','jarvis','create'].includes(this.effective)&&!this.flat.some(f=>f.x.kind!=='jarvis'&&['now','tabs','projects','links','commands'].includes(f.g));
    }
    render(){
      this.build();
      this.sel=Math.max(0,Math.min(this.sel,this.flat.length-1));
      const text=R.parseQuery(this.q).text;let n=0;
      const ws=w=>`<span class="ws"><i style="--w:${DATA.WS[w]}"></i>${w}</span>`;
      const row=x=>{
        const i=n++,off=x.ai&&this.ctx.jarvisOff,sub=off?'JARVIS è spento':x.detail;
        return `<div class="row${off?' off':''}" id="o${i}" data-i="${i}" role="option"><span class="ic">${I[ICON[x.kind]]}</span><span class="t"><b>${esc(x.label)}</b>${sub?`<span>${esc(sub)}</span>`:''}</span>${x.audible?`<span class="st" title="Riproduce audio">${I.sound}</span>`:''}${x.ws&&x.ws!==this.ws?ws(x.ws):''}${x.keys?`<kbd>${esc(x.keys)}</kbd>`:''}</div>`;
      };
      const group=g=>{
        const open=this.expanded.has(g.id),p=g.prefix?.trim();
        return `<div role="group" aria-label="${g.title}"><h3><span>${g.title}</span>${g.id==='now'?'':`<em>${g.items.length}</em>`}${p&&!this.q?`<kbd title="Scrivi ${esc(p)} per cercare solo qui">${esc(p)}</kbd>`:''}</h3>${g.shown.map(row).join('')}${g.more||open?`<button class="more" tabindex="-1" data-more="${g.id}">${open?'Mostra meno':`Mostra tutti (${g.items.length})`}<kbd>Ctrl+M</kbd></button>`:''}</div>`;
      };
      this.list.innerHTML=(this.none?`<p class="none"><b>Niente in VARCO per «${esc(text)}»</b>Puoi cercarlo sul web, chiederlo a JARVIS o crearlo.</p>`:'')
        +this.groups.map(group).join('')+(this.flat.length||this.none?'':'<p class="none"><b>Niente qui</b>Con Ctrl+1 cerchi ovunque.</p>');
      this.$$('[data-scope]').forEach(b=>{const on=b.dataset.scope===this.effective;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
      this.list.querySelectorAll('.row').forEach(el=>{
        const i=+el.dataset.i;
        el.onmousemove=()=>{if(this.live&&this.sel!==i&&!this.form){this.sel=i;this.act=0;this.mark(false);}};
        el.onmousedown=e=>e.preventDefault();
        el.onclick=()=>{this.sel=i;this.act=0;this.form=false;this.mark(false);this.run();};
      });
      this.list.querySelectorAll('[data-more]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>this.more(b.dataset.more);});
      this.mark(true);
      clearTimeout(this.say);
      this.say=setTimeout(()=>{this.$('.sr').textContent=`${this.flat.length} risultati. ${this.cur?.label||''}`;},400);
    }
    more(id){
      const keep=this.cur;
      this.expanded.has(id)?this.expanded.delete(id):this.expanded.add(id);
      this.render();
      const k=this.flat.findIndex(f=>f.x===keep);if(k>=0){this.sel=k;this.mark(true);}
    }
    mark(scroll){
      this.list.querySelectorAll('.row').forEach(el=>{
        const on=+el.dataset.i===this.sel;el.classList.toggle('sel',on);el.setAttribute('aria-selected',on);
        if(on&&scroll){if(this.sel===0)this.list.scrollTop=0;else el.scrollIntoView({block:'nearest'});}
      });
      if(this.flat.length)this.in.setAttribute('aria-activedescendant','o'+this.sel);else this.in.removeAttribute('aria-activedescendant');
      this.drawSide();
    }

    // ── Anteprima e azioni ──
    preview(x){
      const sub=t=>`<span>${t}</span>`,meta=(t,b)=>`<div class="meta"><b>${esc(t)}</b>${b}</div>`;
      const head=b=>`<div class="head big"><span class="ic lg">${I[ICON[x.kind]]}</span>${meta(x.label,b)}</div>`;
      if(x.thumb){
        const state=x.asleep?I.moon+'Addormentata':x.audible?I.sound+'Riproduce audio':'';
        const photo=this.ctx.photos&&x.kind==='tab';
        const tags=(x.ws?`<span class="ws"><i style="--w:${DATA.WS[x.ws]}"></i>${x.ws}</span>`:'')+(state?`<span class="ws">${state}</span>`:'');
        return (photo?`<figure class="shot">${thumb(x.thumb,x.hue)}<figcaption>Com’era ${x.ago==='ieri'?x.ago:x.ago+' fa'}</figcaption></figure>`:'')
          +`<div class="head${photo?'':' big'}"><span class="fav" style="--h:${x.hue}">${esc(x.detail[0].toUpperCase())}</span>${meta(x.label,sub(esc(x.detail))+(tags?`<span class="tags">${tags}</span>`:''))}</div>`;
      }
      if(x.kind==='project')return head(sub(esc(x.detail)))+`<p class="say">Ramo <code>${esc(x.branch)}</code></p><ul class="log">${x.commits.map(([,t,w])=>`<li><span>${esc(t)}</span><time>${w}</time></li>`).join('')}</ul>`;
      if(x.kind==='server')return head(sub('Destiny Builder'))+`<p class="say">${x.status}</p><pre>${esc(x.log.join('\n'))}</pre>`;
      if(x.kind==='file')return head(sub(esc(x.detail)))+`<pre>${esc(x.lines.join('\n'))}</pre>`;
      if(x.kind==='command')return head(x.keys?`<span><kbd>${esc(x.keys)}</kbd></span>`:sub('Nessuna scorciatoia'))+`<p class="say">${esc(x.what)}</p>`;
      if(x.ai&&this.ctx.jarvisOff)return head(sub('JARVIS è spento'))+'<p class="say">Avvialo per usare questa voce. Il testo che hai scritto resta qui.</p>';
      if(x.kind==='jsum')return head(sub(esc(x.detail)))+'<p class="say">Il riassunto compare in questo riquadro. Poi puoi copiarlo o salvarlo in una nota.</p>';
      const say={jarvis:'La risposta compare in questo riquadro, senza lasciare quello che stai facendo.',web:'I risultati si aprono in una scheda nuova.',open:'Si apre in una scheda nuova.'}[x.kind]||(x.value&&!this.form?`Finisce nel workspace ${this.ws}. Per cambiarlo, scegli «Modifica prima».`:'');
      return head(sub(esc(x.detail)))+(say?`<p class="say">${say}</p>`:'');
    }
    actions(x){return x.ai&&this.ctx.jarvisOff?['Avvia JARVIS']:x.actions;}
    formHtml(x){
      const key=this.form?(x.long?'Ctrl+Invio':'Invio'):'Invio per scrivere';
      return `<form class="form"><label>${esc(x.field)}${x.long?'<textarea rows="5"></textarea>':'<input autocomplete="off">'}</label>
        ${['note','task'].includes(x.kind)?`<label>Workspace<select>${Object.keys(DATA.WS).map(w=>`<option${w===this.ws?' selected':''}>${w}</option>`).join('')}</select></label>`:''}
        <div class="form-go"><button class="btn${this.form?' on':''}" tabindex="${this.form?0:-1}">Crea<kbd>${key}</kbd></button>${this.form?'<span>Esc torna ai risultati</span>':''}</div></form>`;
    }
    drawSide(){
      const x=this.cur,foot=this.$('.p-foot');
      this.$('.p').classList.toggle('forming',this.form);
      if(!x){this.side.innerHTML='';foot.innerHTML='';return;}
      const acts=this.actions(x);this.act=Math.min(this.act,acts.length-1);
      // Testo già scritto: Invio crea subito. Senza testo si apre il modulo.
      const form=x.form&&(this.form||!x.value);
      const btns=acts.map((a,i)=>`<button class="btn${i===this.act?' on':''}" tabindex="-1" data-a="${i}">${esc(a)}${i===this.act?'<kbd>Invio</kbd>':''}</button>`).join('');
      this.side.innerHTML=`<div class="pv">${this.preview(x)}${form?this.formHtml(x):''}</div>${form?'':`<div class="acts">${btns}</div>`}`;
      foot.innerHTML=this.form?'':btns;
      this.$$('[data-a]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>{this.act=+b.dataset.a;this.run();};});
      if(form)this.bindForm(x);
    }
    bindForm(x){
      const f=this.$('form'),field=f.querySelector('input,textarea');
      field.value=x.value||'';
      f.onmousedown=e=>{if(!this.form){e.preventDefault();this.run();}};
      f.onsubmit=e=>{e.preventDefault();const t=field.value.trim();if(!t){field.focus();return;}this.finish(`${x.done}: ${t.slice(0,40)}`,false);};
      f.onkeydown=e=>{
        e.stopPropagation();
        if(e.key==='Escape'){e.preventDefault();this.form=false;this.drawSide();this.in.focus();}
        else if(e.key==='Enter'&&e.ctrlKey){e.preventDefault();f.requestSubmit();}
      };
      if(this.form){field.focus();field.setSelectionRange(field.value.length,field.value.length);}
    }
    run(){
      const x=this.cur;if(!x)return;
      if(x.form&&(!x.value||this.act)){this.form=true;this.drawSide();return;}
      if(x.form){this.finish(`${x.done}: ${x.value.slice(0,40)}`,false);return;}
      const a=this.actions(x)[this.act];
      this.finish(`${a}: ${x.label}`,IN_VARCO.has(x.kind)&&!/^Copia/.test(a));
    }
    finish(msg,toVarco){
      const {toast,outside}=this.ctx;this.close();
      toast(msg+(!outside?'':toVarco?'. VARCO passa in primo piano':'. Resti dove sei'));
    }

    // ── Tastiera ──
    key(e){
      const n=this.flat.length,stop=()=>{e.preventDefault();e.stopPropagation();};
      if((e.ctrlKey!==e.altKey)&&/^Digit[1-8]$/.test(e.code)){stop();this.setScope(R.SCOPES[+e.code.slice(5)-1][0]);}
      else if(e.ctrlKey&&e.key.toLowerCase()==='m'){stop();const g=this.groups.find(g=>g.id===this.flat[this.sel]?.g);if(g&&(g.more||this.expanded.has(g.id)))this.more(g.id);}
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        stop();if(!n)return;
        const d=e.key==='ArrowDown'?1:-1;
        if(e.altKey){
          const starts=[];let k=0;for(const g of this.groups){starts.push(k);k+=g.shown.length;}
          this.sel=starts[(starts.findLastIndex(s=>s<=this.sel)+d+starts.length)%starts.length];
        }else this.sel=(this.sel+d+n)%n;
        this.act=0;this.mark(true);
      }else if(e.key==='Tab'){
        stop();const x=this.cur;if(!x)return;if(x.form&&!x.value){this.run();return;}
        const k=this.actions(x).length;this.act=(this.act+(e.shiftKey?-1:1)+k)%k;this.drawSide();
        this.$('.sr').textContent='Azione: '+this.actions(x)[this.act];
      }else if(e.key==='Enter'){stop();this.run();}
      else if(e.key==='Escape'){stop();if(this.q){this.q='';this.in.value='';this.reset();}else this.close();}
    }
  };
  window.CommandCenter.icons=I;
})();
