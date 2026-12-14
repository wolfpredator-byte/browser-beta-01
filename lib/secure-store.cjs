'use strict';

/**
 * Beta 0.47.2: cifratura dei segreti di VARCO, in un posto solo.
 *
 * La usano le password salvate prima di Bitwarden (passwords.cjs), le chiavi dei telefoni collegati
 * (link.cjs) e i segreti dei progetti (projects.cjs). Su Windows la chiave è protetta dalla protezione
 * dati del tuo account (DPAPI): un altro account o un altro PC non può leggere questi valori.
 *
 * Da Electron 45 le funzioni sincrone di safeStorage sono deprecate: qui si usano quelle asincrone.
 * Il formato è lo stesso («v10»), in entrambe le direzioni: i valori salvati dalle versioni
 * precedenti si leggono senza conversioni, e una versione vecchia di VARCO legge quelli nuovi.
 *
 * Bitwarden non passa da qui: VARCO non conserva la master password né i segreti del vault.
 */
const {safeStorage}=require('electron');

let ready=null,ok=false;

/** Prepara la cifratura (dopo app ready). Le chiamate successive restituiscono la stessa promessa. */
function init(){
  ready??=safeStorage.isAsyncEncryptionAvailable().then(v=>(ok=!!v),()=>(ok=false));
  return ready;
}
/** Se la cifratura è pronta. Sincrono: vale false finché init() non ha risposto. */
const available=()=>ok;

/** Testo → valore cifrato in base64. Lancia un errore se la cifratura non è disponibile. */
async function encrypt(text){
  if(!await init())throw new Error('La cifratura di Windows non è disponibile.');
  return (await safeStorage.encryptStringAsync(String(text))).toString('base64');
}

/**
 * Valore cifrato in base64 → {text, renewed}. renewed è il valore cifrato di nuovo quando Electron
 * lo chiede (chiave cambiata): chi lo riceve lo salva al posto del vecchio. null se non si legge
 * (cifrato da un altro account Windows, file rovinato).
 */
async function decrypt(base64){
  try{
    if(typeof base64!=='string'||!base64||!await init())return null;
    const r=await safeStorage.decryptStringAsync(Buffer.from(base64,'base64'));
    return {text:r.result,renewed:r.shouldReEncrypt?await encrypt(r.result):null};
  }catch{return null;}
}
/** Solo il testo (null se non si legge). */
const decryptText=async base64=>(await decrypt(base64))?.text??null;

module.exports={init,available,encrypt,decrypt,decryptText};
