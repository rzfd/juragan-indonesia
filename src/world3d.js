/* Living 3D city — integrated with the existing business simulation. */
const World3D=(()=>{
 const URL='https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
 let overlay=null,dispose=null,generation=0,loading=null;
 const load=()=>loading||(loading=import(URL).catch(e=>{loading=null;throw e}));
 function close(){generation++;if(dispose){dispose();dispose=null}if(overlay){overlay.remove();overlay=null}render();syncCityMotion()}
 async function open(city){
  if(overlay)return;
  const token=++generation;
  const el=document.createElement('section');overlay=el;el.className='world3d';el.setAttribute('role','dialog');el.setAttribute('aria-label','Dunia 3D Juragan Indonesia');
  el.innerHTML='<div class="w3bar"><div><b></b><small>Living City · 3D</small></div><div class="w3modes"><button class="btn pri" data-w3="overview">Isometric</button><button class="btn" data-w3="walk">Jelajah</button><button class="btn" data-w3="build">Bangun</button><button class="btn" data-w3="close">Tutup ×</button></div></div><div class="w3canvas"><p class="w3loading">Memuat engine 3D…</p></div><aside class="w3build" hidden><label>Bangunan<select data-w3-type></select></label><p data-w3-status>Pilih petak kosong.</p><button class="btn pri" data-w3-confirm disabled>Bangun sekarang</button></aside><div class="w3inspect" hidden><b data-w3-name></b><button class="btn sm" data-w3-manage>Kelola bisnis</button></div><div class="w3zoom"><button class="btn" data-w3-zoom="-1" aria-label="Perkecil">−</button><button class="btn" data-w3-zoom="1" aria-label="Perbesar">+</button></div><div class="w3hud"><span data-w3-clock></span><span data-w3-note>Geser untuk putar · Scroll untuk zoom</span><span data-w3-fps></span></div><div class="w3pad" hidden><button class="btn" data-dir="w">↑</button><div><button class="btn" data-dir="a">←</button><button class="btn" data-dir="s">↓</button><button class="btn" data-dir="d">→</button></div></div>';
  el.querySelector('.w3bar b').textContent=CITY[city].n;document.body.appendChild(el);syncCityMotion();
  el.querySelector('[data-w3="close"]').onclick=close;
  try{const THREE=await load();if(token!==generation)return;dispose=mount(THREE,el,city)}
  catch(e){if(token===generation){el.querySelector('.w3canvas').textContent='Mode 3D tidak tersedia. Periksa koneksi internet dan dukungan WebGL 2. Mode kota 2D tetap dapat digunakan.';console.warn('3D world:',e)}}
 }
 function mount(T,el,city){
  const host=el.querySelector('.w3canvas'),scene=new T.Scene(),sky=new T.Color('#c8dce5');scene.background=sky;
  scene.fog=new T.Fog('#c8dce5',42,95);
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  const quality={dpr:Math.min(devicePixelRatio||1,1.5),low:false,slow:0,fast:0};renderer.setPixelRatio(quality.dpr);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  host.replaceChildren(renderer.domElement);const canvas=renderer.domElement;canvas.style.touchAction='none';
  const ortho=new T.OrthographicCamera(-20,20,12,-12,.1,130),persp=new T.PerspectiveCamera(65,1,.1,110);
  const hemi=new T.HemisphereLight('#fff3d9','#8b9c72',2.1),sun=new T.DirectionalLight('#fff0d1',2.5);sun.position.set(-18,27,13);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:1,far:70});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;scene.add(hemi,sun);
  const materials=new Map(),geometries=new Map(),textures=[],actors=[],blockers=[],decorations=new Map(),buildings=new Map(),world=new T.Group();scene.add(world);
  const mat=(color)=>{if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.92}));return materials.get(color)};
  const geometry=(k,create)=>{if(!geometries.has(k))geometries.set(k,create());return geometries.get(k)};
  const mesh=(parent,geo,m,x,y,z,sx=1,sy=1,sz=1,shadow=true)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o};
  const boxGeo=geometry('box',()=>new T.BoxGeometry(1,1,1)),sphereGeo=geometry('sphere',()=>new T.IcosahedronGeometry(1,1)),cylGeo=geometry('cylinder',()=>new T.CylinderGeometry(1,1,1,10));
  const box=(p,x,y,z,w,h,d,c,shadow=true)=>mesh(p,boxGeo,mat(c),x,y,z,w,h,d,shadow);
  const ball=(p,x,y,z,w,h,d,c)=>mesh(p,sphereGeo,mat(c),x,y,z,w,h,d);
  const cylinder=(p,x,y,z,r,h,c)=>mesh(p,cylGeo,mat(c),x,y,z,r,h,r);
  const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
  const tile=3.7,coord=i=>(i-3.5)*tile;
  box(world,0,-.35,0,51,.65,51,'#a7bd8a',false);
  box(world,0,-.08,0,GRID*tile,.17,GRID*tile,'#dfd5bc',false);
  // Roads at the exact simulation tile positions.
  box(world,0,.015,coord(3),46,0.08,2.7,'#737c7e',false);
  box(world,coord(4),.02,0,2.7,.08,46,'#737c7e',false);
  for(let i=0;i<GRID;i++){
   if(i!==4)box(world,coord(i),.07,coord(3),1.1,.015,.06,'#f1e3b2',false);
   if(i!==3)box(world,coord(4),.07,coord(i),.06,.015,1.1,'#f1e3b2',false);
  }
  // Sidewalks and streetlights.
  for(const side of[-1,1]){
   box(world,0,.08,coord(3)+side*1.53,46,.14,.34,'#c8c3ae',false);
   box(world,coord(4)+side*1.53,.08,0,.34,.14,46,'#c8c3ae',false);
  }
  const lampMat=new T.MeshStandardMaterial({color:'#f3dfaa',emissive:'#ffd78c',emissiveIntensity:.1});
  for(let i=0;i<GRID;i+=2){
   if(i!==4){const p=group(world,coord(i),0,coord(3)-1.76);cylinder(p,0,1.25,0,.055,2.5,'#66786c');box(p,.23,2.49,0,.48,.07,.08,'#66786c');mesh(p,boxGeo,lampMat,.43,2.43,0,.23,.08,.18,false)}
   if(i!==3){const p=group(world,coord(4)+1.76,0,coord(i));cylinder(p,0,1.25,0,.055,2.5,'#66786c');box(p,-.23,2.49,0,.48,.07,.08,'#66786c');mesh(p,boxGeo,lampMat,-.43,2.43,0,.23,.08,.18,false)}
  }
  const roofGeo=geometry('roof',()=>{const shape=new T.Shape();shape.moveTo(-.5,0);shape.lineTo(.5,0);shape.lineTo(0,1);shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return g});
  function roof(p,w,h,d,y,c){return mesh(p,roofGeo,mat(c),0,y,0,w,h,d)}
  function sign(p,label,y,z,w=2.2){
   const cv=document.createElement('canvas');cv.width=256;cv.height=64;const ctx=cv.getContext('2d');ctx.fillStyle='#f4ebd9';ctx.fillRect(0,0,256,64);ctx.fillStyle='#344d44';ctx.font='bold 23px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label.slice(0,23),128,32,238);
   const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);
   const m=new T.MeshBasicMaterial({map:tx});const plane=geometry('sign',()=>new T.PlaneGeometry(1,1));mesh(p,plane,m,0,y,z,w,.55,1,false);
  }
  function tree(x,z,scale=1){const p=group(world,x,0,z);p.scale.setScalar(scale);cylinder(p,0,.65,0,.12,1.3,'#917451');ball(p,0,1.6,0,.65,.84,.65,'#68965f');ball(p,.33,1.38,.1,.47,.55,.47,'#7fa770');ball(p,-.32,1.49,-.05,.43,.57,.45,'#8fb476');return p}
  function house(p,label,kind,decor=false){
   const shop=['resto','warung','kopi','mini','kios','gerobak','karaoke'].includes(kind),industrial=['pabrik','gudang'].includes(kind);
   const small=['gerobak','kios'].includes(kind),w=small?1.65:2.65,d=small?1.4:2.55,h=industrial?2.1:shop?1.6:1.8;
   const walls=industrial?'#a6b4bb':kind==='mini'?'#eee4ce':decor?'#e7d1ad':'#f0e2c7';
   box(p,0,.12,0,w+.3,.18,d+.3,'#c4b7a3');
   if(shop){
    box(p,0,h/2+.2,-d/2+.08,w,h,.16,walls);
    for(const side of[-1,1])box(p,side*(w/2-.08),h/2+.2,0,.16,h,d,walls);
    box(p,0,h+.02,d/2-.06,w,.36,.16,walls);box(p,0,.2,0,w,.08,d,'#d5c5a8');
    for(let k=0;k<3;k++){box(p,-w*.22,.48+k*.32,-d/2+.24,w*.48,.065,.37,'#997b58');for(let j=0;j<4;j++)box(p,-w*.41+j*w*.11,.61+k*.32,-d/2+.24,.14,.19,.15,['#b9c794','#d5a16c','#a1b9be','#d8bd85'][j])}
    box(p,w*.23,.56,-d*.22,w*.35,.68,.47,'#a68d6e');box(p,w*.23,.94,-d*.22,w*.38,.09,.53,'#e1d7bf');box(p,w*.23,1.04,-d*.22,.22,.12,.18,'#5e6b64');mesh(p,boxGeo,lampMat,0,h-.05,0,.45,.06,.16,false);
   }else box(p,0,h/2+.2,0,w,h,d,walls);
   if(industrial){box(p,0,h+.3,0,w+.2,.2,d+.2,'#8199a3');cylinder(p,.83,h+.55,-.6,.17,.9,'#a38f7f')}
   else roof(p,w+.32,.65,d+.34,h+.2,kind==='mini'?'#819da4':'#b97659');
   if(!shop)box(p,.55,.79,d/2+.017,.57,1.18,.035,'#61746e');
   if(!shop)for(const x of[-.68]){box(p,x,1.08,d/2+.025,.75,.68,.05,'#445c60');box(p,x,1.08,d/2+.058,.06,.68,.04,'#d6d7be');box(p,x,1.08,d/2+.058,.75,.055,.04,'#d6d7be')}
   if(shop){const shade=group(p,0,1.62,d/2+.32);for(let k=0;k<6;k++)box(shade,(k-2.5)*w/6,0,0,w/6,.10,.73,k%2?'#e9e2ce':'#8ea99b');box(p,-.52,.46,d/2+.37,.85,.65,.55,'#a88d68');for(let k=0;k<4;k++)box(p,-.83+k*.2,.86,d/2+.31,.13,.16,.17,['#e4bf74','#a6ba83','#d29478','#cfcb9a'][k]);}
   if(shop){for(const x of[-w*.44,w*.44]){cylinder(p,x,.8,d/2+.32,.045,1.5,'#89775b');cylinder(p,x,.23,d/2+.62,.15,.34,'#ba8c6d');ball(p,x,.48,d/2+.62,.21,.27,.2,'#72966b')}}
   if(!decor)sign(p,label,h+.1,d/2+.06,Math.min(w,2.4));
  }
  function farm(p,type){box(p,0,.08,0,3.3,.12,3.3,'#a78d68');for(let i=0;i<5;i++){box(p,(i-2)*.53,.19,0,.25,.12,2.7,'#806e4a');for(let j=0;j<5;j++)ball(p,(i-2)*.53,.32,(j-2)*.52,.18,.24,.18,'#8daa58')}
   if(type==='sapi'){for(let n=0;n<2;n++){const a=group(p,-.6+n*1.2,0,.65);box(a,0,.55,0,.65,.55,.9,'#e5d8c0');box(a,.14,.59,.12,.35,.45,.38,'#826a58');box(a,0,.62,.58,.43,.42,.38,'#e5d8c0');for(const x of[-.22,.22])for(const z of[-.31,.31])box(a,x,.23,z,.12,.46,.12,'#776657')}}else if(type!=='lahan'){box(p,-.8,.61,-.85,1.3,1,.95,'#e6cdb0');const h=group(p,-.8,0,-.85);roof(h,1.6,.36,1.25,1.12,'#b97659');for(let n=0;n<4;n++){const a=group(p,-.35+n*.4,.15,.8);ball(a,0,.17,0,.17,.17,.23,'#f3dfb9');ball(a,0,.32,.13,.11,.12,.11,'#f3dfb9');ball(a,0,.39,.13,.05,.07,.05,'#bc6e54')}}}
  function wheel(p){box(p,0,.12,0,3,.2,3,'#d4c7ad');for(const x of[-.65,.65])box(p,x,1.25,0,.13,2.5,.22,'#91a9a7');const wheel=group(p,0,2.45,0),cabins=[];const geo=geometry('wheel',()=>new T.TorusGeometry(1.15,.055,8,36));mesh(wheel,geo,mat('#a88466'),0,0,0);for(let i=0;i<8;i++){const a=i*Math.PI/4;const spoke=box(wheel,Math.cos(a)*.55,Math.sin(a)*.55,0,1.1,.045,.045,'#a88466');spoke.rotation.z=a;const cabin=group(wheel,Math.cos(a)*1.15,Math.sin(a)*1.15,0);box(cabin,0,-.12,0,.32,.34,.4,i%2?'#8faeaa':'#d59b80');cabins.push(cabin)}actors.push({kind:'wheel',node:wheel,cabins})}
  const occupied=new Set();
  function addBuilding(it,animate=false){
   if(!it.o.tile)return;const {i,j}=it.o.tile,x=coord(i),z=coord(j),key=i+','+j;
   const old=decorations.get(key);if(old){world.remove(old.node);decorations.delete(key);const index=blockers.indexOf(old.blocker);if(index>=0)blockers.splice(index,1)}
   occupied.add(key);const p=group(world,x,0,z);if(it.o.flip)p.rotation.y=Math.PI;
   const label=it.kind==='biz'?bizName(it.o):it.t;
   if(['ternak','sapi','lahan'].includes(it.t))farm(p,it.t);else if(it.t==='bianglala')wheel(p);else house(p,label,it.t);
   buildings.set(key,{node:p,it});blockers.push({x,z,r:1.55});
   if(animate&&!reduced){p.scale.setScalar(.05);actors.push({kind:'construction',node:p,age:0})}
  }
  for(const it of cityItems(city))addBuilding(it);
  for(let i=0;i<GRID;i++)for(let j=0;j<GRID;j++){
   const key=i+','+j;if(isRoad(i,j)||occupied.has(key))continue;
   const x=coord(i),z=coord(j),seed=hsh(i*17+j,city.length*79)%100;
   let node=null,r=0;if(seed<23){node=tree(x,z,.9);r=.4}else if(seed<44){node=group(world,x,0,z);house(node,'','rumah',true);r=1.5}
   if(node){const blocker={x,z,r};blockers.push(blocker);decorations.set(key,{node,blocker})}
  }
  for(let i=0;i<13;i++){tree(-22+(i%7)*7,-19-Math.floor(i/7)*3,1.4);tree(-21, -17+i*3,1.15)}
  // Vehicle meshes, rotating wheels and articulated pedestrian limbs.
  function vehicle(color,truck=false){
   const p=group(world);box(p,0,.38,0,truck?.82:.7,.43,truck?1.7:1.35,color);box(p,0,.77,.22,.64,.43,.68,'#e0dfcf');box(p,0,.82,.57,.53,.25,.035,'#47616a');if(truck)box(p,0,.87,-.47,.84,.8,.88,'#ddd6bd');
   const wheels=[];for(const x of[-.39,.39])for(const z of[-.46,.46]){const pivot=group(p,x,.23,z);const w=cylinder(pivot,0,0,0,.2,.16,'#3e4845');w.rotation.z=Math.PI/2;const hub=cylinder(pivot,x<0?-.09:.09,0,0,.1,.03,'#b9bcb0');hub.rotation.z=Math.PI/2;box(pivot,0,0,.1,.19,.035,.04,'#b9bcb0');wheels.push(pivot)}
   for(const x of[-.23,.23]){box(p,x,.43,truck?.87:.69,.17,.12,.035,'#fff0b9');box(p,x,.43,truck?-.87:-.69,.16,.12,.035,'#b96355')}
   return{node:p,wheels};
  }
  function person(c){const p=group(world),body=group(p);ball(body,0,.79,0,.16,.25,.11,c);ball(body,0,1.13,0,.13,.15,.13,'#bc9a77');const legs=[],arms=[];for(const side of[-1,1]){let l=group(body,side*.085,.57,0);box(l,0,-.21,0,.11,.42,.11,'#4a6267');box(l,0,-.44,.04,.115,.09,.2,'#554f44');legs.push(l);let a=group(body,side*.19,.95,0);box(a,0,-.14,0,.09,.28,.09,c);arms.push(a)}return{node:p,body,legs,arms}}
  const V=(x,z)=>new T.Vector3(x,.04,z);
  function carRoute(axis,lane,reverse,turn=false){
   const x=coord(4),z=coord(3),k=axis==='x'?z+lane:x+lane;
   let pts=axis==='x'?[V(-23,k),V(23,k)]:[V(k,-23),V(k,23)];if(reverse)pts.reverse();
   const path=new T.CurvePath();
   if(turn&&axis==='x'&&!reverse){const a=V(x-1.7,k),b=V(x+.65,z+1.7);path.add(new T.LineCurve3(pts[0],a));path.add(new T.QuadraticBezierCurve3(a,V(x+.65,k),b));path.add(new T.LineCurve3(b,V(x+.65,23)))}
   else path.add(new T.LineCurve3(...pts));return path;
  }
  for(const [n,c,axis,lane,reverse] of [[0,'#78998b','x',-.66,false],[1,'#c29a76','z',.65,true],[2,'#91a5be','x',.66,true],[3,'#ae8e7d','z',-.65,false]]){const a=vehicle(c,n===2),route=carRoute(axis,lane,reverse,n===0);actors.push({...a,kind:'car',route,length:route.getLength(),offset:n*8,speed:1.5+n*.11})}
  for(let n=0;n<6;n++){const a=person(['#a77866','#7e9f91','#c1a363','#829ab0'][n%4]),route=carRoute(n%2?'z':'x',n%3?1.52:-1.52,n%2===0);actors.push({...a,kind:'person',route,length:route.getLength(),offset:n*7,speed:.67+n*.035})}
  const rainCount=350,rainArray=new Float32Array(rainCount*6),rainBase=[];
  for(let n=0;n<rainCount;n++)rainBase.push({x:(hsh(n,11)%1000/1000-.5)*43,z:(hsh(n,12)%1000/1000-.5)*43,y:hsh(n,13)%1000/1000*12});
  const rainGeo=new T.BufferGeometry();rainGeo.setAttribute('position',new T.BufferAttribute(rainArray,3));
  const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:'#b5cfdf',transparent:true,opacity:.4,depthWrite:false}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
  let mode='overview',angle=.79,targetAngle=.79,zoom=1,targetZoom=1,yaw=0,pitch=0,lookYaw=0,lookPitch=0,elapsed=0,frame=0,last=0,dead=false,drag=null,selected=null,inspect=null;
  const eye=new T.Vector3(coord(4),1.55,coord(3)+5),keys=new Set(),movement=new T.Vector3(),velocity=new T.Vector3(),center=new T.Vector3(0,.3,0);
  const reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const buildPanel=el.querySelector('.w3build'),typeSelect=el.querySelector('[data-w3-type]'),status=el.querySelector('[data-w3-status]'),confirm=el.querySelector('[data-w3-confirm]'),inspectPanel=el.querySelector('.w3inspect');
  for(const type of BUILDABLE){const opt=document.createElement('option');opt.value=type;opt.textContent=T[type].n+' · '+rps(openCost(type,city));typeSelect.appendChild(opt)}
  const marker=mesh(world,boxGeo,new T.MeshBasicMaterial({color:'#6b9e75',transparent:true,opacity:.45,depthWrite:false}),0,.11,0,tile-.1,.04,tile-.1,false);marker.visible=false;
  const ghost=mesh(world,boxGeo,new T.MeshBasicMaterial({color:'#a8c5aa',transparent:true,opacity:.28,depthWrite:false}),0,.8,0,2.5,1.5,2.5,false);ghost.visible=false;
  const ray=new T.Raycaster(),ndc=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),0),hit=new T.Vector3(),routePos=new T.Vector3(),routeDir=new T.Vector3();
  function pickTile(e){const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return null;ndc.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(ndc,ortho);if(!ray.ray.intersectPlane(plane,hit))return null;const i=Math.round(hit.x/tile+3.5),j=Math.round(hit.z/tile+3.5);return i>=0&&i<GRID&&j>=0&&j<GRID?{i,j}:null}
  function preview(t){selected=t;marker.visible=!!t;ghost.visible=!!t&&mode==='build';if(!t){confirm.disabled=true;status.textContent='Pilih petak kosong.';return}
   const err=cityBuildError(city,typeSelect.value,t.i,t.j);marker.position.set(coord(t.i),.12,coord(t.j));marker.material.color.set(err?'#bd786c':'#6b9e75');ghost.position.set(coord(t.i),.86,coord(t.j));ghost.material.color.copy(marker.material.color);confirm.disabled=!!err;status.textContent=err||('Petak '+(t.i+1)+', '+(t.j+1)+' · '+rps(openCost(typeSelect.value,city))+' · 20 energi')}
  typeSelect.onchange=()=>preview(selected);
  confirm.onclick=()=>{if(!selected)return;const b=commitCityBuild(city,typeSelect.value,selected.i,selected.j);if(!b){preview(selected);return}addBuilding({o:b,kind:'biz',t:b.type},true);preview(null);status.textContent='Bangunan berhasil dibangun.';render()};
  el.querySelector('[data-w3-manage]').onclick=()=>{if(!inspect)return;const id=inspect.o.id;close();go('bisnis',{b:id})};
  for(const b of el.querySelectorAll('[data-w3-zoom]'))b.onclick=()=>{targetZoom=T.MathUtils.clamp(targetZoom*Math.exp(+b.dataset.w3Zoom*.2),.7,2.6)};
  const handlers=[];function on(o,k,fn,opts){o.addEventListener(k,fn,opts);handlers.push(()=>o.removeEventListener(k,fn,opts))}
  function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);persp.aspect=w/h;persp.updateProjectionMatrix();const size=18,aspect=w/h;ortho.left=-size*aspect;ortho.right=size*aspect;ortho.top=size;ortho.bottom=-size;ortho.updateProjectionMatrix()}
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  function setMode(m){mode=m;keys.clear();velocity.set(0,0,0);preview(null);inspect=null;inspectPanel.hidden=true;buildPanel.hidden=m!=='build';el.querySelector('.w3pad').hidden=m!=='walk';el.querySelector('.w3zoom').hidden=m==='walk';for(const b of el.querySelectorAll('[data-w3="overview"],[data-w3="walk"],[data-w3="build"]'))b.classList.toggle('pri',b.dataset.w3===m);el.querySelector('[data-w3-note]').textContent=m==='walk'?'WASD / tombol arah · Geser untuk melihat':m==='build'?'Pilih petak, lalu konfirmasi bangunan':'Geser untuk putar · Ketuk bisnis untuk kelola'}
  el.querySelector('[data-w3="build"]').onclick=()=>setMode('build');
  el.querySelector('[data-w3="overview"]').onclick=()=>setMode('overview');el.querySelector('[data-w3="walk"]').onclick=()=>setMode('walk');
  on(canvas,'pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0};canvas.setPointerCapture(e.pointerId)});
  on(canvas,'pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.distance+=Math.abs(dx)+Math.abs(dy);if(mode!=='walk')targetAngle-=dx*.006;else{lookYaw-=dx*.005;lookPitch=T.MathUtils.clamp(lookPitch-dy*.005,-1.15,1.15)}});
  on(canvas,'pointerup',e=>{const tapped=drag&&drag.distance<7;drag=null;if(!tapped||mode==='walk')return;const t=pickTile(e);if(mode==='build'){preview(t);return}inspect=t&&buildings.get(t.i+','+t.j)?.it;inspectPanel.hidden=!inspect||inspect.kind!=='biz';if(!inspectPanel.hidden)el.querySelector('[data-w3-name]').textContent=bizName(inspect.o)});
  for(const ev of ['pointercancel','lostpointercapture'])on(canvas,ev,()=>{drag=null});
  on(canvas,'wheel',e=>{if(mode==='walk')return;e.preventDefault();targetZoom=T.MathUtils.clamp(targetZoom*Math.exp(-e.deltaY*.001),.7,2.6)},{passive:false});
  const names={ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d'};
  on(window,'keydown',e=>{if(e.key==='Escape'){close();return}const k=names[e.key]||e.key.toLowerCase();if(mode==='walk'&&'wasd'.includes(k)&&k.length===1){e.preventDefault();keys.add(k)}});
  on(window,'keyup',e=>keys.delete(names[e.key]||e.key.toLowerCase()));on(window,'blur',()=>keys.clear());on(document,'visibilitychange',()=>{keys.clear();velocity.set(0,0,0);last=0;timer=0;count=0});
  for(const b of el.querySelectorAll('[data-dir]')){on(b,'pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.dir)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(b,ev,()=>keys.delete(b.dataset.dir))}
  const dayColor=new T.Color('#c8dce5'),nightColor=new T.Color('#35465d'),lightGoal=new T.Color(),fogGoal=new T.Color(),hud=el.querySelector('[data-w3-clock]'),fps=el.querySelector('[data-w3-fps]');
  let timer=0,count=0;
  const free=(x,z)=>Math.abs(x)<14.2&&Math.abs(z)<14.2&&!blockers.some(b=>Math.abs(x-b.x)<b.r+.21&&Math.abs(z-b.z)<b.r+.21);
  function tick(now){if(dead)return;frame=requestAnimationFrame(tick);const raw=last?Math.max(0,(now-last)/1000):0,dt=Math.min(.05,raw);last=now;if(document.hidden)return;
   if(S.run&&!reduced)elapsed+=dt;const blend=1-Math.exp(-dt*9);
   for(const a of actors){
    if(a.kind==='construction'){a.age+=dt;const t=Math.min(1,a.age/.55);a.node.scale.setScalar(.05+.95*(1-Math.pow(1-t,3)));continue}
    if(a.kind==='wheel'){a.node.rotation.z=elapsed*.15;for(const c of a.cabins)c.rotation.z=-a.node.rotation.z;continue}
    const len=a.length,dist=(elapsed*a.speed+a.offset)%len,t=dist/len,p=a.kind==='car'?t-Math.sin(t*Math.PI*2)*.035:t;
    routePos.copy(a.route.getPointAt(p));routeDir.copy(a.route.getTangentAt(p));a.node.position.copy(routePos);a.node.rotation.y=Math.atan2(routeDir.x,routeDir.z);a.node.visible=dist>1&&dist<len-1;
    if(a.kind==='person'){const swing=Math.sin(elapsed*8+a.offset)*.6;a.legs.forEach((l,i)=>l.rotation.x=swing*(i?1:-1));a.arms.forEach((l,i)=>l.rotation.x=swing*(i?-1:1));a.body.position.y=Math.abs(Math.sin(elapsed*8+a.offset))*.035}
    else for(const w of a.wheels)w.rotateX(S.run&&!reduced?dt*a.speed/.2:0);
   }
   const dark=cityLight(S.hour).opacity/.36;lightGoal.copy(dayColor).lerp(nightColor,dark);sky.lerp(lightGoal,Math.min(1,dt*2));scene.fog.color.copy(sky);sun.intensity=T.MathUtils.lerp(sun.intensity,(1-dark)*2.4+.18,dt*2);hemi.intensity=T.MathUtils.lerp(hemi.intensity,1.95-dark*1.1,dt*2);
   lampMat.emissiveIntensity=.08+dark*2.4;rain.visible=raining()&&!reduced;if(rain.visible){for(let n=0;n<rainCount;n++){const r=rainBase[n],y=(r.y-elapsed*8%12+12)%12,i=n*6;rainArray[i]=r.x;rainArray[i+1]=y;rainArray[i+2]=r.z;rainArray[i+3]=r.x+.08;rainArray[i+4]=y-.36;rainArray[i+5]=r.z+.05}rainGeo.attributes.position.needsUpdate=true}let camera=ortho;if(mode!=='walk'){angle+=(targetAngle-angle)*blend;zoom+=(targetZoom-zoom)*blend;ortho.position.set(Math.sin(angle)*29,28,Math.cos(angle)*29);ortho.lookAt(center);ortho.zoom=zoom;ortho.updateProjectionMatrix()}
   else{camera=persp;yaw+=(lookYaw-yaw)*blend;pitch+=(lookPitch-pitch)*blend;const f=(keys.has('w')?1:0)-(keys.has('s')?1:0),r=(keys.has('d')?1:0)-(keys.has('a')?1:0);movement.set(-Math.sin(yaw)*f+Math.cos(yaw)*r,0,-Math.cos(yaw)*f-Math.sin(yaw)*r);movement.normalize().multiplyScalar(3);velocity.lerp(movement,1-Math.exp(-dt*12));const dx=velocity.x*dt,dz=velocity.z*dt;if(free(eye.x+dx,eye.z))eye.x+=dx;else velocity.x=0;if(free(eye.x,eye.z+dz))eye.z+=dz;else velocity.z=0;persp.position.copy(eye);persp.rotation.set(pitch,yaw,0,'YXZ')}
   renderer.render(scene,camera);if(raw>0){timer+=raw;count++}if(timer>=.5){const measured=count/timer;if(measured<45){quality.slow+=timer;quality.fast=0}else if(measured>57){quality.fast+=timer;quality.slow=0}else{quality.slow=0;quality.fast=0}if(quality.slow>=2&&!quality.low){quality.low=true;renderer.setPixelRatio(1);resize();quality.slow=0}else if(quality.fast>=8&&quality.low){quality.low=false;renderer.setPixelRatio(quality.dpr);resize();quality.fast=0}hud.textContent='Hari '+S.day+' · '+clock()+' · '+wxLabel()+' '+tempAt()+'°C';fps.textContent=Math.round(measured)+' FPS · '+(quality.low?'Eco':'Normal')+' · '+rps(S.cash);if(mode==='build'&&selected)preview(selected);timer=0;count=0}
  }
  frame=requestAnimationFrame(tick);
  return()=>{dead=true;cancelAnimationFrame(frame);ro.disconnect();handlers.forEach(fn=>fn());const ms=new Set();scene.traverse(o=>{if(o.material)ms.add(o.material)});ms.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());rainGeo.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()};
 }
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-3d-open]');if(b){e.preventDefault();open(b.dataset.city||homeHub())}});
 return {open,close,isOpen:()=>!!overlay};
})();
