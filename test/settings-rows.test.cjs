'use strict';
// Beta 0.49: le righe della pagina Impostazioni, lette senza disegnarle.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {settingsRows}=require('../ui/settings-rows.js');
const {CATEGORIES,search,summaries,problems,near}=require('../settings-rules.js');
const looks=require('../lib/appearance-rules.cjs');

const root=path.join(__dirname,'..');
/** Stato come lo manda il processo principale, con tutto acceso e un dato di ogni tipo. */
function state(){
  const a=looks.defaultAppearance();
  return {
    settings:{searchEngine:'google',engines:[{id:'google',label:'Google'}],commandCenter:{webSuggestions:true},
      launcher:{enabled:true,hotkey:'Control+Alt+Space',registered:true,hotkeys:[{value:'Control+Alt+Space',label:'Ctrl + Alt + Spazio'}],profiles:[{exe:'destiny2.exe',app:'Destiny 2',count:6}]},
      tour:{hints:true,tour:{idx:2,finished:false},setup:{idx:0}},companionDefault:{side:'left',size:50,displayId:7},displays:[{id:7,label:'Schermo 2'}],
      runInBackground:true,openAtLogin:false,gameWatcher:true,sleepAfterMinutes:30,tabAnimations:true,autoPip:true,autoArchive:{enabled:true,days:7},autoGroupTabs:false,
      toasts:{},toastLabels:{download:'Download',sito:'Siti'},sitesWithPermissions:1,sitePermissions:{'https://discord.com':{microphone:'allow',camera:'deny'}},appLinks:{'https://store.steampowered.com':['steam']},jarvis:{enabled:true,readPages:true},historyCount:12,errors:0,
      versions:{app:'0.49.0',electron:'45',chrome:'156'},dataFolder:'C:\\dati',
      adblock:{enabled:true,state:'ready',autoUpdate:true,updatedAt:1,nextCheck:2,prevDate:1,canRollback:true,lastCheck:{ok:true},lists:[{id:'ads',label:'Pubblicità',desc:'EasyList',on:true,rules:1000}],
        exceptions:[{site:'twitch.tv',mode:'compat',untilText:'sempre'}],quiet:['poste.it'],exceptionCount:1}},
    appearanceSettings:{...a,themes:Object.entries(looks.THEMES).map(([id,t])=>({id,...t,thumb:'',logo:''})),presets:[{name:'Notte'}],maxPresets:30,workspace:'Personale',workspacePreset:'',workspaceWallpaper:'x.jpg',
      fonts:[{id:'segoe',label:'Segoe UI'}],gradients:[{id:'aurora',label:'Aurora',css:''}],hideable:looks.HIDEABLE,homeCards:looks.HOME_CARDS,limits:looks.LIMITS,densities:looks.DENSITIES,wallpaperName:''},
    appearance:{motion:'auto'},homeMotion:{},siteStyleHosts:['reddit.com'],bangSettings:{builtIn:[{key:'yt',label:'YouTube'}],custom:[{key:'lg',label:'light.gg'}]},
    frame:{preset:'colonna',config:{tabs:'left',sidebar:'left',merge:true,compact:false,compactEdge:'medio'},compactEdges:{medio:'Media'}},
    passwords:{available:true,enabled:true,mode:'bitwarden',exportedAt:1,entries:[{id:'p',host:'a.it',username:'io'}],never:[],bitwarden:{installed:false,version:'',hint:true,workspaces:[]}},
    link:{enabled:true,listening:true,port:47800,error:'',hosts:['192.168.1.2'],relay:true,relayOk:true,relayServer:'ntfy.sh',devices:[{id:'d',name:'Pixel 8',lastSeen:1,waiting:0}],pairing:null},
    extensions:{list:[{id:'e',name:'SteamDB',version:'1',description:'',options:'',siteAccess:'all'}]},
    update:{state:'ready',supported:true,auto:true,current:'0.49.0',version:'0.50.0',notes:'novità',page:'https://example.com',checkedAt:1},
  };
}
const build=(st,x={})=>settingsRows({st:()=>st,run:()=>{},act:()=>{},refresh:()=>{},ago:()=>'poco fa',h:()=>{throw new Error('una riga disegna prima del tempo');},tour:()=>null,steps:{tour:8,setup:7},
  ui:{pw:{},log:{items:null,filter:'all'},imp:{browsers:null}},editHome:()=>{},...x});
const rowsOf=cats=>cats.flatMap(c=>c.groups.flatMap(g=>g.rows.filter(Boolean)));

test('ogni categoria ha righe con un nome e chiavi uniche', ()=>{
  const cats=build(state()),rows=rowsOf(cats);
  assert.deepEqual(cats.map(c=>c.id),CATEGORIES.map(c=>c.id));
  for(const c of cats)assert.ok(c.groups.some(g=>g.rows.some(Boolean)),c.id);
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  for(const c of cats)for(const g of c.groups)for(const r of g.rows.filter(Boolean)){
    assert.ok(r.label||g.title,`${c.id}/${r.id} senza nome`);
    assert.ok(r.make||['switch','select','seg','range','color','act'].includes(r.kind),r.id);
    if(r.kind==='select'||r.kind==='seg')assert.ok(r.options.some(([v])=>String(v)===String(r.value)),`${r.id}: ${r.value} non è tra le scelte`);
  }
});

test('i comandi usati esistono, e quelli della pagina di prima ci sono ancora', ()=>{
  const bus=fs.readdirSync(path.join(root,'lib')).map(f=>fs.readFileSync(path.join(root,'lib',f),'utf8')).join('\n');
  const known=name=>new RegExp(`(register|add|reg)\\('${name}'`).test(bus)||new RegExp(`\\['${name}',`).test(bus);
  const used=new Set([...fs.readFileSync(path.join(root,'ui/settings-rows.js'),'utf8').matchAll(/\b(?:run|act)\((?:on\?)?'(\w+)'(?::'(\w+)')?/g)].flatMap(m=>[m[1],m[2]].filter(Boolean)));
  for(const name of used)assert.ok(known(name),`il comando ${name} non esiste`);
  const before='accentFromWallpaper addBang adblockClearLog adblockKeepFilters adblockLog adblockRollback adblockSetAutoUpdate adblockSetList adblockSiteMode adblockUpdateNow applyLayoutPreset applyPreset '+
    'bitwardenApp bitwardenHintOff bitwardenHintOn bitwardenInstall bitwardenOpen bitwardenWebVault ccSetWebSuggestions checkUpdates chooseWallpaper clearHistory clearSiteData clearWorkspaceWallpaper copyDiagnostics '+
    'deletePreset exportData exportPresets extensionInstallFile extensionOptions extensionRemove extensionSetAccess importData importPresets importRun importScan installUpdate launcherDeleteProfile launcherSettings '+
    'linkCopyCode linkRemoveDevice linkSetEnabled linkSetRelay linkStartPairing linkStopPairing navigate openDefaultApps openSidePanel openWebStore passwordCopy passwordDelete passwordDeleteAll passwordExportBitwarden '+
    'passwordImport passwordNeverRemove passwordReveal removeBang removeSiteStyle resetAppearance savePreset setAccent setAccent2 setAdblockEnabled setAppearanceValue setAutoArchive setAutoPip setAutoUpdate setButtonHidden '+
    'setCompactEdge setCompanionDefault setDensity setFont setGameWatcher setGradientWallpaper setHomeCard setHomeMotion setLayout setMode setMotion setOpenAtLogin setPasswordSaving setRunInBackground setSearchEngine '+
    'setSleepMinutes setTabAnimations setTheme setToastCategory setWallpaperKind setWorkspacePreset showDataFolder toggleCompact tourEvent';
  for(const name of before.split(' '))assert.ok(used.has(name),`manca ${name}`);
});

test('la ricerca trova con parole comuni, sinonimi, senza accenti e con un errore', ()=>{
  const cats=build(state()),first=q=>search(cats,q).hits[0]?.r.id,ids=q=>search(cats,q).hits.map(x=>x.r.id);
  assert.equal(first('cache'),'cookies');
  assert.equal(first('zoom'),'scale');
  assert.equal(first('dark'),'mode');
  assert.equal(first('pubblicita'),'adon');
  assert.equal(first('dimensione testo'),'scale');
  assert.equal(first('bitwarden'),'bw');
  assert.ok(ids('microfono').includes('perms'));
  assert.ok(ids('discord').includes('perms')&&ids('steampowered').includes('apps')); // Beta 0.49.1
  assert.ok(ids('steamdb').includes('exts'));
  assert.ok(ids('ember').includes('theme'));
  for(const typo of ['cronologai','chronologia'])assert.equal(first(typo),'history');
  assert.equal(search(cats,'cronologai').fuzzy,true);
  assert.deepEqual(search(cats,'qwertyuiop').hits,[]);
  assert.deepEqual(search(cats,'  ').hits,[]);
  assert.ok(near('tema','tmea')&&near('tema','teema')&&!near('tema','temone'));
});

test('cambiare una scelta del companion tiene le altre due di adesso', ()=>{
  const st=state(),calls=[],rows=rowsOf(build(st,{run:(name,args)=>calls.push([name,args])})),row=id=>rows.find(r=>r.id===id);
  st.settings={...st.settings,companionDefault:{side:'right',size:33,displayId:7}}; // cambiato dopo il disegno
  row('csize').set('50');row('cmon').set('');
  assert.deepEqual(calls,[['setCompanionDefault',{display:7,side:'right',size:50}],['setCompanionDefault',{side:'right',size:33}]]);
});

test('righe che compaiono solo quando servono', ()=>{
  const ids=st=>rowsOf(build(st)).map(r=>r.id),st=state();
  assert.ok(ids(st).includes('merge')&&ids(st).includes('pwlist')&&ids(st).includes('bwhint')&&!ids(st).includes('linkstate'));
  st.frame.config.sidebar='bottom';st.passwords.entries=[];st.passwords.bitwarden.installed=true;st.link.error='EADDRINUSE';st.settings.autoArchive.enabled=false;st.settings.adblock.enabled=false;
  const after=ids(st);
  for(const id of ['merge','pwlist','pwout','bwhint','archivedays','adupd','adlog','ls-ads'])assert.ok(!after.includes(id),id);
  assert.ok(after.includes('linkstate')&&after.includes('adon'));
  for(const p of problems(st))assert.ok(after.includes(p.row),`«${p.text}» porta a una riga che non c’è`);
  assert.deepEqual(build({}),[]);
  assert.equal(summaries(st).blocco,'Spento');
});
