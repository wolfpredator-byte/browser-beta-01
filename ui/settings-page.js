'use strict';
/* Pagina Impostazioni (Beta 0.49): indice, categorie, ricerca. Non sa niente dei dati: riceve `cats()`
   (ui/settings-rows.js) e disegna. Prototipo e scelte: design/BRIEF-impostazioni.md.
   Ogni riga ha una chiave. Quando lo stato cambia si ridisegna solo la riga cambiata: fuoco, scorrimento
   e conferme aperte restano dove sono. */
(function(root){
  const h=(tag,props={},...kids)=>{const n=document.createElement(tag);
    for(const [k,v] of Object.entries(props)){if(v==null||v===false)continue;
      if(k==='class')n.className=v;else if(k==='text')n.textContent=v;else if(k.startsWith('on'))n[k]=v;
      else if(k==='checked'||k==='value'||k==='disabled'||k==='selected')n[k]=v;else n.setAttribute(k,v===true?'':v);}
    n.append(...kids.flat().filter(x=>x!=null&&x!==false&&x!==''));return n;};
  const {norm,search}=root.settingsRules;

  class SettingsPage{
    constructor(host,{cats}){
      Object.assign(this,{host,getCats:cats,cat:'aspetto',q:'',ask:'',notes:{},lists:{},nodes:new Map(),rows:new Map(),busy:new Set(),shown:false,scroll:0});
      this.qIn=h('input',{class:'st-q',type:'search',placeholder:'Cerca un’impostazione','aria-label':'Cerca un’impostazione',autocomplete:'off',spellcheck:'false','data-f':'q'});
      this.navList=h('nav',{class:'st-cats','aria-label':'Categorie'});
      this.pick=h('div',{class:'st-pick'});
      this.col=h('div',{class:'st-col'});
      this.main=h('div',{class:'st-main',tabindex:'-1',role:'region','aria-label':'Impostazioni'},this.col);
      this.live=h('div',{class:'st-sr',role:'status'});
      host.replaceChildren(h('div',{class:'st-nav'},h('div',{class:'st-search'},this.icon('search'),this.qIn),this.pick,this.navList),this.main,this.live);
      this.qIn.oninput=()=>{this.q=this.qIn.value;this.ask='';this.render();this.main.scrollTop=0;clearTimeout(this.count);
        this.count=setTimeout(()=>{if(this.q.trim())this.live.textContent=this.found===1?'1 impostazione trovata':`${this.found} impostazioni trovate`;},500);};
      host.addEventListener('keydown',e=>this.key(e));
      this.main.onscroll=()=>{if(this.main.clientHeight)this.scroll=this.main.scrollTop;this.spy();};
      for(const type of ['click','input','change'])this.col.addEventListener(type,e=>{const n=e.target.closest('[data-f]');if(!n)return;
        // Lo stato nuovo arriva dal processo principale poco dopo: il punto vale finché non scorri o premi altro.
        const a=this.anchor={key:n.dataset.f,top:n.getBoundingClientRect().top};setTimeout(()=>{if(this.anchor===a)this.anchor=null;},700);},true);
      for(const type of ['wheel','pointerdown','keydown'])host.addEventListener(type,()=>{this.anchor=null;},{capture:true,passive:true});
      new ResizeObserver(()=>{const w=host.clientWidth;if(!w)return; // nascosta: tieni la forma di prima
        host.classList.toggle('slim',w<620);host.classList.toggle('mid',w>=620&&w<=860);this.qIn.placeholder=w<=860?'Cerca':'Cerca un’impostazione';}).observe(host);
    }
    icon(name){const n=h('span',{class:'st-ico','aria-hidden':'true'});n.style.setProperty('--i',`url(assets/icons/${name}.svg)`);return n;}
    focusables(box){return [...box.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),summary')].filter(n=>n.getClientRects().length);}
    /** La pagina è davanti: disegna; la prima volta rimette lo scorrimento e porta il fuoco nella ricerca. */
    show(){
      this.render();if(this.shown)return;
      this.shown=true;this.main.scrollTop=this.scroll;
      const f=document.activeElement;if(!f||f===document.body||f.closest('#globalSidebar,#cc'))this.qIn.focus({preventScroll:true});
    }
    /** Sei passato a un'altra scheda: restano la categoria e il punto, non messaggi e conferme. */
    leave(){Object.assign(this,{shown:false,ask:'',notes:{},lists:{},anchor:null});this.q=this.qIn.value='';}
    focusSearch(){this.qIn.focus();this.qIn.select();}
    open(id,row){
      this.anchor=null;this.notes={};this.cat=id;this.q='';this.qIn.value='';this.ask='';this.render();this.scroll=this.main.scrollTop=0;
      if(row)requestAnimationFrame(()=>this.reveal(row));
    }
    reveal(key){
      const n=this.nodes.get('row:'+key)?.node;if(!n)return;
      n.scrollIntoView({block:'center'});n.classList.remove('flash');void n.offsetWidth;n.classList.add('flash');
      this.focusables(n)[0]?.focus({preventScroll:true});
    }
    note(id,text,bad=false){this.notes[id]=text?{text,bad}:null;this.render();if(text)this.live.textContent=text;}

    key(e){
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();this.focusSearch();return;}
      if(e.key==='Escape'){
        if(this.ask){const k=this.ask;this.ask='';this.render();this.host.querySelector(`[data-f="${CSS.escape(k)}"]`)?.focus();e.preventDefault();}
        else if(this.q){this.q=this.qIn.value='';this.render();this.qIn.focus();e.preventDefault();}
        return;
      }
      if(e.target===this.qIn){
        if(e.key==='Enter'||e.key==='ArrowDown'){
          e.preventDefault();
          if(this.q.trim())this.focusables(this.col).find(n=>!n.classList.contains('st-path'))?.focus();
          else if(e.key==='ArrowDown')this.navList.querySelector('[tabindex="0"]')?.focus();
        }
        return;
      }
      if(this.navList.contains(e.target)&&['ArrowDown','ArrowUp','Home','End','ArrowRight'].includes(e.key)){
        e.preventDefault();
        if(e.key==='ArrowRight'){this.focusables(this.col)[0]?.focus();return;}
        const list=[...this.navList.querySelectorAll('button')].filter(b=>!b.classList.contains('st-sub'));
        const i=list.indexOf(e.target.closest('.st-sub')?this.navList.querySelector('[aria-current]'):e.target);
        const next=list[e.key==='Home'?0:e.key==='End'?list.length-1:i+(e.key==='ArrowDown'?1:-1)];
        if(!next){if(i===0)this.qIn.focus();return;}
        next.focus();if(next.dataset.cat){this.open(next.dataset.cat);this.navList.querySelector(`[data-cat="${next.dataset.cat}"]`)?.focus();}
      }
    }
    /** Il controllo che hai appena usato resta sotto il mouse, anche se sopra cambia l'altezza (densità, testo, avvisi). */
    hold(){
      const a=this.anchor,n=a&&this.col.querySelector(`[data-f="${CSS.escape(a.key)}"]`);
      if(n)this.main.scrollTop+=n.getBoundingClientRect().top-a.top;
    }
    spy(){
      const subs=[...this.navList.querySelectorAll('.st-sub')];if(!subs.length)return;
      const top=this.main.getBoundingClientRect().top+90;let on=0;
      const heads=[...this.col.querySelectorAll('h2')];heads.forEach((t,i)=>{if(t.getBoundingClientRect().top<top)on=i;});
      if(this.main.scrollTop+this.main.clientHeight>=this.main.scrollHeight-4&&this.main.scrollTop>0)on=heads.length-1;
      subs.forEach((b,i)=>b.classList.toggle('on',i===on));
    }

    // ── Disegno ──────────────────────────────────────────────────────────
    /** Tiene i nodi la cui firma non è cambiata; gli altri li rifà e rimette il fuoco dov'era. */
    place(box,items){
      const f=document.activeElement,key=box.contains(f)&&f.closest('[data-f]')?.dataset.f,rowKey=key&&f.closest('[data-row]')?.dataset.row,sel=key&&f.matches('input[type=text]')?[f.selectionStart,f.selectionEnd]:null;
      const used=new Set(),out=[];
      for(const it of items){
        used.add(it.key);const old=this.nodes.get(it.key),sig=JSON.stringify(it.sig);
        if(old&&old.sig===sig){out.push(old.node);continue;}
        if(old&&it.patch&&it.patch(old.node)){old.sig=sig;out.push(old.node);continue;}
        const node=it.make();
        // Un testo lasciato a metà in un modulo resta anche se la riga si ridisegna (es. per mostrare un errore).
        if(old)for(const i of old.node.querySelectorAll('form input'))if(i.value){const n=node.querySelector(`form [data-f="${i.dataset.f}"]`);if(n)n.value=i.value;}
        // Al posto di quella vecchia, non accanto: se le righe sotto si muovono, la pagina salta.
        if(old?.node.parentNode===box)old.node.replaceWith(node);
        this.nodes.set(it.key,{node,sig,box});out.push(node);
      }
      for(const [k,v] of this.nodes)if(v.box===box&&!used.has(k)){v.node.remove();this.nodes.delete(k);}
      let at=box.firstChild;
      for(const n of out){if(n===at)at=at.nextSibling;else box.insertBefore(n,at);}
      while(at){const n=at.nextSibling;at.remove();at=n;}
      if(key&&document.activeElement!==f){
        const n=box.querySelector(`[data-f="${CSS.escape(key)}"]`);n?.focus({preventScroll:true});if(sel&&n)n.setSelectionRange(...sel);
        // La voce non c'è più (tolta, eliminata): la tastiera resta nella stessa riga, o almeno nella pagina.
        if(!n&&rowKey){const row=this.nodes.get('row:'+rowKey)?.node;((row&&this.focusables(row)[0])||this.main).focus({preventScroll:true});}
      }
    }
    render(){
      this.cats=this.getCats(this);if(!this.cats.length)return;
      if(!this.cats.some(c=>c.id===this.cat))this.cat=this.cats[0].id;
      const searching=!!this.q.trim(),cat=this.cats.find(c=>c.id===this.cat);
      this.drawNav(searching,cat);
      const items=searching?this.results():this.page(cat);
      this.place(this.col,items);this.hold();this.spy();
    }
    drawNav(searching,cat){
      const items=[],bad=this.cats.flatMap(c=>(c.problems||[]).map(p=>({...p,cat:c.id})));
      if(bad.length)items.push({key:'fix',sig:bad,make:()=>h('div',{class:'st-fix'},h('b',{},this.icon('warning'),'Da sistemare'),
        bad.map(p=>h('button',{'data-f':'fix:'+p.row,tabindex:'-1',text:p.text,onclick:()=>this.open(p.cat,p.row)})))});
      for(const c of this.cats){
        const on=!searching&&c===cat;
        items.push({key:'cat:'+c.id,sig:[c.title,c.status,on,!!c.problems?.length,searching],make:()=>{
          const b=h('button',{class:'st-cat'+(c.problems?.length?' bad':''),'data-cat':c.id,'data-f':'cat:'+c.id,tabindex:c===cat?'0':'-1','aria-current':on?'page':null,onclick:()=>this.open(c.id)},
            this.icon(c.icon),h('span',{},h('b',{text:c.title}),c.status?h('small',{text:c.status,title:c.status}):null));return b;}});
        if(on&&c.groups.filter(g=>g.title).length>1)c.groups.forEach(g=>items.push({key:'sub:'+c.id+g.title,sig:g.title,make:()=>h('button',{class:'st-sub',tabindex:'-1','data-f':'sub:'+g.title,text:g.title,
          onclick:()=>{const t=[...this.col.querySelectorAll('h2')].find(x=>x.textContent===g.title);t?.scrollIntoView({block:'start',behavior:['off','reduced'].includes(document.body.dataset.motion)||matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});}})}));
        if(c.gap)items.push({key:'hr:'+c.id,sig:0,make:()=>h('hr')});
      }
      this.place(this.navList,items);
      this.place(this.pick,[{key:'pick',sig:[this.cats.map(c=>c.title+(c.problems?.length||'')),this.cat,searching],make:()=>this.select({f:'pick',label:'Categoria',value:this.cat,
        options:this.cats.map(c=>[c.id,c.title+(c.problems?.length?' (da sistemare)':'')]),set:v=>this.open(v)})}]);
    }
    page(cat){
      const out=[{key:'h1:'+cat.id,sig:cat.title,make:()=>h('h1',{text:cat.title})}];
      if(cat.lead)out.push({key:'lead:'+cat.id,sig:cat.lead,make:()=>h('p',{class:'st-lead',text:cat.lead})});
      if(cat.notice)out.push({key:'notice:'+cat.id,sig:cat.notice.text,make:()=>h('div',{class:'st-notice'},h('p',{text:cat.notice.text}),cat.notice.buttons.map((b,i)=>this.button({...b,f:'notice'+i})))});
      for(const g of cat.groups){
        if(g.title)out.push({key:'h2:'+cat.id+g.title,sig:g.title,make:()=>h('h2',{text:g.title})});
        for(const r of g.rows.filter(Boolean))out.push(this.rowItem(r));
        if(g.how)out.push({key:'how:'+cat.id+g.title,sig:g.how,make:()=>h('details',{class:'st-how'},h('summary',{text:'Come funziona','data-f':'how:'+g.title}),[].concat(g.how).map(t=>h('p',{text:t})))});
      }
      return out;
    }
    results(){
      const words=norm(this.q).split(/\s+/).filter(Boolean),{hits,fuzzy}=search(this.cats,this.q);this.found=hits.length;
      const out=[{key:'h1:q',sig:[this.q,hits.length],make:()=>h('h1',{text:hits.length?`Risultati per «${this.q.trim()}»`:'Nessun risultato'})}];
      if(!hits.length){
        out.push({key:'none',sig:this.q,make:()=>h('div',{class:'st-none'},h('b',{text:`Niente per «${this.q.trim()}».`}),h('div',{class:'st-chips'},
          ['tema','cookie','notifiche','launcher','telefono','backup'].map(w=>h('button',{class:'st-btn','data-f':'try'+w,text:w,onclick:()=>{this.q=this.qIn.value=w;this.render();this.qIn.focus();}}))))});
        return out;
      }
      // Le categorie nell'ordine del loro risultato migliore; dentro, le righe migliori prima.
      for(const c of new Set(hits.slice(0,40).map(x=>x.c))){
        out.push({key:'path:'+c.id,sig:c.title,make:()=>h('button',{class:'st-path','data-f':'path:'+c.id,title:'Apri '+c.title,onclick:()=>this.open(c.id,hits.find(x=>x.c===c).r.id)},this.icon(c.icon),c.title)});
        for(const x of hits.slice(0,40).filter(x=>x.c===c))out.push(this.rowItem(x.r,{c,g:x.g,words:fuzzy?[]:words}));
      }
      return out;
    }
    /** Nome con le parole cercate evidenziate (stessa lunghezza con e senza accenti). */
    marked(label,words=[]){
      const n=norm(label);let at=-1,len=0;
      for(const w of words){const i=n.indexOf(w);if(i>=0&&n.length===label.length&&(at<0||i<at)){at=i;len=w.length;}}
      return at<0?[label]:[label.slice(0,at),h('mark',{text:label.slice(at,at+len)}),label.slice(at+len)];
    }

    // ── Righe ────────────────────────────────────────────────────────────
    rowItem(r,found){
      const note=this.notes[r.id],ask=this.ask.startsWith(r.id+'/')?this.ask:'',big=found&&r.make;
      const {set,make,buttons,patch,...data}=r;this.rows.set(r.id,r);
      return {key:'row:'+r.id,sig:[data,big?0:r.sig,(buttons||[]).map(b=>[b.t,b.main,b.off,b.ask]),note,ask,found?[found.words,found.g.title]:0,make&&!big?this.lists[r.id]:0],
        patch:node=>!found&&!note&&!ask&&this.patchRow(node,r),
        make:()=>{
          const label=r.label||found?.g.title,id='st-'+r.id;
          const row=h('div',{class:'st-row'+(r.child&&!found?' child':'')+(make&&!big?' block':'')+(r.off?' off':'')+(r.bad?' bad':''),'data-row':r.id});
          const desc=found&&found.g.title&&norm(found.g.title)!==norm(label)&&!r.desc?found.g.title:r.desc;
          if(label||desc)row.append(h(r.kind==='switch'?'label':'div',{class:'st-text',for:r.kind==='switch'?id:null},label?h('span',{class:'st-label',id:id+'-l'},this.marked(label,found?.words)):null,desc?h('span',{class:'st-desc',id:id+'-d',text:desc}):null));
          if(big)row.append(h('div',{class:'st-ctl'},h('button',{class:'st-btn','data-f':r.id,text:'Apri','aria-label':'Apri '+label,onclick:()=>this.open(found.c.id,r.id)})));
          else if(make)row.append(make(this));
          else{const c=this.control(r,id,label);if(c)row.append(h('div',{class:'st-ctl'},c));}
          if(note)row.append(h('p',{class:'st-msg'+(note.bad?' bad':''),text:note.text}));
          row._shape=this.shape(r);return row;
        }};
    }
    /** Ciò che non cambia con il valore: se è uguale, la riga si aggiorna sul posto. */
    shape(r){return JSON.stringify([r.kind,r.options,r.label,r.kind==='color'?0:r.desc,r.off,r.child,r.bad]);}
    /** Interruttori, cursori, elenchi e colori cambiano sul posto: niente salti, l'animazione e il selettore aperto restano. */
    patchRow(node,r){
      if(!['switch','range','select','color'].includes(r.kind)||node.querySelector('.st-msg')||node._shape!==this.shape(r))return false;
      const n=node.querySelector('input,select');if(!n)return false;
      if(r.kind==='switch')n.checked=!!r.value;else if(document.activeElement!==n||r.kind==='select')n.value=r.value;
      const o=node.querySelector('output');if(o&&document.activeElement!==n)o.textContent=r.value+(r.unit||'');
      if(r.kind==='color'){node.querySelector('.st-desc').textContent=r.desc;node.querySelector('.st-btn').hidden=!r.reset;}
      return true;
    }
    control(r,id,label){
      const aria={'aria-label':label,'aria-describedby':r.desc?id+'-d':null};
      // Il comando è quello della riga di adesso, non di quando è stata disegnata.
      const run=v=>{this.notes[r.id]=null;this.say(r.id,(this.rows.get(r.id)||r).set(v));};
      // Cursori e colori: anteprima mentre trascini, senza salvare a ogni pixel.
      let timer;const live=(v,ms)=>{clearTimeout(timer);timer=setTimeout(()=>run(v),ms);},end=v=>{clearTimeout(timer);run(v);};
      if(r.kind==='switch')return h('input',{class:'st-sw',type:'checkbox',role:'switch',id,'data-f':r.id,...aria,checked:!!r.value,disabled:r.off,onchange:e=>run(e.target.checked)});
      if(r.kind==='select')return this.select({...r,f:r.id,label,describe:aria['aria-describedby'],set:run});
      if(r.kind==='seg')return h('div',{class:'st-seg',role:'radiogroup',...aria},r.options.map(([v,t])=>h('label',{},h('input',{type:'radio',name:id,value:v,'data-f':r.id+'='+v,checked:r.value===v,onchange:()=>run(v)}),t)));
      if(r.kind==='range'){const out=h('output',{text:r.value+(r.unit||'')});
        return h('div',{class:'st-range'},h('input',{type:'range',min:r.min,max:r.max,value:r.value,'data-f':r.id,...aria,oninput:e=>{out.textContent=e.target.value+(r.unit||'');live(+e.target.value,90);},onchange:e=>end(+e.target.value)}),out);}
      if(r.kind==='color')return [h('input',{type:'color',class:'st-color',value:r.value,'data-f':r.id,...aria,oninput:e=>live(e.target.value,120),onchange:e=>end(e.target.value)}),
        h('button',{class:'st-btn','data-f':r.id+'-r',hidden:!r.reset,text:'Usa quello del tema','aria-label':'Usa quello del tema: '+label,onclick:()=>{end('');this.host.querySelector(`[data-f="${r.id}"]`)?.focus();}})];
      return r.buttons?this.buttons(r.id,r.buttons):null;
    }
    select({f,label,value,options,set,off,describe}){
      return h('select',{class:'st-sel','data-f':f,'aria-label':label,'aria-describedby':describe,disabled:off,onchange:e=>set(e.target.value)},options.map(([v,t])=>h('option',{value:v,selected:String(v)===String(value),text:t})));
    }
    button({t,main,bad,off,run,f,label}){return h('button',{class:'st-btn'+(main?' main':'')+(bad?' bad':''),type:'button','data-f':f,disabled:off,'aria-label':label,text:t,onclick:run});}
    /** Mostra l'esito di un comando sotto la riga: testo, {bad:errore} o niente. */
    async say(id,result){
      let m;try{m=await result;}catch(error){m={bad:String(error?.message||error)};}
      const row=this.nodes.get('row:'+id);if(m?.bad&&row)row.sig=''; // rifatta: mostra il valore vero, non quello rifiutato
      if(m?.bad)this.note(id,m.bad,true);else if(typeof m==='string'&&m)this.note(id,m);else this.render();
      return m;
    }
    /** Modulo breve: si svuota solo se è andato bene. */
    form(id,inputs,text,submit){
      return h('form',{class:'st-form st-gap',onsubmit:async e=>{e.preventDefault();
        const m=await submit(inputs.map(i=>i.value.trim()));
        if(typeof m==='string')for(const i of inputs){i.value='';const now=this.col.querySelector(`[data-f="${i.dataset.f}"]`);if(now)now.value='';}
        this.say(id,m);}},inputs,h('button',{class:'st-btn',type:'submit','data-f':id+'-ok',text}));
    }
    /** Pulsanti di una riga o di una voce. Con `ask` la domanda prende il loro posto e aspetta la risposta. */
    buttons(id,list,key=id){
      const i=list.findIndex((b,n)=>this.ask===`${id}/${key}-${n}`);
      const go=(b,f)=>{if(this.busy.has(f))return;this.busy.add(f);this.notes[id]=null;this.say(id,b.run()).then(()=>{this.busy.delete(f);if(document.activeElement===document.body)this.focusRow(id);});};
      if(i>=0){const b=list[i],f=`${id}/${key}-${i}`;
        return h('div',{class:'st-ask',role:'group','aria-label':b.ask},h('span',{text:b.ask}),
          this.button({t:'Annulla',f:f+'-no',run:()=>{this.ask='';this.render();this.host.querySelector(`[data-f="${CSS.escape(f)}"]`)?.focus();}}),
          this.button({t:b.yes||b.t.replace('…',''),bad:true,f:f+'-si',run:()=>{this.ask='';this.render();this.focusRow(id);go(b,f);}}));}
      return list.map((b,n)=>{const f=`${id}/${key}-${n}`;return this.button({...b,f,run:()=>{
        if(b.ask){this.notes[id]=null;this.ask=f;this.render();this.host.querySelector(`[data-f="${CSS.escape(f)}-no"]`)?.focus();}else go(b,f);}});});
    }
    focusRow(id){const n=this.nodes.get('row:'+id)?.node;if(n&&!n.contains(document.activeElement))this.focusables(n)[0]?.focus({preventScroll:true});}
    /** Elenco: oltre 8 voci compaiono il filtro e «Mostra tutte». */
    list(id,items,{render,text,empty,word='voci',max=8,cls=''}){
      const ui=this.lists[id]||={q:'',all:false},q=norm(ui.q),hit=q?items.filter(x=>norm(text(x)).includes(q)):items,shown=ui.all||q?hit:hit.slice(0,max);
      return h('div',{},items.length>max?h('div',{class:'st-tools'},h('input',{class:'st-in',type:'text',value:ui.q,placeholder:`Filtra ${items.length} ${word}`,'aria-label':`Filtra ${word}`,'data-f':id+'-f',oninput:e=>{ui.q=e.target.value;this.render();}})):null,
        shown.length?h('ul',{class:'st-list '+cls},shown.map(render)):h('p',{class:'st-empty',text:q?`Niente per «${ui.q}».`:empty}),
        !q&&hit.length>max?h('button',{class:'st-more','data-f':id+'-all',text:ui.all?'Mostra meno':`Mostra tutte (${hit.length})`,onclick:()=>{ui.all=!ui.all;if(ui.all)this.anchor=null;this.render();}}):null);
    }
  }
  SettingsPage.h=h;root.SettingsPage=SettingsPage;
})(window);
