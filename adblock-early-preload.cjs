'use strict';
/**
 * Beta 0.46.3 — script del blocco all'avvio della pagina, prima dei suoi script.
 *
 * Le regole di uBlock per YouTube (e per altri siti) sono «scriptlet»: piccoli script che tolgono gli annunci
 * dai dati del video. Funzionano solo se partono prima degli script della pagina. Arrivando per la strada
 * normale (una richiesta asincrona al processo principale) partivano tardi: gli annunci restavano e, siccome
 * i loro controlli invece erano bloccati, YouTube fermava il video con «Si è verificato un problema».
 * Qui li chiediamo con una richiesta sincrona e li eseguiamo subito nel mondo della pagina.
 * Solo script del blocco, scelti dal processo principale per l'indirizzo di questo riquadro.
 */
const {ipcRenderer,webFrame}=require('electron');
try{
  if(/^https?:/.test(location.href)){
    const scripts=ipcRenderer.sendSync('varco-adblock:early',location.href);
    if(Array.isArray(scripts))for(const code of scripts){
      // Ogni script nel suo blocco { }: dichiarazioni uguali di script diversi non si pestano (vedi adblock-rules.cjs).
      try{webFrame.executeJavaScript('{\n'+code+'\n}');}catch{}
    }
  }
}catch{}
