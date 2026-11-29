/* Presentation of completed warehouse transfers from the economy. */
function createCityCouriers({
 engine,renderer,world,city,coord,hud,vehicle,person,group,box,cylinder,loadModel,releaseScene,isDead
}){
 const T3=engine.THREE;
  const deliveryVan=vehicle('#ccb685',true),deliveryBike=group(world);
  const motorAnchor=group(world),pickupAnchor=group(world);
  motorAnchor.add(deliveryBike);pickupAnchor.add(deliveryVan.node);
  box(deliveryBike,0,.37,0,.24,.19,.67,'#82a596');
  box(deliveryBike,0,.54,-.18,.35,.28,.32,'#d7bc87');
  const rider=person('#8da88a');
  deliveryBike.add(rider.node);rider.node.scale.setScalar(.61);
  rider.node.position.set(0,.24,.04);
  for(const z of[-.30,.30]){
   const wheel=cylinder(deliveryBike,0,.15,z,.15,.09,'#3e4845');
   wheel.rotation.z=Math.PI/2;
  }
  motorAnchor.visible=pickupAnchor.visible=false;
  const courierModels=new Set();
  function loadCourier(name,anchor,fallback){
   if(courierModels.has(name))return;
   courierModels.add(name);
   loadModel(name).then(model=>{
    if(!model)return;
    if(isDead()){releaseScene(model.scene);return}
    model.scene.traverse(object=>{
     if(object.isMesh){
      object.castShadow=true;object.receiveShadow=true;
     }
    });
    fallback.visible=false;
    anchor.add(model.scene);renderer.shadowMap.needsUpdate=true;
   });
  }
  const deliveryHud=hud;
  const deliveryPosition=new T3.Vector3(),deliveryHeading=new T3.Vector3();
  const deliveries=[];
  let deliveryCursor=cityDeliveries(city).cursor,delivery=null;
  function readDeliveries(){
   const receipt=cityDeliveries(city,deliveryCursor);
   deliveryCursor=receipt.cursor;
   deliveries.push(...receipt.events);
   if(deliveries.length>4)deliveries.splice(0,deliveries.length-4);
  }
  function startDelivery(receipt){
   const shop=bizById(receipt.businessId);
   if(!shop?.tile)return;
   const x=coord(shop.tile.i),z=coord(shop.tile.j),roadX=coord(4),roadZ=coord(3);
   const horizontal=Math.abs(z-roadZ)<=Math.abs(x-roadX);
   const direction=horizontal?(z<roadZ?1:-1):(x>roadX?1:-1);
   const from=new T3.Vector3(horizontal?-22*direction:roadX+.66*direction,.04,horizontal?roadZ-.66*direction:-22*direction);
   const to=new T3.Vector3(horizontal?22*direction:from.x,.04,horizontal?from.z:22*direction);
   const path=new T3.LineCurve3(from,to);
   const destination=horizontal?x:z,stop=(destination+22*direction)/(44*direction);
   const local=receipt.kind==='motor';
   const node=local?motorAnchor:pickupAnchor;
   if(local)loadCourier('motor-courier',node,deliveryBike);
   else loadCourier('delivery-pickup',node,deliveryVan.node);
   delivery={path,node,stop,distance:0,wait:.85,receipt,shop};
  }
  function animateDelivery(dt){
   if(!delivery&&deliveries.length)startDelivery(deliveries.shift());
   if(!delivery)return;
   const {path,node,stop,receipt,shop}=delivery;
   const atStop=delivery.distance>=stop&&delivery.wait>0;
   if(atStop)delivery.wait-=dt;
   else delivery.distance=Math.min(1,delivery.distance+dt*.19);
   if(delivery.distance===1){
    node.visible=false;deliveryHud.hidden=true;delivery=null;return;
   }
   path.getPoint(delivery.distance,deliveryPosition);path.getTangent(delivery.distance,deliveryHeading);
   node.position.copy(deliveryPosition);node.rotation.y=Math.atan2(deliveryHeading.x,deliveryHeading.z);node.visible=true;
   if(node===pickupAnchor&&deliveryVan.node.visible)for(const wheel of deliveryVan.wheels)wheel.rotation.x=delivery.distance*220;
   if(atStop&&deliveryHud.hidden){
    deliveryHud.textContent=bizName(shop)+' menerima '+receipt.portions+' porsi';
    deliveryHud.hidden=false;
   }
  }
 return {read:readDeliveries,step:animateDelivery};
}
