/* Hand-painted ground maps and fixed streetscape for the 3D town. */
function createTownStreets({THREE,landscape,coord,tile,mesh,box,ball,cylinder,group,geometry,trackTexture}){
 const plane=geometry('ground-plane',()=>new THREE.PlaneGeometry(1,1));

 function paint(size,draw){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  let seed=108761;
  function random(){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   return seed/4294967296;
  }
  draw(ctx,size,random);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  trackTexture(texture);
  return texture;
 }

 function surface(material,x,y,z,width,depth,turn=0,parent=landscape){
  const object=mesh(parent,plane,material,x,y,z,width,depth,1,false);
  object.rotation.set(-Math.PI/2,0,turn);
  return object;
 }

 const earth=paint(512,(ctx,size,random)=>{
  ctx.fillStyle='#a2b181';
  ctx.fillRect(0,0,size,size);
  for(let i=0;i<125;i++){
   const x=random()*size,z=random()*size,r=12+random()*60;
   const gradient=ctx.createRadialGradient(x,z,0,x,z,r);
   gradient.addColorStop(0,i%2===0?'#cec58965':'#688a4f75');
   gradient.addColorStop(1,'#91a67100');
   ctx.fillStyle=gradient;
   ctx.fillRect(x-r,z-r,r*2,r*2);
  }
  for(let i=0;i<9500;i++){
   ctx.fillStyle=i%3===0?'#5777491c':'#e8d8ae25';
   ctx.fillRect(random()*size,random()*size,1+random()*2,1);
  }
 });
 const asphalt=paint(128,(ctx,size,random)=>{
  ctx.fillStyle='#737a75';
  ctx.fillRect(0,0,size,size);
  for(let i=0;i<2600;i++){
   ctx.fillStyle=i%3===0?'#434b483c':'#a7a79b34';
   ctx.fillRect(random()*size,random()*size,1+random()*2,1);
  }
 });
 asphalt.wrapS=asphalt.wrapT=THREE.RepeatWrapping;
 asphalt.repeat.set(18,1);
 const paving=paint(128,(ctx,size,random)=>{
  ctx.fillStyle='#a29581';
  ctx.fillRect(0,0,size,size);
  for(let row=0;row<4;row++)for(let col=-1;col<4;col++){
   const x=col*32+(row%2)*16,v=Math.floor(random()*12);
   ctx.fillStyle=`rgb(${181+v},${167+v},${146+v})`;
   ctx.fillRect(x+1,row*32+1,30,30);
  }
 });
 paving.wrapS=paving.wrapT=THREE.RepeatWrapping;
 paving.repeat.set(45,1);

 surface(new THREE.MeshStandardMaterial({color:'#9eb181',roughness:1}),0,-.018,0,170,170);
 surface(new THREE.MeshStandardMaterial({map:earth,roughness:1}),0,.006,0,tile*(GRID+2),tile*(GRID+2));
 const streetMaterial=new THREE.MeshStandardMaterial({map:asphalt,roughness:1});
 const pavementMaterial=new THREE.MeshStandardMaterial({map:paving,roughness:1});
 const roadX=coord(4),roadZ=coord(3),length=48;
 box(landscape,0,.025,roadZ,length,.06,2.7,'#777d74',false);
 box(landscape,roadX,.025,0,2.7,.06,length,'#777d74',false);
 surface(streetMaterial,0,.058,roadZ,length,2.7);
 surface(streetMaterial,roadX,.059,0,length,2.7,Math.PI/2);

 function roadside(x,z,axis){
  const horizontal=axis==='x';
  const trench=group(landscape,x,0,z);
  if(!horizontal)trench.rotation.y=Math.PI/2;
  for(const side of[-1,1]){
   box(trench,0,.069,side*1.53,9.9,.103,.34,'#b3a591',false);
   surface(pavementMaterial,0,.122,side*1.53,9.9,.32,0,trench);
   box(trench,0,.034,side*1.76,9.9,.045,.14,'#646c5d',false);
   for(const distance of[-4,-2,0,2,4]){
    box(trench,distance,.065,side*1.76,.35,.025,.17,'#9f9780',false);
   }
  }
 }
 for(const offset of[-6.4,6.4]){
  roadside(roadX+offset,roadZ,'x');
  roadside(roadX,roadZ+offset,'z');
 }
 for(let i=0;i<GRID;i++){
  if(i!==4)box(landscape,coord(i),.065,roadZ,.65,.007,.043,'#d1ba85',false);
  if(i!==3)box(landscape,roadX,.066,coord(i),.043,.007,.65,'#d1ba85',false);
 }
 for(const side of[-1,1])for(let stripe=-2;stripe<=2;stripe++){
  const across=stripe*.39;
  box(landscape,roadX+side*1.89,.065,roadZ+across,.62,.008,.19,'#ddd5bb',false);
  box(landscape,roadX+across,.065,roadZ+side*1.89,.19,.008,.62,'#ddd5bb',false);
 }

 // Contact shadows are shared across lots and remain visible in Eco mode.
 const contactMap=paint(64,(ctx,size)=>{
  const center=size/2;
  const gradient=ctx.createRadialGradient(center,center,3,center,center,center);
  gradient.addColorStop(0,'#32352eaa');
  gradient.addColorStop(.6,'#32352e65');
  gradient.addColorStop(1,'#32352e00');
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,size,size);
 });
 const contactMaterial=new THREE.MeshBasicMaterial({map:contactMap,transparent:true,depthWrite:false});
 const contact=(parent,width,depth)=>surface(contactMaterial,0,.013,0,width,depth,0,parent);

 // Utility poles and a single wire run parallel to the street.
 const cable=geometry('utility-wire',()=>new THREE.CylinderGeometry(.012,.012,1,5));
 const cableMaterial=new THREE.MeshStandardMaterial({color:'#595a4b',roughness:.9});
 const poleXs=[-14,-6,3,12];
 for(let i=0;i<poleXs.length;i++){
  const x=poleXs[i],z=roadZ-1.97;
  cylinder(landscape,x,1.65,z,.047,3.3,'#77745f');
  box(landscape,x,3.23,z,.08,.08,.36,'#77745f');
  for(const side of[-1,1]){
   cylinder(landscape,x,3.3,z+side*.13,.032,.075,'#535e52');
   if(i){
    const previous=poleXs[i-1],mid=(previous+x)/2;
    for(const [start,end] of [[previous,mid],[mid,x]]){
     const dropping=start===previous;
     const a=new THREE.Vector3(start,dropping?3.34:3.14,z+side*.13);
     const b=new THREE.Vector3(end,dropping?3.14:3.34,z+side*.13);
     const delta=b.clone().sub(a);
     const span=mesh(landscape,cable,cableMaterial,(start+end)/2,3.24,a.z,1,delta.length(),1,false);
     span.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
    }
   }
  }
 }

 const leafShape=new THREE.Shape();
 leafShape.moveTo(0,0);
 leafShape.quadraticCurveTo(-.2,.34,0,1);
 leafShape.quadraticCurveTo(.2,.34,0,0);
 const leaf=geometry('banana-leaf',()=>{
  const shape=new THREE.ShapeGeometry(leafShape,5);
  const positions=shape.attributes.position;
  for(let i=0;i<positions.count;i++)positions.setZ(i,.3*Math.sin(positions.getY(i)*Math.PI));
  shape.computeVertexNormals();
  return shape;
 });
 const leafMaterials=['#577f4d','#719553','#89a75f'].map(color=>new THREE.MeshStandardMaterial({color,roughness:1,side:THREE.DoubleSide}));
 function banana(parent,x,z,scale=1){
  const plant=group(parent,x,0,z);
  plant.scale.setScalar(scale);
  cylinder(plant,0,.53,0,.055,1.06,'#7f905d');
  for(let i=0;i<7;i++){
   const angle=i*2.4;
   const stem=group(plant,0,1.04+(i%3)*.07,0);
   stem.rotation.y=angle;
   const blade=mesh(stem,leaf,leafMaterials[i%3],0,0,0,1,.68+(i%4)*.13,1,false);
   blade.rotation.x=.55+i*.14;
  }
  contact(plant,1.2,1.2);
  return plant;
 }
 for(const [x,z,scale] of [[-18,4,1.4],[-6,16,1.5],[10,17,1.6],[15,-17,1.5],[-16,-9,1.25],[17,2,1.8],[-17,11,1.6]])banana(landscape,x,z,scale);
 for(let i=0;i<13;i++){
  const x=-38+i*6.5,z=-35-(i%3)*7;
  ball(landscape,x,-1.8,z,13+(i%3)*3,5+(i%4)*1.4,14,['#8da779','#85a17b','#9aab86'][i%3]).castShadow=false;
 }
 const homes=[
  {wall:'#e5ceb0',trim:'#786b52',roof:'#be6a47',base:'#b8a288'},
  {wall:'#c1c9ba',trim:'#697e76',roof:'#82948a',base:'#aeaa98'},
  {wall:'#e5c8ab',trim:'#927052',roof:'#ae624a',base:'#bba78f'}
 ];
 function home(parent,x,z,variant,roof){
  const style=homes[variant%homes.length];
  const building=group(parent,x,0,z);
  const nearestX=roadX-x,nearestZ=roadZ-z;
  building.rotation.y=Math.abs(nearestZ)<=Math.abs(nearestX)
   ?nearestZ>0?0:Math.PI:Math.sign(nearestX)*Math.PI/2;

  contact(building,3.55,3.5);
  const width=2.25+variant*.14,depth=1.98+variant*.14,front=depth/2;
  const height=1.55+variant*.15;
  box(building,0,.085,0,width+.2,.16,depth+.15,style.base);
  box(building,0,height*.5+.16,0,width,height,depth,style.wall);
  roof(building,width+.32,.61-variant*.11,depth+.36,height+.14,style.roof);
  box(building,0,height+.72-variant*.11,0,.09,.08,depth+.37,style.roof);
  box(building,0,.38,front+.009,width,.32,.025,style.base);
  for(const side of[-1,1]){
   const edge=side*width/2;
   box(building,edge,.38,0,.025,.32,depth,style.base);
   box(building,edge,.16,0,.035,.045,depth+.07,style.trim,false);
   box(building,edge+side*.008,1.05,-.18,.038,.55,.64,style.trim);
   box(building,edge+side*.027,1.05,-.18,.02,.44,.52,'#527173',false);
   box(building,edge+side*.043,1.05,-.18,.022,.45,.035,style.wall,false);
   box(building,edge+side*.021,.76,-.18,.09,.042,.67,style.base,false);
  }
  const doorX=variant===1?-.56:.56;
  box(building,doorX,.77,front+.026,.57,1.23,.05,style.trim);
  box(building,doorX-.16,.76,front+.06,.033,.034,.024,'#dfca88',false);
  box(building,-doorX,1.04,front+.029,.77,.57,.04,style.trim);
  box(building,-doorX,1.04,front+.056,.65,.44,.027,'#527173',false);
  for(const offset of[-.16,0,.16]){
   box(building,-doorX+offset,1.04,front+.077,.025,.46,.03,style.wall,false);
  }
  box(building,-doorX,.76,front+.095,.85,.07,.14,style.base,false);
  box(building,doorX,.13,front+.2,.92,.18,.43,style.base);
  box(building,doorX,.245,front+.33,.77,.046,.25,'#d1ba99',false);
  if(variant===0){
   box(building,-doorX,.19,front+.24,.84,.27,.32,'#b68a67');
   for(let plant=0;plant<4;plant++){
    const x=-doorX+(plant-1.5)*.19;
    ball(building,x,.36,front+.25,.18,.18,.19,'#78975d');
    ball(building,x,.45,front+.24,.08,.055,.075,plant%2===0?'#dca45d':'#bf785d').castShadow=false;
   }
  }
  if(variant===1){
   box(building,0,1.49,front+.26,width-.02,.07,.65,'#869487');
   for(const poleX of[-.97,.97])cylinder(building,poleX,.77,front+.46,.027,1.42,style.trim);
  }else{
   box(building,doorX,1.47,front+.18,.93,.081,.47,style.roof);
   cylinder(building,-.98,.15,front+.22,.12,.26,'#a17d61');
   ball(building,-.98,.33,front+.22,.17,.19,.17,'#78975d');
  }
  return building;
 }
 return {contact,home,banana};
}
