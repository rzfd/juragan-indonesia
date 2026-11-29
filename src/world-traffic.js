/* Ambient street movement. This layer never mutates the business simulation. */
const WorldTraffic = (() => {
 const lane = .66, sidewalk = 1.53, boundary = 23;
 const vehicleRoutes = [
  {axis:'x', direction:1, turn:true}, {axis:'z', direction:-1},
  {axis:'x', direction:-1}, {axis:'z', direction:1},
 ];
 const pedestrianRoutes = [
  {axis:'x', side:-1}, {axis:'x', side:1},
  {axis:'z', side:-1}, {axis:'z', side:1},
 ];

 function makePath(points) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
   const [x,z] = points[i], [px,pz] = points[i-1];
   lengths.push(lengths[i-1] + Math.hypot(x-px,z-pz));
  }
  const length = lengths.at(-1);
  return {length, place(actor, reverse) {
   const distance = reverse ? length-actor.progress : actor.progress;
   let i = 1;
   while (i < lengths.length-1 && lengths[i] < distance) i++;
   const [x,z] = points[i-1], [nx,nz] = points[i];
   const ratio = (distance-lengths[i-1])/(lengths[i]-lengths[i-1]);
   actor.x = x + (nx-x)*ratio;
   actor.z = z + (nz-z)*ratio;
   const heading = Math.atan2(nx-x,nz-z) + (reverse ? Math.PI : 0);
   actor.heading = heading;
  }};
 }

 function vehiclePath(x,z,{axis,direction,turn}) {
  if (turn) {
   // Eastbound approach to southbound exit. Both lanes keep left.
   const from = [x-2,z-lane], control = [x+lane,z-lane], to = [x+lane,z+2];
   const points = [[-boundary,z-lane],from];
   for (let i = 1; i < 12; i++) {
    const t = i/12, s = 1-t;
    points.push(from.map((value,k)=>s*s*value+2*s*t*control[k]+t*t*to[k]));
   }
   points.push(to,[x+lane,boundary]);
   return makePath(points);
  }
  const offset = lane*direction;
  return makePath(axis === 'x'
   ? [[-boundary*direction,z-offset],[boundary*direction,z-offset]]
   : [[x+offset,-boundary*direction],[x+offset,boundary*direction]]);
 }

 function create(x,z) {
  const vehicles = vehicleRoutes.map((route,i)=>{
   const path = vehiclePath(x,z,route);
   const center = route.axis === 'x' ? x : z;
   const stop = boundary + center*route.direction - 3.15;
   const exit = route.turn ? path.length-boundary+z+3.15 : stop+6.3;
   return actor(path, stop, exit, 4+i*3.2, 1.75+i*.15, false);
  });
  const pedestrians = pedestrianRoutes.map(({axis,side},i)=>{
   const center = axis === 'x' ? x : z;
   const edge = 12.65;
   const path = makePath(axis === 'x'
    ? [[-edge,z+side*sidewalk],[edge,z+side*sidewalk]]
    : [[x+side*sidewalk,-edge],[x+side*sidewalk,edge]]);
   const stop = edge+center-1.52, exit = edge+center+1.52;
   const reverse = i%2 === 1;
   const pedestrian = actor(path, stop, exit, 2.8+i*1.4, .82+i*.045, true, reverse);
   pedestrian.reverse = reverse;
   return pedestrian;
  });
  const actors = [...vehicles,...pedestrians], waiting = [];
  let holder = null;
  return {vehicles,pedestrians,step};

  function actor(path,stop,exit,progress,cruise,pedestrian,reverse=false) {
   const result = {path,stop,exit,progress,cruise,pedestrian,reverse,
    x:0,z:0,heading:0,speed:0,distance:0,visible:true,rest:0,
    state:pedestrian ? 'walk' : 'drive'};
   path.place(result,reverse);
   return result;
  }

  function step(dt) {
   if (!(dt > 0)) return;
   // The scene caps wall-time catch-up. Bound the step here for other callers.
   dt = Math.min(dt,.05);
   if (!holder && waiting.length) holder = waiting.shift();

   for (const person of actors) {
    const {path,pedestrian,reverse} = person;
    const stop = reverse ? path.length-person.exit : person.stop;
    const exit = reverse ? path.length-person.stop : person.exit;
    const movingState = pedestrian ? 'walk' : 'drive';

    if (person.rest > 0) {
     person.rest -= dt;
     if (person.rest <= 0) {
      person.reverse = !reverse;
      person.progress = 0;
      person.state = movingState;
     }
     continue;
    }

    const ownsCrossing = holder === person;
    const beforeGate = person.progress < exit;
    const gateDistance = Math.max(0,stop-person.progress);
    const braking = 2.5;
    const target = beforeGate && !ownsCrossing
     ? Math.min(person.cruise,Math.sqrt(2*braking*gateDistance))
     : person.cruise;
    const limit = beforeGate && !ownsCrossing ? stop : path.length;
    person.speed += Math.max(-braking*dt,Math.min(1.5*dt,target-person.speed));
    const movement = Math.min(person.speed*dt,Math.max(0,limit-person.progress));
    person.progress += movement;
    person.distance += movement;
    person.speed = movement/dt;

    if (ownsCrossing && person.progress >= exit) holder = null;
    if (!ownsCrossing && beforeGate && stop-person.progress < .001) {
     person.state = 'wait';
     if (!waiting.includes(person)) waiting.push(person);
    } else {
     person.state = ownsCrossing && person.progress < exit ? 'cross' : movingState;
    }

    path.place(person,reverse);
    person.visible = pedestrian || (person.progress > 1 && person.progress < path.length-1);
    if (person.progress >= path.length) {
     person.speed = 0;
     if (pedestrian) {
      person.rest = 2.2;
      person.state = 'rest';
     } else {
      person.progress = 0;
      path.place(person,false);
     }
    }
   }
  }
 }
 return {create};
})();
