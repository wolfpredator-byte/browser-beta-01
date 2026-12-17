'use strict';

/**
 * Beta 0.48 — command center: un pannello solo, elenco a sinistra e anteprima con le azioni a destra.
 * Progetto: design/BRIEF-command-center-unico.md. Prima c'erano due forme (bacheca e anello, dalla 0.38).
 *
 * Il pannello non sa in che finestra sta: parla solo con `host`, così lo stesso file serve alla cornice
 * (renderer.js) e, dalla 0.48.1, al launcher (launcher.js), che lo apre sopra desktop e giochi.
 *   host = {action(id,i), dynamic(args), preview(id), suggest(text), panel(name), close()}
 * Sezioni e ordine: command-center-rules.js. Risultati, azioni e anteprime: lib/command-center.cjs.
 * Il testo di pagine e titoli è sempre trattato come testo (esc).
 */
(function(){
  const R=window.commandCenterRules;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const S=d=>`<svg class="cc-svg" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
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
  const KIND_ICON={tab:'tabs',project:'projects',preview:'server',server:'server',folder:'projects',file:'file',link:'link',session:'session',
    command:'commands',workspace:'workspace',bookmark:'link',history:'session',web:'search',suggest:'search',open:'web',jarvis:'jarvis',
    jsum:'note',jsave:'projects',prompt:'prompt',note:'note',task:'task'};
  const ELSEWHERE=['web','jarvis','create'];
  const LOST_MS=15000;
  const isAddress=q=>/^https?:\/\//i.test(q)||/^localhost\b/i.test(q)||/^[^\s/]+\.[a-z]{2,}(?::\d+)?(?:[/?#]\S*)?$/i.test(q);
  /** L'errore di una risposta del processo principale, anche annidato ({ok, result:{ok, error}}). */
  const errorOf=r=>{for(let x=r;x&&typeof x==='object';x=x.result)if(x.ok===false)return x.error||'Non è riuscito.';return null;};

  window.CommandCenterPanel=class{
    /** @param {HTMLElement} root - dove sta il pannello. @param {HTMLElement} scrim - ciò che lo circonda: un clic lì chiude. */
    constructor(root,host,scrim=root){
      this.root=root;this.host=host;this.isOpen=false;
      scrim.addEventListener('mousedown',e=>{
        if(!this.isOpen||e.target.closest?.('.cc-p'))return;
        this.dismiss();
      });
      // Un puntatore fermo non sceglie: conta dopo 4 px di movimento.
      scrim.addEventListener('mousemove',e=>{
        if(this.live||!this.isOpen)return;
        if(!this.m0)this.m0=[e.screenX,e.screenY];
        else if(Math.hypot(e.screenX-this.m0[0],e.screenY-this.m0[1])>4)this.live=true;
      },true);
    }
    get cur(){return this.flat[this.sel]?.item||null;}
    $(q){return this.root.querySelector(q);}
    $$(q){return this.root.querySelectorAll(q);}
    wsDot(name,before=''){return `<i style="--w:${this.ctx.colors[name]||'rgba(var(--v-ink-rgb),.45)'}"></i>${before}${esc(name)}`;}

    /** outside: aperto dal launcher, quindi dice in quale workspace di VARCO lavora.
     *  @param {{items,outside,active,notesWorkspace,engine,jarvis,workspaces}} data - da lib/command-center.cjs, snapshot(). */
    open(data){
      this.ctx={...data,items:data.items||[],active:data.active||'',engine:data.engine||'Google',colors:Object.fromEntries((data.workspaces||[]).map(w=>[w.name,w.color]))};
      const back=this.lost&&Date.now()-this.lost.at<LOST_MS?this.lost:null;this.lost=null;
      Object.assign(this,{isOpen:true,q:back?.q||'',scope:back?.scope||'all',sel:0,act:0,form:false,busy:false,error:'',expanded:new Set(),live:false,m0:null,
        previews:new Map(),sugg:{text:'',list:[]},turn:(this.turn||0)+1});
      this.root.innerHTML=`<section class="cc-p" role="dialog" aria-modal="true" aria-label="Command center" tabindex="-1">
        <div class="cc-search">${I.search}<input class="cc-input" role="combobox" aria-expanded="true" aria-controls="ccList" aria-autocomplete="list" aria-label="Cerca, apri o crea" placeholder="Cerca, apri o crea…" autocomplete="off" spellcheck="false">
          <span class="cc-ws">${this.wsDot(this.ctx.active,data.outside?'in ':'')}</span><kbd>Esc</kbd></div>
        <div class="cc-scopes" role="group" aria-label="Dove cercare">${R.SCOPES.map(([id,t],i)=>{
          const p=R.SECTIONS.find(s=>s.id===id)?.prefix?.trim();
          return `<button type="button" tabindex="-1" data-scope="${id}" title="Ctrl+${i+1}${p?` · oppure scrivi ${esc(p)}${id==='web'?' e uno spazio':''}`:''}">${esc(t)}</button>`;}).join('')}</div>
        <div class="cc-main"><div class="cc-list" id="ccList" role="listbox" aria-label="Risultati" tabindex="-1"></div><aside class="cc-side" aria-label="Anteprima e azioni"></aside></div>
        <div class="cc-foot"></div><div class="cc-sr" role="status" aria-live="polite"></div></section>`;
      this.in=this.$('.cc-input');this.list=this.$('.cc-list');this.side=this.$('.cc-side');
      this.in.value=this.q;
      this.in.oninput=()=>{this.q=this.in.value;this.reset();};
      this.$('.cc-p').onkeydown=e=>this.key(e);
      this.$$('[data-scope]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>this.setScope(b.dataset.scope);});
      this.reset();
      this.in.focus();if(back)this.in.select();
    }
    /** Chiuso senza volerlo (clic fuori, altra finestra): riaprendo entro 15 secondi ritrovi il testo. */
    dismiss(){
      if(!this.isOpen)return Promise.resolve();
      if(this.q)this.lost={q:this.q,scope:this.scope,at:Date.now()};
      return this.close();
    }
    close(){
      if(!this.isOpen)return Promise.resolve();
      this.isOpen=false;
      clearTimeout(this.say);clearTimeout(this.wait);clearTimeout(this.ask);
      this.root.replaceChildren();
      return this.host.close();
    }
    reset(){this.sel=0;this.act=0;this.form=false;this.error='';this.askSuggestions();this.render();}
    setScope(id){
      this.scope=id;
      const {forced,text}=R.parseQuery(this.q);if(forced){this.q=text;this.in.value=text;}
      this.reset();this.in.focus();
    }
    announce(text,wait=0){clearTimeout(this.say);this.say=setTimeout(()=>{if(this.isOpen)this.$('.cc-sr').textContent=text;},wait);}

    // ── Risultati ──
    /** Voci che dipendono dal testo. `run`: cosa fa ogni azione (argomenti di ccDynamic, un pannello, o il modulo). */
    dynamic(text){
      if(!text)return [];
      const t=text.slice(0,500),short=t.length>60?t.slice(0,59)+'…':t,list=[];
      const add=(sec,kind,label,detail,acts,extra={})=>list.push({id:`d:${kind}:${list.length&&kind==='suggest'?label:''}`,sec,kind,label,detail,dynamic:true,always:true,
        actions:acts.map(a=>a[0]),run:acts.map(a=>a[1]),...extra});
      const address=isAddress(t),c=this.ctx,nws=c.notesWorkspace||c.active;
      add('web',address?'open':'web',address?`Apri ${short}`:`Cerca «${short}»`,address?'Indirizzo':`Sul web, con ${c.engine}`,
        address?[['Apri in una nuova scheda',{type:'search',option:0,text:t}],['Apri qui',{type:'search',option:1,text:t}]]
          :[['Cerca in una nuova scheda',{type:'search',option:0,text:t}],['Cerca qui',{type:'search',option:1,text:t}]]);
      if(this.sugg.text===t)for(const s of this.sugg.list)add('web','suggest',s,`Suggerimento di ${c.engine}`,[['Cerca in una nuova scheda',{type:'search',option:0,text:s}],['Cerca qui',{type:'search',option:1,text:s}]]);
      if(c.jarvis)add('jarvis','jarvis',`Chiedi a JARVIS «${short}»`,'La risposta arriva come notifica',[['Chiedi',{type:'ask',option:0,text:t}],['Chiedi sulla pagina aperta',{type:'ask',option:1,text:t}]]);
      else add('jarvis','jarvis',`Chiedi a JARVIS «${short}»`,'JARVIS è spento',[['Accendi JARVIS',{panel:'jarvis'}]],{off:true});
      // Invio crea subito con il testo scritto; la seconda azione apre il modulo già compilato.
      const create=(kind,label,detail,form)=>add('create',kind,`${label}: ${short}`,detail,
        [[form.buttons[0][0],{option:0}],['Modifica prima',{edit:true}],...form.buttons.slice(1).map(([l,option])=>[l,{option}])],{form:{...form,type:kind,value:t}});
      create('note','Nota',`Nelle note di ${nws}`,{field:'Testo della nota',long:true,ws:true,buttons:[['Crea la nota',0],['Crea e apri le note',1]]});
      create('task','Task',`Nella lista di ${nws}`,{field:'Cosa c’è da fare',ws:true,buttons:[['Crea il task',0],['Crea e apri le note',1]]});
      if(address)create('link','Fast link',`Nel workspace ${c.active}`,{field:'Indirizzo',buttons:[['Crea il fast link',0],['Crea e fissa',1]]});
      create('prompt','Prompt per JARVIS','Lo ritrovi nella sezione JARVIS',{field:'Testo del prompt',long:true,buttons:[['Salva il prompt',0],...(c.jarvis?[['Salva e manda a JARVIS',1]]:[])]});
      create('workspace','Workspace','Schede e progetto separati',{field:'Nome del workspace',buttons:[['Crea il workspace',0]]});
      create('session','Sessione','Le schede di questa finestra, da riaprire insieme',{field:'Nome della sessione',buttons:[['Salva la sessione',0]]});
      return list;
    }
    build(){
      this.groups=R.buildGroups(this.ctx.items,this.q,{active:this.ctx.active,scope:this.scope,expanded:[...this.expanded],dynamic:t=>this.dynamic(t)});
      this.flat=R.flatten(this.groups);
      const {text,forced}=R.parseQuery(this.q);
      this.text=text;this.where=forced||this.scope;
      // Web, JARVIS e Crea rispondono sempre: se in VARCO non c'è niente, lo diciamo prima di loro.
      this.none=!!text&&!!this.flat.length&&!ELSEWHERE.includes(this.where)&&!this.groups.some(g=>g.items.some(x=>!x.dynamic));
    }
    /** @param {boolean} keep - resta sullo stesso risultato anche se l'elenco è cambiato (es. arrivano i suggerimenti). */
    render(keep=false){
      const was=keep&&this.sel?this.cur?.id:null;
      this.build();
      if(was!==null){const k=this.flat.findIndex(f=>f.item.id===was);if(k>=0)this.sel=k;}
      this.sel=Math.max(0,Math.min(this.sel,this.flat.length-1));
      let n=0;
      const row=x=>{
        const i=n++;
        return `<div class="cc-row${x.off?' off':''}" id="cc-o${i}" data-i="${i}" role="option"${x.off?' aria-disabled="true"':''}>${this.icon(x)}<span class="cc-t"><b>${esc(x.label)}</b>${x.detail?`<span>${esc(x.detail)}</span>`:''}</span>${
          x.audible?`<span class="cc-st" title="Riproduce audio">${I.sound}</span>`:''}${x.ws&&x.ws!==this.ctx.active?`<span class="cc-ws">${this.wsDot(x.ws)}</span>`:''}${x.keys?`<kbd>${esc(x.keys)}</kbd>`:''}</div>`;
      };
      const group=g=>{
        const open=this.expanded.has(g.id),p=g.prefix?.trim();
        return `<div role="group" aria-label="${esc(g.title)}"><h3><span>${esc(g.title)}</span>${g.id==='now'?'':`<em>${g.items.length}</em>`}${p&&!this.q?`<kbd title="Scrivi ${esc(p)} per cercare solo qui">${esc(p)}</kbd>`:''}</h3>${
          g.shown.map(row).join('')}${g.more||open&&g.items.length>6?`<button type="button" class="cc-more" tabindex="-1" data-more="${g.id}">${open?'Mostra meno':`Mostra tutti (${g.items.length})`}<kbd>Ctrl+M</kbd></button>`:''}</div>`;
      };
      const none=this.none?`<p class="cc-none"><b>Niente in VARCO per «${esc(this.text)}»</b>Puoi cercarlo sul web, chiederlo a JARVIS o crearlo.</p>`
        :this.flat.length?'':`<p class="cc-none"><b>${this.text?`Nessun risultato per «${esc(this.text)}»`:'Niente qui'}</b>Con Ctrl+1 cerchi ovunque.</p>`;
      this.list.innerHTML=none+this.groups.map(group).join('');
      this.$$('[data-scope]').forEach(b=>{const on=b.dataset.scope===this.where;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
      this.list.querySelectorAll('.cc-row').forEach(el=>{
        const i=+el.dataset.i;
        el.onmousemove=()=>{if(this.live&&this.sel!==i&&!this.form&&!this.busy)this.select(i,false);};
        el.onmousedown=e=>e.preventDefault();
        el.onclick=()=>{if(this.busy)return;this.form=false;this.select(i,false);this.run();};
      });
      this.list.querySelectorAll('[data-more]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>this.more(b.dataset.more);});
      this.mark(!keep||this.sel>0);
      const count=this.flat.length;
      this.announce(count?`${count} ${count===1?'risultato':'risultati'}. ${this.cur.label}. ${this.actionsOf(this.cur)[0]||''}`:'Nessun risultato',450);
    }
    more(id){
      const keep=this.cur?.id;
      this.expanded.has(id)?this.expanded.delete(id):this.expanded.add(id);
      this.render();
      const k=this.flat.findIndex(f=>f.item.id===keep);if(k>=0&&k!==this.sel)this.select(k,true);
    }
    select(i,scroll){this.sel=i;this.act=0;this.error='';this.mark(scroll);}
    mark(scroll){
      this.list.querySelectorAll('.cc-row').forEach(el=>{
        const on=+el.dataset.i===this.sel;el.classList.toggle('sel',on);el.setAttribute('aria-selected',on);
        if(on&&scroll){if(this.sel===0)this.list.scrollTop=0;else el.scrollIntoView({block:'nearest'});}
      });
      if(this.flat.length)this.in.setAttribute('aria-activedescendant','cc-o'+this.sel);else this.in.removeAttribute('aria-activedescendant');
      this.wantPreview();
      this.drawSide();
    }
    askSuggestions(){
      clearTimeout(this.ask);
      const {text,forced}=R.parseQuery(this.q);
      if(text.length<2||forced&&forced!=='web'||!['all','web','ws'].includes(this.scope))return;
      this.ask=setTimeout(async()=>{
        const r=await this.host.suggest(text),list=Array.isArray(r?.result)?r.result:[];
        if(!this.isOpen||this.form||this.text!==text||!list.length)return;
        this.sugg={text,list};this.render(true);
      },200);
    }

    // ── Anteprima e azioni ──
    /** Chiede l'anteprima al processo principale: in arrivo = undefined nella mappa, assente = null. */
    wantPreview(){
      clearTimeout(this.wait);
      const x=this.cur,turn=this.turn;
      if(!x?.pv||x.pv==='command'||this.previews.has(x.id))return;
      this.wait=setTimeout(async()=>{
        this.previews.set(x.id,undefined);
        const r=await this.host.preview(x.id);
        if(!this.isOpen||turn!==this.turn)return;
        this.previews.set(x.id,r?.ok&&r.result||null);
        if(this.cur?.id===x.id&&!this.form)this.drawSide();
      },90);
    }
    icon(x,big=false){
      const cls='cc-ic'+(big?' lg':'')+(x.kind==='server'&&x.on?' live':'');
      return x.favicon?`<span class="${cls} fav"><img src="${esc(x.favicon)}" alt=""></span>`:`<span class="${cls}">${I[KIND_ICON[x.kind]]||I.commands}</span>`;
    }
    preview(x){
      const p=this.previews.get(x.id),got=this.previews.has(x.id)&&p!==undefined;
      const tags=[x.ws?this.wsDot(x.ws):'',x.window>1?`Finestra ${x.window}`:'',x.asleep?I.moon+'Addormentata':x.audible?I.sound+'Riproduce audio':''];
      const head=(sub,title=x.label,big=true)=>{
        const t=tags.filter(Boolean).map(h=>`<span class="cc-ws">${h}</span>`).join('');
        return `<div class="cc-head${big?' big':''}">${this.icon(x,big)}<div class="cc-meta"><b>${esc(title)}</b>${sub?`<span>${esc(sub)}</span>`:''}${t?`<span class="cc-tags">${t}</span>`:''}</div></div>`;
      };
      const say=t=>t?`<p class="cc-say">${esc(t)}</p>`:'';
      const list=a=>a.length?`<ul class="cc-log">${a.map(t=>`<li><span>${esc(t)}</span></li>`).join('')}</ul>`:'';
      if(x.pv==='tab'||x.pv==='site'){
        // La foto è annunciata dall'elenco (x.photo): il posto è già suo, così all'arrivo niente si sposta.
        const shot=x.photo&&(!got||p?.image);
        const when=!p?.when?'':p.when==='adesso'?'Com’era poco fa':'Com’era '+p.when;
        return (shot?`<figure class="cc-shot">${p?.image?`<img src="${esc(p.image)}" alt="Foto della pagina">`:'<div></div>'}<figcaption>${esc(when)||'&nbsp;'}</figcaption></figure>`:'')
          +head(p?.url||x.url||x.detail,p?.title||x.label,!shot)
          +say(p?.visited?`Ultima visita: ${p.visited}.`:'');
      }
      if(x.pv==='project')return head(x.detail)+(!p?'':(p.branch?`<p class="cc-say">Ramo <code>${esc(p.branch)}</code></p>`:'')
        +(p.commits.length?`<ul class="cc-log">${p.commits.map(c=>`<li><span>${esc(c.subject)}</span><time>${esc(c.when)}</time></li>`).join('')}</ul>`:say('Nessuna modifica registrata con git.')));
      if(x.pv==='server')return head(x.detail)+(p?.log.length?`<pre>${esc(p.log.join('\n'))}</pre>`:p?say(x.on?'Ancora nessuna riga nel registro.':'È fermo: avvialo e qui compaiono le ultime righe del registro.'):'');
      if(x.pv==='file'||x.pv==='folder')return head(p?.path||x.detail)+(!p?'':p.missing?say('Non c’è più in questa cartella.')
        :say(`Modificato ${p.modified}${x.pv==='file'?` · ${Math.max(1,Math.round(p.size/1024))} KB`:''}`)+(p.lines?`<pre>${esc(p.lines.join('\n'))}</pre>`:'')+list(p.entries||[]));
      if(x.pv==='session')return head(x.detail)+list(p?.tabs||[]);
      if(x.pv==='command')return head(x.kind==='workspace'?'Workspace':x.keys?'':'Nessuna scorciatoia')+(x.keys?`<p class="cc-say"><kbd>${esc(x.keys)}</kbd></p>`:'')+say(x.what);
      if(x.kind==='jarvis'&&!this.ctx.jarvis)return head('JARVIS è spento')+say('Accendilo per fargli domande da qui.');
      const note={web:'I risultati si aprono in una scheda nuova.',suggest:'I risultati si aprono in una scheda nuova.',open:'Si apre in una scheda nuova.',
        jarvis:'Intanto continui a fare quello che stavi facendo.',jsum:x.off?'':'Il riassunto arriva come notifica.',
        prompt:x.form?'':x.label.length>90?x.label:''}[x.kind]||(x.form?.ws&&x.dynamic&&!this.form?'Per cambiare testo o workspace, scegli «Modifica prima».':'');
      return head(x.detail)+say(note);
    }
    actionsOf(x){return x?.actions||[];}
    formHtml(x){
      const f=x.form,on=this.form,buttons=on?f.buttons:f.buttons.slice(0,1);
      const key=on?(f.long?'Ctrl+Invio':'Invio'):'Invio per scrivere',max={workspace:40,session:60}[f.type]||1000;
      const ws=f.ws&&this.ctx.workspaces?.length?`<label>Workspace<select name="ws"${on?'':' tabindex="-1"'}>${this.ctx.workspaces.map(w=>`<option${w.name===this.ctx.notesWorkspace?' selected':''}>${esc(w.name)}</option>`).join('')}</select></label>`:'';
      return `<form class="cc-form"><label>${esc(f.field)}${f.long?`<textarea name="text" rows="5" maxlength="${max}"${on?'':' tabindex="-1"'}></textarea>`:`<input name="text" maxlength="${max}" autocomplete="off"${on?'':' tabindex="-1"'}>`}</label>${ws}
        <div class="cc-go">${buttons.map(([l,o],i)=>`<button type="${i?'button':'submit'}" class="cc-btn${on&&!i?' on':''}" data-o="${o}"${on?'':' tabindex="-1"'}>${esc(l)}${i?'':`<kbd>${key}</kbd>`}</button>`).join('')}</div>${on?'<p class="cc-say">Esc torna ai risultati.</p>':''}</form>`;
    }
    drawSide(){
      const x=this.cur,foot=this.$('.cc-foot');
      this.$('.cc-p').classList.toggle('forming',this.form);
      if(!x){this.side.innerHTML='';foot.innerHTML='';return;}
      const acts=this.actionsOf(x);this.act=Math.max(0,Math.min(this.act,acts.length-1));
      // Senza testo il modulo è già visibile; con il testo già scritto compare solo scegliendo «Modifica prima».
      const form=x.form&&(this.form||!x.dynamic);
      const btns=acts.map((a,i)=>`<button type="button" class="cc-btn${i===this.act?' on':''}" tabindex="-1" data-a="${i}">${esc(a)}${i===this.act?'<kbd>Invio</kbd>':''}</button>`).join('');
      const error=this.error?`<p class="cc-err" role="alert">${esc(this.error)}</p>`:'';
      this.side.innerHTML=`<div class="cc-pv">${this.preview(x)}${form?this.formHtml(x):''}${error}</div>${form||!btns?'':`<div class="cc-acts">${btns}</div>`}`;
      foot.innerHTML=this.form?'':error+btns;
      this.$$('[data-a]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>{this.act=+b.dataset.a;this.run();};});
      if(form)this.bindForm(x);
    }
    bindForm(x){
      const f=this.$('form'),field=f.elements.text;
      field.value=this.draft??x.form.value??'';
      f.onmousedown=e=>{if(!this.form){e.preventDefault();this.edit();}};
      const send=option=>this.create({type:x.form.type,text:field.value.trim(),option,workspace:f.elements.ws?.value,url:x.form.url},x.form.field);
      f.onsubmit=e=>{e.preventDefault();if(this.form)send(0);};
      f.querySelectorAll('[type=button]').forEach(b=>{b.onclick=()=>send(+b.dataset.o);});
      f.onkeydown=e=>{
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.form=false;this.error='';this.draft=null;this.drawSide();this.in.focus();}
        else if(e.key==='Enter'&&e.ctrlKey){e.preventDefault();e.stopPropagation();send(0);}
        else if(e.key==='Tab'){
          // Il giro resta dentro il modulo.
          const all=[...f.querySelectorAll('input,textarea,select,button')],i=all.indexOf(document.activeElement);
          e.preventDefault();e.stopPropagation();all[(i+(e.shiftKey?-1:1)+all.length)%all.length].focus();
        }else if(!(e.ctrlKey&&/^[1-8m]$/i.test(e.key)))e.stopPropagation();
        else e.preventDefault(),e.stopPropagation();
      };
    }
    edit(){
      this.form=true;this.error='';this.draft=null;this.drawSide();
      const field=this.$('form').elements.text;field.focus();field.setSelectionRange(field.value.length,field.value.length);
    }
    /** Crea e chiude; se non riesce il pannello resta aperto, con il testo e il motivo. */
    async create(args,field='Il testo'){
      if(this.busy)return;
      if(!args.text){this.error=`Manca: ${field.toLowerCase()}.`;this.draft='';this.drawSide();this.$('form')?.elements.text.focus();return;}
      this.busy=true;this.draft=args.text;
      for(const k of Object.keys(args))if(args[k]===undefined)delete args[k];
      const turn=this.turn,error=errorOf(await this.host.dynamic(args));
      if(!this.isOpen||turn!==this.turn)return;
      this.busy=false;
      if(!error){this.draft=null;this.close();return;}
      this.error=error;
      const ws=this.$('form')?.elements.ws?.value;
      this.drawSide();
      const f=this.form&&this.$('form');if(f){if(ws)f.elements.ws.value=ws;f.elements.text.focus();}
      this.draft=null;
    }
    async run(){
      const x=this.cur,i=this.act;
      if(!x||this.busy)return;
      const d=x.run?.[i];
      if(x.form&&(!x.dynamic||d?.edit)){this.edit();return;}
      if(x.form){this.create({type:x.form.type,text:x.form.value,option:d.option});return;}
      // Una voce che ora non si può usare: il motivo è già scritto, il pannello resta aperto.
      if(!this.actionsOf(x).length){this.announce(x.detail||'Non disponibile ora');return;}
      await this.close();
      if(d)return d.panel?this.host.panel(d.panel):this.host.dynamic(d);
      return this.host.action(x.id,i);
    }

    // ── Tastiera ── il fuoco resta nella casella: si scrive di fila.
    key(e){
      const n=this.flat.length,stop=()=>{e.preventDefault();e.stopPropagation();};
      if(this.busy){stop();return;}
      // Dopo un clic nell'anteprima il fuoco è sul pannello: quello che scrivi va comunque nella ricerca.
      if(e.target!==this.in&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&(e.key.length===1||e.key==='Backspace'))this.in.focus();
      if(e.ctrlKey&&!e.altKey&&!e.shiftKey&&/^[1-8]$/.test(e.key)){stop();this.setScope(R.SCOPES[+e.key-1][0]);}
      else if(e.ctrlKey&&!e.altKey&&e.key.toLowerCase()==='m'){stop();const g=this.groups.find(g=>g.id===this.flat[this.sel]?.group);if(g&&(g.more||this.expanded.has(g.id)))this.more(g.id);}
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        stop();if(!n)return;
        const d=e.key==='ArrowDown'?1:-1;
        if(e.altKey){
          const starts=[];let k=0;for(const g of this.groups){starts.push(k);k+=g.shown.length;}
          this.select(starts[(starts.findLastIndex(s=>s<=this.sel)+d+starts.length)%starts.length],true);
        }else this.select((this.sel+d+n)%n,true);
      }else if(e.key==='Tab'){
        stop();const x=this.cur,k=this.actionsOf(x).length;if(!x)return;
        if(x.form&&!x.dynamic){this.edit();return;}
        if(!k)return;
        this.act=(this.act+(e.shiftKey?-1:1)+k)%k;this.drawSide();this.announce('Azione: '+x.actions[this.act]);
      }else if(e.key==='Enter'){stop();if(e.ctrlKey&&this.actionsOf(this.cur).length>1)this.act=1;this.run();}
      else if(e.key==='Escape'){stop();if(this.q){this.q='';this.in.value='';this.reset();}else this.close();}
    }
  };
})();
