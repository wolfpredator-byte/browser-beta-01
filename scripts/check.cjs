'use strict';
/**
 * Beta 0.47.1 — controllo della sintassi di tutti i file JavaScript del programma (npm run check).
 * Fino alla 0.47.0 l'elenco era scritto a mano in package.json e ogni file nuovo andava aggiunto:
 * 27 file non venivano controllati. Ora si cercano da soli nelle cartelle del programma.
 * I test (test/*.test.cjs) li compila e li esegue node --test subito dopo.
 */
const fs=require('fs');
const path=require('path');
const {spawnSync}=require('child_process');

const root=path.join(__dirname,'..');
/** Cartelle con codice di VARCO (la radice solo al primo livello). */
const DIRS=['.','lib','setup','scripts','viewer','ui'];
/** Cartelle e file da saltare: librerie copiate, build, Android, prototipi. */
const SKIP=/(^|[\\/])(node_modules|dist|vendor|assets)([\\/]|$)/;
const EXT=/\.(c?js|mjs)$/;

function files(){
  const out=[];
  for(const dir of DIRS){
    const abs=path.join(root,dir);
    if(!fs.existsSync(abs))continue;
    for(const name of fs.readdirSync(abs)){
      const rel=path.join(dir,name);
      if(SKIP.test(rel)||!EXT.test(name))continue;
      if(fs.statSync(path.join(root,rel)).isFile())out.push(rel);
    }
  }
  return out.sort();
}

const list=files();
const bad=[];
for(const f of list){
  const r=spawnSync(process.execPath,['--check',f],{cwd:root,encoding:'utf8'});
  if(r.status!==0)bad.push({f,err:(r.stderr||'').trim().split('\n').slice(0,6).join('\n')});
}
if(bad.length){
  for(const b of bad)console.error(`✖ ${b.f}\n${b.err}\n`);
  console.error(`Sintassi: ${bad.length} file con errori su ${list.length}.`);
  process.exit(1);
}
console.log(`✔ Sintassi: ${list.length} file controllati.`);
