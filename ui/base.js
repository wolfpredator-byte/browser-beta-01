// Cornice di VARCO — Base della cornice: scorciatoie ($, icon, act), stato, moduli del pannello laterale.
// Beta 0.47.3: parte di quello che era renderer.js. Script normale (non modulo): condivide le variabili
// globali con le altre parti, caricate da index.html in ordine. Vedi renderer.js.
const $=id=>document.getElementById(id);
// Icone VARCO (Beta 0.13): SVG in assets/icons usati come maschera, così prendono il colore del testo.
function icon(name){const span=document.createElement('span');span.className='i i-'+name;span.setAttribute('aria-hidden','true');return span;}
window.icon=icon;
function iconButton(parent,name,label,fn,cls=''){const b=document.createElement('button');b.className='tool '+cls;b.title=label;b.setAttribute('aria-label',label);b.append(icon(name));b.onclick=fn;parent.appendChild(b);return b;}
function setOrb(mode){
 if(!['idle','thinking','speaking'].includes(mode))return;
 const orb=$('jarvisOrb');orb.className='orb '+mode;
 orb.setAttribute('aria-label','JARVIS: '+mode+' (anteprima dimostrativa)');
 document.querySelectorAll('[data-orb]').forEach(btn=>btn.classList.toggle('chosen',btn.dataset.orb===mode));
}
document.querySelectorAll('[data-orb]').forEach(btn=>btn.onclick=()=>setOrb(btn.dataset.orb));
// La modalità è salvata nel processo principale, così sopravvive al riavvio.
 // compact=62px (icone); expanded=198px (icone+nomi); hidden=0px.
 let previousSidebarMode='compact';
 $('toggleSidebar').onclick=()=>{
   const mode=state.sidebarMode==='expanded'?'compact':'expanded';
   act('setSidebarMode',{mode});
 };
 $('toggleSidebarVisibility').onclick=()=>{
   const current=state.sidebarMode||'compact';
   if(current==='hidden')act('setSidebarMode',{mode:previousSidebarMode});
   else {previousSidebarMode=current;act('setSidebarMode',{mode:'hidden'});}
 };
$('jarvisMini').onclick=()=>window.browserAPI.action('toggleSidePanel',{panel:'jarvis'}); // Beta 0.47.7: apre JARVIS (la Home ha già il suo pulsante)
$('homeSearch').onsubmit=e=>{e.preventDefault();const q=$('homeQuery').value.trim();if(q){window.browserAPI.action('navigate',{url:q});$('homeQuery').value='';}};
let state={tabs:[],workspaces:[],bookmarks:[],history:[],downloads:[]},panel='bookmarks';const act=(name,args={})=>window.browserAPI.action(name,args);
function addButton(parent,label,fn,cls=''){const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;parent.appendChild(b);return b;}
// Moduli nel pannello laterale. Sostituiscono prompt(), che Electron non supporta.
 // Il pannello è l'unica zona della cornice mai coperta dalle pagine web.
 // command/field: comando del bus e nome del parametro che riceve il testo.
 const FORMS={
   newWorkspace:{title:()=>'Nuovo workspace',label:'Nome',placeholder:'Es. Destiny Builder',
     max:40,submit:'Crea',command:'addWorkspace',field:'name'},
   addResource:{title:()=>'Risorsa per '+state.activeWorkspace,label:'Indirizzo web',
     placeholder:'Es. light.gg oppure https://github.com/…',max:2048,submit:'Aggiungi',
     command:'addResource',field:'url'},
   // Beta 0.17: rinomina (il workspace scelto arriva dal processo principale come renameTarget).
   renameWorkspace:{title:()=>`Rinomina «${state.renameTarget||''}»`,label:'Nuovo nome',placeholder:'Es. Destiny Builder',
     max:40,submit:'Rinomina',command:'renameWorkspace',initial:()=>state.renameTarget||'',
     args:value=>({name:state.renameTarget||'',newName:value}),key:()=>state.renameTarget}
 };
 // Lo stato arriva più volte al secondo (titoli, caricamenti): il modulo
 // si ricostruisce solo quando cambia, altrimenti perderesti quello che stai scrivendo.
 let renderedForm=null;
 function renderForm(mode){
   const def=FORMS[mode];
   $('sidePanelTitle').textContent=def.title();
   const formKey=mode+'|'+(def.key?.()||'');
   if(renderedForm===formKey)return;
   renderedForm=formKey;
   const list=$('sidePanelItems');list.replaceChildren();
   const form=document.createElement('form');form.className='panel-form';
   const label=document.createElement('label');label.textContent=def.label;label.htmlFor='panelInput';
   const input=document.createElement('input');input.id='panelInput';input.maxLength=def.max;
   input.placeholder=def.placeholder;input.autocomplete='off';
   if(def.initial){input.value=def.initial();setTimeout(()=>input.select());}
   const error=document.createElement('p');error.className='panel-error';error.setAttribute('role','alert');
   const submit=document.createElement('button');submit.type='submit';submit.textContent=def.submit;
   const hint=document.createElement('p');hint.className='panel-hint';hint.textContent='Invio per confermare · Esc per annullare';
   const close=()=>act('toggleSidePanel',{panel:mode});
   input.onkeydown=event=>{if(event.key==='Escape')close();};
   input.oninput=()=>{error.textContent='';};
   form.onsubmit=async event=>{
     event.preventDefault();
     error.textContent='';submit.disabled=true;
     const response=await act(def.command,def.args?def.args(input.value):{[def.field]:input.value});
     submit.disabled=false;
     // Il comando risponde {ok:true} oppure {ok:false,error}: l'errore resta nel modulo.
     if(response?.ok&&response.result?.ok)close();
     else{error.textContent=response?.result?.error||response?.error||'Operazione non riuscita';input.focus();}
   };
   form.append(label,input,error,submit,hint);list.appendChild(form);
   input.focus();
 }

 // ── Pannello Giochi (Beta 0.6) ──────────────────────────────────────────
 // Due viste: elenco dei giochi e modulo di modifica. La vista è locale alla
 // cornice: il processo principale sa solo che il pannello 'games' è aperto.
