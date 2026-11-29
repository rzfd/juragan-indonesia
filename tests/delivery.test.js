const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');

const html = fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8').replace(
 "window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});",
 'window.testAPI={get state(){return S},set quiet(value){quiet=value},newGame,addBiz,logistics,cityDeliveries,homeCity,raining,logCost};'
);
const {window} = new JSDOM(html,{runScripts:'dangerously'});
const game = window.testAPI;
game.newGame(false);
const state = game.state, home = game.homeCity(), other = home==='bandung'?'cirebon':'bandung';
const [local] = state.biz;
const regional = game.addBiz('resto',other,1);
for (const shop of [local,regional]) {shop.stock=0;shop.target=80;shop.auto=false}
state.fleet = [{type:'motor',cond:100},{type:'pickup',cond:100}];
state.inv.ag = 400;
const baseline = game.cityDeliveries(home).cursor;
const cash = state.cash, costs = state.today.exp, moved = state.today.moved, seed = state.seed;

// The same two delivery windows, fleet capacities and weather modifiers still govern transfers.
game.logistics(6);
game.logistics(21);
assert.equal(game.cityDeliveries(home,baseline).events.length,0);
const rain = game.raining(state.day,7);
const motor = Math.min(local.target,Math.floor(200/14/.15*(rain?.8:1)));
const remainder = local.target-motor;
const deliveryCost = (motor*150*(1-.08*state.res.rantai)+remainder*game.logCost(local)+80*game.logCost(regional))*(rain?1.15:1);
game.logistics(7);
assert.equal(local.stock,80);
assert.equal(regional.stock,80);
assert.equal(state.inv.ag,240);
assert.equal(state.today.moved-moved,160*.15);
assert(Math.abs(cash-state.cash-deliveryCost)<1e-6);
assert(Math.abs(state.today.exp-costs-deliveryCost)<1e-6);
assert.equal(state.seed,seed);

const receipt = game.cityDeliveries(home,baseline);
assert.equal(receipt.events[0].kind,'motor');
assert.equal(receipt.events[0].portions,motor);
assert.equal(receipt.events[0].businessId,local.id);
assert.equal(receipt.events[0].hour,7);
if (remainder) {
 assert.equal(receipt.events[1].kind,'regional');
 assert.equal(receipt.events[1].portions,remainder);
} else assert.equal(receipt.events.length,1);
const incoming = game.cityDeliveries(other,baseline);
assert.equal(incoming.events.length,1);
assert.equal(incoming.events[0].sourceCity,home);
assert.equal(incoming.events[0].portions,80);
assert.equal(game.cityDeliveries(home,receipt.cursor).events.length,0);
assert.equal(game.cityDeliveries(home).events.length,0);

// No eligible vehicle means no false courier, even when automatic suppliers provide stock.
state.fleet.forEach(vehicle=>vehicle.cond=19);
regional.stock=0;
regional.auto=true;
game.logistics(20);
assert.equal(regional.stock,48);
assert.equal(game.cityDeliveries(other,incoming.cursor).events.length,0);
assert.equal(state.inv.ag,240);
regional.auto=false;

state.fleet[0].cond=100;
game.quiet=true;
local.stock=0;
game.logistics(20);
assert(local.stock>0);
assert.equal(game.cityDeliveries(home,incoming.cursor).events.length,0);
game.quiet=false;

const oldest = game.cityDeliveries(home).cursor;
for (let i=0;i<40;i++) {
 state.inv.ag=100;
 local.stock=0;
 game.logistics(7);
}
const bounded = game.cityDeliveries(home,oldest);
assert.equal(bounded.events.length,32);
assert.equal(bounded.events[0].id,bounded.cursor-31);
assert(!JSON.stringify(state).includes('sourceCity'));
game.newGame(false);
assert.equal(game.cityDeliveries(home,oldest).events.length,0);
assert.equal(game.cityDeliveries(home).cursor,bounded.cursor);
window.close();
console.log('Fleet receipts, delivery costs, transfer filters and feed bounds passed');
