// Visore dei modelli 3D di VARCO (Beta 0.56). Prima si poteva solo ruotare: adesso c'è un pannello «Strumenti»
// con viste pronte, aspetto (materiali, argilla, fil di ferro, raggi X), luce e sfondo, misure (ingombro e fra due
// punti), sezione, esploso, elenco delle parti, animazioni e foto. Non modifica il file: solo guardare meglio.
// Lo usa anche VARCO per Android, con il dito al posto del mouse.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const ACCENT=0x7c6cff;
const num=(v,d=2)=>v.toLocaleString('it-IT',{maximumFractionDigits:d,minimumFractionDigits:0});

/** Unità del file: quanti metri vale un'unità. I glTF sono in metri, STL e 3MF di solito in millimetri. */
const UNITS={u:['Unità del file',null],m:['Metri',1],cm:['Centimetri',.01],mm:['Millimetri',.001],in:['Pollici',.0254]};
const DEFAULT_UNIT={glb:'m',gltf:'m',dae:'m',stl:'mm','3mf':'mm'};

/** Lunghezza leggibile: in metri, centimetri o millimetri a seconda della grandezza; senza unità se non la sappiamo. */
export function length(value,unit){
  const k=UNITS[unit]?.[1];
  if(!k)return num(value,value<10?3:1);
  const m=value*k;
  if(unit==='in')return num(value,2)+' in';
  if(m>=1)return num(m,2)+' m';
  if(m>=.01)return num(m*100,1)+' cm';
  return num(m*1000,m*1000<10?2:1)+' mm';
}

async function load(info){
  const ext=info.ext;
  if(ext==='glb'||ext==='gltf'){
    const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
    const g=await new GLTFLoader().loadAsync(info.url);return {model:g.scene,clips:g.animations||[]};
  }
  if(ext==='obj'){
    const {OBJLoader}=await import('three/addons/loaders/OBJLoader.js');
    const loader=new OBJLoader();
    // I colori stanno in un .mtl accanto, con lo stesso nome: se c'è, lo usiamo.
    try{
      const mtlUrl=info.url.replace(/\.obj$/i,'.mtl');
      if(info.siblings!==false&&(await fetch(mtlUrl,{method:'HEAD'})).ok){
        const {MTLLoader}=await import('three/addons/loaders/MTLLoader.js');
        const m=await new MTLLoader().loadAsync(mtlUrl);m.preload();loader.setMaterials(m);
      }
    }catch{}
    return {model:await loader.loadAsync(info.url),clips:[]};
  }
  if(ext==='fbx'){
    const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
    const m=await new FBXLoader().loadAsync(info.url);return {model:m,clips:m.animations||[]};
  }
  if(ext==='stl'||ext==='ply'){
    const {STLLoader}=ext==='stl'?await import('three/addons/loaders/STLLoader.js'):{};
    const {PLYLoader}=ext==='ply'?await import('three/addons/loaders/PLYLoader.js'):{};
    const geo=await new (ext==='stl'?STLLoader:PLYLoader)().loadAsync(info.url);
    // Molti STL hanno le normali a zero: le ricalcoliamo, se no il modello esce nero.
    const n=geo.attributes.normal;
    if(!n||!n.array.some(x=>x!==0))geo.computeVertexNormals();
    const colors=!!geo.attributes.color;
    const mat=new THREE.MeshStandardMaterial({color:colors?0xffffff:0xc9c7d6,vertexColors:colors,roughness:.7,metalness:.05});
    const mesh=new THREE.Mesh(geo,mat);
    mesh.name=info.name.replace(/\.[^.]+$/,'');
    const group=new THREE.Group();group.add(mesh);return {model:group,clips:[]};
  }
  if(ext==='3mf'){
    const {ThreeMFLoader}=await import('three/addons/loaders/3MFLoader.js');
    return {model:await new ThreeMFLoader().loadAsync(info.url),clips:[]};
  }
  if(ext==='dae'){
    const {ColladaLoader}=await import('three/addons/loaders/ColladaLoader.js');
    const c=await new ColladaLoader().loadAsync(info.url);return {model:c.scene,clips:c.scene.animations||c.animations||[]};
  }
  throw new Error('Formato 3D non riconosciuto');
}

/**
 * Mostra il modello in main; tools è la riga dell'intestazione per i comandi rapidi.
 * host: 'desktop' o 'android' (sul telefono il pannello parte chiuso e la foto passa da VARCO).
 */
export async function showModel(info,{main,tools,fail,host='desktop',saveImage}){
  const wrap=el('div','model-wrap'),stage=el('div','model'),overlay=el('div','model-overlay'),panel=el('aside','model-panel');
  stage.append(overlay);wrap.append(stage,panel);main.replaceChildren(wrap);main.classList.add('fill');
  stage.append(el('div','model-loading','Carico il modello…'));
  let loaded;
  try{loaded=await load(info);}
  catch(e){return fail('Modello non leggibile: '+(e.message||e)+(String(e).includes('DRACO')?' (compressione Draco non supportata)':''));}
  stage.querySelector('.model-loading')?.remove();
  const {model,clips}=loaded;

  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.localClippingEnabled=true;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1;
  stage.prepend(renderer.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(45,1,0.01,10000);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.autoRotateSpeed=1.6;
  scene.add(model);

  // ── Centro, ingombro e camera ──
  model.updateMatrixWorld(true);
  const box0=new THREE.Box3().setFromObject(model),center=box0.getCenter(new THREE.Vector3());
  model.position.sub(center);model.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(model),dims=box.getSize(new THREE.Vector3());
  const radius=Math.max(dims.x,dims.y,dims.z)||1;
  camera.near=radius/1000;camera.far=radius*200;camera.updateProjectionMatrix();

  // ── Parti (mesh), con i loro materiali originali ──
  const parts=[];
  let triangles=0,vertices=0;const materials=new Set(),textures=new Set();let bones=0;
  model.traverse(o=>{
    if(o.isBone)bones++;
    if(!(o.isMesh||o.isPoints))return;
    const g=o.geometry;const tri=g.index?g.index.count/3:(g.attributes.position?.count||0)/3;
    triangles+=tri;vertices+=g.attributes.position?.count||0;
    for(const m of [].concat(o.material)){if(!m)continue;materials.add(m);for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap'])if(m[k])textures.add(m[k]);}
    const c=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    parts.push({mesh:o,name:o.name||o.parent?.name||'',tri:Math.round(tri),original:o.material,base:o.getWorldPosition(new THREE.Vector3()),dir:c.clone(),visible:true});
  });
  parts.forEach((p,i)=>{if(!p.name)p.name='Parte '+(i+1);});

  // ── Luce e ambiente ──
  const pmrem=new THREE.PMREMGenerator(renderer);
  let room=null;
  const lights=new THREE.Group();scene.add(lights);
  async function setLight(kind){
    lights.clear();scene.environment=null;
    if(kind==='studio'){
      if(!room){const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js');room=pmrem.fromScene(new RoomEnvironment(),.04).texture;}
      scene.environment=room;scene.environmentIntensity=.7;
      const key=new THREE.DirectionalLight(0xffffff,1.1);key.position.set(3,5,4).multiplyScalar(radius);lights.add(key);
      lights.add(new THREE.HemisphereLight(0xffffff,0x40405a,.6));
    }else if(kind==='sole'){
      const sun=new THREE.DirectionalLight(0xfff2dd,3.2);sun.position.set(-4,7,3).multiplyScalar(radius);lights.add(sun);
      lights.add(new THREE.HemisphereLight(0xbcd4ff,0x3a3428,.7));
    }else{
      lights.add(new THREE.HemisphereLight(0xffffff,0x9090a8,2.4));
      const fill=new THREE.DirectionalLight(0xffffff,.5);fill.position.set(0,4,6).multiplyScalar(radius);lights.add(fill);
    }
  }

  // ── Griglia, assi, riquadro dell'ingombro ──
  const grid=new THREE.GridHelper(radius*2.4,24,ACCENT,0x2a2850);grid.position.y=box.min.y;scene.add(grid);
  const axes=new THREE.AxesHelper(radius*.7);axes.visible=false;scene.add(axes);
  const boxHelper=new THREE.Box3Helper(box,new THREE.Color(ACCENT));boxHelper.visible=false;scene.add(boxHelper);

  // ── Aspetto ──
  const clay=new THREE.MeshStandardMaterial({color:0x9c9aac,roughness:.8,metalness:0});
  const wire=new THREE.MeshBasicMaterial({color:0xa99bff,wireframe:true});
  const xray=new THREE.MeshStandardMaterial({color:0x9fd0ff,transparent:true,opacity:.22,depthWrite:false,roughness:.4});
  let look='materiali';
  const allMaterials=()=>[...materials,clay,wire,xray];
  function setLook(kind){
    look=kind;
    for(const p of parts){
      if(kind==='materiali')p.mesh.material=p.original;
      else{const m={argilla:clay,fil:wire,raggi:xray}[kind];p.mesh.material=Array.isArray(p.original)?p.original.map(()=>m):m;}
    }
  }

  // ── Sezione ──
  const plane=new THREE.Plane(new THREE.Vector3(-1,0,0),0);
  const section={on:false,axis:'x',at:.5,flip:false};
  const sides=new Map();
  function applySection(){
    const {on,axis,at,flip}=section;
    const n=new THREE.Vector3(axis==='x'?1:0,axis==='y'?1:0,axis==='z'?1:0);
    const pos=box.min[axis]+(box.max[axis]-box.min[axis])*at;
    if(flip){plane.normal.copy(n);plane.constant=-pos;}else{plane.normal.copy(n).negate();plane.constant=pos;}
    for(const m of allMaterials()){
      m.clippingPlanes=on?[plane]:null;
      if(on){if(!sides.has(m))sides.set(m,m.side);m.side=THREE.DoubleSide;}else if(sides.has(m)){m.side=sides.get(m);}
      m.needsUpdate=true;
    }
  }

  // ── Esploso: ogni parte si allontana dal centro lungo la sua direzione ──
  let explode=0;
  function applyExplode(){
    for(const p of parts){
      const target=p.base.clone().addScaledVector(p.dir,explode*1.2);
      const parent=p.mesh.parent;if(!parent)continue;
      parent.updateMatrixWorld(true);
      p.mesh.position.copy(parent.worldToLocal(target));
    }
  }

  // ── Viste ──
  let animTo=null;
  // Distanza che inquadra tutto il modello anche su uno schermo stretto (il telefono in verticale).
  const fitDistance=()=>{
    const v=camera.fov*Math.PI/180,h=2*Math.atan(Math.tan(v/2)*camera.aspect);
    return (dims.length()/2||1)/Math.sin(Math.min(v,h)/2)*1.08;
  };
  function view(kind,instant){
    const d=fitDistance();
    const to={tre:new THREE.Vector3(.62,.45,.8).normalize().multiplyScalar(d),fronte:new THREE.Vector3(0,0,d),lato:new THREE.Vector3(d,0,0),sopra:new THREE.Vector3(0,d,d*.0001)}[kind];
    if(instant){camera.position.copy(to);controls.target.set(0,0,0);controls.update();return;}
    animTo={from:camera.position.clone(),to,target:controls.target.clone(),t:0};
  }
  // ── Selezione e misure con un clic (o un tocco) senza trascinare ──
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  let down=null,measuring=false,points=[],selected=null;
  const measures=new THREE.Group();scene.add(measures);
  const labels=[];
  const selBox=new THREE.BoxHelper(undefined,ACCENT);selBox.visible=false;scene.add(selBox);
  function hit(e){
    const r=renderer.domElement.getBoundingClientRect();
    pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
    ray.setFromCamera(pointer,camera);
    const visible=parts.filter(p=>p.mesh.visible).map(p=>p.mesh);
    return ray.intersectObjects(visible,false).find(h=>!section.on||plane.distanceToPoint(h.point)>=0);
  }
  renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});
  renderer.domElement.addEventListener('pointerup',e=>{
    if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)return;down=null;
    const h=hit(e);
    if(measuring){if(h)addPoint(h.point);return;}
    select(h?parts.find(p=>p.mesh===h.object):null);
  });
  const dot=()=>new THREE.Mesh(new THREE.SphereGeometry(radius*.008,16,12),new THREE.MeshBasicMaterial({color:ACCENT,depthTest:false}));
  let unit=DEFAULT_UNIT[info.ext]||'u';
  function addPoint(p){
    const m=dot();m.position.copy(p);m.renderOrder=10;measures.add(m);points.push(p.clone());
    if(points.length===2){
      const [a,b]=points;
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),new THREE.LineBasicMaterial({color:ACCENT,depthTest:false}));
      line.renderOrder=10;measures.add(line);
      const label=el('div','model-label');overlay.append(label);
      labels.push({el:label,at:a.clone().lerp(b,.5),d:a.distanceTo(b)});
      points=[];writeLabels();ui.measureNote.textContent=labels.length===1?'Una misura. Clicca altri due punti per un’altra.':labels.length+' misure.';
      ui.clearMeasures.hidden=false;
    }else ui.measureNote.textContent='Ora il secondo punto.';
  }
  function writeLabels(){for(const l of labels)l.el.textContent=length(l.d,unit);}
  function clearMeasures(){measures.clear();for(const l of labels)l.el.remove();labels.length=0;points=[];ui.clearMeasures.hidden=true;ui.measureNote.textContent=measuring?'Clicca il primo punto sul modello.':'';}
  function select(p){
    selected=p;
    if(p){selBox.setFromObject(p.mesh);selBox.visible=true;}else selBox.visible=false;
    for(const row of ui.partList.children)row.classList.toggle('on',row.part===p);
    ui.partInfo.textContent=p?`${p.name} · ${p.tri.toLocaleString('it-IT')} triangoli`:'';
    ui.isolate.hidden=!p;
    if(p)[...ui.partList.children].find(r=>r.part===p)?.scrollIntoView({block:'nearest'});
  }

  // ── Animazioni ──
  let mixer=null,action=null,playing=false,speed=1;
  if(clips.length){mixer=new THREE.AnimationMixer(model);}
  function playClip(i){
    if(!mixer)return;
    mixer.stopAllAction();action=mixer.clipAction(clips[i]);action.play();playing=true;action.paused=false;
    ui.timeline.max=String(clips[i].duration||1);ui.play.textContent='Pausa';
  }

  // ── Pannello ──
  const ui={};
  const section_=(title)=>{const s=el('section','mp-section');s.append(el('h3','',title));panel.append(s);return s;};
  const seg=(options,current,on)=>{
    const row=el('div','mp-seg');
    for(const [value,label] of options){
      const b=el('button','',label);b.type='button';b.classList.toggle('on',value===current);
      b.onclick=()=>{for(const x of row.children)x.classList.remove('on');b.classList.add('on');on(value);};
      row.append(b);
    }
    return row;
  };
  const toggle=(label,value,on)=>{
    const l=el('label','mp-toggle');const c=el('input');c.type='checkbox';c.checked=value;c.onchange=()=>on(c.checked);
    l.append(c,el('span','',label));return l;
  };
  const slider=(min,max,step,value,on)=>{const r=el('input','mp-range');r.type='range';r.min=min;r.max=max;r.step=step;r.value=value;r.oninput=()=>on(Number(r.value));return r;};

  {const s=section_('Vista');
    s.append(seg([['tre','3D'],['fronte','Fronte'],['lato','Lato'],['sopra','Sopra']],'tre',v=>view(v)));
    s.append(toggle('Gira da solo',false,v=>{controls.autoRotate=v;}));}
  {const s=section_('Aspetto');
    s.append(seg([['materiali','Materiali'],['argilla','Argilla'],['fil','Fil di ferro'],['raggi','Raggi X']],look,v=>setLook(v)));
    const r=el('div','mp-row');r.append(el('span','mp-label','Luce'),seg([['studio','Studio'],['sole','Sole'],['morbida','Morbida']],'studio',v=>setLight(v)));s.append(r);
    const b=el('div','mp-row');b.append(el('span','mp-label','Sfondo'),seg([['scuro','Scuro'],['chiaro','Chiaro']],'scuro',v=>{stage.classList.toggle('light',v==='chiaro');grid.material.transparent=true;grid.material.opacity=v==='chiaro'?.35:1;}));s.append(b);
    s.append(toggle('Griglia',true,v=>{grid.visible=v;}),toggle('Assi X Y Z',false,v=>{axes.visible=v;}));}
  {const s=section_('Misure');
    const sel=el('select','mp-select');
    for(const [k,[label]] of Object.entries(UNITS)){const o=el('option','',label);o.value=k;o.selected=k===unit;sel.append(o);}
    const size=el('div','mp-big');
    const writeSize=()=>{size.textContent=`${length(dims.x,unit)} × ${length(dims.y,unit)} × ${length(dims.z,unit)}`;};
    sel.onchange=()=>{unit=sel.value;writeSize();writeLabels();};writeSize();
    s.append(el('div','mp-note','Larghezza × altezza × profondità'),size);
    const u=el('div','mp-row');u.append(el('span','mp-label','Il file è in'),sel);s.append(u);
    s.append(toggle('Riquadro dell’ingombro',false,v=>{boxHelper.visible=v;}));
    const m=el('button','mp-button','Misura fra due punti');m.type='button';
    m.onclick=()=>{measuring=!measuring;m.classList.toggle('on',measuring);stage.classList.toggle('measuring',measuring);ui.measureNote.textContent=measuring?'Clicca il primo punto sul modello.':'';points=[];};
    ui.measureNote=el('div','mp-note','');
    ui.clearMeasures=el('button','mp-link','Cancella le misure');ui.clearMeasures.type='button';ui.clearMeasures.hidden=true;ui.clearMeasures.onclick=clearMeasures;
    s.append(m,ui.measureNote,ui.clearMeasures);}
  {const s=section_('Sezione');
    const opts=el('div','mp-sub');opts.hidden=true;
    s.append(toggle('Taglia il modello',false,v=>{section.on=v;opts.hidden=!v;applySection();}));
    opts.append(seg([['x','X'],['y','Y'],['z','Z']],'x',v=>{section.axis=v;applySection();}),
      slider(0,1,.001,.5,v=>{section.at=v;applySection();}),toggle('Dall’altra parte',false,v=>{section.flip=v;applySection();}));
    s.append(opts);}
  if(parts.length>1){const s=section_('Esploso');
    s.append(slider(0,1,.01,0,v=>{explode=v;applyExplode();selected&&selBox.setFromObject(selected.mesh);}),el('div','mp-note','Allontana le parti dal centro per vedere come è fatto.'));}
  if(clips.length){const s=section_(clips.length===1?'Animazione':'Animazioni');
    if(clips.length>1){const sel=el('select','mp-select');clips.forEach((c,i)=>{const o=el('option','',c.name||('Animazione '+(i+1)));o.value=String(i);sel.append(o);});sel.onchange=()=>playClip(Number(sel.value));s.append(sel);}
    ui.play=el('button','mp-button','Riproduci');ui.play.type='button';
    ui.play.onclick=()=>{if(!action)return playClip(0);playing=!playing;action.paused=!playing;ui.play.textContent=playing?'Pausa':'Riproduci';};
    ui.timeline=slider(0,clips[0].duration||1,.01,0,v=>{if(!action)playClip(0);action.time=v;playing=false;action.paused=true;ui.play.textContent='Riproduci';mixer.update(0);});
    const r=el('div','mp-row');r.append(el('span','mp-label','Velocità'),seg([[.5,'0,5×'],[1,'1×'],[2,'2×']],1,v=>{speed=v;}));
    s.append(ui.play,ui.timeline,r);}
  {const s=section_(`Parti (${parts.length})`);
    ui.partList=el('div','mp-parts');
    for(const p of parts.slice(0,800)){
      const row=el('div','mp-part');row.part=p;
      const c=el('input');c.type='checkbox';c.checked=true;c.title='Mostra o nascondi';
      c.onchange=()=>{p.visible=c.checked;p.mesh.visible=c.checked;if(!c.checked&&selected===p)select(null);};
      c.onclick=e=>e.stopPropagation();
      row.append(c,el('span','mp-part-name',p.name),el('span','mp-part-n',p.tri.toLocaleString('it-IT')));
      row.onclick=()=>select(selected===p?null:p);
      ui.partList.append(row);
    }
    ui.partInfo=el('div','mp-note','');
    ui.isolate=el('div','mp-row');ui.isolate.hidden=true;
    const only=el('button','mp-link','Mostra solo questa');only.type='button';
    only.onclick=()=>{for(const row of ui.partList.children){const show=row.part===selected;row.part.mesh.visible=show;row.querySelector('input').checked=show;}};
    const all=el('button','mp-link','Mostra tutte');all.type='button';
    all.onclick=()=>{for(const row of ui.partList.children){row.part.mesh.visible=true;row.querySelector('input').checked=true;}};
    ui.isolate.append(only,all);
    if(parts.length>800)s.append(el('div','mp-note',`Le prime 800 di ${parts.length}.`));
    s.append(ui.partList,ui.partInfo,ui.isolate);}
  {const s=section_('Informazioni');
    const rows=[['Triangoli',Math.round(triangles).toLocaleString('it-IT')],['Vertici',vertices.toLocaleString('it-IT')],['Parti',String(parts.length)],
      ['Materiali',String(materials.size)],['Texture',String(textures.size)]];
    if(bones)rows.push(['Ossa',String(bones)]);
    if(clips.length)rows.push(['Animazioni',String(clips.length)]);
    const dl=el('dl','mp-info');for(const [k,v] of rows)dl.append(el('dt','',k),el('dd','',v));s.append(dl);}

  // ── Comandi nell'intestazione ──
  const narrow=()=>innerWidth<760;
  const toolsBtn=el('button','tool','Strumenti');toolsBtn.type='button';
  const setPanel=open=>{wrap.classList.toggle('panel-open',open);toolsBtn.classList.toggle('on',open);requestAnimationFrame(()=>resize());};
  toolsBtn.onclick=()=>setPanel(!wrap.classList.contains('panel-open'));
  const fit=el('button','tool','Inquadra');fit.type='button';fit.title='Rimette la vista di partenza';fit.onclick=()=>view('tre');
  const photo=el('button','tool','Foto');photo.type='button';photo.title='Salva un’immagine di quello che vedi';
  photo.onclick=()=>{
    renderer.render(scene,camera);
    const data=renderer.domElement.toDataURL('image/png');
    const name=info.name.replace(/\.[^.]+$/,'')+'.png';
    if(saveImage)return saveImage(data,name);
    const a=el('a');a.href=data;a.download=name;a.click();
  };
  tools.append(el('span','badge',`${Math.round(triangles).toLocaleString('it-IT')} triangoli`),fit,photo,toolsBtn);
  setPanel(!narrow()&&host!=='android');

  // ── Disegno ──
  await setLight('studio');
  const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};
  new ResizeObserver(resize).observe(stage);resize();view('tre',true);
  const clock=new THREE.Clock();const v=new THREE.Vector3();
  renderer.setAnimationLoop(()=>{
    const dt=clock.getDelta();
    if(animTo){
      animTo.t=Math.min(1,animTo.t+dt*2.6);const k=1-Math.pow(1-animTo.t,3);
      camera.position.lerpVectors(animTo.from,animTo.to,k);controls.target.lerpVectors(animTo.target,new THREE.Vector3(),k);
      if(animTo.t>=1)animTo=null;
    }
    if(mixer&&playing){mixer.update(dt*speed);if(action){ui.timeline.value=String(action.time%(action.getClip().duration||1));}if(selected)selBox.setFromObject(selected.mesh);}
    controls.update();
    renderer.render(scene,camera);
    if(labels.length){
      const w=stage.clientWidth,h=stage.clientHeight;
      for(const l of labels){v.copy(l.at).project(camera);l.el.style.transform=`translate(${(v.x*.5+.5)*w}px,${(-v.y*.5+.5)*h}px) translate(-50%,-50%)`;l.el.hidden=v.z>1;}
    }
  });
  // Per le prove: lo stato del visore senza toccare il WebGL.
  return {parts,clips,dims,setLook,view,select:i=>select(parts[i]||null),addPoint,setPanel,section,applySection,get unit(){return unit;}};
}
