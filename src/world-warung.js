/* Warung geometry, skeletal animation, and sale-driven customer visuals. */
function createWarungArt({engine,renderer,group,house,box,ball,loadModel,releaseScene,isDead}){
 const T3=engine.THREE,visuals=[];
  function add(p,b){
   const fallback=group(p);house(fallback,bizName(b),'warung');
   const staff=group(p,.79,.08,-.77);
   const visitor=group(p,-.47,.08,.68);
   const upgrade=group(p,.93,0,1.5);
   box(upgrade,0,.48,0,.48,.77,.40,'#7b9b88');
   box(upgrade,0,.68,.21,.32,.22,.026,'#f4e7c9');
   const visual={b,staff,visitor,upgrade,sale:warungSales.get(b)?.id||0,visit:0};
   upgrade.visible=b.lvl>1;
   visitor.visible=false;
   visuals.push(visual);
   loadModel('warung').then(model=>{
    if(!model)return;
    if(isDead()){releaseScene(model.scene);return}
    fallback.visible=false;
    const shell=model.scene.clone(true);
    shell.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
    p.add(shell);renderer.shadowMap.needsUpdate=true;
   });
   const addRig=(anchor,style)=>{
    const backup=group(anchor);
    ball(backup,0,1.07,0,.23,.26,.22,'#bc9a77');
    box(backup,0,.70,0,.28,.47,.18,style==='staff'?'#8da88a':'#a6b9cc');
    for(const x of[-.07,.07])box(backup,x,.24,0,.09,.48,.10,'#4a6267');
    loadModel('warung-staff').then(model=>{
     if(!model)return;
     if(isDead()){releaseScene(model.scene);return}
     backup.visible=false;
     const rig=engine.cloneRig(model.scene);
     anchor.add(rig);
     const mixer=new T3.AnimationMixer(rig);
     const clip=name=>model.animations.find(a=>a.name===name);
     const idleClip=clip('Idle'),workClip=clip(style==='staff'?'Work':'Walk');
     if(!idleClip||!workClip){backup.visible=true;rig.visible=false;return}
     const idle=mixer.clipAction(idleClip),work=mixer.clipAction(workClip);
     idle.play();
     visual[style+'Rig']={rig,mixer,idle,work,working:false};
    });
   };
   addRig(staff,'staff');addRig(visitor,'visitor');
  }
  function update(dt,running,reduced){
   for(const visual of visuals){
    const {b,staff,visitor,upgrade,staffRig,visitorRig}=visual;
    const sale=warungSales.get(b);
    staff.visible=staffOf(b).length>0&&isOpen(b,S.hour);
    upgrade.visible=b.lvl>1;
    if(sale&&sale.id!==visual.sale){visual.sale=sale.id;visual.visit=reduced?0:3.6}
    if(running&&!reduced)visual.visit=Math.max(0,visual.visit-dt);
    visitor.visible=visual.visit>0;
    if(visitor.visible){
     const age=3.6-visual.visit;
     visitor.position.z=age<1.1?1.68-age*1.63:age<2.5?-.11:-.11+(age-2.5)*1.63;
     visitor.rotation.y=age<2.5?Math.PI:0;
    }
    for(const [rig,working] of [[staffRig,staff.visible],[visitorRig,visitor.visible&&(visual.visit>2.5||visual.visit<1.1)]]){
     if(!rig)continue;
     if(working!==rig.working){rig.working=working;const next=working?rig.work:rig.idle;next.reset().play().crossFadeFrom(working?rig.idle:rig.work,.18,false)}
     if(running&&!reduced)rig.mixer.update(dt);
    }
   }
  }
  function dispose(){
   for(const visual of visuals)for(const rig of [visual.staffRig,visual.visitorRig]){
    if(rig){rig.mixer.stopAllAction();rig.mixer.uncacheRoot(rig.rig)}
   }
  }
  return {add,update,dispose,visuals};
}
