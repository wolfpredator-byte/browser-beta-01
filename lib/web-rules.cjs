'use strict';

/**
 * Regole sui siti web: indirizzi, popup, permessi e user agent.
 * Non importa Electron, quindi ogni regola è verificabile con `node --test`.
 */

/**
 * Converte il testo della barra in un URL navigabile.
 * Una frase diventa una ricerca; domini, localhost e http(s) espliciti sono indirizzi.
 * @param {string} s - Testo scritto dall'utente (massimo 2048 caratteri).
 * @param {string} [engine] - Chiave di SEARCH_ENGINES per le frasi.
 * @returns {string|null} URL completo, oppure null se il testo non è utilizzabile.
 */
/**
 * Beta 0.11: motori di ricerca tra cui scegliere nelle Impostazioni.
 * %s viene sostituito dal testo cercato.
 */
const SEARCH_ENGINES={
  google:{label:'Google',url:'https://www.google.com/search?q=%s'},
  duckduckgo:{label:'DuckDuckGo',url:'https://duckduckgo.com/?q=%s'},
  bing:{label:'Bing',url:'https://www.bing.com/search?q=%s'},
  brave:{label:'Brave Search',url:'https://search.brave.com/search?q=%s'},
  startpage:{label:'Startpage',url:'https://www.startpage.com/do/search?q=%s'},
  ecosia:{label:'Ecosia',url:'https://www.ecosia.org/search?q=%s'}
};
/** Indirizzo di ricerca per un testo; un motore sconosciuto diventa Google. */
const searchUrl=(q,engine)=>(SEARCH_ENGINES[engine]||SEARCH_ENGINES.google).url.replace('%s',encodeURIComponent(q));

/**
 * Beta 0.28: scorciatoie di ricerca ("bang", come DuckDuckGo e Helium): "!yt gatti" cerca su YouTube.
 * Vanno bene anche in fondo ("gatti !yt"). Le tue (Impostazioni) si aggiungono a queste.
 */
const BANGS={
  yt:['YouTube','https://www.youtube.com/results?search_query=%s'],w:['Wikipedia','https://it.wikipedia.org/w/index.php?search=%s'],
  we:['Wikipedia (inglese)','https://en.wikipedia.org/w/index.php?search=%s'],gh:['GitHub','https://github.com/search?q=%s'],
  r:['Reddit','https://www.reddit.com/search/?q=%s'],a:['Amazon','https://www.amazon.it/s?k=%s'],m:['Google Maps','https://www.google.com/maps/search/%s'],
  i:['Google Immagini','https://www.google.com/search?tbm=isch&q=%s'],tr:['Google Traduttore','https://translate.google.com/?sl=auto&tl=it&text=%s'],
  so:['Stack Overflow','https://stackoverflow.com/search?q=%s'],npm:['npm','https://www.npmjs.com/search?q=%s'],
  mdn:['MDN','https://developer.mozilla.org/search?q=%s'],x:['X','https://x.com/search?q=%s'],tw:['Twitch','https://www.twitch.tv/search?term=%s']
};
let customBangs={};
/** Scorciatoie tue: {chiave, nome, indirizzo con %s}; solo https. */
function normalizeBangs(raw){
  const out=[];
  for(const b of Array.isArray(raw)?raw:[]){
    const key=String(b?.key||'').toLowerCase().replace(/^!/,'');
    const url=String(b?.url||'');
    if(!/^[a-z0-9]{1,12}$/.test(key)||!/^https:\/\/[^\s]+$/i.test(url)||!url.includes('%s'))continue;
    if(out.some(x=>x.key===key))continue;
    out.push({key,label:String(b.label||key).trim().slice(0,30)||key,url:url.slice(0,500)});
    if(out.length>=40)break;
  }
  return out;
}
const setCustomBangs=list=>{customBangs=Object.fromEntries(normalizeBangs(list).map(b=>[b.key,[b.label,b.url]]));};
const allBangs=()=>({...BANGS,...customBangs});
/** La scorciatoia scritta nel testo, se c'è: {key, label, query, url}. "!yt gatti" oppure "gatti !yt". */
function bangFor(text){
  const q=String(text||'').trim();
  let key,query,m;
  if((m=/^!([a-z0-9]{1,12})\s+(.+)$/i.exec(q))){key=m[1];query=m[2];}
  else if((m=/^(.+?)\s+!([a-z0-9]{1,12})$/i.exec(q))){key=m[2];query=m[1];}
  else return null;
  key=key.toLowerCase();
  const bang=allBangs()[key];
  if(!bang||!query.trim())return null;
  return {key,label:bang[0],query:query.trim(),url:bang[1].replace('%s',encodeURIComponent(query.trim()))};
}

function safeUrl(s,engine='google'){
  if(typeof s!=='string'||s.length>2048)return null;
  const q=s.trim();
  if(!q)return null;
  const bang=bangFor(q);
  if(bang)return bang.url;
  if(looksLikeAddress(q)){
    try{
      // localhost senza protocollo è quasi sempre un dev server locale: usa http.
      const prefix=/^localhost/i.test(q)?'http://':'https://';
      const url=new URL(/^https?:\/\//i.test(q)?q:prefix+q);
      if(['https:','http:'].includes(url.protocol))return url.href;
    }catch{}
  }
  return searchUrl(q,engine);
}

/**
 * true se il testo è un indirizzo (http(s), localhost o dominio), false se è una frase.
 * @param {string} s
 */
function looksLikeAddress(s){
  const q=typeof s==='string'?s.trim():'';
  return /^https?:\/\//i.test(q)||/^localhost(?::\d+)?(?:\/.*)?$/i.test(q)||
    /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#].*)?$/i.test(q);
}

/** true solo per indirizzi http/https: blocca file:, javascript:, app: ecc. */
function isWebUrl(raw){try{return ['https:','http:'].includes(new URL(raw).protocol);}catch{return false;}}
/** Beta 0.20: indirizzo che una scheda può tenere (web oppure pagina del visualizzatore di file). */
function isTabUrl(raw){
  if(isWebUrl(raw))return true;
  // Beta 0.26: pagine delle estensioni (opzioni, pagine proprie): chrome-extension://<id>/...
  if(/^chrome-extension:\/\/[a-p]{32}\//.test(String(raw||'')))return true;
  try{const u=new URL(raw);return u.protocol==='varco-view:'&&u.host==='app'&&u.pathname==='/viewer.html'&&!!u.searchParams.get('p');}catch{return false;}
}

/**
 * Decide come aprire una richiesta window.open / target=_blank.
 *
 * - 'window': popup vero (window.open con dimensioni). Serve ai login
 *   "Accedi con Bungie/Google", che comunicano con la pagina tramite window.opener.
 *   about:blank è ammesso perché molti login aprono un popup vuoto e poi lo indirizzano.
 * - 'tab': link normale con target=_blank o Ctrl+clic: diventa una scheda.
 * - 'deny': tutto ciò che non è web.
 *
 * @param {string} url
 * @param {string} disposition - Valore fornito da Electron (new-window, foreground-tab, ...).
 */
function popupAction(url,disposition){
  if(disposition==='new-window'&&(isWebUrl(url)||url==='about:blank'))return 'window';
  return isWebUrl(url)?'tab':'deny';
}


/**
 * Rimuove "Electron/x.y" e il nome dell'app dallo user agent.
 * Alcuni siti (es. login Google) rifiutano i browser che si dichiarano Electron.
 * @param {string} ua - User agent originale della sessione.
 * @param {string} appName - Nome del pacchetto, presente nello user agent di Electron.
 */
function cleanUserAgent(ua,appName=''){
  let result=String(ua).replace(/\sElectron\/\S+/g,'');
  if(appName){
    const escaped=appName.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    result=result.replace(new RegExp('\\s'+escaped+'\\/\\S+','g'),'');
  }
  return result.replace(/\s{2,}/g,' ').trim();
}

/**
 * Login Google (Beta 0.35). Fino alla 0.34 sulle pagine di accesso VARCO si presentava come Firefox.
 * Da fine 2026 Google rifiuta proprio le identità camuffate ("questo browser potrebbe non essere
 * sicuro"): Firefox finto o Chrome ripulito. Accetta invece l'identità originale di Electron
 * (con il nome dell'app e "Electron/…") e mostra il suo login per app integrate.
 * Le sessioni già accettate (il primo account) continuavano a funzionare; ogni sessione nuova,
 * come quella di un workspace con account separati, veniva bloccata.
 * Misure: https://github.com/stablyai/orca/issues/11518 (camuffata 12/12 rifiutata, originale 0/12),
 * confermate su VARCO con un profilo nuovo. Regola non documentata da Google: può cambiare ancora.
 */
const GOOGLE_LOGIN_HOSTS=['accounts.google.com','accounts.youtube.com']; // accounts.youtube.com: riquadro CheckConnection del login
/** Indirizzi su cui le intestazioni tornano quelle originali (webRequest). */
const GOOGLE_LOGIN_URLS=GOOGLE_LOGIN_HOSTS.map(h=>`https://${h}/*`);
const isGoogleLogin=url=>{try{return GOOGLE_LOGIN_HOSTS.includes(new URL(url).hostname);}catch{return false;}};
/**
 * YouTube (Beta 0.46.4). A chi si presenta come Chrome, YouTube chiede la prova di essere un Chrome vero
 * (verifica BotGuard dello streaming SABR): il motore di Electron non la supera, lo streaming passa allo stato
 * «verifica obbligatoria» e dopo ~45 secondi il video si ferma con «Si è verificato un problema».
 * Con l'identità di Electron ("… Chrome/142 Electron/39 …", senza il nome dell'app) YouTube non la chiede.
 * Misure su questo PC (14/12/2026), stessa app e stesso profilo: identità Chrome 3/3 fermate a 45 s,
 * identità Electron 3/3 andate avanti; Chrome vero sullo stesso PC va. Regola non documentata: può cambiare.
 */
const YOUTUBE_SITES=['youtube.com','youtube-nocookie.com'];
const hostIn=(url,sites)=>{try{const h=new URL(url).hostname;return sites.some(s=>h===s||h.endsWith('.'+s));}catch{return false;}};
const isYouTube=url=>!isGoogleLogin(url)&&hostIn(url,YOUTUBE_SITES);
/** Richieste che hanno l'identità di YouTube: le sue pagine; video (googlevideo) e verifica (jnn-pa) solo se le chiede YouTube. */
const YOUTUBE_URLS=['*://youtube.com/*','*://*.youtube.com/*','*://youtube-nocookie.com/*','*://*.youtube-nocookie.com/*',
  '*://*.googlevideo.com/*','*://jnn-pa.googleapis.com/*'];
const youTubeRequest=(url,pageUrl)=>isYouTube(url)||(hostIn(url,['googlevideo.com','jnn-pa.googleapis.com'])&&isYouTube(pageUrl||''));
/** L'identità di Electron senza il nome dell'app (quella che YouTube lascia passare). */
function electronUserAgent(ua,appName=''){
  let result=String(ua);
  if(appName){const escaped=appName.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');result=result.replace(new RegExp('\\s'+escaped+'\\/\\S+','g'),'');}
  return result.replace(/\s{2,}/g,' ').trim();
}
/** Identità da usare per una pagina: originale di Electron sul login Google, Electron senza nome dell'app su YouTube, altrimenti quella normale (ripulita). */
const userAgentFor=(url,normal,original,youtube)=>isGoogleLogin(url)&&original?original:isYouTube(url)&&youtube?youtube:normal;
/** Intestazioni del login Google: User-Agent originale; le Sec-CH-UA di Chromium restano, coerenti con esso. */
function loginHeaders(headers,original){
  const result={};
  for(const [name,value] of Object.entries(headers))if(name.toLowerCase()!=='user-agent')result[name]=value;
  result['User-Agent']=original;
  return result;
}

/** Sessione Chromium persistente condivisa da tutte le pagine (cookie, cache, login). */
const PARTITION='persist:local-browser';

/**
 * Beta 0.11.1: spiega un errore di caricamento con parole semplici.
 * Il risultato diventa la pagina di errore disegnata dalla cornice al posto del sito.
 * @param {number} code - Codice di rete di Chromium (es. -102).
 * @param {string} description - Nome dell'errore (es. ERR_CONNECTION_REFUSED).
 * @param {string} url - Indirizzo che non si è aperto.
 * @returns {{title:string,detail:string,url:string,code:number,description:string,local:boolean,altUrl:string|null,altLabel:string|null}}
 */
function describeLoadError(code,description,url){
  let host='',https=false;
  try{const u=new URL(url);host=u.host;https=u.protocol==='https:';}catch{}
  const local=/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
  const name=host||url;
  let title=`Non riesco ad aprire ${name}`,detail='La pagina non si è caricata.';
  if(code===-102||code===-109)detail=local?
    'Nessun programma risponde a questo indirizzo: se è un tuo progetto, il server di sviluppo è spento.':
    'Il server ha rifiutato la connessione: potrebbe essere spento o in manutenzione.';
  else if(code===-105){title=`${name} non esiste`;detail='L’indirizzo non è stato trovato: controlla che sia scritto bene, o la connessione a internet.';}
  else if(code===-106){title='Sei offline';detail='Il computer non è collegato a internet.';}
  else if(code===-7||code===-118){title=`${name} non risponde`;detail='Il server ci sta mettendo troppo a rispondere.';}
  else if(code===-100||code===-101||code===-324)detail='La connessione si è chiusa prima che arrivasse la pagina. Riprova tra poco.';
  else if(code===-21)detail='La rete è cambiata durante il caricamento. Riprova.';
  else if(code===-107)detail=local?'Il server locale non usa https: prova con http.':'La connessione sicura non è riuscita.';
  else if(code<=-200&&code>-300){title='Connessione non sicura';detail=`Il certificato di ${name} non è valido: il browser non apre la pagina per proteggerti.`;}
  // Server locale con il protocollo "sbagliato":
  // - https → http: quasi tutti i dev server usano http (l'https arriva spesso da un redirect di login);
  // - http → https: un server in https (es. Next.js --experimental-https) chiude subito le connessioni http.
  let altUrl=null,altLabel=null;
  if(local&&https){altUrl=url.replace(/^https:/i,'http:');altLabel='Prova con http://';}
  else if(local&&[-324,-100,-101].includes(code)){altUrl=url.replace(/^http:/i,'https:');altLabel='Prova con https://';
    detail='Il server ha chiuso la connessione: forse usa https. Prova con https://, oppure riprova tra poco.';}
  return {title,detail,url,code,description,local,altUrl,altLabel};
}

/**
 * Beta 0.14: barre di scorrimento minimal dentro i siti (mock-up "Scrollbar pagine").
 * Inserite come foglio di stile dell'utente: i siti che disegnano le proprie le tengono.
 * Il colore semitrasparente si legge sia su pagine scure sia chiare.
 */
const SCROLLBAR_CSS=`::-webkit-scrollbar{width:10px;height:10px;background:transparent}
::-webkit-scrollbar-thumb{background:rgba(124,112,200,.45);border-radius:8px;border:3px solid transparent;background-clip:padding-box}
::-webkit-scrollbar-thumb:hover{background:rgba(124,108,255,.85);border-width:2px}
::-webkit-scrollbar-thumb:active{background:#7c6cff;border-width:2px}
::-webkit-scrollbar-track,::-webkit-scrollbar-corner{background:transparent}`;
module.exports={BANGS,normalizeBangs,setCustomBangs,allBangs,bangFor,isTabUrl,SCROLLBAR_CSS,describeLoadError,SEARCH_ENGINES,searchUrl,PARTITION,GOOGLE_LOGIN_HOSTS,GOOGLE_LOGIN_URLS,isGoogleLogin,userAgentFor,loginHeaders,safeUrl,YOUTUBE_SITES,YOUTUBE_URLS,isYouTube,youTubeRequest,electronUserAgent,looksLikeAddress,isWebUrl,popupAction,cleanUserAgent};
