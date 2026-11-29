// Uji asap: buka semua halaman, main 40 hari, gagal kalau ada error JS.
// Menyesuaikan cangkang living-world: view laporan dibuka dari HUD beranda,
// hari maju lewat skipDay internal (diekspos sebagai window.__T untuk tes),
// tab supply berakhir di armada supaya tombol servis tetap diuji.
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','dist','index.html'),'utf8')
 .replace("window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});","window.__T={get S(){return S},set S(v){S=v},newGame,simHour,skipDay};start({});");
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.ResizeObserver=class{constructor(f){this.f=f}observe(){}disconnect(){}};w.scrollTo=()=>{};w.onerror=(m,s,l,c,e)=>{console.log('ERR',m);process.exitCode=1};w.matchMedia=()=>({matches:true})}});
const w=dom.window,d=w.document,X=w.__T;
const errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=sel=>{const el=d.querySelector(sel);if(!el){console.log('missing',sel);process.exitCode=1;return}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
setTimeout(()=>{
 try{
  click('#account-gate [data-guest]');
  console.log(d.querySelector('#main').textContent.slice(0,200));
  const views=['home','bisnis','produksi','supply','sdm','keuangan','aset','riset','peta','event','misi','franchise','leaderboard','pengaturan'];
  for(const v of views){click(`[data-a=nav][data-v=${v}]`);console.log(v,d.querySelector('#main').textContent.length)}
  click('[data-a=nav][data-v=home]');click('[data-a=nav][data-v=laporan]');console.log('laporan',d.querySelector('#main').textContent.length);
  for(const t of ['over','biz','wil','eko']){click(`[data-a=tab][data-v=${t}]`);}
  click('[data-a=nav][data-v=home]');const town=d.querySelector('#townslot svg');X.skipDay();
  if(!town||town!==d.querySelector('#townslot svg')){process.exitCode=1;throw Error('Town SVG was replaced during dashboard refresh')};
  console.log('modal:',d.querySelector('#modal').textContent.slice(0,150));click('[data-a=close]');
  click('[data-a=nav][data-v=bisnis]');
  for(const t of ['op','up','menu','harga','lap']){click(`[data-a=tab][data-v=${t}]`);}
  click('[data-a=staffmodal]');click('[data-a=close]');click('[data-a=stockmodal]');click('[data-a=close]');click('[data-a=promo]');click('[data-a=hoursmodal]');click('[data-a=close]');
  click('[data-a=openbiz]');click('[data-a=buybiz][data-v=resto]');console.log('biz count after buy', d.querySelectorAll('[data-a=selbiz]').length);
  for(const v of ['keuangan']){click(`[data-a=nav][data-v=${v}]`);for(const t of ['sum','kas','lr','neraca','pinj'])click(`[data-a=tab][data-v=${t}]`)}
  click('[data-a=nav][data-v=riset]');click('[data-a=dores]');
  click('[data-a=nav][data-v=sdm]');click('[data-a=tab][data-v=rekrut]');click('[data-a=hire]');click('[data-a=train]');
  click('[data-a=nav][data-v=supply]');for(const t of ['rute','sup','armada'])click(`[data-a=tab][data-v=${t}]`);click('[data-a=servis]');
  click('[data-a=nav][data-v=aset]');for(const t of ['Properti','Kendaraan','Mesin','Lahan'])click(`[data-a=tab][data-v=${t}]`);
  click('[data-a=nav][data-v=event]');for(const t of ['event','eko','berita'])click(`[data-a=tab][data-v=${t}]`);
  click('[data-a=nav][data-v=misi]');for(const t of ['main','daily','ach'])click(`[data-a=tab][data-v=${t}]`);
  // run 40 days through the game's own day-close path
  click('[data-a=nav][data-v=home]');
  const town2=d.querySelector('#townslot svg');
  for(let i=0;i<40;i++){X.skipDay();if(town2!==d.querySelector('#townslot svg')){process.exitCode=1;throw Error('Town SVG was replaced on day '+(i+1))}click('[data-a=close]')}
  console.log(d.querySelector('#main').textContent.replace(/\s+/g,' '));
  click('[data-a=nav][data-v=laporan]');click('[data-a=tab][data-v=biz]');console.log(d.querySelector('#main').textContent.replace(/\s+/g,' ').slice(0,900));
  click('[data-a=nav][data-v=franchise]');console.log(d.querySelector('#main').textContent.replace(/\s+/g,' ').slice(0,300));
 }catch(e){console.log('EXC',e.stack)}
 console.log('errors',errs);process.exit(errs.length||process.exitCode?1:0);
},500);
