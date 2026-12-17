// Cornice di VARCO — Aspetto: tema, link della Home, scorciatoie di ricerca, disposizione.
// Beta 0.47.3: parte di quello che era renderer.js. Script normale (non modulo): condivide le variabili
// globali con le altre parti, caricate da index.html in ordine. Vedi renderer.js.
 let appliedAppearance=null,renderedLinks=null;
 const HOME_CARD_NODES={hero:()=>[document.querySelector('.hero'),document.querySelector('.wordmark'),document.querySelector('.motto')],
   search:()=>[$('homeSearch')],links:()=>[$('linksCard')],projects:()=>[$('homeProjects').closest('.card')],
   quick:()=>[$('homeQuick').closest('.card')],jarvis:()=>[document.querySelector('.jarvis-card')],workspace:()=>[document.querySelector('.workspace-panel')]};
 function applyAppearance(){
   const a=state.appearance;
   if(!a)return;
   document.body.dataset.motion=a.motion||'auto'; // Beta 0.27: Impostazioni → Animazioni
   const key=JSON.stringify([a.vars,a.hidden,a.density,a.home,a.logo,a.mode]);
   if(key!==appliedAppearance){
     // Beta 0.27: cambiando tema o workspace i colori sfumano e lo sfondo nuovo entra in dissolvenza.
     const wallChanged=appliedAppearance!==null&&document.documentElement.style.getPropertyValue('--v-wallpaper')!==a.vars['--v-wallpaper'];
     if(appliedAppearance!==null){
       document.body.classList.add('theming');
       clearTimeout(themingTimer);themingTimer=setTimeout(()=>document.body.classList.remove('theming'),520);
     }
     if(wallChanged){document.body.classList.remove('wall-in');void document.body.offsetWidth;document.body.classList.add('wall-in');}
     appliedAppearance=key;
     for(const [name,value] of Object.entries(a.vars))document.documentElement.style.setProperty(name,value);
     // Beta 0.22: logo del preset nella Home e nella barra del titolo.
     if($('heroLogo').getAttribute('src')!==a.logo)$('heroLogo').src=a.logo;
     $('titlebarLogo').classList.toggle('themed',a.themedLogo);
     document.body.dataset.density=a.density;
     document.body.dataset.mode=a.mode||'scuro'; // Beta 0.29: tema chiaro
     for(const node of document.querySelectorAll('.user-hidden'))node.classList.remove('user-hidden');
     for(const id of a.hidden)$(id)?.classList.add('user-hidden');
     // Beta 0.36: logo e ricerca si nascondono da qui; gli altri riquadri sono widget (Personalizza la Home).
     for(const card of ['hero','search'])if(a.home[card]===false)for(const node of HOME_CARD_NODES[card]())node?.classList.add('user-hidden');
   }
   renderHomeLinks();
 }
 // Link rapidi: i siti che usi in questo workspace, sempre a un clic dalla Home.
 function renderHomeLinks(){
   const links=state.appearance?.homeLinks||[];
   const key=JSON.stringify([state.activeWorkspace,links]);
   if(key===renderedLinks)return;
   renderedLinks=key;
   const box=$('homeLinks');
   const grid=el('div',{className:'home-links'});
   links.forEach((link,index)=>{
     const button=el('button',{className:'home-link',title:link.url},
       el('span',{className:'link-letter',textContent:(link.title[0]||'?').toUpperCase()}),el('span',{textContent:link.title}));
     const remove=el('span',{className:'link-remove',textContent:'×',title:'Togli dalla Home',role:'button'});
     remove.onclick=e=>{e.stopPropagation();act('removeHomeLink',{index});};
     button.append(remove);
     button.onclick=()=>act('navigate',{url:link.url});
     grid.append(button);
   });
   const input=el('input',{placeholder:'Aggiungi un sito (es. github.com)',maxLength:2000,autocomplete:'off',spellcheck:false});
   const error=el('p',{className:'panel-error',hidden:true});
   const form=el('form',{className:'link-form'},input,el('button',{type:'submit',textContent:'Aggiungi'}));
   form.onsubmit=async e=>{
     e.preventDefault();
     if(!input.value.trim())return;
     const r=await act('addHomeLink',{url:input.value});
     if(r?.result?.ok===false){error.textContent=r.result.error;error.hidden=false;}
   };
   box.replaceChildren(...(links.length?[grid]:[el('p',{className:'muted',textContent:'I siti che usi in questo workspace, a un clic dalla Home.'})]),form,error);
 }
 // Cursore: anteprima mentre trascini (con una piccola pausa, per non salvare a ogni pixel).
 function rangeRow(label,key,value,[min,max],format){
   const input=el('input',{type:'range',min,max,step:1,value});
   const out=el('output',{textContent:format(value)});
   let timer=null;
   input.oninput=()=>{out.textContent=format(Number(input.value));clearTimeout(timer);timer=setTimeout(()=>act('setAppearanceValue',{key,value:Number(input.value)}),90);};
   input.onchange=()=>{clearTimeout(timer);act('setAppearanceValue',{key,value:Number(input.value)});input.blur();};
   return el('label',{className:'range-row'},el('span',{textContent:label}),input,out);
 }
 // Scorciatoie di ricerca (Beta 0.28): "!yt gatti" cerca su YouTube. Quelle pronte più le tue.
 function bangSection(hint){
   const b=state.bangSettings;if(!b)return el('span');
   const chip=(item,removable)=>el('span',{className:'folder-chip',title:item.url||item.label},
     el('span',{textContent:'!'+item.key+' · '+item.label}),
     ...(removable?[(()=>{const x=el('button',{type:'button',textContent:'×',title:'Togli'});x.onclick=()=>act('removeBang',{key:item.key});return x;})()]:[]));
   const key=el('input',{type:'text',placeholder:'chiave (es. lg)',maxLength:12,autocomplete:'off',spellcheck:false,className:'bang-key'});
   const label=el('input',{type:'text',placeholder:'nome (es. light.gg)',maxLength:30,autocomplete:'off',spellcheck:false});
   const url=el('input',{type:'text',placeholder:'https://…?q=%s',maxLength:500,autocomplete:'off',spellcheck:false});
   const form=el('form',{className:'bang-form'},key,label,url,el('button',{type:'submit',textContent:'Aggiungi'}));
   form.onsubmit=e=>{e.preventDefault();settingsAction('addBang',`Scorciatoia !${key.value.replace(/^!/,'')} aggiunta.`,{key:key.value,label:label.value,url:url.value});};
   return section('Scorciatoie di ricerca',
     hint('Scrivi nella barra degli indirizzi «!yt gatti» (o «gatti !yt») per cercare direttamente su quel sito.'),
     el('div',{className:'tab-tools'},...b.builtIn.map(x=>chip(x,false)),...b.custom.map(x=>chip(x,true))),
     form,
     hint('Le tue: una chiave di lettere o numeri e l’indirizzo di ricerca del sito con %s al posto del testo cercato.'));
 }
 // Disposizione (Beta 0.28): combinazioni pronte con un piccolo schema, poi le scelte libere.
 const LAYOUT_PRESETS={classico:['Classico','bottom','left',true],'schede-alto':['Schede in alto','top','left',true],
   colonna:['Colonna unica','left','left',true],'icone-colonna':['Icone + colonna schede','left','left',false],
   'workspace-basso':['Workspace in basso','left','bottom',true],destra:['Tutto a destra','right','right',true],'barra-unica':['Una barra sola','bottom','bottom',true]};
 function layoutDiagram(tabs,sidebar,merge){
   const box=el('span',{className:'layout-mini'});
   const vertical=s=>s==='left'||s==='right';
   const add=(cls,side,size,offset=0)=>{const b=el('i',{className:cls});b.style[side]=offset+'%';
     if(vertical(side)){b.style.top='18%';b.style.bottom='0';b.style.width=size+'%';}else{b.style.left='0';b.style.right='0';b.style.height=size+'%';}
     box.append(b);};
   box.append(Object.assign(el('i',{className:'mini-toolbar'})));
   if(tabs===sidebar&&(merge||!vertical(tabs)))add('mini-merged',tabs,vertical(tabs)?24:12);
   else if(tabs===sidebar){add('mini-side',sidebar,8);add('mini-tabs',tabs,20,8);}
   else{add('mini-side',sidebar,vertical(sidebar)?8:10);add('mini-tabs',tabs,vertical(tabs)?20:10);}
   return box;
 }
 function layoutSection(hint,sub){
   const f=state.frame;if(!f)return el('span');
   const c=f.config;
   const grid=el('div',{className:'layout-grid'},...Object.entries(LAYOUT_PRESETS).map(([id,[label,tabs,sidebar,merge]])=>{
     const b=el('button',{type:'button',className:'layout-card'+(f.preset===id?' chosen':'')},layoutDiagram(tabs,sidebar,merge),el('span',{textContent:label}));
     b.onclick=()=>act('applyLayoutPreset',{preset:id});return b;
   }));
   const sides=[['bottom','In basso'],['top','In alto'],['left','A sinistra'],['right','A destra']];
   const sameSide=c.tabs===c.sidebar&&(c.tabs==='left'||c.tabs==='right');
   return section('Disposizione',grid,
     sub('Su misura'),
     el('label',{className:'permission-row'},el('span',{textContent:'Schede'}),selectBox(sides,c.tabs,tabs=>act('setLayout',{tabs}))),
     el('label',{className:'permission-row'},el('span',{textContent:'Barra laterale (workspace e strumenti)'}),selectBox(sides,c.sidebar,sidebar=>act('setLayout',{sidebar}))),
     ...(sameSide?[checkRow('Unisci in una colonna sola (come Arc e Zen)',c.merge,merge=>act('setLayout',{merge}))]:[]),
     checkRow('Modalità compatta: pagina a tutta finestra, le barre compaiono sopra col mouse sul bordo (Ctrl+Shift+K)',!!c.compact,()=>act('toggleCompact')),
     // Beta 0.36: sempre visibile (vale quando la modalità compatta è accesa).
     el('label',{className:'permission-row'},el('span',{textContent:'Modalità compatta: bordo che fa comparire le barre'}),
       selectBox(Object.entries(state.frame?.compactEdges||{}),c.compactEdge||'medio',edge=>act('setCompactEdge',{edge}))),
     hint('Se schede e barra laterale stanno dallo stesso lato, si uniscono: workspace in alto, schede al centro, strumenti in basso.'));
 }
 function appearanceSections(){
   const a=state.appearanceSettings;
   if(!a)return [];
   const hint=text=>el('p',{className:'panel-hint',textContent:text});
   const sub=text=>el('p',{className:'settings-sub',textContent:text});
   // Preset pronti (Beta 0.22): miniatura dello sfondo, logo e i due colori.
   const custom=!!(a.accent||a.accent2);
   const presetGrid=el('div',{className:'preset-grid'});
   for(const t of a.themes.filter(t=>t.group==='preset')){
     const card=el('button',{className:'preset-card'+(a.theme===t.id&&!custom?' chosen':''),title:t.label},
       el('img',{src:t.logo,alt:''}),
       el('span',{className:'preset-dots'},...[t.accent,t.accent2].filter(Boolean).map(c=>{const dot=el('i');dot.style.background=c;return dot;})),
       el('span',{className:'preset-label',textContent:t.label}));
     card.style.backgroundImage=`url(${t.thumb})`;
     card.style.backgroundColor=t.bg;
     card.onclick=()=>act('setTheme',{theme:t.id});
     presetGrid.append(card);
   }
   // Tinte: solo colori, lo sfondo resta quello che hai.
   const grid=el('div',{className:'theme-grid'});
   for(const t of a.themes.filter(t=>t.group!=='preset')){
     const swatch=el('span',{className:'theme-swatch'});
     swatch.style.background=`linear-gradient(120deg,${t.bg} 35%,${t.accent})`;
     const chip=el('button',{className:'theme-chip'+(a.theme===t.id&&!custom?' chosen':'')},swatch,el('span',{textContent:t.label}));
     chip.onclick=()=>act('setTheme',{theme:t.id});
     grid.append(chip);
   }
   const theme=a.themes.find(t=>t.id===a.theme);
   const colorRow=(command,value,fallback,label,customLabel)=>{
     const color=el('input',{type:'color',className:'color-input',value:value||fallback});
     let timer=null;
     color.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>act(command,{color:color.value}),120);};
     color.onchange=()=>{clearTimeout(timer);act(command,{color:color.value});color.blur();};
     return el('div',{className:'permission-row'},el('span',{textContent:value?customLabel:label}),
       el('span',{className:'inline-buttons'},color,...(value?[addButton(el('span'),'Usa quello del tema',()=>act(command,{color:''}))]:[])));
   };
   const accentRow=colorRow('setAccent',a.accent,theme?.accent||'#7c6cff','Colore d’accento (del tema)','Colore d’accento personalizzato');
   const accent2Row=colorRow('setAccent2',a.accent2,theme?.accent2||'#6fd3ff','Secondo colore (del tema)','Secondo colore personalizzato');
   // I miei preset: salvano colori, sfondo, trasparenza, testo, angoli e densità.
   const mine=a.presets.map(p=>{
     const dots=el('span',{className:'preset-dots inline'},...[p.accent||a.themes.find(t=>t.id===p.theme)?.accent,p.accent2||a.themes.find(t=>t.id===p.theme)?.accent2]
       .filter(Boolean).map(c=>{const dot=el('i');dot.style.background=c;return dot;}));
     return el('div',{className:'permission-row'},el('span',{className:'preset-name'},dots,el('span',{textContent:p.name})),
       el('span',{className:'inline-buttons'},
         addButton(el('span'),'Usa',()=>settingsAction('applyPreset',`Preset «${p.name}» in uso.`,{name:p.name})),
         addButton(el('span'),'Aggiorna',()=>settingsAction('savePreset',`«${p.name}» aggiornato con l’aspetto attuale.`,{name:p.name})),
         confirmButton('Elimina','Conferma',()=>settingsAction('deletePreset',`«${p.name}» eliminato.`,{name:p.name}))));
   });
   const nameInput=el('input',{type:'text',placeholder:'Nome del preset',maxLength:40,autocomplete:'off',spellcheck:false});
   const saveForm=el('form',{className:'link-form'},nameInput,el('button',{type:'submit',textContent:'Salva l’aspetto attuale'}));
   saveForm.onsubmit=e=>{e.preventDefault();const name=nameInput.value.trim();if(name)settingsAction('savePreset',r=>r.updated?`«${name}» aggiornato.`:`Preset «${name}» salvato.`,{name});};
   // Preset del workspace attivo.
   const wsOptions=[['','Come gli altri workspace'],...a.themes.map(t=>['theme:'+t.id,t.label]),...a.presets.map(p=>['user:'+p.name,p.name+' (tuo)'])];
   const wsRow=el('label',{className:'permission-row'},el('span',{textContent:`Preset di «${a.workspace}»`}),
     selectBox(wsOptions,a.workspacePreset,preset=>act('setWorkspacePreset',{preset})));
   // Sfondo
   const wallNow=a.wallpaper.kind==='image'?a.wallpaperName:a.wallpaper.kind==='none'?'Nessuno (tinta unita)':
     a.wallpaper.kind==='gradient'?'Sfondo generato ('+(a.gradients.find(g=>g.id===a.wallpaper.gradient)?.label||'')+')':
     theme?.group==='preset'&&a.theme!=='varco'?'Sfondo del preset '+theme.label:'Sfondo VARCO';
   const wallAll=el('div',{className:'permission-row'},el('span',{textContent:'Tutti i workspace: '+wallNow}),
     projectButtons(['Immagine…',()=>act('chooseWallpaper',{scope:'all'})],[theme?.group==='preset'&&a.theme!=='varco'?'Del preset':'VARCO',()=>act('setWallpaperKind',{kind:'default'})],['Nessuno',()=>act('setWallpaperKind',{kind:'none'})]));
   const wallWs=el('div',{className:'permission-row'},el('span',{textContent:`Solo «${a.workspace}»: `+(a.workspaceWallpaper||'come gli altri')}),
     projectButtons(['Immagine…',()=>act('chooseWallpaper',{scope:'workspace'})],...(a.workspaceWallpaper?[['Togli',()=>act('clearWorkspaceWallpaper')]]:[])));
   const L=a.limits;
   return [
     layoutSection(hint,sub),
     section('Preset',presetGrid,
       hint('Ogni preset porta colori, sfondo, logo e icona della finestra. Scegline uno diverso per un singolo workspace qui sotto.'),wsRow,
       ...(a.workspacePreset?[hint('Questo workspace ha un suo preset: le scelte qui sotto valgono per gli altri workspace.')]:[])),
     section('Tema e colori',
       el('label',{className:'permission-row'},el('span',{textContent:'Tema'}),selectBox([['scuro','Scuro'],['chiaro','Chiaro'],['oled','OLED (nero puro)']],a.mode,mode=>act('setMode',{mode}))),
       sub('Tinte (solo colori)'),grid,accentRow,accent2Row,
       el('div',{className:'inline-buttons'},addButton(el('span'),'Prendi i colori dallo sfondo',
         ()=>settingsAction('accentFromWallpaper',r=>r.accent?`Colori presi: ${r.accent} e ${r.accent2}.`:''))),
       rangeRow('Opacità delle barre','glass',a.glass,L.glass,v=>v+'%'),
       rangeRow('Bagliore','glow',a.glow,L.glow,v=>v+'%'),
       hint('Opacità più bassa: barre più trasparenti. Bagliore: quanto brillano i bordi e le ombre colorate. "Prendi i colori" usa lo sfondo in uso (o un\'immagine che scegli).')),
     section('I miei preset',...(mine.length?mine:[hint('Personalizza colori, sfondo e interfaccia, poi salva qui il risultato con un nome.')]),
       saveForm,
       el('div',{className:'inline-buttons'},
         addButton(el('span'),'Importa…',()=>settingsAction('importPresets',r=>`${r.count} preset importati.`)),
         ...(mine.length?[addButton(el('span'),'Esporta…',()=>settingsAction('exportPresets',r=>`${r.count} preset esportati.`))]:[])),
       hint(`Al massimo ${a.maxPresets}. Il file esportato contiene anche gli sfondi: puoi passarlo a un altro PC.`)),
     section('Sfondo',wallAll,wallWs,
       sub('Sfondi generati (con i colori del tema)'),
       el('div',{className:'gradient-grid'},...a.gradients.map(g=>{
         const card=el('button',{type:'button',className:'gradient-card'+(a.wallpaper.kind==='gradient'&&a.wallpaper.gradient===g.id?' chosen':''),title:g.label},el('span',{textContent:g.label}));
         card.style.backgroundImage=g.css;
         card.onclick=()=>act('setGradientWallpaper',{gradient:g.id});
         return card;
       })),
       rangeRow('Sfocatura','blur',a.wallpaper.blur,L.blur,v=>v+' px'),
       rangeRow('Luminosità','brightness',a.wallpaper.brightness,L.brightness,v=>v+'%'),
       rangeRow('Grana','grain',a.grain,L.grain,v=>v+'%'),
       hint('L’immagine viene copiata nella cartella dei dati di VARCO: puoi spostare o cancellare l’originale.')),
     section('Interfaccia',
       el('label',{className:'permission-row'},el('span',{textContent:'Carattere'}),selectBox(a.fonts.map(f=>[f.id,f.label]),a.font,font=>act('setFont',{font}))),
       el('label',{className:'permission-row'},el('span',{textContent:'Densità'}),selectBox(a.densities.map(d=>[d,d[0].toUpperCase()+d.slice(1)]),a.density,density=>act('setDensity',{density}))),
       el('label',{className:'permission-row'},el('span',{textContent:'Animazioni'}),selectBox([['auto','Automatiche (come Windows)'],['full','Complete'],['reduced','Ridotte'],['off','Spente']],
         state.appearance?.motion||'auto',motion=>act('setMotion',{motion}))),
       rangeRow('Dimensione del testo','fontScale',a.fontScale,L.fontScale,v=>v+'%'),
       rangeRow('Angoli delle pagine','radius',a.radius,L.radius,v=>v+' px'),
       sub('Barra laterale'),
       el('div',{className:'toggle-grid'},...Object.entries(a.hideable.sidebar).map(([id,label])=>checkRow(label,!a.hidden.includes(id),v=>act('setButtonHidden',{id,hidden:!v})))),
       sub('Barre in alto e in basso'),
       el('div',{className:'toggle-grid'},...Object.entries(a.hideable.toolbar).map(([id,label])=>checkRow(label,!a.hidden.includes(id),v=>act('setButtonHidden',{id,hidden:!v})))),
       hint('I pulsanti nascosti restano raggiungibili dal command center (F1) e dalle scorciatoie.')),
     section('Home',
       el('div',{className:'toggle-grid'},...Object.entries(a.homeCards).map(([card,label])=>checkRow(label,a.home[card],visible=>act('setHomeCard',{card,visible})))),
       hint('I link rapidi sono diversi per ogni workspace: si aggiungono dal riquadro sulla Home.'),
       sub('Animazioni della Home'),
       el('div',{className:'toggle-grid'},...Object.entries({enter:'Entrata morbida dei riquadri',background:'Sfondo animato',hover:'Effetto al passaggio del mouse'})
         .map(([key,label])=>checkRow(label,state.homeMotion?.[key]!==false,enabled=>act('setHomeMotion',{key,enabled})))),
       hint('Widget (orologio, meteo, note, siti, schede recenti, pagina web): pulsante «Personalizza la Home» sulla Home.'),
       el('div',{className:'inline-buttons'},confirmButton('Ripristina l’aspetto predefinito','Conferma: torna all’aspetto di VARCO',()=>act('resetAppearance'))))
   ];
 }

 // ── File del progetto (Beta 0.20) ────────────────────────────────────────
 // Albero della cartella collegata al workspace: le cartelle si aprono al clic,
 // i file si aprono nel visualizzatore. Le cartelle pesanti (node_modules, .git…) restano chiuse.
