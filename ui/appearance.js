// Cornice di VARCO — Aspetto: tema applicato alla cornice e link della Home.
// Beta 0.47.3: parte di quello che era renderer.js. Script normale (non modulo): condivide le variabili
// globali con le altre parti, caricate da index.html in ordine. Vedi renderer.js.
 let appliedAppearance=null,renderedLinks=null;
 const HOME_CARD_NODES={hero:()=>[document.querySelector('.hero'),document.querySelector('.wordmark'),document.querySelector('.motto')],
   search:()=>[$('homeSearch')]};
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
     for(const card of Object.keys(HOME_CARD_NODES))if(a.home[card]===false)for(const node of HOME_CARD_NODES[card]())node?.classList.add('user-hidden');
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
 // ── File del progetto (Beta 0.20) ────────────────────────────────────────
 // Albero della cartella collegata al workspace: le cartelle si aprono al clic,
 // i file si aprono nel visualizzatore. Le cartelle pesanti (node_modules, .git…) restano chiuse.
