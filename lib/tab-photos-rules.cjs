'use strict';

/**
 * Beta 0.48 — le foto delle schede per il command center, senza Electron (così si provano con Node).
 * Stanno solo in memoria: mai su disco, e chi chiama non passa le schede in incognito.
 */
const MAX=120; // a 640 px di larghezza sono circa 5 MB

const page=url=>String(url||'').split('#')[0];

function createAlbum(max=MAX){
  const photos=new Map(); // id della scheda → {image, url, at}
  return {
    /** Una foto per scheda; oltre il limite si perdono le più vecchie. `alive`: id delle schede ancora aperte. */
    store(id,url,image,at=Date.now(),alive=null){
      photos.delete(id);
      photos.set(id,{image,url:page(url),at});
      if(alive)for(const key of [...photos.keys()])if(!alive.has(key))photos.delete(key);
      while(photos.size>max)photos.delete(photos.keys().next().value);
    },
    /** La foto vale solo per la pagina che mostra: se la scheda è andata altrove, niente foto. */
    get(id,url){const p=photos.get(id);return p&&p.url===page(url)?p:null;},
    forget(id){photos.delete(id);},
    clear(){photos.clear();},
    get size(){return photos.size;}
  };
}

module.exports={createAlbum,MAX};
