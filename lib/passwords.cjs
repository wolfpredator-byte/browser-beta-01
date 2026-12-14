'use strict';

/**
 * Gestore delle password (Beta 0.25).
 *
 * - Le password stanno in userData/passwords.json, cifrate con safeStorage: su Windows è la
 *   protezione dati dell'utente (DPAPI), quindi solo il tuo account Windows può leggerle.
 *   Nel file restano in chiaro solo sito e nome utente.
 * - L'origine (il sito) la ricava sempre VARCO dall'indirizzo vero del riquadro che scrive,
 *   mai da ciò che dice la pagina: una pagina non può chiedere le password di un altro sito.
 * - Alla pagina arriva una password solo quando scegli un account dall'elenco (page-preload.cjs).
 * - Dopo un accesso chiediamo con una notifica se salvare: la password nuova resta solo in
 *   memoria (al massimo 5 minuti) finché non premi Salva.
 * Le regole stanno in password-rules.cjs.
 * Beta 0.33: si sincronizzano col telefono collegato, solo sulla rete di casa (link.cjs). Chi elimina una password
 * lascia una lapide in vault.removed, così il telefono la elimina anche lui (sync-rules.cjs).
 *
 * Beta 0.46: il gestore delle password è Bitwarden (bitwarden.cjs). Questo resta in SOLA LETTURA:
 * le pagine non mandano più a VARCO le password che scrivi (page-preload chiede pw:mode), niente
 * proposte di salvataggio, niente compilazione. Le password già salvate si vedono, si copiano,
 * si esportano in un CSV per Bitwarden e, dopo l'esportazione, si cancellano tutte.
 */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {app,ipcMain,clipboard}=require('electron');
const secure=require('./secure-store.cjs'); // Beta 0.47.2: cifratura asincrona (safeStorage)
const {state,save}=require('./state.cjs');
const rules=require('./password-rules.cjs');
const sync=require('./sync-rules.cjs');

const PENDING_MS=5*60*1000,CLIPBOARD_MS=30*1000;
let vault=null;
const pending=new Map();       // token → {origin, username, password, at}
const lastUsername=new Map();  // webContents.id → {origin, username, at} (accessi in due passaggi)

const file=()=>path.join(app.getPath('userData'),'passwords.json');
const available=secure.available;
const encrypt=secure.encrypt;
const decrypt=secure.decryptText;

function load(){
  if(vault)return vault;
  try{
    const raw=JSON.parse(fs.readFileSync(file(),'utf8'));
    vault={entries:Array.isArray(raw.entries)?raw.entries.filter(e=>e&&rules.originOf(e.origin)===e.origin&&typeof e.secret==='string'):[],
      never:Array.isArray(raw.never)?raw.never.filter(o=>rules.originOf(o)===o):[],
      removed:Array.isArray(raw.removed)?raw.removed.filter(r=>r&&typeof r.origin==='string'&&typeof r.username==='string'&&Number.isFinite(r.at)&&Date.now()-r.at<sync.TOMB_MS):[]};
  }catch{vault={entries:[],never:[],removed:[]};}
  return vault;
}
function store(){
  const target=file();
  fs.writeFileSync(target+'.tmp',JSON.stringify({version:1,...vault},null,1));
  fs.renameSync(target+'.tmp',target);
}

/** Origine del riquadro che scrive: solo la pagina principale, solo https (o localhost). */
function senderOrigin(event){
  const frame=event.senderFrame;
  if(!frame||frame!==event.sender.mainFrame)return '';
  return rules.originOf(frame.url);
}
const windowOf=contents=>{
  const t=state.tabs.find(x=>x.view?.webContents===contents);
  return t?require('./windows.cjs').windowForTab(t):null;
};
/** Beta 0.46: 'bitwarden' (predefinito) o 'varco' (vecchio gestore, non più proposto nelle impostazioni). */
const mode=()=>state.data.settings.passwordManager==='varco'?'varco':'bitwarden';
const candidates=origin=>Promise.all(load().entries.filter(e=>e.origin===origin).map(async e=>({...e,password:await decrypt(e.secret)})));

// ── Dopo un accesso ──────────────────────────────────────────────────────
async function onSubmitted(event,data){
  if(mode()!=='varco'||!state.data.settings.passwordSaving||!available())return;
  if(require('./incognito.cjs').isSession(event.sender.session))return; // Beta 0.36: in incognito non si salva nulla
  const origin=senderOrigin(event);
  if(!origin||typeof data?.password!=='string')return;
  let username=rules.clean(data.username,200);
  // Accesso in due passaggi (prima l'email, poi la password in un'altra pagina).
  const before=lastUsername.get(event.sender.id);
  if(!username&&before&&before.origin===origin&&Date.now()-before.at<10*60*1000)username=before.username;
  const decision=rules.decideSave(await candidates(origin),load().never,origin,username,data.password);
  if(!['new','update'].includes(decision))return;
  for(const [token,item] of pending)if(Date.now()-item.at>PENDING_MS)pending.delete(token);
  const token=crypto.randomBytes(12).toString('hex');
  pending.set(token,{origin,username,password:data.password,at:Date.now()});
  const host=rules.hostOf(origin);
  require('./toasts.cjs').show({id:'password-'+token,kind:'info',category:'sito',ask:true,
    title:decision==='new'?`Salvare la password per ${host}?`:`Aggiornare la password di ${host}?`,
    text:username||'(senza nome utente)',
    actions:[{label:decision==='new'?'Salva':'Aggiorna',command:'passwordSave',args:{token}},
      ...(decision==='new'?[{label:'Mai per questo sito',command:'passwordNever',args:{token}}]:[])]},windowOf(event.sender)||undefined);
}

async function saveToken(token){
  const item=pending.get(token);
  pending.delete(token);
  if(!item||Date.now()-item.at>PENDING_MS)return {ok:false,error:'Richiesta scaduta: rifai l’accesso.'};
  if(!available())return {ok:false,error:'La cifratura di Windows non è disponibile.'};
  const v=load(),now=Date.now();
  const old=v.entries.find(e=>e.origin===item.origin&&e.username===item.username);
  const secret=await encrypt(item.password);
  if(old){old.secret=secret;old.updated=now;}
  else v.entries.push({id:crypto.randomUUID(),origin:item.origin,username:item.username,secret,created:now,updated:now,used:0});
  store();require('./windows.cjs').emitAll();
  require('./toasts.cjs').show({id:'password-'+token,kind:'success',category:'sito',title:'Password salvata',text:rules.hostOf(item.origin),timeout:3000});
  return {ok:true};
}
function neverToken(token){
  const item=pending.get(token);
  pending.delete(token);
  if(!item)return {ok:false};
  const v=load();
  if(!v.never.includes(item.origin)){v.never.push(item.origin);store();}
  require('./toasts.cjs').show({id:'password-'+token,kind:'info',category:'sito',title:'Non chiederò più per '+rules.hostOf(item.origin),
    text:'Puoi cambiare idea da Impostazioni → Password.',timeout:4000});
  require('./windows.cjs').emitAll();
  return {ok:true};
}

// ── Compilazione ─────────────────────────────────────────────────────────
function setup(){
  // Beta 0.46: la pagina chiede subito chi gestisce le password. Con Bitwarden non manda niente a VARCO.
  ipcMain.on('pw:mode',event=>{event.returnValue=mode();});
  ipcMain.on('pw:loginField',event=>{if(senderOrigin(event))require('./bitwarden.cjs').loginField(event.sender,senderOrigin(event));});
  ipcMain.on('pw:submitted',onSubmitted);
  ipcMain.on('pw:username',(event,username)=>{
    const origin=senderOrigin(event),user=rules.clean(username,200);
    if(origin&&user)lastUsername.set(event.sender.id,{origin,username:user,at:Date.now()});
  });
  // Solo i nomi utente: la password arriva con pw:fill, dopo la tua scelta.
  ipcMain.handle('pw:accounts',event=>{
    const origin=senderOrigin(event);
    if(!origin||!available()||mode()!=='varco')return [];
    return rules.accountsFor(load().entries,origin).map(e=>({id:e.id,username:e.username}));
  });
  ipcMain.handle('pw:fill',async(event,id)=>{
    const origin=senderOrigin(event);
    const entry=load().entries.find(e=>e.id===id);
    if(!origin||!entry||entry.origin!==origin||mode()!=='varco')return null;
    const password=await decrypt(entry.secret);
    if(password===null)return null;
    entry.used=Date.now();store();
    return {username:entry.username,password};
  });
}

// ── Impostazioni ─────────────────────────────────────────────────────────
function snapshot(){
  const v=load();
  return {passwords:{available:available(),enabled:state.data.settings.passwordSaving,mode:mode(),
    exportedAt:state.data.settings.passwordsExportedAt||0,bitwarden:require('./bitwarden.cjs').status(),
    entries:v.entries.map(e=>({id:e.id,origin:e.origin,host:rules.hostOf(e.origin),username:e.username,updated:e.updated,used:e.used}))
      .sort((a,b)=>a.host.localeCompare(b.host)||a.username.localeCompare(b.username)),
    never:v.never.map(origin=>({origin,host:rules.hostOf(origin)}))}};
}
async function reveal(id){
  const entry=load().entries.find(e=>e.id===id);
  const password=entry?await decrypt(entry.secret):null;
  return password===null?{ok:false,error:'Password non leggibile.'}:{ok:true,password};
}
async function copy(id){
  const r=await reveal(id);
  if(!r.ok)return r;
  clipboard.writeText(r.password);
  // Dopo 30 secondi la togliamo dagli appunti (se nel frattempo non hai copiato altro).
  setTimeout(()=>{if(clipboard.readText()===r.password)clipboard.clear();},CLIPBOARD_MS);
  return {ok:true};
}
function remove(id){
  const v=load(),before=v.entries.length;
  const gone=v.entries.find(e=>e.id===id);
  if(gone)v.removed=v.removed.filter(r=>!(r.origin===gone.origin&&r.username===gone.username)).concat({origin:gone.origin,username:gone.username,at:Date.now()});
  v.entries=v.entries.filter(e=>e.id!==id);
  if(v.entries.length!==before)store();
  require('./windows.cjs').emitAll();
  return {ok:v.entries.length!==before};
}
function removeNever(origin){
  const v=load();
  v.never=v.never.filter(o=>o!==origin);store();require('./windows.cjs').emitAll();
}
/** Importa da un CSV di Chrome, Edge o Firefox. Un account già presente viene aggiornato. */
async function importFile(source){
  if(!available())return {ok:false,error:'La cifratura di Windows non è disponibile.'};
  if(fs.statSync(source).size>20*1024*1024)return {ok:false,error:'File troppo grande.'};
  const parsed=rules.importCsv(fs.readFileSync(source,'utf8'));
  if(parsed.error)return {ok:false,error:parsed.error};
  const v=load(),now=Date.now();let added=0,updated=0;
  for(const item of parsed.entries){
    const old=v.entries.find(e=>e.origin===item.origin&&e.username===item.username);
    if(old){if(await decrypt(old.secret)!==item.password){old.secret=await encrypt(item.password);old.updated=now;updated++;}}
    else{v.entries.push({id:crypto.randomUUID(),origin:item.origin,username:item.username,secret:await encrypt(item.password),created:now,updated:now,used:0});added++;}
  }
  store();require('./windows.cjs').emitAll();
  return {ok:true,added,updated,skipped:parsed.skipped};
}

// ── Sincronizzazione col telefono (Beta 0.33) ─────────────────────────

/** Password in chiaro e lapidi, per il messaggio cifrato verso il telefono. */
async function syncItems(){
  const v=load();
  const entries=await Promise.all(v.entries.map(async e=>({origin:e.origin,username:e.username,password:await decrypt(e.secret),at:e.updated||e.created||0})));
  return [...entries.filter(x=>x.password!==null),
    ...v.removed.map(r=>({origin:r.origin,username:r.username,at:r.at,del:true}))];
}
const syncVersion=()=>{
  const v=load();
  return sync.version([...v.entries.map(e=>({origin:e.origin,username:e.username,at:e.updated||e.created||0})),...v.removed.map(r=>({...r,del:true}))],sync.passwordKey);
};

/** Fonde le password del telefono con quelle del PC. Restituisce l'elenco fuso, da rimandare al telefono. */
async function applySync(incoming){
  if(!available())return null;
  const v=load(),now=Date.now();
  const merged=sync.mergeItems(await syncItems(),sync.cleanPasswords(incoming,rules.originOf),sync.passwordKey,now);
  let changed=false;
  for(const item of merged){
    const old=v.entries.find(e=>e.origin===item.origin&&e.username===item.username);
    const oldAt=old?(old.updated||old.created||0):-1;
    if(item.del){
      if(old){v.entries=v.entries.filter(e=>e!==old);changed=true;}
    }else if(!old){
      v.entries.push({id:crypto.randomUUID(),origin:item.origin,username:item.username,secret:await encrypt(item.password),created:item.at,updated:item.at,used:0});changed=true;
    }else if(item.at>oldAt){
      old.secret=await encrypt(item.password);old.updated=item.at;changed=true;
    }
  }
  const tombs=merged.filter(x=>x.del).map(x=>({origin:x.origin,username:x.username,at:x.at}));
  if(JSON.stringify(tombs)!==JSON.stringify(v.removed)){v.removed=tombs;changed=true;}
  if(changed){store();require('./windows.cjs').emitAll();}
  return syncItems();
}

/**
 * Beta 0.46: CSV nel formato di Bitwarden con tutte le password salvate in VARCO.
 * Il file contiene le password in chiaro: lo scegli tu dove salvarlo, e va cancellato dopo l'importazione.
 */
async function exportBitwarden(w){
  const v=load();
  const items=(await Promise.all(v.entries.map(async e=>({origin:e.origin,username:e.username,password:await decrypt(e.secret)})))).filter(x=>x.password);
  if(!items.length)return {ok:false,error:'Non ci sono password da esportare.'};
  const {dialog}=require('electron');
  const answer=await dialog.showSaveDialog(w?.win,{title:'Esporta le password per Bitwarden',
    defaultPath:path.join(app.getPath('documents'),'VARCO password per Bitwarden.csv'),filters:[{name:'CSV',extensions:['csv']}]});
  if(answer.canceled||!answer.filePath)return {ok:false,cancelled:true};
  fs.writeFileSync(answer.filePath,require('./bitwarden-rules.cjs').bitwardenCsv(items),'utf8');
  state.data.settings.passwordsExportedAt=Date.now();require('./state.cjs').save();require('./windows.cjs').emitAll();
  return {ok:true,file:answer.filePath,count:items.length};
}
/** Beta 0.46: cancella tutte le password di VARCO (dopo l'esportazione, con conferma nella cornice). */
function deleteAll(){
  if(!state.data.settings.passwordsExportedAt)return {ok:false,error:'Prima esporta le password per Bitwarden.'};
  const count=load().entries.length;
  vault={entries:[],never:[],removed:[]};
  try{fs.rmSync(file(),{force:true});fs.rmSync(file()+'.tmp',{force:true});}catch{}
  pending.clear();lastUsername.clear();
  require('./windows.cjs').emitAll();
  return {ok:true,count};
}

module.exports={mode,exportBitwarden,deleteAll,syncItems,syncVersion,applySync,setup,saveToken,neverToken,snapshot,reveal,copy,remove,removeNever,importFile,available};
