'use strict';

/**
 * Beta 0.48 — l'ultima foto di ogni scheda, per l'anteprima del command center.
 * Una pagina nascosta spesso non si lascia fotografare: la foto si fa quando la lasci (windows.attach)
 * e quando apri il command center (palette.backdrop). Solo in memoria, mai per l'incognito.
 */
const {state}=require('./state.cjs');
const album=require('./tab-photos-rules.cjs').createAlbum();

const WIDTH=640;
const tabOf=view=>state.tabs.find(t=>t.view===view);
const allowed=t=>!!t&&!t.isHome&&!require('./incognito.cjs').is(t.workspace);
const jpeg=image=>'data:image/jpeg;base64,'+image.resize({width:WIDTH}).toJPEG(70).toString('base64');

/** La pagina com'è ora, o null: una pagina nascosta può non rispondere mai, dopo mezzo secondo si va avanti. */
async function shoot(view){
  try{
    if(!view||view.webContents.isDestroyed())return null;
    let timer;const late=new Promise(r=>{timer=setTimeout(r,500,null);});
    const image=await Promise.race([view.webContents.capturePage(),late]).finally(()=>clearTimeout(timer));
    return image&&!image.isEmpty()?image:null;
  }catch{return null;}
}
function store(t,url,image){album.store(t.id,url,jpeg(image),Date.now(),new Set(state.tabs.map(x=>x.id)));}

/** Una foto già scattata da altri (lo sfondo del command center). */
function keep(view,image){const t=tabOf(view);if(allowed(t))store(t,t.url,image);}
/** Stai lasciando questa pagina: foto, se è visibile e non ne abbiamo una appena fatta. */
async function leaving(view){
  const t=tabOf(view);
  if(!allowed(t)||!view.getVisible())return;
  const url=t.url,last=album.get(t.id,url);
  if(last&&Date.now()-last.at<2000)return;
  const image=await shoot(view);
  if(image&&t.url===url&&state.tabs.includes(t))store(t,url,image);
}
const isOnScreen=view=>!!view&&view.getVisible()&&state.windows.some(w=>w.attached===view||w.splitViews.includes(view));
/** {image, at} della scheda: com'è ora se è sullo schermo, altrimenti l'ultima foto; null se non c'è. */
async function of(t){
  if(!allowed(t))return null;
  if(isOnScreen(t.view)){const image=await shoot(t.view);if(image)store(t,t.url,image);}
  return album.get(t.id,t.url);
}
const has=t=>allowed(t)&&(!!album.get(t.id,t.url)||isOnScreen(t.view));

module.exports={shoot,keep,leaving,of,has,forget:id=>album.forget(id),clear:()=>album.clear(),count:()=>album.size};
