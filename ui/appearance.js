// Cornice di VARCO — Aspetto: tema applicato alla cornice e link della Home.
// Beta 0.47.3: parte di quello che era renderer.js. Script normale (non modulo): condivide le variabili
// globali con le altre parti, caricate da index.html in ordine. Vedi renderer.js.
 let appliedAppearance=null,renderedLinks=null;
 // Beta 0.57: logo, nome e motto hanno quattro misure (state.homeHero, ui/home.js); qui resta solo la ricerca.
 const HOME_CARD_NODES={search:()=>[$('homeSearch')]};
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
 }
 // Beta 0.57: i fast link della Home li disegna ui/home.js (sezione Fast link).
 // ── File del progetto (Beta 0.20) ────────────────────────────────────────
 // Albero della cartella collegata al workspace: le cartelle si aprono al clic,
 // i file si aprono nel visualizzatore. Le cartelle pesanti (node_modules, .git…) restano chiuse.
