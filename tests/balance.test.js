// Uji balancing: 3 strategi x 1/7/30/90/180 hari, seed tetap.
// Gagal kalau ada stok negatif, selisih kas per jam, atau hasil tidak deterministik.
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','dist','index.html'),'utf8').replace("window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});","window.__T={get S(){return S},set S(v){S=v},newGame,simHour,worth,T,openCost,addBiz,capex,V};");
function run(seed,strategy,days){
 const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.ResizeObserver=class{observe(){}disconnect(){}};w.scrollTo=()=>{};w.matchMedia=()=>({matches:true})}});
 const w=dom.window,X=w.__T;
 w.Math.random=(()=>{let s=seed;return()=>{s=s*16807%2147483647;return(s-1)/2147483646}})();
 X.newGame(true);let S=X.S;S.seed=seed;S.wseed=seed%9999+1;
 const res={seed,strategy,days,minCash:S.cash,stockouts:0,negStock:0,mismatch:0,maxDebt:S.debt,levelAt:{}};
 for(let d=0;d<days;d++){
  // strategy actions at start of each day
  if(strategy==='ekspansi'&&d%5===0){const t=['gerobak','kios','warung','resto'][d/5%4],c=d%10?'sukamaju':'bandung',cost=X.openCost(t,c);if(S.cash>cost+20e6){X.capex(cost);X.addBiz(t,c,1)}}
  if(strategy==='utang'&&d===0){S.debt+=60e6;S.cash+=60e6}
  if(strategy==='utang'&&d%3===0){const t='resto',c='sukamaju',cost=X.openCost(t,c);if(S.cash>cost){X.capex(cost);X.addBiz(t,c,1)}}
  if(d===20){S.econ.daging*=1.25;S.econ.bumbu*=1.25} // syok harga
  const day0=S.day;
  for(let h=0;h<24;h++){
   const c0=S.cash,i0=S.today.inc,e0=S.today.exp,k0=S.today.capex,dd=S.day;
   X.simHour();
   const D=S.day===dd?S.today:S.hist[S.hist.length-1];
   const dc=S.cash-c0,acc=(D.inc-(S.day===dd?i0:i0))-(D.exp-e0)-(D.capex-k0);
   if(S.day===dd&&Math.abs(dc-acc)>1)res.mismatch++;
   if(S.inv.daging<-1e-6||S.inv.bumbu<-1e-6||S.inv.ag<-1e-6||S.biz.some(b=>b.stock<-1e-6))res.negStock++;
   res.minCash=Math.min(res.minCash,S.cash);
  }
  const Y=S.hist[S.hist.length-1];for(const b of S.biz)if(Y.biz[b.id]&&Y.biz[b.id].out)res.stockouts+=Y.biz[b.id].out;
  res.maxDebt=Math.max(res.maxDebt,S.debt);
 }
 const last7=S.hist.slice(-7),net=last7.reduce((a,d)=>a+d.inc-d.exp,0)/last7.length;
 Object.assign(res,{lvl:S.lvl,cash:Math.round(S.cash/1e6),worth:Math.round(X.worth()/1e6),net7:Math.round(net/1e5)/10,biz:S.biz.length});
 return res;
}
const out=[];
for(const strategy of['pasif','ekspansi','utang'])for(const days of[1,7,30,90,180]){out.push(run(12345,strategy,days))}
// determinism check
const a=run(777,'ekspansi',30),b=run(777,'ekspansi',30);
console.table(out.map(r=>({strategi:r.strategy,hari:r.days,lv:r.lvl,kas_jt:r.cash,kekayaan_jt:r.worth,laba7_jt:r.net7,bisnis:r.biz,kasMin_jt:Math.round(r.minCash/1e6),stokHabis:r.stockouts,stokNegatif:r.negStock,selisihKas:r.mismatch})));
const det=JSON.stringify(a)===JSON.stringify(b);console.log('deterministik:',det);
const bad=out.filter(r=>r.negStock||r.mismatch);if(bad.length||!det){console.error('GAGAL: invariant dilanggar');process.exit(1)}
