const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname,'../src/world-traffic.js'),'utf8');
const street = vm.runInNewContext(source+'\nWorldTraffic.create(1.85,-1.85);');
const {vehicles,pedestrians} = street;
const actors = [...vehicles,...pedestrians];
const states = actors.map(()=>new Set());
const headings = new Set();
const previous = actors.map(actor=>actor.distance);

street.step(0);
assert(actors.every((actor,i)=>actor.distance===previous[i]));

for (let frame=0;frame<120*60;frame++) {
 street.step(frame%2 ? 1/58 : 1/62);
 assert(actors.filter(actor=>actor.state==='cross').length<=1,'junction reservation must be exclusive');

 for (const [i,actor] of actors.entries()) {
  states[i].add(actor.state);
  assert(Number.isFinite(actor.x) && Number.isFinite(actor.z) && Number.isFinite(actor.heading));
  assert(actor.distance >= previous[i] && actor.speed <= actor.cruise+.001);
  if (actor.state==='rest') assert.equal(actor.speed,0);
  previous[i] = actor.distance;
 }
 if (vehicles[0].state==='cross') headings.add(vehicles[0].heading);

 for (let a=0;a<vehicles.length;a++) for (let b=a+1;b<vehicles.length;b++) {
  const first=vehicles[a], second=vehicles[b];
  if (!first.visible || !second.visible) continue;
  const gap = Math.hypot(first.x-second.x,first.z-second.z);
  assert(gap>=1.25,'visible vehicles should keep a car-length gap');
 }

 for (const vehicle of vehicles) for (const person of pedestrians) {
  const gap = Math.hypot(vehicle.x-person.x,vehicle.z-person.z);
  assert(gap>=.8,'vehicles must yield to pedestrians');
 }
}
assert(headings.size>=8,'the turning route should change heading through the junction');
for (const [i,seen] of states.entries()) {
 for (const state of i<vehicles.length ? ['drive','wait','cross'] : ['walk','wait','cross','rest']) {
  assert(seen.has(state),'actor '+i+' should reach '+state);
 }
 assert(actors[i].distance>=20,'the wait queue must keep all routes moving');
}
console.log('Traffic routes, yielding, pedestrian states and queue progress passed');
