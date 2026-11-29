{
const VER=3;let KEY='juragan-indonesia-v3';
/*@@ASSETS@@*/

const $=s=>document.querySelector(s);
const fmt=n=>Math.round(n).toLocaleString('id-ID');
const rp=n=>(n<0?'-':'')+'Rp '+fmt(Math.abs(n));
const rps=n=>{const a=Math.abs(n),s=n<0?'-':'';if(a>=1e9)return s+'Rp '+(a/1e9).toFixed(2).replace('.',',')+' M';if(a>=1e6)return s+'Rp '+(a/1e6).toFixed(a>=1e8?0:1).replace('.',',')+' jt';if(a>=1e3)return s+'Rp '+Math.round(a/1e3)+' rb';return s+'Rp '+Math.round(a)};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pick=a=>a[Math.floor(rand()*a.length)];
const ri=(a,b)=>a+Math.floor(rand()*(b-a+1));

/* ---------- data ---------- */
const T={
 resto:{n:'Restoran Ayam Goreng',sh:'Resto Ayam',cat:'Kuliner',kind:'shop',cost:60e6,base:22,cap:14,ref:22000,unit:'porsi',hours:[10,22],slots:4,roles:['Koki','Pelayan','Kasir'],opex:350e3,cogs:0},
 kopi:{n:'Warung Kopi',sh:'Warung Kopi',cat:'Kuliner',kind:'shop',cost:35e6,base:20,cap:10,ref:18000,unit:'gelas',hours:[7,22],slots:3,roles:['Koki','Pelayan','Kasir'],opex:200e3,cogs:.35},
 mini:{n:'Minimarket',sh:'Minimarket',cat:'Retail',kind:'shop',cost:80e6,base:30,cap:18,ref:45000,unit:'transaksi',hours:[7,22],slots:3,roles:['Kasir','Pelayan'],opex:500e3,cogs:.76},
 karaoke:{n:'Game Center',sh:'Game Center',cat:'Hiburan',kind:'shop',cost:120e6,base:2.2,cap:3,ref:85000,unit:'jam room',hours:[14,24],slots:3,roles:['Pelayan','Kasir'],opex:600e3,cogs:.2},
 ternak:{n:'Peternakan Ayam',sh:'Peternakan Ayam',cat:'Produksi',kind:'ternak',cost:70e6,hours:[5,21],slots:3,roles:['Peternak','Operator'],opex:300e3},
 pabrik:{n:'Pabrik Olahan',sh:'Pabrik',cat:'Produksi',kind:'pabrik',cost:150e6,hours:[6,22],slots:4,roles:['Operator'],opex:700e3},
 kios:{n:'Kios Kelontong',sh:'Kios',cat:'Retail',kind:'shop',cost:20e6,base:14,cap:8,ref:25000,unit:'transaksi',hours:[6,22],slots:1,roles:['Kasir','Pelayan'],opex:80e3,cogs:.72},
 warung:{n:'Warung Nasi',sh:'Warung Nasi',cat:'Kuliner',kind:'shop',cost:30e6,base:18,cap:9,ref:15000,unit:'porsi',hours:[6,21],slots:2,roles:['Koki','Pelayan','Kasir'],opex:150e3,cogs:.42},
 sapi:{n:'Peternakan Sapi',sh:'Sapi Perah',cat:'Produksi',kind:'farm',cost:110e6,hours:[5,19],slots:3,roles:['Peternak','Operator'],opex:400e3},
 gerobak:{n:'Gerobak Tahu Bulat',sh:'Tahu Bulat',cat:'Kuliner',kind:'shop',cost:12e6,base:16,cap:9,ref:10000,unit:'porsi',hours:[9,21],slots:1,roles:['Koki','Kasir','Pelayan'],opex:60e3,cogs:.4},
 bianglala:{n:'Bianglala',sh:'Bianglala',cat:'Hiburan',kind:'shop',cost:200e6,base:22,cap:28,ref:25000,unit:'tiket',hours:[15,24],slots:3,roles:['Pelayan','Kasir','Operator'],opex:900e3,cogs:.08}
};
const CURVE={
 Kuliner:[0,0,0,0,0,0,0,.12,.2,.18,.15,.35,.55,.45,.2,.15,.2,.35,.5,.5,.35,.2,.08,0],
 Retail:[0,0,0,0,0,0,0,.18,.25,.25,.22,.25,.3,.28,.25,.25,.3,.4,.45,.42,.35,.25,.12,0],
 Hiburan:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,.3,.3,.4,.5,.6,.9,1,1,.9,.7]
};
const MENU={
 resto:[{id:'ori',n:'Ayam Goreng Original',d:1,p:1,c:0},{id:'geprek',n:'Ayam Geprek Sambal',d:1.08,p:1,c:3e6},{id:'paket',n:'Paket Nasi + Es Teh',d:1.04,p:1.12,c:5e6},{id:'madu',n:'Ayam Bakar Madu',d:1.1,p:1.08,c:8e6,req:1},{id:'keluarga',n:'Paket Keluarga',d:1.06,p:1.15,c:12e6,req:2}],
 kopi:[{id:'tubruk',n:'Kopi Tubruk',d:1,p:1,c:0},{id:'susu',n:'Es Kopi Susu Gula Aren',d:1.12,p:1,c:3e6},{id:'roti',n:'Roti Bakar',d:1.05,p:1.08,c:4e6},{id:'manual',n:'Manual Brew',d:1.03,p:1.15,c:7e6,req:2}],
 mini:[{id:'sembako',n:'Sembako',d:1,p:1,c:0},{id:'snack',n:'Rak Snack dan Minuman',d:1.08,p:1,c:6e6},{id:'frozen',n:'Freezer Frozen Food',d:1.05,p:1.06,c:9e6},{id:'tagihan',n:'Pojok Bayar Tagihan',d:1.1,p:1,c:12e6,req:1}],
 kios:[{id:'dasar',n:'Kebutuhan Harian',d:1,p:1,c:0},{id:'pulsa',n:'Pulsa dan Token',d:1.1,p:1,c:2e6},{id:'es',n:'Kulkas Minuman',d:1.06,p:1.05,c:3e6}],
 warung:[{id:'nasi',n:'Nasi Rames',d:1,p:1,c:0},{id:'soto',n:'Soto Ayam',d:1.08,p:1.05,c:3e6},{id:'paket',n:'Paket Makan Siang',d:1.05,p:1.12,c:5e6,req:1}],
 gerobak:[{id:'ori',n:'Tahu Bulat Original',d:1,p:1,c:0},{id:'pedas',n:'Bumbu Balado',d:1.08,p:1,c:1e6},{id:'jumbo',n:'Tahu Jumbo',d:1,p:1.15,c:2e6}],
 bianglala:[{id:'std',n:'Tiket Reguler',d:1,p:1,c:0},{id:'malam',n:'Lampu Malam',d:1.12,p:1,c:15e6},{id:'vip',n:'Kabin VIP',d:1,p:1.2,c:25e6,req:2}],
 karaoke:[{id:'std',n:'Arcade Standar',d:1,p:1,c:0},{id:'vip',n:'Rumah Hantu',d:1.05,p:1.25,c:20e6},{id:'snackbar',n:'Snack Bar',d:1.05,p:1.05,c:6e6},{id:'ultah',n:'Paket Ulang Tahun',d:1.12,p:1,c:10e6,req:2}]
};
const RECIPE={ag:{n:'Ayam goreng untuk restoran',d:.12,b:.035,price:0},ng:{n:'Nugget beku (dijual grosir)',d:.05,b:.01,price:4500}};
const REG={
 jabar:{n:'Jawa Barat',lv:1,bb:[352,325,545,420]},
 jateng:{n:'Jawa Tengah',lv:6,bb:[515,325,700,425]},
 jatim:{n:'Jawa Timur',lv:12,bb:[680,330,885,430]},
 bali:{n:'Bali',lv:30,bb:[860,365,955,430]},
 sumatera:{n:'Sumatera',lv:40,bb:[25,50,365,345]}
};
const CITY={
 sukamaju:{n:'Kota Sukamaju',r:'jabar',x:388,y:364,beli:4,komp:4,rent:1.1},
 gladong:{n:'Kota Gladong',r:'jabar',x:440,y:347,beli:5,komp:5,rent:1.4},
 bogor:{n:'Kota Bogor',r:'jabar',x:414,y:392,beli:4,komp:3,rent:1.2},
 bandung:{n:'Kota Bandung',r:'jabar',x:468,y:395,beli:5,komp:4,rent:1.3},
 cirebon:{n:'Kota Cirebon',r:'jabar',x:508,y:353,beli:3,komp:2,rent:.9},
 tegal:{n:'Kota Tegal',r:'jateng',x:548,y:352,beli:3,komp:2,rent:.8},
 purwokerto:{n:'Purwokerto',r:'jateng',x:566,y:388,beli:2,komp:1,rent:.7},
 semarang:{n:'Kota Semarang',r:'jateng',x:607,y:347,beli:4,komp:3,rent:1},
 solo:{n:'Kota Solo',r:'jateng',x:636,y:392,beli:3,komp:3,rent:.9},
 madiun:{n:'Kota Madiun',r:'jatim',x:700,y:378,beli:2,komp:1,rent:.7},
 kediri:{n:'Kota Kediri',r:'jatim',x:724,y:400,beli:3,komp:2,rent:.8},
 surabaya:{n:'Kota Surabaya',r:'jatim',x:770,y:356,beli:5,komp:5,rent:1.3},
 malang:{n:'Kota Malang',r:'jatim',x:772,y:405,beli:4,komp:3,rent:1},
 singaraja:{n:'Singaraja',r:'bali',x:895,y:384,beli:3,komp:2,rent:.9},
 denpasar:{n:'Kota Denpasar',r:'bali',x:910,y:410,beli:5,komp:4,rent:1.4},
 medan:{n:'Kota Medan',r:'sumatera',x:95,y:100,beli:4,komp:4,rent:1.1},
 pekanbaru:{n:'Pekanbaru',r:'sumatera',x:190,y:170,beli:3,komp:2,rent:.85},
 padang:{n:'Kota Padang',r:'sumatera',x:140,y:225,beli:3,komp:3,rent:.9},
 palembang:{n:'Palembang',r:'sumatera',x:285,y:290,beli:4,komp:3,rent:1}
};
const A={
 kos:{n:'Hotel',cat:'Properti',cost:90e6,d:'10 kamar per level, sewa Rp 55 rb per kamar per hari'},
 gudang:{n:'Gudang Distribusi',cat:'Properti',cost:100e6,d:'Kapasitas 12.000 kg per level'},
 lahan:{n:'Lahan Kebun',cat:'Lahan',cost:60e6,d:'2 ha, panen sayur sekitar 90 kg per hari'},
 goreng:{n:'Mesin Penggorengan Otomatis',cat:'Mesin',cost:45e6,d:'Output pabrik +20%',one:1},
 inkubator:{n:'Inkubator Ayam',cat:'Mesin',cost:40e6,d:'Output peternakan +20%',one:1},
 freezer:{n:'Freezer Industri',cat:'Mesin',cost:30e6,d:'Kapasitas gudang +6.000 kg'}
};
const V={motor:{n:'Kurir Motor',cap:200,cost:12e6,local:1},pickup:{n:'Pickup',cap:1000,cost:35e6},truk:{n:'Truk Box',cap:5000,cost:120e6}};
const RES={
 ops:{n:'Manajemen Operasional',max:5,req:{},fx:'+3 slot karyawan dan +2% efisiensi tim per level',col:0},
 auto:{n:'Otomatisasi Operasional',max:5,req:{ops:1},fx:'+6% efisiensi semua bisnis per level',col:1},
 eff:{n:'Efisiensi Produksi',max:5,req:{ops:1},fx:'+10% output peternakan dan pabrik per level',col:1},
 rantai:{n:'Rantai Pasok',max:5,req:{auto:1},fx:'-8% biaya logistik dan harga supplier per level',col:2},
 mkt:{n:'Marketing',max:5,req:{auto:1},fx:'+5% permintaan pelanggan per level',col:2},
 menu:{n:'Pengembangan Menu',max:3,req:{eff:1},fx:'Membuka item menu dan layanan baru',col:2},
 fr:{n:'Franchise',max:3,req:{ops:3},lv:30,fx:'Membuka 5 slot franchise per level',col:3}
};
const SEASONS=[
 {n:'Ramadan',s:20,e:34,d:'Permintaan kuliner sore dan malam naik 40%, siang turun 30%.',mod:(c,h)=>c==='Kuliner'?(h>=17?1.4:h>=8&&h<16?.7:1.1):1},
 {n:'Lebaran',s:34,e:37,d:'Kuliner dan retail naik 60%, hiburan naik 20%.',mod:c=>c==='Kuliner'||c==='Retail'?1.6:c==='Hiburan'?1.2:1},
 {n:'Libur Sekolah',s:60,e:74,d:'Hiburan naik 30%, kuliner naik 10%.',mod:c=>c==='Hiburan'?1.3:c==='Kuliner'?1.1:1},
 {n:'Harbolnas',s:90,e:92,d:'Belanja retail naik 50%.',mod:c=>c==='Retail'?1.5:1},
 {n:'Tahun Baru',s:116,e:121,d:'Hiburan naik 50%, kuliner naik 20%.',mod:c=>c==='Hiburan'?1.5:c==='Kuliner'?1.2:1}
];
const RANKS=[['Pedagang',1,10],['Juragan',11,25],['Manajer',26,40],['Pengusaha',41,60],['Konglomerat',61,80],['Business Empire',81,100]];
const RIVALS=[['Juragan Sentosa',86,12.4e9],['Nusantara Group',83,10.8e9],['Sukses Bersama',80,9.7e9],['Dapur Sejahtera',61,4.2e9],['Toko Rame Jaya',48,2.1e9],['Kopi Kita Group',35,1.2e9],['Mitra Tani Makmur',28,7.4e8],['Warung Berkah',22,4.6e8],['Rasa Nusantara',19,3.1e8]];
const NAMES=[['Pak Bowo','m'],['Mas Dika','m'],['Mbak Sari','f'],['Pak Andi','m'],['Bu Rina','f'],['Mas Joko','m'],['Mbak Wulan','f'],['Pak Darto','m'],['Bu Ani','f'],['Mas Yoga','m'],['Mbak Fitri','f'],['Pak Slamet','m'],['Mas Rizki','m'],['Mbak Ayu','f'],['Pak Hendra','m'],['Bu Yanti','f'],['Mas Bayu','m'],['Mbak Indah','f'],['Pak Udin','m'],['Mas Fajar','m'],['Mbak Nisa','f'],['Bu Tuti','f'],['Pak Gito','m'],['Mas Arif','m'],['Mbak Rara','f'],['Pak Harun','m'],['Bu Sum','f'],['Mas Eko','m']];
const ROLES=['Koki','Pelayan','Kasir','Operator','Peternak','Manajer'];
const ROLECOL={Koki:'#ffffff',Pelayan:'#f28c28',Kasir:'#2f7fe6',Operator:'#5d6d7e',Peternak:'#7a8f3a',Manajer:'#1f9d55'};
const SKIN=['#f4cba3','#e3ad80','#c98e60','#a56b43'],HAIR=['#2b1d14','#4a2f1f','#141414','#6b4a2f'];

/* ---------- state ---------- */
let S=null,quiet=false,pDown=false;
const U={view:'home',biz:null,btab:'op',bf:'Semua',ftab:'sum',atab:'Properti',stab:'armada',sdm:null,sdmTab:'tim',sf:'all',reg:'jabar',city:'sukamaju',etab:'event',mtab:'main',ltab:'lb',rtab:'over',res:'auto',hd:'today',modal:null,ob:'sukamaju'};
const nid=()=>'x'+(S.uid++);
const newDay=()=>({day:0,inc:0,exp:0,capex:0,cust:0,cat:{},ecat:{},biz:{},moved:0,train:0,promo:0,serv:0,claimed:{}});
const bizById=id=>S.biz.find(b=>b.id===id);
const staffById=id=>S.staff.find(s=>s.id===id);
const staffOf=b=>S.staff.filter(s=>s.biz===b.id);
const bs=b=>S.today.biz[b.id]||(S.today.biz[b.id]={rev:0,cost:0,cust:0,lost:0,cap:0,made:0,out:0,sup:0});
const need=l=>Math.round(300*Math.pow(l,1.3)/10)*10;
const rankOf=l=>RANKS.find(r=>l>=r[1]&&l<=r[2])||RANKS[5];
const maxStaff=()=>10+3*S.res.ops;
const maxE=()=>120;
const hasM=t=>S.assets.some(a=>a.type===t);
const hasFx=k=>S.fx.some(f=>f.k===k);
const cyc=d=>((d-1)%120)+1;
const seasonAt=d=>SEASONS.find(s=>cyc(d)>=s.s&&cyc(d)<s.e);
const compOf=c=>clamp(CITY[c].komp+((S.komp||{})[c]||0),1,5);
const regOpen=r=>S.lvl>=REG[r].lv;
const isOpen=(b,h)=>h>=b.hours[0]&&h<b.hours[1];
const gCap=()=>S.assets.filter(a=>a.type==='gudang').reduce((s,a)=>s+12000*a.lvl,0)+S.assets.filter(a=>a.type==='freezer').length*6000||3000;
const gUsed=()=>S.inv.daging+S.inv.bumbu+S.inv.ag*.15;
const gFree=()=>Math.max(0,gCap()-gUsed());
const homeCity=()=>(S.assets.find(a=>a.type==='gudang')||{}).city||'sukamaju';
const porsiPrice=()=>Math.round(12500*(S.econ.daging/30000)*(1-.08*S.res.rantai));
const bumbuPrice=()=>Math.round(S.econ.bumbu*(hasFx('bumbu')?1.2:1)*(1-.08*S.res.rantai));
const supMod=()=>(1-.04*S.res.rantai)*(1+(S.econ.infl-2.8)*.02);
const clock=()=>String(S.hour).padStart(2,'0')+':00';

function menuMult(b){const own=(MENU[b.type]||[]).filter(m=>b.menu.includes(m.id));return{d:own.reduce((a,m)=>a*m.d,1),p:own.reduce((a,m)=>a*m.p,1),items:own.length}}
function effOf(s,type){let e=(s.spd+s.qual+s.svc)/300;if(T[type].roles.includes(s.role))e*=1.1;if(s.role==='Manajer')e*=1.05;if(s.stam<25)e*=.55;return e}
function staffEff(b){const t=T[b.type],sum=staffOf(b).reduce((a,s)=>a+effOf(s,b.type),0);return(.25+.9*sum/t.slots)*(1+.06*S.res.auto)*(1+.02*S.res.ops)}
function avgQual(b){const st=staffOf(b);return st.length?st.reduce((a,s)=>a+s.qual,0)/st.length/100:.3}
function evMult(cat,h){const s=seasonAt(S.day);let m=s?s.mod(cat,h):1;if(raining())m*=cat==='Hiburan'?.75:.85;if(hasFx('fest')&&cat==='Kuliner')m*=1.2;return m}
function priceF(b){return clamp(Math.pow(1/b.price,1.6),.2,2.5)}
function demandHour(b,h){const t=T[b.type],c=CITY[b.city];return t.base*Math.pow(b.lvl,.85)*CURVE[t.cat][h]*Math.pow(c.beli/3,.8)*(1.15-.07*compOf(b.city))*(.5+b.rep/100)*priceF(b)*menuMult(b).d*(b.promo>0?1.3:1)*evMult(t.cat,h)*(1+.05*S.res.mkt)*(S.econ.beli/100)*(.85+rand()*.3)}
function capHour(b,lvl){const t=T[b.type];return t.cap*(1+.6*((lvl||b.lvl)-1))*staffEff(b)}
function prodRate(b,lvl){const l=lvl||b.lvl;if(b.type==='sapi')return 10*Math.pow(l,.9)*staffEff(b)*(1+.1*S.res.eff);if(b.type==='ternak')return 4*Math.pow(l,.9)*staffEff(b)*(1+.1*S.res.eff)*(hasM('inkubator')?1.2:1);return 30*Math.pow(l,.9)*staffEff(b)*(1+.1*S.res.eff)*(hasM('goreng')?1.2:1)}
function agTarget(){return S.biz.filter(b=>b.type==='resto').reduce((a,b)=>a+b.target,0)*1.5}
function upCost(b){return Math.round(T[b.type].cost*.5*b.lvl*CITY[b.city].rent/1e5)*1e5}
function openCost(t,c){return Math.round(T[t].cost*CITY[c].rent/1e5)*1e5}
function dfac(c){const h=homeCity();return c===h?1:CITY[c].r===CITY[h].r?1.6:2.6}
function logCost(b){return 260*dfac(b.city)*(1-.08*S.res.rantai)*(S.routeOpt>0?.8:1)}
function invValue(){return S.inv.daging*25000+S.inv.bumbu*20000+S.inv.ag*3000}
function assetValue(){return S.biz.reduce((a,b)=>a+b.inv*.7,0)+S.assets.reduce((a,x)=>a+x.inv*.75,0)+S.fleet.reduce((a,v)=>a+V[v.type].cost*.7*v.cond/100,0)+invValue()}
function worth(){return S.cash+assetValue()-S.debt}

/* ---------- money ---------- */
function inc(a,cat,b){const D=S.today;S.cash+=a;D.inc+=a;D.cat[cat]=(D.cat[cat]||0)+a;if(b)bs(b).rev+=a;S.total.inc+=a;addXp(a/10000)}
function exp(a,cat,b){const D=S.today;S.cash-=a;D.exp+=a;D.ecat[cat]=(D.ecat[cat]||0)+a;if(b)bs(b).cost+=a;S.total.exp+=a}
function capex(a){S.cash-=a;S.today.capex+=a;S.total.capex+=a}
function pay(a){if(S.cash<a){toast('Kas tidak cukup, butuh '+rps(a),'bad');return false}return true}
function useE(n){if(S.energy<n){toast('Energi kurang, butuh '+n+' energi','bad');return false}return true}
function addXp(x){S.xp+=x;while(S.xp>=need(S.lvl)&&S.lvl<100){S.xp-=need(S.lvl);S.lvl++;S.gems+=25;S.energy=maxE();if(!quiet){toast('Naik level! Sekarang Lv '+S.lvl+' (+25 permata)','good');for(const r in REG)if(REG[r].lv===S.lvl)news('Wilayah '+REG[r].n+' kini terbuka untuk ekspansi!','good',1);if(S.lvl===30)news('Riset Franchise bisa dibuka sekarang.','good',1)}}}

/* ---------- builders ---------- */
function mkStaff(nm,g,role,lvl,spd,qual,svc,biz){const avg=(spd+qual+svc)/3;return{id:nid(),name:nm,g,role,lvl,spd,qual,svc,stam:100,sal:Math.round((60e3+lvl*12e3+(avg-60)*1200)/5e3)*5e3,biz:biz||null,sk:ri(0,3),hc:ri(0,3),hs:ri(0,2)}}
function addBiz(type,city,lvl,o={}){const t=T[type];let inv=openCost(type,city);const b={id:nid(),type,city,lvl:1,price:1,rep:o.rep||72,stock:0,target:0,hours:[...t.hours],promo:0,menu:MENU[type]?[MENU[type][0].id]:[],recipe:'auto',paused:false,auto:true,short:false,inv:0};for(let l=1;l<lvl;l++){b.lvl=l;inv+=upCost(b)}b.lvl=lvl;b.inv=inv;if(type==='resto'){b.target=Math.round(90*Math.pow(lvl,.85)/10)*10;b.stock=b.target}if(o.menu)b.menu=o.menu;b.no=S.biz.filter(x=>x.type===type&&x.city===city).length+1;b.tile=o.tile||null;S.biz.push(b);if(!b.tile&&typeof freeTile==='function')b.tile=freeTile(city);return b}
function genCands(){const used=new Set(S.staff.map(s=>s.name));const pool=NAMES.filter(n=>!used.has(n[0]));S.cands=[];for(let i=0;i<5&&pool.length;i++){const k=ri(0,pool.length-1),[nm,g]=pool.splice(k,1)[0],l=ri(1,3),base=44+l*5;S.cands.push(mkStaff(nm,g,pick(ROLES),l,base+ri(0,22),base+ri(0,22),base+ri(0,22)))}}

function newGame(mid){
 S={v:VER,uid:1,day:mid?15:1,hour:8,lvl:mid?24:1,xp:mid?12450:0,cash:mid?185.62e6:120e6,gems:mid?3450:200,energy:120,rp:mid?1200:200,speed:1,run:true,name:'Juragan Muda Group',biz:[],staff:[],cands:[],inv:{daging:mid?96:0,bumbu:mid?28:30,ag:mid?800:0},fleet:[],assets:[],debt:mid?40e6:0,res:{ops:mid?2:0,auto:mid?2:0,eff:mid?2:0,rantai:mid?1:0,mkt:mid?2:0,menu:mid?1:0,fr:0},active:null,econ:{daging:30000,bumbu:22000,beli:100,infl:2.8},eh:[],fx:[],komp:{},routeOpt:0,news:[],claimed:{},cnt:{cust:0},hist:[],today:null,total:{inc:0,exp:0,capex:0},fr:[],rivals:RIVALS.map(r=>({n:r[0],lv:r[1],w:r[2]})),set:{toast:true,autoBumbu:true,sellSurplus:true,reserve:250,mute:true,vol:{amb:.4,mus:.3,sfx:.6}},saved:null,seed:1+Math.floor(Math.random()*2147483645),wseed:1+Math.floor(Math.random()*9999),tut:{step:mid?1:0},lastTs:Date.now()};
 S.today=newDay();
 if(mid){
  const r=addBiz('resto','sukamaju',4,{rep:82,menu:['ori','geprek']}),k=addBiz('kopi','sukamaju',2,{menu:['tubruk','susu']}),m=addBiz('mini','bandung',3,{menu:['sembako','snack']}),te=addBiz('ternak','cirebon',3),p=addBiz('pabrik','cirebon',2),ka=addBiz('karaoke','gladong',1,{rep:70});
  const L=[['Pak Bowo','m','Koki',5,85,95,90,r],['Mas Dika','m','Pelayan',4,80,78,85,r],['Mbak Sari','f','Kasir',4,82,80,88,r],['Mbak Wulan','f','Koki',3,75,82,78,k],['Mas Yoga','m','Kasir',2,70,66,72,k],['Bu Rina','f','Kasir',3,78,70,80,m],['Mas Joko','m','Pelayan',2,72,65,70,m],['Pak Darto','m','Peternak',3,70,80,62,te],['Pak Slamet','m','Peternak',2,68,72,56,te],['Pak Andi','m','Operator',3,78,80,65,p],['Mas Rizki','m','Operator',2,70,74,60,p],['Mbak Ayu','f','Pelayan',2,70,68,82,ka]];
  for(const x of L)S.staff.push(mkStaff(x[0],x[1],x[2],x[3],x[4],x[5],x[6],x[7].id));
  S.fleet=[{id:nid(),type:'truk',cond:92},{id:nid(),type:'pickup',cond:100},{id:nid(),type:'truk',cond:65},{id:nid(),type:'motor',cond:88}];
  S.assets=[{id:nid(),type:'gudang',lvl:2,city:'sukamaju',inv:160e6},{id:nid(),type:'kos',lvl:2,city:'sukamaju',occ:16,inv:144e6},{id:nid(),type:'lahan',ha:2,city:'cirebon',inv:60e6}];
 }else{
  const r=addBiz('resto','sukamaju',1,{rep:65});
  S.staff.push(mkStaff('Pak Bowo','m','Koki',1,58,62,55,r.id),mkStaff('Mbak Sari','f','Kasir',1,55,52,60,r.id));
  S.fleet=[{id:nid(),type:'pickup',cond:100}];
  S.assets=[{id:nid(),type:'gudang',lvl:1,city:'sukamaju',inv:100e6}];
 }
 genCands();
 if(mid){
  const keep={cash:S.cash,xp:S.xp,lvl:S.lvl,gems:S.gems,rp:S.rp,energy:S.energy,inv:{...S.inv}};
  quiet=true;for(let i=0;i<7*24;i++)simHour();quiet=false;
  Object.assign(S,keep);S.total={inc:0,exp:0,capex:0};S.cnt.cust=0;S.news=[];S.fx=[];S.komp={};
  for(const b of S.biz)if(b.type==='resto')b.stock=b.target;
  S.fleet[0].cond=92;S.fleet[1].cond=100;S.fleet[2].cond=65;S.fleet[3].cond=88;
 }
 ensureTiles();S.lastTs=Date.now();
 const se=seasonAt(S.day);
 news('Selamat datang, Juragan! Kelola bisnismu, ekspansi ke kota lain, dan jadilah Business Empire.','good');
 if(se)news('Event musiman '+se.n+' sedang berlangsung: '+se.d,'or');
}

/* ---------- simulation ---------- */
function simHour(){
 const h=S.hour,D=S.today;
 for(const b of S.biz){
  const t=T[b.type],st=bs(b),open=isOpen(b,h);
  if(!open)continue;
  if(t.kind==='shop'){
   const dm=demandHour(b,h),cap=capHour(b);let sv=Math.min(dm,cap),out=false;
   sv=Math.floor(sv)+(rand()<sv%1?1:0);
   if(b.type==='resto'){if(b.stock<sv){sv=Math.max(0,Math.floor(b.stock));out=true;st.out++}b.stock-=sv}
   const mm=menuMult(b),rev=sv*t.ref*b.price*mm.p;
   if(rev>0)inc(rev,'Penjualan',b);
   if(t.cogs&&rev>0)exp(rev*t.cogs*supMod(),'Bahan Baku',b);
   st.cust+=sv;st.lost+=Math.max(0,Math.round(dm-sv));st.cap+=cap;D.cust+=sv;S.cnt.cust+=sv;
   const tgt=clamp(50+38*avgQual(b)+mm.items*2+(b.promo>0?3:0)-Math.max(0,b.price-1)*40,20,99);
   b.rep=clamp(b.rep+(tgt-b.rep)*.02-(out?.8:0),5,100);
  }else if(t.kind==='ternak'){
   const kg=prodRate(b);exp(kg*11000*(S.econ.daging/30000),'Bahan Baku',b);
   const into=Math.min(kg,gFree());S.inv.daging+=into;st.made+=kg;st.cap+=kg;
   if(kg>into)inc((kg-into)*S.econ.daging*.7,'Penjualan Pasar',b);
  }else if(t.kind==='farm'){
   const q=prodRate(b);exp(q*3500,'Bahan Baku',b);inc(q*9000*(.95+rand()*.1),'Penjualan Susu',b);st.made+=q;st.cap+=q;
  }else if(t.kind==='pabrik'){
   if(b.paused)continue;
   const rate=prodRate(b),r=b.recipe==='auto'?(S.inv.ag<agTarget()?'ag':'ng'):b.recipe,R=RECIPE[r];
   let u=Math.floor(Math.max(0,Math.min(rate,S.inv.daging/R.d,S.inv.bumbu/R.b)));
   b.short=u<rate*.5;b.cur=r;
   S.inv.daging-=u*R.d;S.inv.bumbu-=u*R.b;
   if(r==='ag')S.inv.ag+=u;else if(u)inc(u*R.price*(S.econ.daging/30000),'Penjualan Grosir',b);
   if(u)exp(u*600,'Operasional',b);
   st.made+=u;st.cap+=rate;if(r==='ag')st.ag=(st.ag||0)+u;else st.ng=(st.ng||0)+u;
  }
 }
 if(h===21&&S.set.sellSurplus&&S.inv.daging>S.set.reserve){const q=S.inv.daging-S.set.reserve;S.inv.daging=S.set.reserve;inc(q*S.econ.daging*.85,'Penjualan Pasar',S.biz.find(b=>b.type==='ternak'))}
 if(S.set.autoBumbu&&S.inv.bumbu<20&&S.biz.some(b=>b.type==='pabrik'))buyBumbu(60,true);
 logistics(h);
 for(const s of S.staff){const b=bizById(s.biz);if(b&&isOpen(b,h)&&!(b.type==='pabrik'&&b.paused))s.stam=Math.max(0,s.stam-(5.2-s.lvl*.2));else s.stam=Math.min(100,s.stam+7)}
 for(const b of S.biz)if(b.promo>0)b.promo--;
 S.energy=Math.min(maxE(),S.energy+2);
 if(S.active){S.active.left--;if(S.active.left<=0)finishRes()}
 S.hour++;
 if(S.hour>=24){S.hour=0;endDay()}
}
function logistics(h){
 if(h<7||h>20)return;
 const rain=raining(S.day,h),rc=rain?.8:1,rm=rain?1.15:1,home=homeCity();
 let loc=S.fleet.filter(v=>v.cond>=20&&V[v.type].local).reduce((a,v)=>a+V[v.type].cap*(.5+v.cond/200),0)/14/.15*rc;
 let left=S.fleet.filter(v=>v.cond>=20&&!V[v.type].local).reduce((a,v)=>a+V[v.type].cap*(.5+v.cond/200),0)/14/.15*rc;
 for(const b of S.biz){
  if(b.type!=='resto')continue;
  let need0=b.target-b.stock;if(need0<=0)continue;
  if(b.city===home&&loc>0){const a=Math.floor(Math.min(need0,S.inv.ag,loc));if(a>0){S.inv.ag-=a;b.stock+=a;loc-=a;need0-=a;exp(a*150*(1-.08*S.res.rantai)*rm,'Logistik',b);S.today.moved+=a*.15}}
  const amt=Math.floor(Math.min(need0,S.inv.ag,left));
  if(amt>0){S.inv.ag-=amt;b.stock+=amt;left-=amt;exp(amt*logCost(b)*rm,'Logistik',b);S.today.moved+=amt*.15}
  if(b.auto&&b.stock<b.target*.3){const q=Math.ceil(b.target*.6-b.stock);exp(q*porsiPrice(),'Bahan Baku',b);b.stock+=q;bs(b).sup+=q}
 }
}
function buyBumbu(kg,auto){const c=kg*bumbuPrice();if(!auto&&!pay(c))return;exp(c,'Bahan Baku',null);S.inv.bumbu+=kg;if(!auto)toast('Beli '+kg+' kg bumbu ('+rps(c)+')','good')}
function finishRes(){const a=S.active;S.res[a.id]++;S.active=null;news('Riset '+RES[a.id].n+' naik ke Lv '+S.res[a.id]+'.','good',1)}
function endDay(){
 const D=S.today;
 for(const s of S.staff)exp(s.sal,'Gaji',bizById(s.biz));
 for(const b of S.biz)exp(T[b.type].opex*Math.pow(b.lvl,.7)*CITY[b.city].rent,'Sewa & Operasional',b);
 for(const a of S.assets){
  if(a.type==='kos'){const units=10*a.lvl;a.occ=Math.round(units*clamp(.55+CITY[a.city].beli*.08+(rand()-.5)*.12,0,1));inc(a.occ*55000,'Sewa Properti',null)}
  if(a.type==='lahan')inc(a.ha*45*7000*(.9+rand()*.2),'Hasil Kebun',null);
  if(a.type==='gudang')exp(150e3*a.lvl,'Sewa & Operasional',null);
 }
 for(const v of S.fleet){exp(V[v.type].local?60e3:75e3,'Logistik',null);v.cond=Math.max(0,v.cond-(1+rand()*2.2));if(v.cond<30&&rand()<.12){v.cond=Math.max(0,v.cond-10);news(V[v.type].n+' mogok di jalan, segera servis di menu Supply.','bad',1)}}
 if(S.debt>0)exp(S.debt*.0008,'Bunga Pinjaman',null);
 if(S.fr.length){const rq=avgRep('resto')||70;for(const f of S.fr){const om=f.base*(.85+rand()*.3)*(1+.05*S.res.mkt)*(rq/85);f.last=om;inc(om*.05,'Royalti Franchise',null)}}
 S.rp+=60+15*S.biz.length;
 const e=S.econ;e.daging=clamp(e.daging*(1+(rand()-.5)*.05),24000,38000);e.bumbu=clamp(e.bumbu*(1+(rand()-.5)*.05),17000,30000);e.beli=clamp(e.beli+(rand()-.5)*3,90,112);e.infl=clamp(e.infl+(rand()-.5)*.2,1.8,5);
 S.eh.push({d:S.day,daging:e.daging,bumbu:e.bumbu,beli:e.beli,infl:e.infl});if(S.eh.length>30)S.eh.shift();
 for(const r of S.rivals){r.w*=1+.003+rand()*.01;if(rand()<.06&&r.lv<99)r.lv++}
 for(const f of S.fx)f.left--;S.fx=S.fx.filter(f=>f.left>0);
 if(S.routeOpt>0)S.routeOpt--;
 D.day=S.day;S.hist.push(D);if(S.hist.length>30)S.hist.shift();
 S.day++;S.today=newDay();
 randomEvent();
 const se=SEASONS.find(s=>cyc(S.day)===s.s);if(se)news('Event musiman dimulai: '+se.n+'. '+se.d,'or',1);
 const se2=SEASONS.find(s=>cyc(S.day)===s.e);if(se2)news('Event '+se2.n+' telah berakhir.','',0);
 {const w=weatherOf(S.day);if(w.kind==='hujan')news('Prakiraan cuaca hari '+S.day+': hujan sekitar jam '+w.rs+':00 sampai '+w.re+':00. Pengunjung dan pengiriman melambat.','or',0)}
 genCands();save();
 if(S.cash<0&&!quiet)toast('Kas minus! Ambil pinjaman di Keuangan atau kurangi biaya.','bad');
}
function avgRep(type){const l=S.biz.filter(b=>!type||b.type===type);return l.length?l.reduce((a,b)=>a+b.rep,0)/l.length:0}
function randomEvent(){
 if(rand()>.28)return;
 const shops=S.biz.filter(b=>T[b.type].kind==='shop'),opts=[];
 if(!hasFx('bumbu'))opts.push(()=>{S.fx.push({k:'bumbu',n:'Harga bumbu naik 20%',left:5});news('Harga bumbu di pasar naik 20% selama 5 hari.','bad',1)});
 if(!hasFx('fest'))opts.push(()=>{S.fx.push({k:'fest',n:'Festival kuliner, kuliner +20%',left:3});news('Festival kuliner digelar! Permintaan kuliner naik 20% selama 3 hari.','good',1)});
 if(shops.length)opts.push(()=>{const b=pick(shops);b.rep=Math.min(100,b.rep+12);news(bizName(b)+' viral di media sosial! Reputasi +12.','good',1)});
 opts.push(()=>{S.econ.infl+=.4;news('BPS merilis inflasi lebih tinggi dari perkiraan. Biaya bahan baku naik sedikit.','or',1)});
 if(shops.length)opts.push(()=>{const c=pick(shops).city;S.komp[c]=(S.komp[c]||0)+1;news('Pesaing baru buka di '+CITY[c].n+'. Kompetisi di kota itu naik.','bad',1)});
 pick(opts)();
}
const bizName=b=>T[b.type].sh+' '+CITY[b.city].n.replace('Kota ','')+(b.no>1?' '+b.no:'');
function news(t,k,ts){if(quiet)return;S.news.unshift({d:S.day,h:S.hour,t,k});if(S.news.length>40)S.news.pop();if(ts&&S.set.toast)toast(t,k==='bad'?'bad':k==='or'?'or':'good')}
function save(){try{S.saved={d:S.day,h:S.hour};S.localAt=Date.now();S.lastTs=Date.now();localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(!quiet&&typeof cloudSave==='function')cloudSave()}
/* ---------- missions ---------- */
const MAIN=[
 {id:'m1',n:'Buka 1 cabang restoran lagi',f:()=>[Math.max(0,S.biz.filter(b=>b.type==='resto').length-1),1],g:100,c:5e6},
 {id:'m2',n:'Tingkatkan reputasi sebuah bisnis ke 90',f:()=>[Math.floor(Math.max(0,...S.biz.map(b=>b.rep))),90],g:50,c:3e6},
 {id:'m3',n:'Punya bisnis di 2 wilayah',f:()=>[new Set(S.biz.map(b=>CITY[b.city].r)).size,2],g:75,c:5e6},
 {id:'m4',n:'Selesaikan riset Otomatisasi Lv 3',f:()=>[S.res.auto,3],g:100,c:4e6},
 {id:'m5',n:'Laba bersih Rp 15 jt dalam sehari',f:()=>[Math.floor(Math.max(0,...S.hist.map(d=>d.inc-d.exp),S.today.inc-S.today.exp)/1e6),15],g:120,c:0},
 {id:'m6',n:'Miliki 20 karyawan',f:()=>[S.staff.length,20],g:80,c:5e6},
 {id:'m7',n:'Upgrade Pabrik Olahan ke Lv 3',f:()=>[Math.max(0,...S.biz.filter(b=>b.type==='pabrik').map(b=>b.lvl)),3],g:100,c:8e6},
 {id:'m8',n:'Capai Level 30',f:()=>[S.lvl,30],g:200,c:20e6},
 {id:'m9',n:'Jual franchise pertama',f:()=>[S.fr.length,1],g:300,c:0}
];
const DAILY=[
 {id:'d1',n:'Layani 800 pelanggan hari ini',f:()=>[S.today.cust,800],g:20},
 {id:'d2',n:'Latih 1 karyawan',f:()=>[S.today.train,1],g:10},
 {id:'d3',n:'Jalankan 1 promosi',f:()=>[S.today.promo,1],g:10},
 {id:'d4',n:'Pendapatan Rp 30 jt hari ini',f:()=>[Math.floor(S.today.inc/1e6),30],g:25},
 {id:'d5',n:'Servis 1 kendaraan',f:()=>[S.today.serv,1],g:10}
];
const ACH=[
 {id:'a1',n:'Layani 10.000 pelanggan',f:()=>[S.cnt.cust,10000],g:150},
 {id:'a2',n:'Kekayaan bersih Rp 1 M',f:()=>[Math.floor(worth()/1e6),1000],g:200},
 {id:'a3',n:'Punya 10 bisnis',f:()=>[S.biz.length,10],g:150},
 {id:'a4',n:'Total 15 level riset',f:()=>[Object.values(S.res).reduce((a,b)=>a+b,0),15],g:150},
 {id:'a5',n:'Armada 5 kendaraan',f:()=>[S.fleet.length,5],g:100},
 {id:'a6',n:'Bisnis di 3 wilayah',f:()=>[new Set(S.biz.map(b=>CITY[b.city].r)).size,3],g:200}
];
const isDone=m=>{const[c,t]=m.f();return c>=t};
function claimable(){return MAIN.filter(m=>!S.claimed[m.id]&&isDone(m)).length+ACH.filter(m=>!S.claimed[m.id]&&isDone(m)).length+DAILY.filter(m=>!S.today.claimed[m.id]&&isDone(m)).length}

/* ---------- graphics ---------- */
function shade(hx,f){const n=parseInt(hx.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const m=f<0?0:255,a=Math.abs(f);r=Math.round(r+(m-r)*a);g=Math.round(g+(m-g)*a);b=Math.round(b+(m-b)*a);return'#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1)}
const P=a=>a.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
const COL={resto:{w:'#f8dfb6',r:'#e8452c',a:['#e8452c','#ffffff']},kopi:{w:'#e2bf98',r:'#6b4226',a:['#2f7d4f','#ffffff'],pitch:1},mini:{w:'#eef4ff',r:'#2f6fd6',a:['#2f6fd6','#ffd23f']},karaoke:{w:'#8a5ad6',r:'#f0b429',a:['#f0b429','#5b2fa8']},ternak:{w:'#cf5a40',r:'#7d2f22',pitch:1},pabrik:{w:'#c9d2db',r:'#5d6d7e'},gudang:{w:'#d8dfe6',r:'#3f7cac',pitch:1},kos:{w:'#f6e7c9',r:'#d0643b',pitch:1}};
function box(cx,cy,ai,aj,h,k,cw,cr){const p=(i,j,z=0)=>[cx+(i-j)*k,cy+(i+j)*k/2-z];const L=p(-ai,aj),B=p(ai,aj),R=p(ai,-aj),Tp=p(-ai,-aj),u=(q,z=h)=>[q[0],q[1]-z];return{L,B,R,Tp,u,svg:`<polygon points="${P([L,B,u(B),u(L)])}" fill="${shade(cw,-.2)}"/><polygon points="${P([B,R,u(R),u(B)])}" fill="${cw}"/>`+(cr?`<polygon points="${P([u(L),u(B),u(R),u(Tp)])}" fill="${cr}"/>`:'')}}
function bld(type,x,y,s=1){
 const f=(A_,B_,t,k)=>[A_[0]+(B_[0]-A_[0])*t,A_[1]+(B_[1]-A_[1])*t-k];
 const k=22*s;let g=`<polygon points="${P([[x-44*s+8*s,y+5*s],[x+8*s,y+27*s],[x+52*s,y+5*s],[x+8*s,y-17*s]])}" fill="#173d24" opacity=".16"/>`;
 if(type==='lahan'){const bx=box(x,y,1.2,1.2,0,k,'#5aa63c');g+=`<polygon points="${P([bx.L,bx.B,bx.R,bx.Tp])}" fill="#8a5a33"/>`;for(let i=0;i<7;i++){const t=(i+.5)/7,a1=f(bx.L,bx.Tp,t,0),a2=f(bx.B,bx.R,t,0);g+=`<line x1="${a1[0]}" y1="${a1[1]}" x2="${a2[0]}" y2="${a2[1]}" stroke="#4caf50" stroke-width="${5*s}" stroke-linecap="round"/>`}return g}
 const c=COL[type],H=({pabrik:44,mini:32,karaoke:36,gudang:34,kos:40,ternak:26,resto:30,kopi:28}[type]||30)*s;
 if(type==='ternak'){for(let i=0;i<4;i++){const cx=x-40*s+i*12*s,cy=y+18*s+i*2*s;g+=`<ellipse cx="${cx}" cy="${cy}" rx="${4.5*s}" ry="${3.5*s}" fill="#fff"/><circle cx="${cx+3*s}" cy="${cy-3*s}" r="${1.6*s}" fill="#e8452c"/>`}}
 const bx=box(x,y,1,1,H,k,c.w,c.pitch?null:c.r),{L,B,R,Tp,u}=bx;g+=bx.svg;
 const rows=H>34*s?2:1;
 for(let r=0;r<rows;r++)for(let i=0;i<3;i++){const t1=.12+i*.3,t2=t1+.18,k1=H*(rows===2?(r?.6:.2):.36),k2=k1+H*(rows===2?.22:.3);g+=`<polygon points="${P([f(B,R,t1,k1),f(B,R,t2,k1),f(B,R,t2,k2),f(B,R,t1,k2)])}" fill="#bfe3ff" stroke="${shade(c.w,-.4)}" stroke-width="${s}"/>`}
 g+=`<polygon points="${P([f(L,B,.4,0),f(L,B,.62,0),f(L,B,.62,H*.52),f(L,B,.4,H*.52)])}" fill="${shade(c.w,-.55)}"/>`;
 if(c.a){const n=6;for(let i=0;i<n;i++){const t1=.06+i*.88/n,t2=t1+.88/n,a1=f(L,B,t1,H*.66),a2=f(L,B,t2,H*.66);g+=`<polygon points="${P([a1,a2,[a2[0]-5*s,a2[1]+9*s],[a1[0]-5*s,a1[1]+9*s]])}" fill="${c.a[i%2]}"/>`}}
 if(c.pitch){const rh=16*s,M1=[(u(L)[0]+u(Tp)[0])/2,(u(L)[1]+u(Tp)[1])/2-rh],M2=[(u(B)[0]+u(R)[0])/2,(u(B)[1]+u(R)[1])/2-rh];g+=`<polygon points="${P([M1,M2,u(R),u(Tp)])}" fill="${shade(c.r,-.25)}"/><polygon points="${P([u(B),M2,u(R)])}" fill="${shade(c.w,.08)}"/><polygon points="${P([u(L),u(B),M2,M1])}" fill="${c.r}"/><line x1="${M1[0]}" y1="${M1[1]}" x2="${M2[0]}" y2="${M2[1]}" stroke="${shade(c.r,.3)}" stroke-width="${1.5*s}"/>`}
 else{g+=`<polyline points="${P([u(L),u(B),u(R)])}" fill="none" stroke="${shade(c.r,.35)}" stroke-width="${2*s}"/>`}
 if(type==='pabrik'){const ch=box(x+14*s,y-H-8*s,.22,.22,26*s,k,'#9aa7b4','#6b7785');g+=ch.svg;g+=`<circle cx="${x+18*s}" cy="${y-H-46*s}" r="${6*s}" fill="#fff" opacity=".85"/><circle cx="${x+27*s}" cy="${y-H-55*s}" r="${8*s}" fill="#fff" opacity=".7"/>`}
 if(type==='resto'||type==='mini'||type==='karaoke'){const a1=f(L,B,.15,H+2*s),a2=f(L,B,.85,H+2*s);g+=`<polygon points="${P([a1,a2,[a2[0],a2[1]-13*s],[a1[0],a1[1]-13*s]])}" fill="#fff" stroke="${c.r}" stroke-width="${2*s}"/><circle cx="${(a1[0]+a2[0])/2}" cy="${(a1[1]+a2[1])/2-6.5*s}" r="${4*s}" fill="${c.r}"/>`}
 return g;
}
function tree(x,y,s=1){return`<ellipse cx="${x+4*s}" cy="${y+3*s}" rx="${14*s}" ry="${5*s}" fill="#173d24" opacity=".15"/><rect x="${x-2.5*s}" y="${y-16*s}" width="${5*s}" height="${16*s}" fill="#7a4e2d"/><circle cx="${x}" cy="${y-26*s}" r="${14*s}" fill="#2f8f46"/><circle cx="${x-4*s}" cy="${y-30*s}" r="${8*s}" fill="#4fb35f"/>`}
function truck(x,y){const k=13;const c=box(x,y,1.5,.6,22,k,'#ffffff','#f1f5f2');const cab=box(x+2.1*k,y+2.1*k/2,.45,.6,16,k,'#1f9d55','#2fb565');const w=(i,j)=>{const px=x+(i-j)*k,py=y+(i+j)*k/2;return`<ellipse cx="${px}" cy="${py+1}" rx="4" ry="4.5" fill="#222"/>`};const st=[c.u(c.B,14),[c.u(c.R,14)[0],c.u(c.R,14)[1]],c.u(c.R,10),c.u(c.B,10)];return`<g class="truck"><ellipse cx="${x+10}" cy="${y+12}" rx="34" ry="9" fill="#000" opacity=".15"/>${c.svg}<polygon points="${P(st)}" fill="#1f9d55"/>${cab.svg}${w(-1,.6)}${w(1,.6)}${w(2.3,.6)}</g>`}
function scene(){
 const W=70,Dd=35,ox=400,oy=150,iso=(i,j)=>[ox+(i-j)*W,oy+(i+j)*Dd];
 let s=`<defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9dcff"/><stop offset="1" stop-color="#e6f6ff"/></linearGradient><linearGradient id="grg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a6d878"/><stop offset="1" stop-color="#74c052"/></linearGradient></defs><rect width="800" height="440" fill="url(#skyg)"/>`;
 s+=`<ellipse cx="120" cy="48" rx="46" ry="14" fill="#fff" opacity=".9"/><ellipse cx="150" cy="40" rx="30" ry="12" fill="#fff"/><ellipse cx="610" cy="60" rx="54" ry="15" fill="#fff" opacity=".9"/><ellipse cx="650" cy="50" rx="30" ry="12" fill="#fff"/>`;
 s+=`<ellipse cx="180" cy="150" rx="260" ry="70" fill="#8fc96d"/><ellipse cx="640" cy="150" rx="300" ry="80" fill="#7fbd5f"/><rect y="118" width="800" height="330" fill="url(#grg)"/>`;
 const rj0=1.55,rj1=2.05;s+=`<polygon points="${P([iso(-6,rj0),iso(9,rj0),iso(9,rj1),iso(-6,rj1)])}" fill="#6f7782"/><polygon points="${P([iso(-6,rj0-.08),iso(9,rj0-.08),iso(9,rj0),iso(-6,rj0)])}" fill="#d8dcdf"/><polygon points="${P([iso(-6,rj1),iso(9,rj1),iso(9,rj1+.08),iso(-6,rj1+.08)])}" fill="#d8dcdf"/>`;
 const c1=iso(-6,1.8),c2=iso(9,1.8);s+=`<line x1="${c1[0]}" y1="${c1[1]}" x2="${c2[0]}" y2="${c2[1]}" stroke="#fff" stroke-width="3" stroke-dasharray="16 14"/>`;
 const items=[...S.biz.map(b=>({t:b.type,lab:T[b.type].sh+' Lv'+b.lvl})),...S.assets.filter(a=>['kos','gudang','lahan'].includes(a.type)).map(a=>({t:a.type,lab:A[a.type].n}))].slice(0,16);
 const SL=[[1,1],[2,1],[3,1],[1,2.6],[2,2.6],[3,2.6],[0,1],[4,1],[0,2.6],[4,2.6],[2,0],[3,0],[1,0],[4,0],[2,3.6],[1,3.6]];
 const placed=items.map((it,i)=>({...it,i:SL[i][0],j:SL[i][1]}));
 const used=new Set(placed.map(p=>p.i+','+p.j)),trees=[[-1,0],[5,1],[0,0],[5,0],[-1,2.6],[5,2.6],[0,3.6],[3,3.6],[4,3.6],[-1,1]].filter(t=>!used.has(t[0]+','+t[1])).map(t=>({t:'tree',i:t[0],j:t[1]}));
 const all=[...placed,...trees].sort((a,b)=>(a.i+a.j)-(b.i+b.j));
 const back=all.filter(o=>o.j<rj0),front=all.filter(o=>o.j>=rj0);
 const draw=o=>{const[x,y]=iso(o.i,o.j);return o.t==='tree'?tree(x,y,1.1):bld(o.t,x,y,.82)};
 s+=back.map(draw).join('');
 const tp=iso(-6.2,1.8);s+=truck(tp[0],tp[1]-8);
 s+=front.map(draw).join('');
 s+=placed.map(o=>{const[x,y]=iso(o.i,o.j);return`<text class="blab" x="${x}" y="${y-62}" text-anchor="middle">${esc(o.lab)}</text>`}).join('');
 return s;
}
const ME={sk:1,hc:0,hs:1,g:'m',role:'Manajer'};
function stars(v){let o='<span class="stars" aria-label="'+v.toFixed(1)+' dari 5">';for(let i=0;i<5;i++){const fill=v>=i+.75?'#f5b301':v>=i+.25?'url(#half)':'#d9dfd6';o+=`<svg viewBox="0 0 20 20"><defs><linearGradient id="half"><stop offset=".5" stop-color="#f5b301"/><stop offset=".5" stop-color="#d9dfd6"/></linearGradient></defs><path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L10 14.8l-5.2 2.8 1-5.8L1.5 7.7l5.9-.8z" fill="${fill}"/></svg>`}return o+'</span>'}
const IC={home:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',bisnis:'<path d="M3 9l2-5h14l2 5"/><path d="M3 9h18v1.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 13v7h14v-7"/><path d="M10 20v-4h4v4"/>',produksi:'<path d="M3 21V11l5 3v-3l5 3v-3l5 3V4h3v17z"/><path d="M7 18h2M12 18h2"/>',supply:'<path d="M2 6h11v10H2z"/><path d="M13 9h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',sdm:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c3 .2 5.5 2.4 5.5 5.8"/>',keuangan:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><circle cx="16" cy="14.5" r="1.5"/>',aset:'<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/><path d="M9 10h.01M15 10h.01"/>',riset:'<path d="M9 3h6"/><path d="M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7 15h10"/>',peta:'<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',event:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2"/>',misi:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',franchise:'<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M12 7.5v4M12 11.5l-5.5 4.5M12 11.5l5.5 4.5"/>',leaderboard:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4"/><path d="M12 13v4M8 21h8M9.5 17h5v4h-5z"/>',laporan:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',pengaturan:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>'};
const ico=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const I_CASH='<svg class="i" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="12" rx="2" fill="#2e9d5a"/><rect x="4" y="5" width="20" height="12" rx="2" fill="#45c07a"/><circle cx="14" cy="11" r="3" fill="#bdf0d1"/></svg>';
const I_GEM='<svg class="i" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="#4aa9ff"/><path d="M2 9h20M9 3l3 18 3-18" stroke="#1d6fd0" stroke-width="1" fill="none" opacity=".6"/></svg>';
const I_BOLT='<svg class="i" viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="#ffad1f" stroke="#d98300" stroke-width=".8"/></svg>';
const NAV=[['home','Beranda'],['bisnis','Bisnis'],['produksi','Produksi'],['supply','Supply'],['sdm','SDM'],['keuangan','Keuangan'],['aset','Aset'],['riset','Riset'],['peta','Peta'],['event','Event'],['misi','Misi'],['franchise','Franchise'],['leaderboard','Leaderboard'],['pengaturan','Pengaturan']];
const bar=(p,c)=>`<div class="bar ${c||''}"><i style="width:${clamp(p,0,100).toFixed(1)}%"></i></div>`;
const tabs=(key,list)=>`<div class="tabs" role="tablist">${list.map(([v,l])=>`<button role="tab" class="${U[key]===v?'on':''}" data-a="tab" data-k="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
const kpi=(l,v,c)=>`<div class="kpi"><small>${l}</small><b class="${c||''}">${v}</b></div>`;
const pct=(a,b)=>b?((a-b)/Math.abs(b)*100):0;
const chg=(a,b)=>{if(!b)return'';const p=pct(a,b);return`<span class="pill ${p>=0?'':'rd'}">${p>=0?'+':''}${p.toFixed(1).replace('.',',')}%</span>`};

/* ---------- top ---------- */
function renderTop(){
 const cl=claimable();
 $('#nav').innerHTML=NAV.map(([k,l])=>`<button class="${U.view===k?'on':''}" data-a="nav" data-v="${k}" ${U.view===k?'aria-current="page"':''}>${ico(k).replace('class="ic"','')}${l}${k==='misi'&&cl?`<span class="dot">${cl}</span>`:''}</button>`).join('');
 $('#hr').innerHTML=headerRight();
 $('#strip').innerHTML=U.view==='home'?'':statsRow()+`<div class="chipc wxc">${wxIcon(24)}<div>Hari ${S.day}, ${clock()}<small class="mut">${wxLabel()} ${tempAt()}°C${seasonAt(S.day)?' · '+seasonAt(S.day).n:''}</small></div></div>`;
 $('#strip').style.display=U.view==='home'?'none':'flex';
 $('#bb').innerHTML=bottomBar();
 if(!document.getElementById('world-controls')){const x=document.createElement('div');x.id='world-controls';x.innerHTML='<button data-a="worldzoom" data-v="1.2" aria-label="Zoom masuk">+</button><button data-a="worldzoom" data-v="0.833333" aria-label="Zoom keluar">−</button><button data-a="worldfull" aria-label="Fullscreen">⛶</button><button data-a="worldaccount">Akun</button>';document.body.append(x)}
}
/* ---------- views ---------- */
function alerts(){
 const a=[];
 if(S.cash<0)a.push(['rd','Kas minus. Ambil pinjaman atau kurangi biaya.','keuangan']);
 for(const b of S.biz){if(b.type==='resto'&&b.stock<b.target*.3)a.push(['or',bizName(b)+': stok ayam goreng menipis ('+Math.floor(b.stock)+' porsi).','bisnis',b.id]);if(b.type==='pabrik'&&b.short&&isOpen(b,S.hour)&&!b.paused)a.push(['or',bizName(b)+': bahan baku kurang.','produksi']);if(b.type==='pabrik'&&b.paused)a.push(['gr',bizName(b)+' sedang dijeda.','produksi'])}
 const v=S.fleet.filter(v=>v.cond<40).length;if(v)a.push(['or',v+' kendaraan perlu perawatan.','supply']);
 const tired=S.staff.filter(s=>s.stam<25).length;if(tired)a.push(['or',tired+' karyawan kelelahan, efisiensi turun.','sdm']);
 const un=S.staff.filter(s=>!s.biz).length;if(un)a.push(['gr',un+' karyawan belum ditugaskan.','sdm']);
 const cl=claimable();if(cl)a.push(['',cl+' hadiah misi siap diklaim.','misi']);
 if(!S.active)a.push(['gr','Lab riset menganggur. Mulai riset baru.','riset']);
 return a;
}
/* ---------- mockup assets & dashboard ---------- */
const im=(k,cls='',alt='')=>IMG[k]?`<img src="${IMG[k][0]}" alt="${alt}" class="${cls}" draggable="false">`:'';
const BIMG={kios:'kios',warung:'warung',sapi:'sapi',resto:'resto',mini:'mini',ternak:'ternak',pabrik:'pabrik',gudang:'gudang',kos:'kos',lahan:'lahan',kopi:'kopi',karaoke:'karaoke',gerobak:'gerobak',bianglala:'bianglala'};
const ROLESPR={Koki:'koki',Pelayan:'staf',Kasir:'staf',Operator:'opbiru',Peternak:'petani',Manajer:'bos'};const VIMG={truk:'truck',pickup:'angkot',motor:'motor'};
const BIG={};
function spr(type,cls){const k=(cls||'').includes('big')&&BIG[type]?BIG[type]:BIMG[type];return k?`<img src="${IMG[k][0]}" alt="" class="spr ${cls||''}" draggable="false">`:`<svg class="spr ${cls||''}" viewBox="0 -24 120 124" aria-hidden="true">${bld(type,60,72,1)}</svg>`}
function thumb(type){const k=BIMG[type];return k?im(k,'bthumb'):`<svg class="bthumb" viewBox="0 -20 120 120" aria-hidden="true">${bld(type,60,70,1)}</svg>`}
const ph=(n,t,x)=>`<div class="ph"><span class="sn">${String(n).padStart(2,'0')}</span><h3>${t}</h3>${x?`<div class="phx">${x}</div>`:''}</div>`;
const openBtn=(v,l)=>`<button class="open" data-a="nav" data-v="${v}">${l||'Buka'} ›</button>`;
const tier=l=>{const r=rankOf(l),p=(l-r[1])/(r[2]-r[1]+1);return r[0]+' '+(p<.34?'Pemula':p<.67?'Madya':'Senior')};
const ICAT={Semua:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',Kuliner:'<path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 3c-2 2-2 6 0 8v10"/>',Retail:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',Produksi:IC.produksi,Properti:IC.aset,Hiburan:'<circle cx="8" cy="17" r="3"/><circle cx="18" cy="15" r="3"/><path d="M11 17V5l10-2v12"/>'};
const icn=(p,c)=>`<svg class="ic" viewBox="0 0 24 24" style="${c?'color:'+c:''}" aria-hidden="true">${p}</svg>`;
function statsRow(){
 const n=need(S.lvl),Yd=S.hist[S.hist.length-1],rate=Yd?(Yd.inc-Yd.exp)/24:0,plus='<span class="plus" aria-hidden="true">+</span>';
 return`<div class="stats"><div class="me">${im('av_bos','av')}<div><b>Lv. ${S.lvl}</b><div class="small">${tier(S.lvl)}</div><span class="xpp">XP ${fmt(S.xp)} / ${fmt(n)}</span></div></div>
 <div class="chipc">${I_CASH}<div>${rp(S.cash)}<small class="${rate>=0?'gn':'rd'}">${rate>=0?'+':''}${rp(rate)} / jam</small></div></div>
 <button class="chipc" data-a="gemshop" aria-label="Permata, tambah">${I_GEM}${fmt(S.gems)}${plus}</button>
 <button class="chipc" data-a="gemshop" aria-label="Energi, tambah">${I_BOLT}${Math.floor(S.energy)} / ${maxE()}${plus}</button></div>`;
}
function clockCtl(){const se=seasonAt(S.day);return`<div class="chipc"><div>Hari ${S.day}, ${clock()}<small class="mut">${se?se.n:'Hari biasa'}</small></div><button class="ib ${S.run?'':'on'}" data-a="run" aria-label="${S.run?'Jeda waktu':'Jalankan waktu'}">${S.run?'<svg viewBox="0 0 20 20"><rect x="4" y="3" width="4" height="14" rx="1" fill="currentColor"/><rect x="12" y="3" width="4" height="14" rx="1" fill="currentColor"/></svg>':'<svg viewBox="0 0 20 20"><path d="M5 3l12 7-12 7z" fill="currentColor"/></svg>'}</button><button class="ib" data-a="speed" aria-label="Kecepatan waktu">${S.speed}x</button></div>`}
const ICO_IN='<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="15" rx="3" fill="#3f9a45"/><path d="M6 15l4-4 3 3 5-6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const ICO_OUT='<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="15" rx="3" fill="#e0393e"/><path d="M7 12.5h10" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>';
const ICO_COIN='<svg viewBox="0 0 24 24"><ellipse cx="12" cy="17" rx="8" ry="3" fill="#d99300"/><ellipse cx="12" cy="14" rx="8" ry="3" fill="#f5b301"/><ellipse cx="12" cy="11" rx="8" ry="3" fill="#ffd34d"/></svg>';
function trend(a,b){if(!b)return'';const p=pct(a,b);return p>=0?`<span class="up">▲ +${p.toFixed(1).replace('.',',')}%</span>`:`<span class="down">▼ ${p.toFixed(1).replace('.',',')}%</span>`}
function bizTrend(b){const o=b.hours[0],c=b.hours[1],el=clamp(Math.min(S.hour,c)-o,0,c-o);if(el<=0)return'<span class="mut nw" title="Belum ada jam operasi pembanding">-</span>';const f=T[b.type].kind==='shop'?'rev':'made',st=S.today.biz[b.id]||{rev:0,made:0},Y=S.hist[S.hist.length-1];if(!Y||!Y.biz[b.id])return'<span class="mut">-</span>';const ex=(Y.biz[b.id][f]||0)*el/(c-o);if(ex<1)return'<span class="mut">-</span>';const p=((st[f]||0)/ex-1)*100;return p>=0?`<span class="up">▲ +${Math.round(p)}%</span>`:`<span class="down">▼ ${Math.round(p)}%</span>`}
function p01(){
 const D=S.today,Y=S.hist[S.hist.length-1],net=D.inc-D.exp,se=seasonAt(S.day);
 const hf=Math.max(1,S.hour)/24,yn=Y?(Y.inc-Y.exp)*hf:0;
 return`<section class="card pn">${ph(1,'Beranda (Dashboard)')}${statsRow()}
 <div class="p01b"><div class="town"><div id="townslot" class="townslot"></div><div class="tag">${esc(CITY[homeHub()].n)} ${se?`<span class="pill or">${se.n}</span>`:''}</div>${weatherCard()}<button class="btn sm townbtn" data-a="tool" data-v="view">Buka kota ›</button></div>
 <div class="sumc"><div class="hd" style="margin:0 0 2px"><b>Ringkasan Hari Ini</b><span class="pill gr">${clock()}</span></div>
 <div class="r">${ICO_IN}<span>Pendapatan</span><b class="gn">${rp(D.inc)}</b></div>
 <div class="r">${ICO_OUT}<span>Pengeluaran</span><b class="rd">${rp(D.exp)}</b></div>
 <div class="r" style="border:0">${ICO_COIN}<span>Laba Bersih</span><b>${rp(net)}</b></div>
 <div style="text-align:right;margin-bottom:6px">${Y&&S.hour>=3?`<span class="pill ${net>=yn?'solid':'rd'}">${net>=yn?'▲':'▼'} ${Math.abs(pct(net,yn)).toFixed(1).replace('.',',')}%</span>`:'<span class="mut small">Pembanding muncul setelah jam 03:00</span>'}</div>
 <button class="btn pri go" data-a="skipday"><span class="pl"><svg viewBox="0 0 20 20" width="14" height="14"><path d="M5 3l12 7-12 7z" fill="#fff"/></svg></span><span>Lanjutkan Hari<small>Simulasi sampai tengah malam</small></span></button>
 </div></div></section>`;
}
function p02(){
 const cats=['Semua','Kuliner','Retail','Produksi','Hiburan'],list=S.biz.filter(b=>U.bf==='Semua'||T[b.type].cat===U.bf);
 return`<section class="card pn">${ph(2,'Manajemen Bisnis',`<button class="btn pri sm" data-a="openbiz">+ Buka Bisnis</button>`)}
 <div class="p02b"><div class="flt">${cats.map(c=>`<button class="${U.bf===c?'on':''}" data-a="bf" data-v="${c}">${icn(ICAT[c],U.bf===c?'':'#596359')}${c} (${c==='Semua'?S.biz.length:S.biz.filter(x=>T[x.type].cat===c).length})</button>`).join('')}</div>
 <div class="blist">${list.map(b=>`<div class="row click ${b.id===U.biz?'sel':''}" data-a="pickbiz" data-v="${b.id}" tabindex="0">${thumb(b.type)}<div class="grow"><b class="ell">${esc(bizName(b))}</b><div class="small mut ell">Lv. ${b.lvl} · ${isOpen(b,S.hour)?(b.type==='pabrik'&&b.paused?'Dijeda':T[b.type].cat==='Produksi'?'<span class="gn">Produksi</span>':'<span class="gn">Operasional</span>'):'Tutup'}</div>${stars(b.rep/20)}</div>${bizTrend(b)}<span class="chev">›</span></div>`).join('')||'<div class="empty">Kosong</div>'}</div></div></section>`;
}
function p03(){
 const b=bizById(U.biz)||S.biz[0];if(!b)return`<section class="card pn">${ph(3,'Detail Bisnis')}<div class="empty">Belum ada bisnis.</div></section>`;
 const t=T[b.type],st=S.today.biz[b.id]||{rev:0,cost:0,cust:0,cap:0,made:0},shop=t.kind==='shop',tab=U.dtab||'op';
 const hrs=b.hours[1]-b.hours[0],cfg=shop?capHour(b)*hrs:prodRate(b)*hrs,used=shop?st.cust:st.made,p=cfg>0?used/cfg*100:0;
 let body='';
 if(tab==='op')body=`<div class="kin"><div>
 <div class="r">${icn(IC.sdm)}${shop?'Pelanggan':'Output'}<b>${fmt(used)} ${shop?'orang':b.type==='ternak'?'kg':b.type==='sapi'?'liter':'unit'}</b></div>
 <div class="r">${icn(IC.keuangan)}Pendapatan<b>${rp(st.rev)}</b></div>
 <div class="r">${icn('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8"/>','#e0393e')}Pengeluaran<b>${rp(st.cost)}</b></div>
 <div class="r" style="border:0">${icn('<ellipse cx="12" cy="8" rx="7" ry="3"/><path d="M5 8v8c0 1.7 3 3 7 3s7-1.3 7-3V8"/>','#f08c00')}Laba Bersih<b>${rp(st.rev-st.cost)}</b></div></div>
 <div class="capbox">${shop?'Kapasitas layanan':'Kapasitas produksi'}<div>${fmt(used)} / ${cfg>0?fmt(cfg):'-'}</div>${ring(p,'Kapasitas')}<div>${shop?'Kepuasan':'Efisiensi'}<br><span class="pill solid">${Math.round(shop?b.rep:staffEff(b)*100)}%</span></div></div></div>`;
 else if(tab==='up'){const c=upCost(b),mx=b.lvl>=10;body=`<div class="mini2"><div class="r">Level<b>Lv ${b.lvl} → ${mx?'maks':'Lv '+(b.lvl+1)}</b></div><div class="r">${shop?'Kapasitas per jam':'Output per jam'}<b>${fmt(shop?capHour(b):prodRate(b))} → ${fmt(shop?capHour(b,b.lvl+1):prodRate(b,b.lvl+1))}</b></div><div class="r">Biaya upgrade<b>${rps(c)} · 10 energi</b></div></div><button class="btn pri" style="width:100%;margin-top:6px" data-a="upbiz" ${mx?'disabled':''}>${mx?'Level maksimal':'Upgrade sekarang'}</button>`}
 else if(tab==='menu'){body=b.type==='pabrik'?[['auto','Otomatis'],['ag','Ayam goreng'],['ng','Nugget']].map(([v,l])=>`<button class="chip ${b.recipe===v?'on':''}" data-a="recipe" data-v="${v}">${l}</button>`).join(' '):MENU[b.type]?MENU[b.type].map(m=>{const own=b.menu.includes(m.id),lock=(m.req||0)>S.res.menu;return`<div class="r">${m.n}${own?'<b class="gn">Tersedia</b>':`<button class="btn sm ${lock?'':'pri'}" data-a="buymenu" data-v="${m.id}" ${lock?'disabled':''}>${lock?'Riset Lv '+m.req:rps(m.c)}</button>`}</div>`}).join(''):'<p class="mut">Bisnis produksi tidak punya menu.</p>';body=`<div class="mini2">${body}</div>`}
 else if(tab==='harga'){if(!shop)body='<p class="mut">Produk peternakan dan pabrik mengikuti harga pasar.</p>';else{const mm=menuMult(b);body=`<label for="price" class="b">Harga per ${t.unit}: <span id="pv">${rp(t.ref*b.price*mm.p)}</span></label><input type="range" id="price" min="70" max="150" step="5" value="${Math.round(b.price*100)}"><div class="mini2"><div class="r">Pengaruh ke permintaan<b id="pd">${Math.round(priceF(b)*100)}%</b></div><div class="r">Harga acuan<b>${rp(t.ref*mm.p)}</b></div></div>`}}
 else{const days=S.hist.slice(-5);body=`<div class="mini2">${days.map(d=>{const x=d.biz[b.id]||{rev:0,cost:0};return`<div class="r">Hari ${d.day}<b class="${x.rev-x.cost<0?'rd':'gn'}">${rps(x.rev-x.cost)}</b></div>`}).join('')||'<p class="mut">Belum ada riwayat.</p>'}</div>`}
 return`<section class="card pn">${ph(3,'Detail Bisnis',openBtn('bisnis'))}
 <div class="p03b">${spr(b.type,'big bigimg')}<div>
 <div class="hd" style="margin-bottom:4px"><b style="font-size:15px">${esc(bizName(b))}</b>${bizStatus(b).replace('class="pill"','class="pill solid"')}</div>${stars(b.rep/20)}
 <div class="tabs" role="tablist" style="margin:8px 0 6px">${[['op','Operasional'],['up','Upgrade'],['menu','Menu'],['harga','Harga'],['lap','Laporan']].map(([v,l])=>`<button role="tab" aria-selected="${v===tab}" class="${v===tab?'on':''}" data-a="dtab" data-v="${v}">${l}</button>`).join('')}</div>
 ${tab==='op'?'<b>Kinerja Hari Ini</b>':''}${body}</div></div>
 <div class="acts4"><button class="btn" data-a="dstaff" data-v="${b.id}">${icn(IC.sdm)}Atur Karyawan</button><button class="btn" data-a="dstock" data-v="${b.id}">${icn(IC.produksi)}Kelola Stok</button><button class="btn" data-a="dpromo" data-v="${b.id}" ${shop?'':'disabled'}>${icn('<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>')}Promosi</button><button class="btn" data-a="dhours" data-v="${b.id}">${icn(IC.event)}Jadwal</button></div></section>`;
}
function p04(){
 const b=S.biz.find(x=>x.type==='pabrik');
 if(!b)return`<section class="card pn">${ph(4,'Produksi & Pabrik',openBtn('produksi'))}<div class="p03b">${im('pabrikB','bigimg')}<div><b>Belum punya pabrik</b><p class="mut">Pabrik mengubah daging dan bumbu jadi ayam goreng untuk restoranmu, jauh lebih murah dari supplier.</p><button class="btn pri" data-a="openbiz" data-v="pabrik">Bangun Pabrik</button></div></div></section>`;
 const st=S.today.biz[b.id]||{made:0,ag:0,ng:0},rate=prodRate(b),dayCap=rate*(b.hours[1]-b.hours[0]),left=b.hours[1]-S.hour,status=b.paused?'Dijeda':!isOpen(b,S.hour)?'Tutup':b.short?'Bahan kurang':'Berjalan';
 return`<section class="card pn">${ph(4,'Produksi & Pabrik',openBtn('produksi'))}
 <div style="display:flex;gap:10px;align-items:center">${im('pabrik','bthumb')}<div><b style="font-size:15px">${esc(bizName(b))}</b><div class="orc b">Lv. ${b.lvl}</div></div><span class="pill ${status==='Berjalan'?'solid':'or'}" style="margin-left:auto">${status}</span></div>
 <div class="pf"><div class="box"><b>Input Bahan Baku</b><div class="it">${im('daging')}<span>Daging Ayam<br><b>${fmt(S.inv.daging)} kg</b></span></div><div class="it">${im('bumbu')}<span>Bumbu<br><b>${fmt(S.inv.bumbu)} kg</b></span></div></div><span class="ar">→</span>${im('pabrikB')}<span class="ar">→</span><div class="box"><b>Output</b><div class="it">${im('agout')}<span>Ayam Goreng<br><b>${fmt(st.ag||0)} porsi</b></span></div><div class="small mut">Nugget ${fmt(st.ng||0)}</div></div></div>
 <div class="hd" style="margin:10px 0 4px"><b>Produksi Berjalan</b><span class="small mut">${isOpen(b,S.hour)&&!b.paused?'Tutup '+String(b.hours[1]).padStart(2,'0')+':00 ('+left+' jam lagi)':status}</span></div>
 <div style="display:flex;gap:8px;align-items:center">${bar(st.made/Math.max(1,dayCap)*100,b.short?'or':'')}<button class="ib ${b.paused?'':'on'}" data-a="pause" data-v="${b.id}" aria-label="${b.paused?'Lanjutkan produksi':'Jeda produksi'}">${b.paused?'<svg viewBox="0 0 20 20"><path d="M5 3l12 7-12 7z" fill="currentColor"/></svg>':'<svg viewBox="0 0 20 20"><rect x="4" y="3" width="4" height="14" rx="1" fill="currentColor"/><rect x="12" y="3" width="4" height="14" rx="1" fill="currentColor"/></svg>'}</button></div>
 <div class="acts3"><button class="btn" data-a="selbiz" data-v="${b.id}" data-t="menu">${icn(IC.misi)}Resep Produksi</button><button class="btn" data-a="buyasset" data-v="goreng" ${hasM('goreng')?'disabled':''}>${icn(IC.produksi)}${hasM('goreng')?'Mesin Terpasang':'Upgrade Mesin'}</button><button class="btn" data-a="nav" data-v="riset" data-r="eff">${icn(IC.riset)}Efisiensi</button></div></section>`;
}
function p05(){
 const resto=S.biz.filter(b=>b.type==='resto'),ter=S.biz.filter(b=>b.type==='ternak');
 const tabsH=`<div class="tabs" style="margin:10px 0 4px">${[['armada','Armada ('+S.fleet.length+')'],['rute','Rute ('+resto.length+')'],['sup','Supplier (2)']].map(([v,l])=>`<button class="${U.stab===v?'on':''}" data-a="tab" data-k="stab" data-v="${v}">${l}</button>`).join('')}</div>`;
 const list=U.stab==='armada'?S.fleet.slice(0,3).map(v=>`<div class="vrow">${im(VIMG[v.type])}<span class="grow"><b>${V[v.type].n}</b><br><span class="mut">${v.cond<40?'Perawatan':'Kapasitas '+fmt(V[v.type].cap)+' kg'}</span></span><div style="width:34%">${bar(v.cond,v.cond<40?'or':'')}</div><b>${Math.round(v.cond)}%</b></div>`).join(''):U.stab==='rute'?resto.slice(0,3).map(b=>`<div class="vrow"><span class="grow"><b>${esc(bizName(b))}</b><br><span class="mut">${rp(logCost(b))}/porsi</span></span><b>${fmt(b.stock)} porsi</b></div>`).join(''):`<div class="vrow"><span class="grow"><b>CV Rempah Jaya</b><br><span class="mut">Bumbu ${rp(bumbuPrice())}/kg</span></span><button class="btn sm" data-a="bumbu" data-v="50">50 kg</button></div><div class="vrow"><span class="grow"><b>PT Ayam Siap Saji</b><br><span class="mut">${rp(porsiPrice())}/porsi</span></span></div>`;
 return`<section class="card pn">${ph(5,'Supply Chain & Logistik',openBtn('supply'))}<b>Rantai Pasok: Ayam Goreng</b>
 <div class="chain" style="margin-top:6px"><div>${im('scTernak')}Peternakan<div class="mut">Produksi</div></div><span class="ar">→</span><div>${im('truck')}Distribusi<div class="mut">(${S.fleet.length} Armada)</div></div><span class="ar">→</span><div>${im('scGudang')}Gudang<div class="mut">Stok ${fmt(S.inv.ag)}</div></div><span class="ar">→</span><div>${im('scResto')}Restoran<div class="mut">Penjualan</div></div></div>
 <div class="p05b"><div>${tabsH}${list||'<div class="empty">Kosong</div>'}</div><div class="mm">${routeMap()}<button class="btn pri sm" data-a="route" ${S.routeOpt>0?'disabled':''}>${S.routeOpt>0?'Rute optimal '+S.routeOpt+' hari':'Optimasi Rute'}</button></div></div></section>`;
}
function bigPerson(s){return im(ROLESPR[s.role]||'staf')}
function p06(){
 const sel=staffById(U.sdm)||S.staff.find(s=>s.role==='Koki')||S.staff[0];
 return`<section class="card pn">${ph(6,'Manajemen SDM (Karyawan)',openBtn('sdm'))}<div class="p06b"><div><div class="hd" style="margin-bottom:4px"><b>Karyawan (${S.staff.length}/${maxStaff()})</b><button class="btn sm" data-a="nav" data-v="sdm">Semua</button></div>
 ${S.staff.slice(0,4).map(s=>{const e=Math.round(effOf(s,(bizById(s.biz)||{type:'resto'}).type)/1.1*100);return`<div class="row click ${sel&&s.id===sel.id?'sel':''}" data-a="pickstaff" data-v="${s.id}" tabindex="0">${face(s,30)}<div class="grow"><b class="ell">${esc(s.name)}</b><div class="small mut ell">${s.role} · Lv. ${s.lvl}</div></div><div style="width:26%">${bar(e)}</div><b class="small">${e}%</b></div>`}).join('')}</div>
 ${sel?`<div><div class="chefbox">${bigPerson(sel)}<div><b style="font-size:15px">${esc(sel.name)}</b><div class="mut">${sel.role}</div><span class="pill solid">Lv. ${sel.lvl}</span> ${stars(((sel.spd+sel.qual+sel.svc)/3-30)/14)}</div></div>
 <div class="st2">${[['Kecepatan',sel.spd],['Kualitas',sel.qual],['Pelayanan',sel.svc],['Stamina',sel.stam]].map(([l,v])=>`<span>${l}</span>${bar(v,l==='Stamina'&&v<25?'rd':'')}<b>${Math.round(v)}</b>`).join('')}</div>
 <div class="capbox" style="margin-top:6px">Gaji: ${rp(sel.sal)} / hari</div>
 <div class="acts3" style="margin-top:6px"><button class="btn" data-a="train" data-v="${sel.id}">Pelatihan</button><button class="btn pri" data-a="lvlstaff" data-v="${sel.id}" ${sel.lvl>=10?'disabled':''}>Naik Level</button><button class="btn" data-a="nav" data-v="sdm">Rotasi</button></div></div>`:''}</div></section>`;
}
function p07(){
 const days=S.hist.slice(-7),i7=days.reduce((a,d)=>a+d.inc,0),e7=days.reduce((a,d)=>a+d.exp,0),av=assetValue();
 const fk=(c,ic,l,v,cl)=>`<div class="fk"><span class="fi" style="background:${c}">${ic}</span><div><small>${l}</small><b class="${cl||''}">${v}</b></div></div>`;
 return`<section class="card pn">${ph(7,'Keuangan & Cash Flow',openBtn('keuangan'))}<div class="tabs">${[['sum','Ringkasan'],['kas','Arus Kas'],['lr','Laba Rugi'],['neraca','Neraca'],['pinj','Pinjaman']].map(([v,l])=>`<button class="${v==='sum'?'on':''}" data-a="fin" data-v="${v}">${l}</button>`).join('')}</div>
 <div class="p07b"><div><b>Arus Kas (7 Hari Terakhir)</b><div class="fig" data-chart="cash"><svg></svg></div><div class="legend"><span><i style="background:var(--g)"></i>Pemasukan</span><span><i style="background:var(--red)"></i>Pengeluaran</span><span><i style="background:var(--blue)"></i>Arus Kas</span></div></div>
 <div>${fk('#e9f5e7',I_CASH,'Cash',rp(S.cash),S.cash<0?'rd':'')}${fk('#e9f5e7',icn(IC.aset),'Total Aset',rps(av+Math.max(0,S.cash)))}${fk('#fde8e8',icn('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8"/>','#e0393e'),'Total Utang',rp(S.debt),'rd')}${fk('#fff1dc',icn('<path d="M4 19l6-6 4 4 6-8"/>','#f08c00'),'Operating Margin',i7?Math.round((i7-e7)/i7*100)+'%':'-')}</div></div></section>`;
}
function p08(){
 const items=U.atab==='Kendaraan'?S.fleet.slice(0,3).map(v=>`<div class="acard">${im(VIMG[v.type])}<b>${V[v.type].n}</b><span class="mut">Kondisi ${Math.round(v.cond)}%</span><span>Kapasitas ${fmt(V[v.type].cap)} kg</span></div>`):S.assets.filter(a=>A[a.type].cat===U.atab||(U.atab==='Properti'&&A[a.type].cat==='Lahan')).slice(0,3).map(a=>{const k=BIMG[a.type];return`<div class="acard">${k?im(k):`<svg viewBox="0 0 120 90" aria-hidden="true">${box(60,62,.9,.6,30,22,'#dfe9f3','#9fb0c0').svg}</svg>`}<b>${A[a.type].n}</b>${a.type==='kos'?`<span class="orc b">Lv. ${a.lvl}</span><span>Hunian ${a.occ||0} / ${10*a.lvl}</span>${stars(4)}`:a.type==='gudang'?`<span class="orc b">Lv. ${a.lvl}</span><span>Kapasitas ${fmt(12000*a.lvl)} kg</span><span><span class="rd b">Biaya</span> ${rps(150e3*a.lvl)}/hari</span>`:a.type==='lahan'?`<span class="gn b">Luas ${a.ha} ha</span><span>Produksi sayuran</span><span><span class="rd b">Potensi</span> ${rps(a.ha*45*7000)}/hari</span>`:`<span class="mut">${A[a.type].d}</span>`}</div>`});
 return`<section class="card pn">${ph(8,'Aset & Properti',openBtn('aset'))}<div style="display:flex;gap:8px;align-items:center"><div class="tabs grow" style="margin:0">${['Properti','Kendaraan','Mesin','Lahan'].map(v=>`<button class="${U.atab===v?'on':''}" data-a="tab" data-k="atab" data-v="${v}">${v}</button>`).join('')}</div><button class="btn pri sm" data-a="assetshop">+ Beli Aset</button></div>
 <div class="ac3" style="margin-top:10px">${items.join('')||'<div class="empty" style="grid-column:1/-1">Belum ada aset di sini.</div>'}</div></section>`;
}
function treeHTML(){const a=S.active;return`<div class="tree">${'<svg></svg>'}${[0,1,2,3].map(ci=>`<div class="tcol">${Object.entries(RES).filter(([,x])=>x.col===ci).map(([k,x])=>{const lk=resLocked(k);return`<button class="node ${k===U.res?'on':''} ${lk?'lock':''} ${a&&a.id===k?'run':''}" data-a="selres" data-v="${k}" data-node="${k}"><span class="ni">${lk?'<svg width="14" height="14" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2" fill="#8a9187"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#8a9187" stroke-width="2"/></svg>':icn(IC.riset)}</span><span><b>${x.n}</b>${lk&&x.lv&&S.lvl<x.lv?'Terbuka di Lv. '+x.lv:'Lv. '+S.res[k]+'/'+x.max}</span></button>`}).join('')}</div>`).join('')}</div>`}
function p09(){
 const id=U.res,r=RES[id],c=resCost(id),lk=resLocked(id),a=S.active,max=S.res[id]>=r.max;
 return`<section class="card pn">${ph(9,'Riset & Upgrade',openBtn('riset'))}${treeHTML()}
 <div class="hd" style="margin:10px 0 2px"><b>${r.n} Lv. ${S.res[id]} → ${max?'maks':'Lv. '+(S.res[id]+1)}</b>${a?`<span class="pill or">${RES[a.id].n}: ${a.left} jam</span>`:''}</div><div class="small mut">${r.fx}</div>
 <div style="display:flex;gap:12px;align-items:center;margin-top:6px;flex-wrap:wrap;font-size:12px"><span>${icn(IC.keuangan)}<b>Biaya Riset</b><br>${rps(c.m)}</span><span>${icn(IC.event)}<b>Lama Riset</b><br>${c.h} jam</span><span>${icn(IC.riset)}<b>Poin Riset</b><br>${fmt(c.p)} / ${fmt(S.rp)}</span><button class="btn pri" style="margin-left:auto;min-width:110px" data-a="dores" ${lk||max||a?'disabled':''}>Riset</button></div></section>`;
}
function p10(){
 const c=CITY[U.city],op=regOpen(c.r),cost=openCost('resto',U.city);
 return`<section class="card pn">${ph(10,'Peta Wilayah & Ekspansi',openBtn('peta'))}<div class="p10b"><div class="reg">${Object.entries(REG).map(([k,r])=>`<button class="${U.reg===k?'on':''}" data-a="reg" data-v="${k}">${icn(regOpen(k)?IC.peta:'<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',regOpen(k)?'':'#8a9187')}<span><b>${r.n}</b><small>${regOpen(k)?(S.biz.some(b=>CITY[b.city].r===k)?'Pengembangan':'Tersedia'):'Terkunci (Lv. '+r.lv+')'}</small></span></button>`).join('')}</div>
 <div class="mapimg">${regionMap(U.reg,true)}</div></div>
 <div class="cityb"><b style="font-size:14px;grid-column:1/-1">${c.n}</b><span>Daya Beli ${stars(c.beli)}</span><span>Biaya Sewa <b class="${c.rent>1?'rd':'gn'}">${c.rent>1?'+':''}${Math.round((c.rent-1)*100)}%</b></span><button class="btn pri sm" style="grid-row:span 2" data-a="openbiz" data-c="${U.city}" ${op?'':'disabled'}>${op?'Buka Cabang<br>'+rps(cost):'Terkunci'}</button><span>Kompetisi ${stars(compOf(U.city))}</span><span>Pendapatan <b class="${c.beli>=4?'gn':'orc'}">${c.beli>=4?'Tinggi':c.beli>=3?'Sedang':'Rendah'}</b></span></div></section>`;
}
function banner(){const se=seasonAt(S.day),c=cyc(S.day);const bg=se&&se.n==='Ramadan'?`<img class="bbg2" src="${IMG.ramadan_banner[0]}" alt="">`:'';return`<div class="banner ${se?(se.n==='Ramadan'?'ram':''):'idle'}">${bg}${se&&se.n!=='Ramadan'?im('ramart'):''}<div class="bt" ${se?'':'style="margin-left:14px"'}><small>${se?'Event Musiman':'Tidak ada event musiman'}</small><h3>${se?se.n+' (H-'+(se.e-c)+')':'Hari Biasa'}</h3><div class="small">${se?se.d:'Waktu tepat untuk upgrade dan ekspansi.'}</div>${se?`<div class="small">Durasi: ${se.e-se.s} hari</div>`:''}</div></div>`}
function p11(){
 const se=seasonAt(S.day),c=cyc(S.day),up=SEASONS.filter(s=>!se||s.n!==se.n).map(s=>{let dd=s.s-c;if(dd<=0)dd+=120;return{...s,dd}}).sort((a,b)=>a.dd-b.dd).slice(0,2);
 return`<section class="card pn">${ph(11,'Event & Dinamika Ekonomi',openBtn('event'))}<div class="tabs">${[['event','Event'],['eko','Ekonomi'],['berita','Berita']].map(([v,l])=>`<button class="${v==='event'?'on':''}" data-a="evt" data-v="${v}">${l}</button>`).join('')}</div>${banner()}
 <b style="display:block;margin:10px 0 2px">Event Mendatang</b>${up.map(s=>`<div class="mrow">${icn(IC.event,'#f08c00')}<span class="grow"><b>${s.n}</b><br><span class="mut">${s.d.split(',')[0]}</span></span><span class="mut nw">(${s.dd} hari lagi)</span></div>`).join('')}</section>`;
}
function p12(){
 const list=U.mtab==='main'?MAIN:U.mtab==='daily'?DAILY:ACH,cl=U.mtab==='daily'?S.today.claimed:S.claimed;
 const rows=list.filter(m=>!cl[m.id]).slice(0,4);
 return`<section class="card pn">${ph(12,'Misi & Progression',openBtn('misi'))}<div class="p12b"><div><div class="tabs">${[['main','Misi Utama'],['daily','Misi Harian'],['ach','Pencapaian']].map(([v,l])=>`<button class="${U.mtab===v?'on':''}" data-a="tab" data-k="mtab" data-v="${v}">${l}</button>`).join('')}</div>
 ${rows.map(m=>{const[c,t]=m.f(),d=c>=t;return`<div class="mrow">${icn(IC.misi)}<span class="grow"><b>${m.n}</b><br><span class="mut">(${fmt(Math.min(c,t))} / ${fmt(t)})</span></span><span class="gem">${I_GEM.replace('class="i"','width="13" height="13"')}${m.g}</span><button class="ok ${d?'':'dis'}" data-a="claim" data-v="${m.id}" ${d?'':'disabled'} aria-label="Klaim hadiah">✓</button></div>`}).join('')||'<div class="empty">Semua misi di tab ini sudah diklaim.</div>'}</div>
 <div class="ladder"><b>Progress Karier</b>${RANKS.map(r=>{const cur=S.lvl>=r[1]&&S.lvl<=r[2],lock=S.lvl<r[1];return`<div class="row ${cur?'cur':''}">${lock?icn('<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>','#8a9187'):icn('<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.3 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z"/>',cur?'#fff':'#3f9a45')}<span class="grow small b">${r[0]}</span><span class="small ${cur?'':'mut'}">(Lv. ${r[1]}-${r[2]})</span></div>`}).join('')}</div></div></section>`;
}
function p13(){
 const on=S.res.fr>0,om=S.fr.reduce((a,f)=>a+(f.last||f.base),0);
 return`<section class="card pn">${ph(13,'Franchise & Ekspansi',openBtn('franchise'))}<div class="p13b">${im('frResto')}<div><b style="font-size:14px">Franchise Restoran Ayam</b><div class="small mut">Kembangkan bisnis jadi jaringan nasional.</div>
 <div class="trio"><div>${icn(IC.sdm)}<span><b>${S.fr.length}</b><br>Cabang</span></div><div>${icn(IC.keuangan)}<span>Omzet<br><b>${rps(om)}/hari</b></span></div><div>${icn(IC.aset)}<span>Biaya<br><b>Rp 50 jt</b></span></div></div></div></div>
 <div style="text-align:right;margin-top:8px">${on?`<button class="btn pri" data-a="nav" data-v="franchise">Kelola Jaringan</button>`:`<button class="btn" data-a="nav" data-v="franchise">Terkunci (Lv. 30)</button>`}</div></section>`;
}
function lbAll(){const me={n:S.name,lv:S.lvl,w:worth(),me:1,kind:'Kamu'};const pl=(CL.board||[]).filter(x=>x.id!==CL.uid&&typeof x.worth==='number').map(x=>({n:String(x.name||'Pemain'),lv:+x.lvl||1,w:+x.worth||0,kind:'Pemain'}));return[...S.rivals.map(r=>({...r,kind:'NPC'})),...pl,me].sort((a,b)=>b.w-a.w)}
function p14(){
 const all=lbAll(),me=all.find(x=>x.me),rank=all.indexOf(me)+1,nextA=ACH.find(m=>!isDone(m)),med=['medal_gold','medal_silver','medal_bronze'];
 return`<section class="card pn">${ph(14,'Leaderboard & Prestasi',openBtn('leaderboard'))}<div class="tabs">${[['lb','Leaderboard'],['pr','Prestasi']].map(([v,l])=>`<button class="${v==='lb'?'on':''}" data-a="lbt" data-v="${v}">${l}</button>`).join('')}</div>
 <div class="p14b">${im('trophy','tro')}<div>${all.slice(0,3).map((r,i)=>`<div class="mrow" style="padding:4px 0">${im(med[i],'med')}<span class="grow"><b class="ell">${esc(r.n)}</b><span class="mut small">${r.kind} · Lv. ${r.lv}</span></span><b class="nw">${rps(r.w)}</b></div>`).join('')}<div class="small mut">Kamu peringkat #${rank} dari ${all.length}</div></div>
 <div class="lock">${im('medal_gold')}<div><b>${nextA?'Prestasi Terkunci':'Semua prestasi terbuka'}</b><div class="mut">${nextA?esc(nextA.n):''}</div>${nextA?`<div>(${fmt(Math.min(...nextA.f()))} / ${fmt(nextA.f()[1])})</div>`:''}</div></div></div></section>`;
}
function p15(){
 const gear=icn(IC.pengaturan,'#3f9a45');
 return`<section class="card pn">${ph(15,'Pengaturan & Akun',openBtn('pengaturan'))}<div class="p15b"><div>
 <div class="srow" data-a="nav" data-v="pengaturan" tabindex="0">${gear}Akun & Simpan<span>Progres tersimpan di browser ini</span></div>
 <div class="srow" data-a="nav" data-v="pengaturan" tabindex="0">${gear}Pengaturan Game<span>Kecepatan ${S.speed}x, otomatisasi</span></div>
 <div class="srow" data-a="set" data-v="toast" tabindex="0">${gear}Notifikasi<span>${S.set.toast?'Aktif':'Mati'}: event, produksi, laporan</span></div></div>
 <div class="savec"><svg width="34" height="34" viewBox="0 0 40 40"><path d="M11 30h19a7 7 0 0 0 1-14 10 10 0 0 0-19 2 6 6 0 0 0-1 12z" fill="#5cb251"/><path d="M15 23l4 4 7-8" stroke="#fff" stroke-width="2.6" fill="none"/></svg><div>${S.saved?'Tersimpan':'Belum tersimpan'}<div class="mut" style="font-weight:600">${S.saved?'Terakhir: Hari '+S.saved.d+', '+String(S.saved.h).padStart(2,'0')+':00':'Simpan otomatis tiap ganti hari'}</div></div></div></div></section>`;
}
function p16(){
 const days=S.hist.slice(-7),ti=days.reduce((a,d)=>a+d.inc,0),te=days.reduce((a,d)=>a+d.exp,0),inv=S.biz.reduce((a,b)=>a+b.inv,0)+S.assets.reduce((a,x)=>a+x.inv,0)+S.fleet.reduce((a,v)=>a+V[v.type].cost,0);
 return`<section class="card pn">${ph(16,'Laporan Lengkap',openBtn('laporan'))}<div class="tabs">${[['over','Overview'],['biz','Per Bisnis'],['wil','Per Wilayah'],['eko','Ekonomi']].map(([v,l])=>`<button class="${v==='over'?'on':''}" data-a="rep" data-v="${v}">${l}</button>`).join('')}</div>
 <div class="p16b">${im('lapIcon')}<div><small>Total Pendapatan</small><b class="gn">${rps(ti)}</b></div><div><small>Total Pengeluaran</small><b class="rd">${rps(te)}</b></div><div><small>Laba Bersih</small><b class="gn">${rps(ti-te)}</b></div><div><small>ROI tahunan</small><b class="gn">${inv?((ti-te)/7*365/inv*100).toFixed(1).replace('.',','):'0'}%</b></div></div><div class="small mut" style="margin-top:4px">Data 7 hari terakhir</div></section>`;
}
function vHome(){
 if(!bizById(U.biz))U.biz=(S.biz.find(b=>b.type==='resto')||S.biz[0]||{}).id;
 return `<div class="world-hud"><div class="world-stats">${statsRow()}</div><div class="world-weather">${weatherCard()}</div><div class="world-profit"><small>Laba hari ini</small><b>${rp(S.today.inc-S.today.exp)}</b><button class="btn sm" data-a="nav" data-v="laporan">Laporan</button></div><div class="world-map"><button class="btn" data-a="nav" data-v="peta">Peta wilayah · ${esc(CITY[homeHub()].n)}</button></div></div>`;
}

function bizStatus(b){if(!isOpen(b,S.hour))return'<span class="pill gr">Tutup</span>';if(b.type==='pabrik'&&b.paused)return'<span class="pill gr">Dijeda</span>';if((b.type==='pabrik'&&b.short)||(b.type==='resto'&&b.stock<10))return'<span class="pill or">Bahan kurang</span>';return'<span class="pill">Operasional</span>'}
function vBisnis(){
 const cats=['Semua','Kuliner','Retail','Produksi','Hiburan'],list=S.biz.filter(b=>U.bf==='Semua'||T[b.type].cat===U.bf);
 if(!bizById(U.biz))U.biz=(list[0]||S.biz[0]||{}).id;const b=bizById(U.biz);
 return`<div class="g"><section class="card s5"><div class="hd">${ph(2,'Manajemen Bisnis')}<button class="btn pri" data-a="openbiz">+ Buka bisnis</button></div>
 <div class="chips">${cats.map(c=>`<button class="chip ${U.bf===c?'on':''}" data-a="bf" data-v="${c}">${c} (${c==='Semua'?S.biz.length:S.biz.filter(x=>T[x.type].cat===c).length})</button>`).join('')}</div>
 ${list.map(x=>{const st=S.today.biz[x.id]||{rev:0,cost:0},n=st.rev-st.cost;return`<div class="row click ${x.id===U.biz?'sel':''}" data-a="selbiz" data-v="${x.id}" tabindex="0">${spr(x.type)}<div class="grow"><b>${esc(bizName(x))}</b><div class="small mut">Lv. ${x.lvl} · ${T[x.type].cat} ${bizStatus(x)}</div><div>${stars(x.rep/20)}</div></div><b class="num ${n<0?'rd':'gn'}">${rps(n)}</b></div>`}).join('')||'<div class="empty">Belum ada bisnis di kategori ini.</div>'}</section>
 ${b?`<section class="card s7">${bizDetail(b)}</section>`:''}</div>`;
}
function ring(p,lab){const r=34,c=2*Math.PI*r;return`<svg class="ring" viewBox="0 0 96 96" role="img" aria-label="${lab} ${Math.round(p)}%"><circle cx="48" cy="48" r="${r}" fill="none" stroke="var(--line)" stroke-width="10"/><circle cx="48" cy="48" r="${r}" fill="none" stroke="var(--g)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c*clamp(p,0,100)/100} ${c}" transform="rotate(-90 48 48)"/><text x="48" y="55" text-anchor="middle">${Math.round(p)}%</text></svg>`}
function bizDetail(b){
 const t=T[b.type],st=S.today.biz[b.id]||{rev:0,cost:0,cust:0,lost:0,cap:0,made:0,out:0,sup:0},shop=t.kind==='shop',mm=menuMult(b);
 let body='';
 if(U.btab==='op'){
  const staff=staffOf(b);
  const perf=shop?`<div class="kpis">${kpi('Pelanggan',fmt(st.cust)+' <span class="small mut">'+fmt(st.lost)+' tak terlayani</span>')}${kpi('Pendapatan',rp(st.rev),'gn')}${kpi('Pengeluaran',rp(st.cost),'rd')}${kpi('Laba bersih',rp(st.rev-st.cost),st.rev-st.cost>=0?'gn':'rd')}</div>`
   :`<div class="kpis">${kpi(b.type==='ternak'?'Produksi hari ini':'Output hari ini',fmt(st.made)+(b.type==='ternak'?' kg':' unit'))}${kpi('Laju sekarang',fmt(prodRate(b))+(b.type==='ternak'?' kg/jam':' unit/jam'))}${kpi('Pendapatan',rp(st.rev),'gn')}${kpi('Pengeluaran',rp(st.cost),'rd')}</div>`;
  const util=st.cap?(shop?st.cust/st.cap*100:st.made/st.cap*100):0;
  body=`<h3 style="margin-bottom:8px">Kinerja hari ini</h3>${perf}
  <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:12px">${ring(util,'Kapasitas terpakai')}<div class="grow" style="min-width:180px"><div class="b">${shop?'Kapasitas layanan':'Utilisasi produksi'}</div><div class="small mut">${shop?fmt(capHour(b))+' '+t.unit+' per jam, buka '+String(b.hours[0]).padStart(2,'0')+':00 sampai '+String(b.hours[1]%24).padStart(2,'0')+':00':'Efisiensi tim '+Math.round(staffEff(b)*100)+'%'}</div>
  ${shop?`<div style="margin-top:8px" class="b">Kepuasan pelanggan ${Math.round(b.rep)}%</div>${bar(b.rep)}`:''}
  ${b.type==='resto'?`<div style="margin-top:8px" class="b">Stok ayam goreng ${fmt(b.stock)} / ${fmt(b.target)} porsi</div>${bar(b.stock/b.target*100,b.stock<b.target*.3?'or':'')}`:''}
  ${b.promo>0?`<div style="margin-top:8px"><span class="pill or">Promosi aktif ${b.promo} jam lagi</span></div>`:''}</div></div>
  <h3 style="margin:14px 0 4px">Tim (${staff.length}/${t.slots})</h3>${staff.map(s=>`<div class="row">${face(s,36)}<div class="grow"><b>${esc(s.name)}</b> <span class="small mut">${s.role}, Lv ${s.lvl}</span><div class="small mut">Stamina ${Math.round(s.stam)}%</div></div><div style="width:30%">${bar(s.stam,s.stam<25?'rd':s.stam<50?'or':'')}</div></div>`).join('')||'<div class="empty">Belum ada karyawan. Bisnis jalan di efisiensi minimum.</div>'}`;
 }else if(U.btab==='up'){
  const max=b.lvl>=10,c=upCost(b);
  body=`<div class="kpis">${kpi('Level sekarang','Lv '+b.lvl)}${shop?kpi('Kapasitas per jam',fmt(capHour(b))+' → '+fmt(capHour(b,b.lvl+1))):kpi('Output per jam',fmt(prodRate(b))+' → '+fmt(prodRate(b,b.lvl+1)))}${shop?kpi('Daya tarik',(Math.pow(b.lvl,.85)).toFixed(2)+'x → '+(Math.pow(b.lvl+1,.85)).toFixed(2)+'x'):''}${kpi('Biaya operasional/hari',rps(T[b.type].opex*Math.pow(b.lvl,.7)*CITY[b.city].rent)+' → '+rps(T[b.type].opex*Math.pow(b.lvl+1,.7)*CITY[b.city].rent))}</div>
  <div class="acts"><button class="btn pri" data-a="upbiz" ${max?'disabled':''}>${max?'Level maksimal':'Upgrade ke Lv '+(b.lvl+1)+' · '+rps(c)+' · 10 energi'}</button><button class="btn red" data-a="sellbiz">Jual bisnis · ${rps(b.inv*.5)}</button></div>
  <p class="small mut">Total investasi di bisnis ini ${rp(b.inv)}. Jual bisnis mengembalikan 50% investasi dan melepas karyawannya.</p>`;
 }else if(U.btab==='menu'){
  if(b.type==='pabrik')body=`<h3 style="margin-bottom:6px">Resep produksi</h3>${[['auto','Otomatis: penuhi stok restoran dulu, sisanya nugget'],['ag',RECIPE.ag.n],['ng',RECIPE.ng.n]].map(([v,l])=>`<div class="row click ${b.recipe===v?'sel':''}" data-a="recipe" data-v="${v}" tabindex="0"><span class="pill ${b.recipe===v?'':'gr'}">${b.recipe===v?'Dipakai':'Pilih'}</span><span class="grow">${l}</span></div>`).join('')}<p class="small mut">1 porsi ayam goreng butuh 0,12 kg daging dan 0,035 kg bumbu. 1 nugget butuh 0,05 kg daging dan 0,01 kg bumbu, dijual Rp 4.500.</p>`;
  else if(b.type==='ternak')body=`<div class="empty">Peternakan tidak punya menu. Atur penjualan surplus daging di menu Produksi.</div><div class="acts"><button class="btn" data-a="nav" data-v="produksi">Buka Produksi</button></div>`;
  else body=MENU[b.type].map(m=>{const own=b.menu.includes(m.id),lock=(m.req||0)>S.res.menu;return`<div class="row"><div class="grow"><b>${m.n}</b><div class="small mut">${m.d>1?'Permintaan +'+Math.round((m.d-1)*100)+'% ':''}${m.p>1?'Harga +'+Math.round((m.p-1)*100)+'% ':''}${m.d===1&&m.p===1?'Menu dasar':''}${lock?' · butuh riset Pengembangan Menu Lv '+m.req:''}</div></div>${own?'<span class="pill">Tersedia</span>':`<button class="btn sm ${lock?'':'pri'}" data-a="buymenu" data-v="${m.id}" ${lock?'disabled':''}>${rps(m.c)}</button>`}</div>`}).join('');
 }else if(U.btab==='harga'){
  if(!shop)body=`<div class="kpis">${kpi('Harga daging pasar',rp(S.econ.daging)+'/kg')}${kpi('Harga nugget grosir',rp(4500*S.econ.daging/30000))}${kpi('Harga bumbu',rp(bumbuPrice())+'/kg')}</div><p class="small mut">Produk pabrik dan peternakan mengikuti harga pasar. Lihat tren di menu Event, tab Ekonomi.</p>`;
  else{const unit=t.ref*b.price*mm.p;body=`<label for="price" class="b">Harga jual per ${t.unit}: <span id="pv">${rp(unit)}</span></label><input type="range" id="price" min="70" max="150" step="5" value="${Math.round(b.price*100)}"><div class="kpis"><div class="kpi"><small>Pengaruh ke permintaan</small><b id="pd">${Math.round(priceF(b)*100)}%</b></div><div class="kpi"><small>Harga acuan pasar</small><b>${rp(t.ref*mm.p)}</b></div><div class="kpi"><small>Margin kotor</small><b id="pm">${b.type==='resto'?'stok':Math.round((1-t.cogs*supMod())*100)+'%'}</b></div></div><p class="small mut">Harga di atas acuan menurunkan permintaan dan pelan-pelan menurunkan kepuasan. Harga murah menarik pelanggan, tapi pastikan kapasitas cukup.</p>`}
 }else{
  const days=S.hist.slice(-7);const mx=Math.max(1,...days.map(d=>{const x=d.biz[b.id]||{rev:0,cost:0};return Math.max(x.rev,x.cost)}));
  body=`<div class="scroll"><table><thead><tr><th>Hari</th><th class="num">Pendapatan</th><th class="num">Biaya</th><th class="num">Laba</th><th>${shop?'Pelanggan':'Output'}</th></tr></thead><tbody>${days.map(d=>{const x=d.biz[b.id]||{rev:0,cost:0,cust:0,made:0};return`<tr><td class="nw">Hari ${d.day}</td><td class="num">${rps(x.rev)}</td><td class="num">${rps(x.cost)}</td><td class="num ${x.rev-x.cost<0?'rd':'gn'}">${rps(x.rev-x.cost)}</td><td class="num">${fmt(shop?x.cust:x.made)}</td></tr>`}).join('')||'<tr><td colspan="5" class="mut">Belum ada riwayat.</td></tr>'}</tbody></table></div>`;
 }
 return`${ph(3,'Detail Bisnis')}<div class="dethd">${spr(b.type,'big')}<div class="grow"><div class="hd" style="margin:0"><h2>${esc(bizName(b))}</h2>${bizStatus(b)}</div><div class="mut b">${T[b.type].n}, Lv ${b.lvl} · ${CITY[b.city].n}</div><div>${stars(b.rep/20)} <span class="small mut">reputasi ${Math.round(b.rep)}</span></div></div></div>
 ${tabs('btab',[['op','Operasional'],['up','Upgrade'],['menu',b.type==='pabrik'?'Resep':'Menu'],['harga','Harga'],['lap','Laporan']])}${body}
 <div class="acts"><button class="btn" data-a="staffmodal">${ico('sdm')} Atur karyawan</button><button class="btn" data-a="stockmodal">${ico('produksi')} Kelola stok</button>${shop?`<button class="btn" data-a="promo">${ico('event')} Promosi</button>`:''}<button class="btn" data-a="hoursmodal">${ico('event')} Jadwal operasional</button></div>`;
}
function vProduksi(){
 const pab=S.biz.filter(b=>b.type==='pabrik'),ter=S.biz.filter(b=>b.type==='ternak'),cap=gCap(),used=gUsed();
 const pc=pab.map(b=>{const st=S.today.biz[b.id]||{made:0,cap:0,ag:0,ng:0},rate=prodRate(b),R=RECIPE[b.cur||'ag'],dayCap=rate*(b.hours[1]-b.hours[0]);const status=b.paused?'Dijeda':!isOpen(b,S.hour)?'Tutup (buka '+b.hours[0]+':00)':b.short?'Bahan kurang':'Berjalan';
  return`<section class="card s8"><div class="hd"><div style="display:flex;gap:12px;align-items:center">${spr('pabrik')}<div><h2>${esc(bizName(b))}</h2><span class="pill ${status==='Berjalan'?'':'or'}">${status}</span> <span class="small mut">Lv ${b.lvl}</span></div></div><button class="btn ${b.paused?'pri':''}" data-a="pause" data-v="${b.id}">${b.paused?'Lanjutkan produksi':'Jeda produksi'}</button></div>
  <div class="flow"><div class="nd"><span class="mut">Input bahan baku</span><b>Daging ayam ${fmt(S.inv.daging)} kg</b><b>Bumbu ${fmt(S.inv.bumbu)} kg</b><span class="small mut">butuh ${(rate*R.d).toFixed(1).replace('.',',')} kg dan ${(rate*R.b).toFixed(1).replace('.',',')} kg per jam</span></div><span class="ar">→</span>${spr('pabrik')}<span class="ar">→</span><div class="nd"><span class="mut">Output hari ini</span><b>${fmt(st.ag||0)} porsi ayam goreng</b><b>${fmt(st.ng||0)} nugget beku</b><span class="small mut">${fmt(rate)} unit per jam</span></div></div>
  <div style="margin-top:12px" class="b">Produksi hari ini ${fmt(st.made)} / ${fmt(dayCap)} unit</div>${bar(st.made/dayCap*100,b.short?'or':'')}
  <div class="acts"><button class="btn" data-a="selbiz" data-v="${b.id}" data-t="menu">Resep: ${b.recipe==='auto'?'Otomatis':b.recipe==='ag'?'Ayam goreng':'Nugget'}</button><button class="btn" data-a="buyasset" data-v="goreng" ${hasM('goreng')?'disabled':''}>${hasM('goreng')?'Mesin otomatis terpasang':'Upgrade mesin · '+rps(A.goreng.cost)}</button><button class="btn" data-a="nav" data-v="riset" data-r="eff">Efisiensi Lv ${S.res.eff}</button></div></section>`}).join('');
 const tc=ter.map(b=>{const st=S.today.biz[b.id]||{made:0};return`<section class="card s4"><div class="hd"><div style="display:flex;gap:12px;align-items:center">${spr('ternak')}<div><h3>${esc(bizName(b))}</h3><span class="small mut">Lv ${b.lvl}</span></div></div>${bizStatus(b)}</div><div class="kpis">${kpi('Hari ini',fmt(st.made)+' kg')}${kpi('Laju',prodRate(b).toFixed(1).replace('.',',')+' kg/jam')}${kpi('Biaya pakan',rp(11000*S.econ.daging/30000)+'/kg')}</div><div class="acts"><button class="btn" data-a="buyasset" data-v="inkubator" ${hasM('inkubator')?'disabled':''}>${hasM('inkubator')?'Inkubator terpasang':'Inkubator · '+rps(A.inkubator.cost)}</button></div></section>`}).join('');
 const inv=[['Daging ayam',S.inv.daging,'kg',S.inv.daging],['Bumbu',S.inv.bumbu,'kg',S.inv.bumbu],['Ayam goreng siap kirim',S.inv.ag,'porsi',S.inv.ag*.15]];
 return`<div class="g"><section class="card" style="padding:10px 14px">${ph(4,'Produksi & Pabrik')}<div class="small mut">Peternakan menghasilkan daging, pabrik mengolahnya jadi ayam goreng, truk mengirim ke restoran.</div></section>${pc||`<section class="card s8"><div class="empty">Belum punya pabrik olahan. Pabrik mengubah daging dan bumbu jadi ayam goreng untuk restoranmu, jauh lebih murah dari supplier.</div><div class="acts"><button class="btn pri" data-a="openbiz" data-v="pabrik">Bangun pabrik</button></div></section>`}
 <section class="card s4"><div class="hd"><h3>Gudang</h3><span class="pill bl">${CITY[homeCity()].n}</span></div><div class="b">Terpakai ${fmt(used)} / ${fmt(cap)} kg</div>${bar(used/cap*100,used/cap>.85?'or':'bl')}
 ${inv.map(i=>`<div class="row"><span class="grow">${i[0]}</span><b class="num">${fmt(i[1])} ${i[2]}</b></div>`).join('')}
 <div class="acts"><button class="btn" data-a="bumbu" data-v="50">Beli bumbu 50 kg · ${rps(50*bumbuPrice())}</button><button class="btn" data-a="selldaging">Jual daging 100 kg</button></div>
 <div class="sw">Beli bumbu otomatis saat sisa di bawah 20 kg<button class="tg ${S.set.autoBumbu?'on':''}" data-a="set" data-v="autoBumbu" aria-pressed="${S.set.autoBumbu}" aria-label="Beli bumbu otomatis"></button></div>
 <div class="sw">Jual surplus daging jam 21:00, sisakan ${S.set.reserve} kg<button class="tg ${S.set.sellSurplus?'on':''}" data-a="set" data-v="sellSurplus" aria-pressed="${S.set.sellSurplus}" aria-label="Jual surplus daging"></button></div>
 <div class="acts"><button class="btn sm" data-a="reserve" data-v="-50">Cadangan -50 kg</button><button class="btn sm" data-a="reserve" data-v="50">Cadangan +50 kg</button></div></section>
 ${tc||`<section class="card s4"><div class="empty">Belum punya peternakan. Tanpa peternakan, pabrik butuh daging dari pasar.</div><div class="acts"><button class="btn pri" data-a="openbiz" data-v="ternak">Bangun peternakan</button><button class="btn" data-a="buydaging">Beli daging 100 kg · ${rps(100*S.econ.daging)}</button></div></section>`}
 </div>`;
}
function vSupply(){
 const resto=S.biz.filter(b=>b.type==='resto'),ter=S.biz.filter(b=>b.type==='ternak'),capKg=S.fleet.filter(v=>v.cond>=20).reduce((a,v)=>a+V[v.type].cap,0);
 let body='';
 if(U.stab==='armada')body=S.fleet.map(v=>`<div class="row">${im(VIMG[v.type]).replace('<img','<img style="width:64px;height:44px;object-fit:contain"')}<div class="grow"><b>${V[v.type].n}</b><div class="small mut">Kapasitas ${fmt(V[v.type].cap)} kg ${v.cond<40?'<span class="pill or">Perawatan</span>':v.cond<20?'<span class="pill rd">Rusak</span>':''}</div></div><div style="width:24%">${bar(v.cond,v.cond<40?'or':'')}</div><b class="num" style="min-width:3em">${Math.round(v.cond)}%</b><button class="btn sm" data-a="servis" data-v="${v.id}" ${v.cond>=99?'disabled':''}>Servis ${rps((100-v.cond)*60e3)}</button></div>`).join('')+`<div class="acts">${Object.entries(V).map(([k,v])=>`<button class="btn" data-a="buyveh" data-v="${k}">Beli ${v.n} · ${rps(v.cost)}</button>`).join('')}</div>`;
 else if(U.stab==='rute')body=`<div class="kpis">${kpi('Kapasitas armada',fmt(capKg)+' kg/hari')}${kpi('Terkirim hari ini',fmt(S.today.moved)+' kg')}${kpi('Optimasi rute',S.routeOpt>0?S.routeOpt+' hari lagi':'Tidak aktif',S.routeOpt>0?'gn':'')}</div>${resto.map(b=>`<div class="row"><div class="grow"><b>Gudang ${CITY[homeCity()].n.replace('Kota ','')} → ${esc(bizName(b))}</b><div class="small mut">Faktor jarak ${dfac(b.city)}x · stok ${fmt(b.stock)} / ${fmt(b.target)} porsi</div></div><b class="num">${rp(logCost(b))}/porsi</b></div>`).join('')||'<div class="empty">Belum ada rute restoran.</div>'}<div class="acts"><button class="btn pri" data-a="route" ${S.routeOpt>0?'disabled':''}>Optimasi rute · Rp 2 jt · 10 energi</button></div><p class="small mut">Optimasi rute memangkas biaya kirim 20% selama 7 hari. Riset Rantai Pasok memangkas biaya secara permanen.</p>`;
 else body=`<div class="row"><svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="22" fill="#fff2d9"/><path d="M14 30c0-10 16-10 16 0z" fill="#e2701c"/><circle cx="22" cy="16" r="5" fill="#c0392b"/></svg><div class="grow"><b>CV Rempah Jaya</b><div class="small mut">Bumbu racik ${rp(bumbuPrice())}/kg${hasFx('bumbu')?' (sedang naik)':''}</div></div><button class="btn sm" data-a="bumbu" data-v="50">50 kg</button><button class="btn sm" data-a="bumbu" data-v="150">150 kg</button></div>
 <div class="row"><svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="22" fill="#fde6e6"/><path d="M15 26c-3-6 4-13 11-9 5 3 4 9 0 11l3 5-4 1-2-4c-3 1-6 0-8-4z" fill="#d98a3a"/></svg><div class="grow"><b>PT Ayam Siap Saji</b><div class="small mut">Ayam goreng siap jual ${rp(porsiPrice())}/porsi, dikirim langsung</div></div></div>
 ${resto.map(b=>`<div class="row" style="padding-left:54px"><span class="grow small">${esc(bizName(b))}, stok ${fmt(b.stock)} porsi</span><button class="btn sm" data-a="buyporsi" data-v="${b.id}">200 porsi · ${rps(200*porsiPrice())}</button></div>`).join('')}
 <p class="small mut">Kedai kopi, minimarket dan karaoke memakai kontrak supplier otomatis. Biayanya tercatat sebagai bahan baku.</p>`;
 const node=(svg,l,s)=>`<div class="nd">${svg}<span>${l}</span><span class="mut">${s}</span></div>`;
 return`<div class="g"><section class="card"><div class="hd">${ph(5,'Supply Chain & Logistik')}<span class="pill">Rantai pasok ayam goreng</span></div>
 <div class="flow">${node(spr('ternak'),'Peternakan',ter.length+' unit')}<span class="ar">→</span>${node(spr('pabrik'),'Pabrik',S.biz.filter(b=>b.type==='pabrik').length+' unit')}<span class="ar">→</span>${node(im('truck').replace('<img','<img style="width:80px;height:56px;object-fit:contain"'),'Distribusi',S.fleet.length+' armada')}<span class="ar">→</span>${node(spr('gudang'),'Gudang',fmt(S.inv.ag)+' porsi')}<span class="ar">→</span>${node(spr('resto'),'Restoran',resto.length+' cabang')}</div></section>
 <section class="card">${tabs('stab',[['armada','Armada ('+S.fleet.length+')'],['rute','Rute ('+resto.length+')'],['sup','Supplier (2)']])}${body}</section></div>`;
}
function vSdm(){
 const max=maxStaff(),sel=staffById(U.sdm)||S.staff[0];if(sel)U.sdm=sel.id;
 const fl=S.staff.filter(s=>U.sf==='all'||(U.sf==='none'?!s.biz:s.biz===U.sf));
 const opts=`<option value="all">Semua</option><option value="none" ${U.sf==='none'?'selected':''}>Belum ditugaskan</option>${S.biz.map(b=>`<option value="${b.id}" ${U.sf===b.id?'selected':''}>${esc(bizName(b))}</option>`).join('')}`;
 let left;
 if(U.sdmTab==='tim')left=`<div class="hd"><h3>Karyawan (${S.staff.length}/${max})</h3><select id="sf" data-c="sf" aria-label="Filter karyawan">${opts}</select></div>${fl.map(s=>`<div class="row click ${s.id===U.sdm?'sel':''}" data-a="selstaff" data-v="${s.id}" tabindex="0">${face(s,40)}<div class="grow"><b>${esc(s.name)}</b><div class="small mut">${s.role}, Lv ${s.lvl} · ${s.biz?esc(bizName(bizById(s.biz))):'Belum ditugaskan'}</div></div><div style="width:22%">${bar(effOf(s,(bizById(s.biz)||{type:'resto'}).type)*100/1.21)}</div><b class="num" style="min-width:2.6em">${Math.round((s.spd+s.qual+s.svc)/3)}</b></div>`).join('')||'<div class="empty">Tidak ada karyawan di filter ini.</div>'}`;
 else left=`<div class="hd"><h3>Kandidat hari ini</h3><span class="small mut">Kandidat baru tiap pagi</span></div>${S.cands.map(c=>`<div class="row">${face(c,44)}<div class="grow"><b>${esc(c.name)}</b><div class="small mut">${c.role}, Lv ${c.lvl} · gaji ${rps(c.sal)}/hari</div><div class="small">Kec ${c.spd} · Kual ${c.qual} · Lay ${c.svc}</div></div><button class="btn sm pri" data-a="hire" data-v="${c.id}">Rekrut ${rps(c.sal*3)}</button></div>`).join('')||'<div class="empty">Kandidat habis. Datang lagi besok.</div>'}`;
 const det=sel?`<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${im(ROLESPR[sel.role]||'staf').replace('<img','<img style="width:96px;height:132px;object-fit:contain"')}<div class="grow"><h2>${esc(sel.name)}</h2><div class="mut b">${sel.role}</div><span class="pill">Lv. ${sel.lvl}</span> ${stars(((sel.spd+sel.qual+sel.svc)/3-30)/14)}</div></div>
 ${[['Kecepatan',sel.spd],['Kualitas',sel.qual],['Pelayanan',sel.svc],['Stamina',sel.stam]].map(([l,v])=>`<div class="row"><span style="width:7em">${l}</span>${bar(v,l==='Stamina'&&v<25?'rd':'')}<b class="num" style="min-width:2.4em">${Math.round(v)}</b></div>`).join('')}
 <div class="row"><span class="grow">Gaji</span><b>${rp(sel.sal)} / hari</b></div>
 <div class="row"><label for="rot" class="grow">Ditugaskan di</label><select id="rot" data-c="assign" data-v="${sel.id}"><option value="">Belum ditugaskan</option>${S.biz.map(b=>`<option value="${b.id}" ${sel.biz===b.id?'selected':''}>${esc(bizName(b))} (${staffOf(b).length}/${T[b.type].slots})</option>`).join('')}</select></div>
 <div class="acts"><button class="btn" data-a="train" data-v="${sel.id}">Pelatihan · ${rps(5e5*sel.lvl)} · 8 energi</button><button class="btn pri" data-a="lvlstaff" data-v="${sel.id}" ${sel.lvl>=10?'disabled':''}>Naik level · ${rps(2e6*sel.lvl)}</button><button class="btn red" data-a="fire" data-v="${sel.id}">Berhentikan</button></div>
 <p class="small mut">Naik level butuh rata-rata kemampuan minimal ${55+sel.lvl*4}. Peran yang cocok dengan jenis bisnis memberi bonus efisiensi 10%.</p>`:'<div class="empty">Belum ada karyawan.</div>';
 return`<div class="g"><section class="card s6">${ph(6,'Manajemen SDM (Karyawan)')}${tabs('sdmTab',[['tim','Tim'],['rekrut','Rekrut ('+S.cands.length+')']])}${left}</section><section class="card s6">${det}</section></div>`;
}
function vKeuangan(){
 const days=S.hist.slice(-7),inc7=days.reduce((a,d)=>a+d.inc,0),exp7=days.reduce((a,d)=>a+d.exp,0),av=assetValue();
 let body='';
 if(U.ftab==='sum')body=`<div class="g" style="gap:12px"><div class="s8" style="grid-column:span 12"><div class="fig" data-chart="cash"><svg></svg></div><div class="legend"><span><i style="background:var(--g)"></i>Pemasukan</span><span><i style="background:var(--red)"></i>Pengeluaran dan investasi</span><span><i style="background:var(--blue)"></i>Arus kas bersih</span></div></div></div><div class="kpis" style="margin-top:12px">${kpi('Kas',rp(S.cash),S.cash<0?'rd':'')}${kpi('Total aset',rps(av+Math.max(0,S.cash)))}${kpi('Total utang',rps(S.debt),S.debt?'rd':'')}${kpi('Operating margin 7 hari',inc7?Math.round((inc7-exp7)/inc7*100)+'%':'-')}</div>`;
 else if(U.ftab==='kas')body=`<div class="scroll"><table><thead><tr><th>Hari</th><th class="num">Masuk</th><th class="num">Keluar</th><th class="num">Investasi</th><th class="num">Bersih</th></tr></thead><tbody>${[...S.hist.slice(-10)].reverse().map(d=>{const n=d.inc-d.exp-d.capex;return`<tr><td class="nw">Hari ${d.day}</td><td class="num gn">${rps(d.inc)}</td><td class="num rd">${rps(d.exp)}</td><td class="num">${rps(d.capex)}</td><td class="num ${n<0?'rd':'gn'}">${rps(n)}</td></tr>`}).join('')}</tbody></table></div>`;
 else if(U.ftab==='lr'){const a=S.today,b=S.hist[S.hist.length-1]||newDay();const ic=[...new Set([...Object.keys(a.cat),...Object.keys(b.cat)])],ec=[...new Set([...Object.keys(a.ecat),...Object.keys(b.ecat)])];
  body=`<div class="scroll"><table><thead><tr><th>Pos</th><th class="num">Hari ini (s.d. ${clock()})</th><th class="num">Kemarin</th></tr></thead><tbody><tr><td colspan="3" class="b gn">Pendapatan</td></tr>${ic.map(c=>`<tr><td>${c}</td><td class="num">${rps(a.cat[c]||0)}</td><td class="num">${rps(b.cat[c]||0)}</td></tr>`).join('')}<tr><td class="b">Total pendapatan</td><td class="num b">${rps(a.inc)}</td><td class="num b">${rps(b.inc)}</td></tr><tr><td colspan="3" class="b rd">Beban</td></tr>${ec.map(c=>`<tr><td>${c}</td><td class="num">${rps(a.ecat[c]||0)}</td><td class="num">${rps(b.ecat[c]||0)}</td></tr>`).join('')}<tr><td class="b">Total beban</td><td class="num b">${rps(a.exp)}</td><td class="num b">${rps(b.exp)}</td></tr><tr><td class="b">Laba bersih</td><td class="num b ${a.inc-a.exp<0?'rd':'gn'}">${rps(a.inc-a.exp)}</td><td class="num b ${b.inc-b.exp<0?'rd':'gn'}">${rps(b.inc-b.exp)}</td></tr></tbody></table></div><p class="small mut">Gaji, sewa, bunga dan perawatan dicatat tiap tengah malam, jadi laba hari berjalan terlihat lebih besar sebelum tutup hari.</p>`}
 else if(U.ftab==='neraca'){const bv=S.biz.reduce((a,b)=>a+b.inv*.7,0),pv=S.assets.filter(a=>A[a.type].cat!=='Mesin').reduce((a,x)=>a+x.inv*.75,0),mv=S.assets.filter(a=>A[a.type].cat==='Mesin').reduce((a,x)=>a+x.inv*.75,0),vv=S.fleet.reduce((a,v)=>a+V[v.type].cost*.7*v.cond/100,0);
  body=`<div class="scroll"><table><tbody><tr><td colspan="2" class="b gn">Aset</td></tr><tr><td>Kas</td><td class="num">${rp(S.cash)}</td></tr><tr><td>Bisnis (nilai buku)</td><td class="num">${rp(bv)}</td></tr><tr><td>Properti dan lahan</td><td class="num">${rp(pv)}</td></tr><tr><td>Mesin</td><td class="num">${rp(mv)}</td></tr><tr><td>Kendaraan</td><td class="num">${rp(vv)}</td></tr><tr><td>Persediaan</td><td class="num">${rp(invValue())}</td></tr><tr><td class="b">Total aset</td><td class="num b">${rp(S.cash+av)}</td></tr><tr><td colspan="2" class="b rd">Kewajiban</td></tr><tr><td>Pinjaman bank</td><td class="num">${rp(S.debt)}</td></tr><tr><td class="b">Ekuitas (kekayaan bersih)</td><td class="num b">${rp(worth())}</td></tr></tbody></table></div>`}
 else{const lim=Math.max(0,assetValue()*.5-S.debt);body=`<div class="kpis">${kpi('Pinjaman berjalan',rp(S.debt),S.debt?'rd':'')}${kpi('Bunga',rp(S.debt*.0008)+'/hari')}${kpi('Plafon tersisa',rps(lim))}</div><p class="small mut">Bunga 0,08% per hari (sekitar 2,4% per bulan), ditagih tiap tengah malam. Plafon 50% dari nilai aset.</p><div class="acts">${[10e6,25e6,50e6].map(v=>`<button class="btn" data-a="loan" data-v="${v}" ${v>lim?'disabled':''}>Pinjam ${rps(v)}</button>`).join('')}</div><div class="acts">${[10e6,25e6].map(v=>`<button class="btn pri" data-a="repay" data-v="${v}" ${!S.debt?'disabled':''}>Bayar ${rps(v)}</button>`).join('')}<button class="btn pri" data-a="repay" data-v="all" ${!S.debt?'disabled':''}>Lunasi semua</button></div>`}
 return`<div class="g"><section class="card"><div class="hd">${ph(7,'Keuangan & Cash Flow')}<span class="pill ${S.cash<0?'rd':''}">Kas ${rps(S.cash)}</span></div>${tabs('ftab',[['sum','Ringkasan'],['kas','Arus kas'],['lr','Laba rugi'],['neraca','Neraca'],['pinj','Pinjaman']])}${body}</section></div>`;
}
function vAset(){
 const cat=U.atab;let cards='';
 if(cat==='Kendaraan')cards=S.fleet.map(v=>`<div class="acard">${im(VIMG[v.type],'spr')}<b>${V[v.type].n}</b><span class="small mut">Kapasitas ${fmt(V[v.type].cap)} kg</span>${bar(v.cond,v.cond<40?'or':'')}<span class="small">Kondisi ${Math.round(v.cond)}%</span><button class="btn sm" data-a="servis" data-v="${v.id}" ${v.cond>=99?'disabled':''}>Servis ${rps((100-v.cond)*60e3)}</button></div>`).join('');
 else cards=S.assets.filter(a=>A[a.type].cat===cat).map(a=>{const d=A[a.type];let info='',btn='';
  if(a.type==='kos'){info=`Hunian ${a.occ||0} / ${10*a.lvl} kamar<br>Sewa ${rps((a.occ||0)*55000)} per hari`;btn=`<button class="btn sm pri" data-a="upasset" data-v="${a.id}" ${a.lvl>=5?'disabled':''}>Upgrade · ${rps(d.cost*.6*a.lvl)}</button>`}
  else if(a.type==='gudang'){info=`Kapasitas ${fmt(12000*a.lvl)} kg<br>Lokasi ${CITY[a.city].n}`;btn=`<button class="btn sm pri" data-a="upasset" data-v="${a.id}" ${a.lvl>=5?'disabled':''}>Upgrade · ${rps(d.cost*.6*a.lvl)}</button>`}
  else if(a.type==='lahan')info=`Luas ${a.ha} ha<br>Panen sayur sekitar ${a.ha*45} kg/hari, potensi ${rps(a.ha*45*7000)}/hari`;
  else info=d.d;
  return`<div class="acard">${a.type==='goreng'||a.type==='inkubator'||a.type==='freezer'?`<svg class="spr" viewBox="0 0 120 90" aria-hidden="true">${box(60,62,.9,.6,30,22,a.type==='freezer'?'#dfe9f3':'#c9d2db','#9fb0c0').svg}<circle cx="74" cy="44" r="5" fill="#1f9d55"/></svg>`:spr(a.type)}<b>${d.n}${a.lvl?' · Lv '+a.lvl:''}</b><span class="small mut">${info}</span>${btn}</div>`}).join('');
 return`<div class="g"><section class="card"><div class="hd">${ph(8,'Aset & Properti')}<button class="btn pri" data-a="assetshop">+ Beli aset</button></div>${tabs('atab',[['Properti','Properti'],['Kendaraan','Kendaraan'],['Mesin','Mesin'],['Lahan','Lahan']])}<div class="cards">${cards||'<div class="empty">Belum ada aset di kategori ini.</div>'}</div></section></div>`;
}
function resCost(id){const l=S.res[id];return{m:Math.round(2.5e6*Math.pow(l+1,1.5)/1e5)*1e5,h:4*(l+1),p:250*(l+1)}}
function resLocked(id){const r=RES[id];for(const k in r.req)if(S.res[k]<r.req[k])return'Butuh '+RES[k].n+' Lv '+r.req[k];if(r.lv&&S.lvl<r.lv)return'Terbuka di Lv '+r.lv;return''}
function vRiset(){
 const id=U.res,r=RES[id],c=resCost(id),lk=resLocked(id),max=S.res[id]>=r.max,a=S.active;
  return`<div class="g"><section class="card s8"><div class="hd">${ph(9,'Riset & Upgrade')}<span class="pill bl">Poin riset ${fmt(S.rp)}</span></div>
 ${a?`<div class="row"><span class="grow"><b>${RES[a.id].n} → Lv ${S.res[a.id]+1}</b><div class="small mut">Sisa ${a.left} jam</div></span><div style="width:34%">${bar((1-a.left/a.tot)*100,'or')}</div><button class="btn sm or" data-a="rushres">Selesaikan · ${Math.ceil(a.left*4)} permata</button></div>`:''}
 ${treeHTML()}</section>
 <section class="card s4"><h3>${r.n}</h3><div class="mut b" style="margin:4px 0 10px">Lv ${S.res[id]} → ${max?'maksimal':'Lv '+(S.res[id]+1)}</div><p>${r.fx}</p>
 <div class="kpis">${kpi('Biaya riset',rps(c.m))}${kpi('Lama riset',c.h+' jam')}${kpi('Poin riset',fmt(c.p))}</div>
 ${lk?`<p><span class="pill rd">${lk}</span></p>`:''}<div class="acts"><button class="btn pri" data-a="dores" ${lk||max||a?'disabled':''}>${a?'Lab sedang dipakai':max?'Sudah maksimal':'Mulai riset · 15 energi'}</button></div>
 <p class="small mut">Poin riset bertambah tiap hari, lebih banyak bila bisnismu banyak.</p></section></div>`;
}
function vPeta(){
 const c=CITY[U.city],mine=S.biz.filter(b=>b.city===U.city),open=regOpen(c.r);
 return`<div class="g"><section class="card" style="padding:10px 14px">${ph(10,'Peta Wilayah & Ekspansi')}<div class="small mut">Pilih wilayah dan kota, lalu buka cabang. Wilayah baru terbuka saat naik level.</div></section><section class="card s3"><h3 style="margin-bottom:8px">Wilayah</h3>${Object.entries(REG).map(([k,r])=>`<div class="row click ${U.reg===k?'sel':''}" data-a="reg" data-v="${k}" tabindex="0">${ico('peta')}<div class="grow"><b>${r.n}</b><div class="small mut">${regOpen(k)?(S.biz.some(b=>CITY[b.city].r===k)?'Pengembangan':'Tersedia'):'Terkunci (Lv '+r.lv+')'}</div></div></div>`).join('')}</section>
 <section class="card s6" style="padding:10px">${regionMap(U.reg)}</section>
 <section class="card s3"><h3>${c.n}</h3><div class="mut b" style="margin-bottom:8px">${REG[c.r].n}</div>
 <div class="row"><span class="grow">Daya beli</span>${stars(c.beli)}</div><div class="row"><span class="grow">Kompetisi</span>${stars(compOf(U.city))}</div><div class="row"><span class="grow">Biaya sewa</span><b>${c.rent>1?'+':''}${Math.round((c.rent-1)*100)}%</b></div>
 <div class="row"><span class="grow">Bisnismu di sini</span><b>${mine.length}</b></div>${mine.map(b=>`<div class="small">${esc(bizName(b))}, Lv ${b.lvl}</div>`).join('')}
 <div class="acts"><button class="btn pri" data-a="openbiz" data-c="${U.city}" ${open?'':'disabled'}>${open?'Buka cabang':'Terkunci sampai Lv '+REG[c.r].lv}</button></div></section></div>`;
}
const JAVA='M358 352C410 330 480 336 540 338C600 340 650 342 700 347C760 350 830 356 872 376C880 398 852 416 820 418C760 422 700 414 640 412C580 410 520 410 470 406C420 402 376 394 360 376Z';
const SUMA='M40 70C90 58 140 108 190 158C240 208 300 248 345 298C356 318 342 342 314 336C268 322 228 300 188 270C138 230 98 180 58 130C38 106 28 84 40 70Z';
function drawMap(box_){
 const s=box_.querySelector('svg'),W=box_.clientWidth,H=box_.clientHeight;if(!W||!H)return;
 const[x0,y0,x1,y1]=REG[U.reg].bb,k=Math.min(W/(x1-x0),H/(y1-y0))*.92,tx=W/2-k*(x0+x1)/2,ty=H/2-k*(y0+y1)/2,pt=(x,y)=>[x*k+tx,y*k+ty];
 const rc=r=>!regOpen(r)?'#c9cfc6':r===U.reg?'#5cbf73':'#9fd9a8';
 let g=`<defs><linearGradient id="seag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe7f8"/><stop offset="1" stop-color="#8fd0ec"/></linearGradient><clipPath id="cj"><path d="${JAVA}"/></clipPath></defs><rect width="${W}" height="${H}" fill="url(#seag)"/>`;
 g+=`<g transform="translate(${tx} ${ty}) scale(${k})"><path d="M520 40C600 20 700 60 720 140C730 220 660 280 580 270C520 260 470 200 480 130C485 90 495 55 520 40Z" fill="#d9e8d0" opacity=".7"/><path d="${SUMA}" fill="${rc('sumatera')}" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/><g clip-path="url(#cj)"><rect x="300" y="300" width="225" height="140" fill="${rc('jabar')}"/><rect x="525" y="300" width="165" height="140" fill="${rc('jateng')}"/><rect x="690" y="300" width="220" height="140" fill="${rc('jatim')}"/></g><path d="${JAVA}" fill="none" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M886 394C896 384 922 384 934 392C944 402 930 418 912 418C896 418 880 406 886 394Z" fill="${rc('bali')}" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/></g>`;
 for(const[id,c]of Object.entries(CITY)){const[x,y]=pt(c.x,c.y);if(x<-20||y<-20||x>W+20||y>H+20)continue;const n=S.biz.filter(b=>b.city===id).length,sel=id===U.city,op=regOpen(c.r),right=x<W-110;
  g+=`<g class="pin" data-a="city" data-v="${id}" role="button" aria-label="${c.n}">${sel?`<circle cx="${x}" cy="${y}" r="20" fill="#fff" opacity=".6"/>`:''}<circle cx="${x}" cy="${y}" r="${sel?13:11}" fill="${n?'#1f9d55':op?'#fff':'#e2e5e0'}" stroke="${sel?'#f59f0b':'#1f9d55'}" stroke-width="3"/>${n?`<text x="${x}" y="${y+4.5}" text-anchor="middle" style="fill:#fff;stroke:none">${n}</text>`:''}<text x="${right?x+18:x-18}" y="${y+5}" text-anchor="${right?'start':'end'}">${c.n.replace('Kota ','')}${op?'':' (terkunci)'}</text></g>`}
 s.innerHTML=g;
}
function vEvent(){
 const se=seasonAt(S.day),c=cyc(S.day);let body='';
 if(U.etab==='event'){const up=SEASONS.map(s=>{let dd=s.s-c;if(dd<=0)dd+=120;return{...s,dd}}).filter(s=>s!==se&&!(se&&s.n===se.n)).sort((a,b)=>a.dd-b.dd);
  body=`${banner()}
  <h3 style="margin:14px 0 6px">Efek aktif</h3>${S.fx.map(f=>`<div class="row"><span class="pill or">${f.left} hari</span><span>${f.n}</span></div>`).join('')||'<div class="small mut">Tidak ada efek acak aktif.</div>'}
  <h3 style="margin:14px 0 6px">Event mendatang</h3>${up.map(s=>`<div class="row"><span class="grow"><b>${s.n}</b><div class="small mut">${s.d}</div></span><span class="pill gr nw">${s.dd} hari lagi</span></div>`).join('')}`}
 else if(U.etab==='eko'){const sp=(k,f)=>{const v=S.eh.map(e=>e[k]);if(v.length<2)return'';const mn=Math.min(...v),mx=Math.max(...v)||1;return`<svg viewBox="0 0 100 30" preserveAspectRatio="none" style="width:100%;height:36px"><polyline points="${v.map((x,i)=>(i/(v.length-1)*100).toFixed(1)+','+(28-(x-mn)/((mx-mn)||1)*26).toFixed(1)).join(' ')}" fill="none" stroke="var(--g)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`};
  body=`<div class="cards">${[['Harga daging ayam',rp(S.econ.daging)+'/kg','daging'],['Harga bumbu',rp(S.econ.bumbu)+'/kg','bumbu'],['Indeks daya beli',S.econ.beli.toFixed(1).replace('.',','),'beli'],['Inflasi tahunan',S.econ.infl.toFixed(1).replace('.',',')+'%','infl']].map(x=>`<div class="acard"><small class="mut b">${x[0]}</small><b style="font-size:22px">${x[1]}</b>${sp(x[2])}<span class="small mut">${S.eh.length} hari terakhir</span></div>`).join('')}</div><p class="small mut">Harga daging memengaruhi biaya pakan, harga jual ke pasar dan harga supplier. Daya beli memengaruhi jumlah pelanggan di semua kota.</p>`}
 else body=S.news.map(n=>`<div class="row"><span class="pill ${n.k==='bad'?'rd':n.k==='or'?'or':''} nw">Hari ${n.d}, ${String(n.h).padStart(2,'0')}:00</span><span>${esc(n.t)}</span></div>`).join('')||'<div class="empty">Belum ada berita.</div>';
 return`<div class="g"><section class="card"><div class="hd">${ph(11,'Event & Dinamika Ekonomi')}<span class="pill gr">Siklus tahun hari ${c} dari 120</span></div>${tabs('etab',[['event','Event'],['eko','Ekonomi'],['berita','Berita']])}${body}</section></div>`;
}
function vMisi(){
 const list=U.mtab==='main'?MAIN:U.mtab==='daily'?DAILY:ACH,cl=U.mtab==='daily'?S.today.claimed:S.claimed;
 const rows=list.map(m=>{const[c,t]=m.f(),done=c>=t,got=cl[m.id];return`<div class="row"><div class="grow"><b>${m.n}</b><div style="display:flex;gap:8px;align-items:center">${bar(c/t*100)}<span class="small mut nw">${fmt(Math.min(c,t))} / ${fmt(t)}</span></div></div><span class="pill bl nw">${m.g} permata</span>${got?'<span class="pill gr">Diklaim</span>':`<button class="btn sm ${done?'pri':''}" data-a="claim" data-v="${m.id}" ${done?'':'disabled'}>Klaim</button>`}</div>`}).join('');
 return`<div class="g"><section class="card s8"><div class="hd">${ph(12,'Misi & Progression')}</div>${tabs('mtab',[['main','Misi utama'],['daily','Misi harian'],['ach','Pencapaian']])}${rows}</section>
 <section class="card s4 ladder"><h3 style="margin-bottom:8px">Progres karier</h3>${[...RANKS].map(r=>{const cur=S.lvl>=r[1]&&S.lvl<=r[2],lock=S.lvl<r[1];return`<div class="row ${cur?'cur':''}">${lock?'<svg width="20" height="20" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor" opacity=".5"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2" opacity=".5"/></svg>':'<svg width="20" height="20" viewBox="0 0 24 24"><path d="M12 2l3 6 6 1-4.5 4.3 1 6.2L12 16.5 6.5 19.5l1-6.2L3 9l6-1z" fill="currentColor"/></svg>'}<b class="grow">${r[0]}</b><span class="${cur?'':'mut'} small">Lv ${r[1]}-${r[2]}</span></div>`}).join('')}<p class="small mut" style="margin-top:8px">XP didapat dari setiap Rp 10.000 pendapatan dan dari hadiah misi.</p></section></div>`;
}
function vFranchise(){
 if(!S.res.fr){const rq=[['Capai Lv 30',S.lvl,30],['Riset Manajemen Operasional Lv 3',S.res.ops,3],['Riset Franchise Lv 1',S.res.fr,1]];
  return`<div class="g"><section class="card s8"><div class="hd">${ph(13,'Franchise & Ekspansi')}<span class="pill rd">Terkunci</span></div><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${spr('resto','big')}<div class="grow"><h3>Franchise Restoran Ayam</h3><p class="mut">Jual lisensi merek restoranmu ke mitra di kota lain. Mitra membayar biaya awal Rp 50 jt dan royalti 5% omzet setiap hari, tanpa kamu mengelola operasionalnya.</p></div></div>${rq.map(([l,c,t])=>`<div class="row"><span class="grow">${l}</span><div style="width:30%">${bar(c/t*100)}</div><b class="num">${Math.min(c,t)}/${t}</b></div>`).join('')}<h3 style="margin:12px 0 4px">Pratinjau setelah terbuka</h3><div class="kpis">${kpi('Biaya awal dari mitra','Rp 50 jt')}${kpi('Royalti per mitra',rps(8e6*4/3*.05*(1+.05*S.res.mkt)*((avgRep('resto')||70)/85))+'/hari')}${kpi('Slot per level riset','5 mitra')}</div><p class="small mut">Perkiraan untuk kota berdaya beli 4, mengikuti reputasi restoranmu saat ini. Batas Lv 30 belum diubah, menunggu keputusan desain progresi.</p><div class="acts"><button class="btn pri" data-a="nav" data-v="riset" data-r="fr">Lihat riset Franchise</button></div></section></div>`}
 const slots=5*S.res.fr,om=S.fr.reduce((a,f)=>a+(f.last||f.base),0);
 return`<div class="g"><section class="card"><div class="hd">${ph(13,'Franchise Restoran Ayam')}<button class="btn pri" data-a="frmodal" ${S.fr.length>=slots?'disabled':''}>+ Jual franchise</button></div><div class="kpis">${kpi('Cabang franchise',S.fr.length+' / '+slots)}${kpi('Omzet mitra per hari',rps(om))}${kpi('Royalti per hari',rps(om*.05),'gn')}${kpi('Kualitas merek',Math.round(avgRep('resto')||0)+'%')}</div>
 ${S.fr.map(f=>`<div class="row">${spr('resto')}<div class="grow"><b>Mitra ${CITY[f.city].n}</b><div class="small mut">Sejak hari ${f.day}</div></div><b class="num">${rps((f.last||f.base)*.05)}/hari</b></div>`).join('')||'<div class="empty">Belum ada mitra franchise.</div>'}<p class="small mut">Royalti mengikuti reputasi rata-rata restoranmu sendiri. Jaga kualitas restoran agar mitra laris.</p></section></div>`;
}
function vLeader(){
 const all=lbAll(),me=all.find(x=>x.me),rank=all.indexOf(me)+1;
 const body=U.ltab==='lb'?all.map((r,i)=>`<div class="row ${r.me?'sel':''}"><b class="num" style="width:2em">${i+1}</b>${i<3?im(['medal_gold','medal_silver','medal_bronze'][i],'med'):''}<span class="grow b">${esc(r.n)}</span><span class="pill ${r.kind==='NPC'?'gr':r.kind==='Pemain'?'bl':''}">${r.kind}</span><span class="small mut nw">Lv ${r.lv}</span><b class="num" style="min-width:6.5em">${rps(r.w)}</b></div>`).join('')+`<p class="small mut">NPC adalah pesaing simulasi. ${CL.db?'Pemain lain muncul dari simpanan cloud orang yang membuka game ini. Nilai mereka dihitung di perangkat masing-masing, belum divalidasi server.':'Peringkat pemain lain muncul saat cloud save aktif.'}</p>`:ACH.map(m=>{const ok=isDone(m);return`<div class="row">${im(ok?'medal_gold':'medal_silver','med')}<span class="grow b">${m.n}</span><span class="pill ${ok?'':'gr'}">${ok?'Terbuka':'Belum'}</span></div>`}).join('');
 return`<div class="g"><section class="card s4" style="text-align:center">${ph(14,'Leaderboard & Prestasi')}${im('trophy').replace('<img','<img style="width:120px;height:120px;object-fit:contain;margin:0 auto"')}<h2>Peringkat #${rank}</h2><p class="mut">dari ${all.length} perusahaan, berdasarkan kekayaan bersih ${rps(worth())}</p></section><section class="card s8">${tabs('ltab',[['lb','Leaderboard'],['pr','Prestasi']])}${body}</section></div>`;
}
function vLaporan(){
 const days=S.hist.slice(-7),sum=(f)=>days.reduce((a,d)=>a+f(d),0);let body='';
 const invest=S.biz.reduce((a,b)=>a+b.inv,0)+S.assets.reduce((a,x)=>a+x.inv,0)+S.fleet.reduce((a,v)=>a+V[v.type].cost,0);
 if(U.rtab==='over'){const ti=sum(d=>d.inc),te=sum(d=>d.exp);body=`<div class="kpis">${kpi('Pendapatan 7 hari',rps(ti),'gn')}${kpi('Pengeluaran 7 hari',rps(te),'rd')}${kpi('Laba bersih 7 hari',rps(ti-te),ti-te>=0?'gn':'rd')}${kpi('ROI tahunan',invest?((ti-te)/7*365/invest*100).toFixed(1).replace('.',',')+'%':'-')}</div><p class="small mut">ROI tahunan dihitung dari laba rata-rata 7 hari dikali 365, dibagi total investasi bisnis, aset dan armada (${rps(invest)}).</p>`}
 else if(U.rtab==='biz'){const rows=S.biz.map(b=>{const r=sum(d=>(d.biz[b.id]||{}).rev||0),c=sum(d=>(d.biz[b.id]||{}).cost||0);return{b,r,c}}).sort((a,b)=>(b.r-b.c)-(a.r-a.c));body=`<div class="scroll"><table><thead><tr><th>Bisnis</th><th class="num">Pendapatan</th><th class="num">Biaya</th><th class="num">Laba</th><th class="num">ROI/thn</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(bizName(x.b))}</td><td class="num">${rps(x.r)}</td><td class="num">${rps(x.c)}</td><td class="num ${x.r-x.c<0?'rd':'gn'}">${rps(x.r-x.c)}</td><td class="num">${Math.round((x.r-x.c)/7*365/x.b.inv*100)}%</td></tr>`).join('')}</tbody></table></div><p class="small mut">Data 7 hari terakhir. Biaya bahan pabrik dicatat di pabrik dan peternakan, sehingga restoran yang dipasok sendiri terlihat lebih untung.</p>`}
 else if(U.rtab==='wil'){const agg={};for(const b of S.biz){const r=CITY[b.city].r;agg[r]=agg[r]||{r:0,c:0,n:0};agg[r].n++;agg[r].r+=sum(d=>(d.biz[b.id]||{}).rev||0);agg[r].c+=sum(d=>(d.biz[b.id]||{}).cost||0)}const mx=Math.max(1,...Object.values(agg).map(a=>a.r));body=Object.entries(agg).map(([k,a])=>`<div class="row"><span style="width:8em" class="b">${REG[k].n}</span><span class="small mut nw">${a.n} bisnis</span>${bar(a.r/mx*100)}<b class="num" style="min-width:6em">${rps(a.r)}</b><b class="num gn" style="min-width:6em">${rps(a.r-a.c)}</b></div>`).join('')+'<p class="small mut">Kolom kanan: pendapatan dan laba 7 hari.</p>'}
 else{const cats={};for(const d of days)for(const[k,v]of Object.entries(d.ecat))cats[k]=(cats[k]||0)+v;const tot=Object.values(cats).reduce((a,b)=>a+b,0)||1,mx=Math.max(1,...Object.values(cats));body=Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="row"><span style="width:10em">${k}</span>${bar(v/mx*100,'rd')}<b class="num" style="min-width:5.5em">${rps(v)}</b><span class="small mut num" style="min-width:3em">${Math.round(v/tot*100)}%</span></div>`).join('')+'<p class="small mut">Komposisi beban 7 hari terakhir.</p>'}
 return`<div class="g"><section class="card"><div class="hd">${ph(16,'Laporan Lengkap')}<span class="pill gr">Hari ${S.hist.length?S.hist[Math.max(0,S.hist.length-7)].day:S.day} s.d. ${S.hist.length?S.hist[S.hist.length-1].day:S.day}</span></div>${tabs('rtab',[['over','Overview'],['biz','Per bisnis'],['wil','Per wilayah'],['eko','Komposisi beban']])}${body}</section></div>`;
}
function vSet(){
 const tg=(k,l)=>`<div class="sw">${l}<button class="tg ${S.set[k]?'on':''}" data-a="set" data-v="${k}" aria-pressed="${!!S.set[k]}" aria-label="${l}"></button></div>`;
 return`<div class="g"><section class="card s6">${ph(15,'Pengaturan & Akun')}<label for="pname" class="b">Nama perusahaan</label><div style="display:flex;gap:8px;margin:6px 0 12px"><input type="text" id="pname" value="${esc(S.name)}" maxlength="28" class="grow"><button class="btn pri" data-a="rename">Simpan</button></div>
 <div class="row"><svg width="40" height="40" viewBox="0 0 40 40"><path d="M11 30h19a7 7 0 0 0 1-14 10 10 0 0 0-19 2 6 6 0 0 0-1 12z" fill="#5cbf73"/><path d="M15 23l4 4 7-8" stroke="#fff" stroke-width="2.6" fill="none"/></svg><div class="grow"><b>${CL.db?'Cloud save aktif, juga tersimpan di browser ini':'Simpan otomatis di browser ini'}</b><div class="small mut">${S.saved?'Terakhir: hari '+S.saved.d+', '+String(S.saved.h).padStart(2,'0')+':00':'Belum tersimpan'}. Progres tidak ikut pindah ke perangkat lain.</div></div><button class="btn sm" data-a="savenow">Simpan sekarang</button></div>
 <h3 style="margin:16px 0 6px">Game baru</h3><div class="acts"><button class="btn" data-a="newgame" data-v="mid">Skenario Juragan Lv 24</button><button class="btn red" data-a="newgame" data-v="fresh">Mulai dari nol</button></div></section>
 <section class="card s6"><h3 style="margin-bottom:6px">Pengaturan game</h3><div class="sw">Kecepatan waktu (1 jam game per detik)<div style="display:flex;gap:4px">${[1,2,4].map(v=>`<button class="ib ${S.speed===v?'on':''}" data-a="setspeed" data-v="${v}">${v}x</button>`).join('')}</div></div>
 <h3 style="margin:14px 0 4px">Audio</h3>${tg('mute','Bisukan semua suara')}${[['amb','Suasana kota'],['mus','Musik'],['sfx','Efek suara']].map(([k,l])=>`<div class="sw"><label for="vol_${k}">${l}</label><input type="range" id="vol_${k}" data-vol="${k}" min="0" max="100" value="${Math.round(((S.set.vol||{})[k]||0)*100)}" style="max-width:180px"></div>`).join('')}<p class="small mut">Semua suara dibuat langsung oleh game (tanpa file musik dari luar).</p>
 <h3 style="margin:14px 0 4px">Tutorial</h3><div class="acts"><button class="btn" data-a="tutreset">Ulangi tutorial</button></div>
 ${tg('toast','Notifikasi event dan berita penting')}${tg('autoBumbu','Beli bumbu otomatis')}${tg('sellSurplus','Jual surplus daging otomatis')}
 <h3 style="margin:16px 0 6px">Cara main singkat</h3><p class="small mut">Waktu berjalan sendiri. Bisnis melayani pelanggan tiap jam, peternakan dan pabrik memasok restoran lewat gudang dan armada. Gaji, sewa dan bunga ditagih tengah malam. Pakai energi untuk upgrade, promosi, pelatihan dan riset; energi pulih 2 per jam. Naik level membuka wilayah baru di Peta.</p></section></div>`;
}
const VIEWS={home:vHome,bisnis:vBisnis,produksi:vProduksi,supply:vSupply,sdm:vSdm,keuangan:vKeuangan,aset:vAset,riset:vRiset,peta:vPeta,event:vEvent,misi:vMisi,franchise:vFranchise,leaderboard:vLeader,laporan:vLaporan,pengaturan:vSet,kota:vKota};

/* ---------- charts ---------- */
function nice(x){const p=10**Math.floor(Math.log10(x)),f=x/p;return(f<=1?1:f<=2?2:f<=5?5:10)*p}
function drawCash(bx){
 const s=bx.querySelector('svg'),W=bx.clientWidth,H=bx.clientHeight;if(!W||!H)return;
 const days=S.hist.slice(-7);if(!days.length){s.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle">Belum ada riwayat. Lanjutkan hari dulu.</text>`;return}
 const m={l:58,r:10,t:12,b:28},iw=W-m.l-m.r,ih=H-m.t-m.b,v=days.map(d=>({d:d.day,i:d.inc,o:d.exp+d.capex,n:d.inc-d.exp-d.capex}));
 const mx=Math.max(1,...v.map(x=>Math.max(x.i,x.o,Math.abs(x.n)))),st=nice(mx/2),top=Math.ceil(mx/st)*st,y=val=>m.t+ih/2-val/top*(ih/2);
 let g='';for(let t=-top;t<=top+1;t+=st){g+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)" ${t===0?'stroke-width="2"':''}/><text x="${m.l-8}" y="${y(t)+4}" text-anchor="end">${t===0?'0':(t/1e6).toFixed(0)+' jt'}</text>`}
 const bw=iw/v.length,w=Math.min(26,bw*.3);
 v.forEach((x,i)=>{const cx=m.l+bw*(i+.5);g+=`<rect x="${cx-w-1}" y="${y(x.i)}" width="${w}" height="${y(0)-y(x.i)}" rx="3" fill="var(--g)"/><rect x="${cx+1}" y="${y(0)}" width="${w}" height="${y(-x.o)-y(0)}" rx="3" fill="var(--red)" opacity=".85"/>`;if(W>=520||i%2===0)g+=`<text x="${cx}" y="${H-8}" text-anchor="middle">H${x.d}</text>`});
 g+=`<polyline points="${v.map((x,i)=>(m.l+bw*(i+.5))+','+y(x.n)).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linejoin="round"/>`+v.map((x,i)=>`<circle cx="${m.l+bw*(i+.5)}" cy="${y(x.n)}" r="4.5" fill="var(--card)" stroke="var(--blue)" stroke-width="2.5"/>`).join('');
 s.innerHTML=g;
}
function drawTree(){
 document.querySelectorAll('.tree').forEach(tr=>{const s=tr.querySelector('svg'),R=tr.getBoundingClientRect();let g='';
 for(const[k,r]of Object.entries(RES))for(const q in r.req){const a=tr.querySelector(`[data-node="${q}"]`),b=tr.querySelector(`[data-node="${k}"]`);if(!a||!b)continue;const A_=a.getBoundingClientRect(),B_=b.getBoundingClientRect(),col=S.res[q]>=r.req[q]?'#5cb251':'#d8d2c9';let x1,y1,x2,y2;if(B_.left>A_.right-4){x1=A_.right-R.left;y1=A_.top+A_.height/2-R.top;x2=B_.left-R.left;y2=B_.top+B_.height/2-R.top;const mx=(x1+x2)/2;g+=`<path d="M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="2.2"/>`}else{x1=A_.left+A_.width/2-R.left;y1=A_.bottom-R.top;x2=B_.left+B_.width/2-R.left;y2=B_.top-R.top;g+=`<path d="M${x1} ${y1}C${x1} ${(y1+y2)/2} ${x2} ${(y1+y2)/2} ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="2.2"/>`}}
 s.innerHTML=g})
}
let RO=null;
function postRender(){
 if(RO)RO.disconnect();RO=new ResizeObserver(()=>{document.querySelectorAll('.fig[data-chart]').forEach(f=>{if(f.dataset.chart==='cash')drawCash(f)});drawTree()});
 document.querySelectorAll('.fig[data-chart]').forEach(f=>RO.observe(f));document.querySelectorAll('.tree').forEach(t=>RO.observe(t));
}
// Refresh only changed branches while keeping the live town connected.
function patchKeepingTown(root,fresh){
 const oldSlot=root.querySelector('#townslot'),newSlot=fresh.querySelector('#townslot');
 if(!oldSlot||!newSlot)return false;
 const pairs=[];let a=oldSlot,b=newSlot;
 while(a!==root&&b!==fresh){
  const pa=a.parentNode,pb=b.parentNode,aa=Array.from(pa.children),bb=Array.from(pb.children),i=aa.indexOf(a);
  if(i<0||aa.length!==bb.length||bb.indexOf(b)!==i||aa.some((el,k)=>el.tagName!==bb[k].tagName))return false;
  pairs.push([aa,bb,i]);a=pa;b=pb;
 }
 if(a!==root||b!==fresh)return false;
 for(const[aa,bb,i]of pairs)for(let k=0;k<aa.length;k++)if(k!==i&&!aa[k].isEqualNode(bb[k]))aa[k].replaceWith(bb[k]);
 return true;
}
function renderMain(){
 document.body.classList.toggle('world-home',U.view==='home');
 document.body.classList.toggle('world-panel',U.view!=='home');
 let world=document.getElementById('living-world');
 if(!world){world=document.createElement('div');world.id='living-world';world.innerHTML='<div id="townslot" class="townslot"></div>';document.body.prepend(world)}
 const slot=world.firstElementChild,node=townNode();if(node.parentNode!==slot)slot.replaceChildren(node);
 renderFeaturePanel();
}
function renderFeaturePanel(){
 const m=$('#main'),html=VIEWS[U.view]();
 if(U.view==='home'&&m.querySelector('#townslot')){
  const fresh=document.createElement('template');fresh.innerHTML=html;
  if(!patchKeepingTown(m,fresh.content))m.innerHTML=html;
 }else m.innerHTML=html;
 postRender();const ts=$('#townslot');
 if(ts){const node=townNode();if(node.parentNode!==ts)ts.replaceChildren(node)}
 syncCityMotion();
}
function render(){renderTop();renderMain();renderModal()}

/* ---------- modals ---------- */
function showModal(t,fn){U.modal={t,fn};renderModal()}
function closeModal(){U.modal=null;renderModal();render()}
function renderModal(){const m=$('#modal');if(!U.modal){m.innerHTML='';return}m.innerHTML=`<div class="ov" data-a="ovclose"><div class="dlg" role="dialog" aria-modal="true" aria-label="${esc(U.modal.t)}"><div class="hd"><h2>${esc(U.modal.t)}</h2><button class="ib" data-a="close" aria-label="Tutup">✕</button></div>${U.modal.fn()}</div></div>`}
function confirmM(t,msg,yes,fn){U.cfn=fn;showModal(t,()=>`<p>${msg}</p><div class="acts"><button class="btn" data-a="close">Batal</button><button class="btn pri" data-a="cfyes">${yes}</button></div>`)}
function openBizModal(only){showModal('Buka bisnis baru',()=>{const c=CITY[U.ob];const cities=Object.entries(CITY).filter(([,x])=>regOpen(x.r));return`<label for="obc" class="b">Lokasi</label><select id="obc" data-c="obcity" style="width:100%;margin:6px 0 10px">${cities.map(([k,x])=>`<option value="${k}" ${k===U.ob?'selected':''}>${x.n} (${REG[x.r].n})</option>`).join('')}</select><div class="small mut" style="margin-bottom:8px">Daya beli ${c.beli}/5 · kompetisi ${compOf(U.ob)}/5 · sewa ${Math.round(c.rent*100)}%</div>${Object.entries(T).filter(([k])=>!only||k===only).map(([k,t])=>`<div class="row">${spr(k)}<div class="grow"><b>${t.n}</b><div class="small mut">${t.cat} · ${t.slots} slot karyawan${t.kind==='shop'?' · buka '+t.hours[0]+':00-'+t.hours[1]+':00':''}</div></div><button class="btn sm pri" data-a="buybiz" data-v="${k}">${rps(openCost(k,U.ob))}</button></div>`).join('')}<p class="small mut">Membuka bisnis memakai 20 energi. Wilayah lain terbuka seiring naik level.</p>`})}

/* ---------- actions ---------- */
function go(v,extra){U.view=v;if(extra&&extra.b){U.biz=extra.b;U.btab=extra.t||'op'}if(extra&&extra.r)U.res=extra.r;window.scrollTo({top:0});render()}
function skipDay(){tut('afk');const d=S.day;let n=0;while(S.day===d&&n<30){simHour();n++}const Y=S.hist[S.hist.length-1];render();showModal('Tutup buku hari '+Y.day,()=>`<div class="kpis">${kpi('Pendapatan',rp(Y.inc),'gn')}${kpi('Pengeluaran',rp(Y.exp),'rd')}${kpi('Laba bersih',rp(Y.inc-Y.exp),Y.inc-Y.exp>=0?'gn':'rd')}${kpi('Pelanggan',fmt(Y.cust))}</div><h3 style="margin:14px 0 6px">Beban terbesar</h3>${Object.entries(Y.ecat).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,v])=>`<div class="row"><span class="grow">${k}</span><b class="num">${rp(v)}</b></div>`).join('')}<div class="acts"><button class="btn pri" data-a="close">Lanjut ke hari ${S.day}</button></div>`)}
const A_ACT={
 worldzoom:el=>{worldZoom=Math.max(.8,Math.min(2.5,worldZoom*Number(el.dataset.v)));applyWorldCamera()},
 worldfull:()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{})},
 worldaccount:()=>showAccount(),
 worldbiz:el=>go('bisnis',{b:el.dataset.v}),
 nav:el=>go(el.dataset.v,{b:el.dataset.b,r:el.dataset.r}),
 tab:el=>{U[el.dataset.k]=el.dataset.v;renderMain()},
 run:()=>{S.run=!S.run;renderTop();syncCityMotion()},
 speed:()=>{S.speed=S.speed===1?2:S.speed===2?4:1;renderTop();loop()},
 setspeed:el=>{S.speed=+el.dataset.v;S.run=true;render();loop()},
 skipday:()=>skipDay(),
 bf:el=>{U.bf=el.dataset.v;renderMain()},
 pickbiz:el=>{U.biz=el.dataset.v;renderMain()},
 pickstaff:el=>{U.sdm=el.dataset.v;renderMain()},
 dstaff:el=>{U.biz=el.dataset.v;A_ACT.staffmodal()},dstock:el=>{U.biz=el.dataset.v;A_ACT.stockmodal()},dpromo:el=>{U.biz=el.dataset.v;A_ACT.promo()},dhours:el=>{U.biz=el.dataset.v;A_ACT.hoursmodal()},
 fin:el=>{U.ftab=el.dataset.v;go('keuangan')},evt:el=>{U.etab=el.dataset.v;go('event')},lbt:el=>{U.ltab=el.dataset.v;go('leaderboard')},rep:el=>{U.rtab=el.dataset.v;go('laporan')},
 selbiz:el=>{if(U.view!=='bisnis'){go('bisnis',{b:el.dataset.v,t:el.dataset.t})}else{U.biz=el.dataset.v;if(el.dataset.t)U.btab=el.dataset.t;renderMain()}},
 openbiz:el=>{if(el.dataset.c)U.ob=el.dataset.c;if(!regOpen(CITY[U.ob].r))U.ob='sukamaju';openBizModal(el.dataset.v)},
 buybiz:el=>{const t=el.dataset.v,c=openCost(t,U.ob);if(!useE(20)||!pay(c))return;capex(c);S.energy-=20;const b=addBiz(t,U.ob,1);U.biz=b.id;U.btab='op';news(T[t].n+' baru dibuka di '+CITY[U.ob].n+'!','good',1);tut('build');if(S.biz.filter(x=>x.city===U.ob).length===1)tut('expand');closeModal();go('bisnis',{b:b.id})},
 upbiz:()=>{const b=bizById(U.biz),c=upCost(b);if(b.lvl>=10||!useE(10)||!pay(c))return;capex(c);S.energy-=10;b.inv+=c;b.lvl++;if(b.type==='resto')b.target=Math.round(90*Math.pow(b.lvl,.85)/10)*10;toast(bizName(b)+' naik ke Lv '+b.lvl,'good');render()},
 sellbiz:()=>{const b=bizById(U.biz);confirmM('Jual '+bizName(b)+'?','Kamu menerima '+rp(b.inv*.5)+'. Karyawannya akan jadi belum ditugaskan.','Jual bisnis',()=>{S.cash+=b.inv*.5;S.staff.forEach(s=>{if(s.biz===b.id)s.biz=null});S.biz=S.biz.filter(x=>x!==b);U.biz=null;news(bizName(b)+' telah dijual.','',0)})},
 buymenu:el=>{const b=bizById(U.biz),m=MENU[b.type].find(x=>x.id===el.dataset.v);if(!pay(m.c))return;capex(m.c);b.inv+=m.c;b.menu.push(m.id);toast(m.n+' ditambahkan ke '+bizName(b),'good');render()},
 recipe:el=>{bizById(U.biz).recipe=el.dataset.v;renderMain()},
 promo:()=>{const b=bizById(U.biz),c=1e6*b.lvl;if(b.promo>0)return toast('Promosi masih berjalan','or');if(!useE(10)||!pay(c))return;exp(c,'Pemasaran',b);S.energy-=10;b.promo=24;S.today.promo++;toast('Promosi '+bizName(b)+' aktif 24 jam, permintaan +30%','good');render()},
 staffmodal:()=>{showModal('Atur karyawan',()=>{const b=bizById(U.biz),cnt=staffOf(b).length;return`<p class="mut">${esc(bizName(b))}: ${cnt}/${T[b.type].slots} slot terisi. Peran cocok: ${T[b.type].roles.join(', ')}.</p>${S.staff.map(s=>{const here=s.biz===b.id;return`<div class="row">${face(s,36)}<div class="grow"><b>${esc(s.name)}</b><div class="small mut">${s.role}, Lv ${s.lvl} · ${s.biz?esc(bizName(bizById(s.biz))):'Belum ditugaskan'}</div></div><button class="btn sm ${here?'':'pri'}" data-a="massign" data-v="${s.id}" ${!here&&cnt>=T[b.type].slots?'disabled':''}>${here?'Lepas':'Tugaskan'}</button></div>`}).join('')}`})},
 massign:el=>{tut('worker');const s=staffById(el.dataset.v),b=bizById(U.biz);s.biz=s.biz===b.id?null:b.id;renderModal()},
 stockmodal:()=>{const b=bizById(U.biz);if(b.type!=='resto'){showModal('Kelola stok',()=>`<p>${b.type==='pabrik'||b.type==='ternak'?'Stok bahan pabrik dan peternakan dikelola di gudang.':'Bisnis ini dipasok otomatis lewat kontrak supplier. Biaya bahan baku sekitar '+Math.round(T[b.type].cogs*supMod()*100)+'% dari penjualan.'}</p><div class="acts">${b.type==='pabrik'||b.type==='ternak'?'<button class="btn pri" data-a="nav" data-v="produksi">Buka gudang</button>':''}<button class="btn" data-a="close">Tutup</button></div>`);return}
  showModal('Kelola stok',()=>{const b2=bizById(U.biz);return`<div class="kpis">${kpi('Stok sekarang',fmt(b2.stock)+' porsi')}${kpi('Target stok',fmt(b2.target)+' porsi')}${kpi('Di gudang',fmt(S.inv.ag)+' porsi')}</div><div class="acts"><button class="btn" data-a="target" data-v="-50">Target -50</button><button class="btn" data-a="target" data-v="50">Target +50</button></div><div class="sw">Beli dari supplier otomatis bila stok di bawah 30%<button class="tg ${b2.auto?'on':''}" data-a="autobuy" aria-pressed="${b2.auto}" aria-label="Beli otomatis"></button></div><div class="acts"><button class="btn pri" data-a="buyporsi" data-v="${b2.id}">Beli 200 porsi supplier · ${rps(200*porsiPrice())}</button></div><p class="small mut">Truk mengirim dari gudang tiap jam 07:00 sampai 20:00 dengan biaya ${rp(logCost(b2))} per porsi. Supplier ${rp(porsiPrice())} per porsi.</p>`})},
 target:el=>{tut('stock');const b=bizById(U.biz);b.target=clamp(b.target+ +el.dataset.v,50,3000);renderModal()},
 autobuy:()=>{const b=bizById(U.biz);b.auto=!b.auto;renderModal()},
 buyporsi:el=>{tut('stock');const b=bizById(el.dataset.v),c=200*porsiPrice();if(!pay(c))return;exp(c,'Bahan Baku',b);b.stock+=200;toast('200 porsi dikirim ke '+bizName(b),'good');U.modal?renderModal():renderMain();renderTop()},
 hoursmodal:()=>{showModal('Jadwal operasional',()=>{const b=bizById(U.biz);const o=Array.from({length:25},(_,i)=>i);return`<p class="mut">Jam buka lebih panjang menambah pelanggan, tapi karyawan lebih cepat lelah.</p><div class="g" style="gap:10px"><label class="s6" style="grid-column:span 6">Buka<select data-c="hopen" style="width:100%">${o.slice(0,23).map(i=>`<option value="${i}" ${b.hours[0]===i?'selected':''}>${String(i).padStart(2,'0')}:00</option>`).join('')}</select></label><label style="grid-column:span 6">Tutup<select data-c="hclose" style="width:100%">${o.slice(1).map(i=>`<option value="${i}" ${b.hours[1]===i?'selected':''}>${String(i%24).padStart(2,'0')}:00</option>`).join('')}</select></label></div><div class="acts"><button class="btn" data-a="hreset">Kembalikan jadwal standar</button><button class="btn pri" data-a="close">Selesai</button></div>`})},
 hreset:()=>{const b=bizById(U.biz);b.hours=[...T[b.type].hours];renderModal()},
 pause:el=>{const b=bizById(el.dataset.v);b.paused=!b.paused;renderMain()},
 bumbu:el=>{buyBumbu(+el.dataset.v);render()},
 selldaging:()=>{const q=Math.min(100,Math.floor(S.inv.daging));if(q<=0)return toast('Stok daging kosong','bad');S.inv.daging-=q;inc(q*S.econ.daging*.85,'Penjualan Pasar',S.biz.find(b=>b.type==='ternak'));toast('Jual '+q+' kg daging','good');render()},
 buydaging:()=>{const c=100*S.econ.daging;if(!pay(c))return;exp(c,'Bahan Baku',null);S.inv.daging+=100;render()},
 reserve:el=>{S.set.reserve=clamp(S.set.reserve+ +el.dataset.v,0,5000);renderMain()},
 set:el=>{const k=el.dataset.v;S.set[k]=!S.set[k];renderMain()},
 servis:el=>{const v=S.fleet.find(x=>x.id===el.dataset.v),c=(100-v.cond)*60e3;if(!pay(c))return;exp(c,'Logistik',null);v.cond=100;S.today.serv++;toast(V[v.type].n+' selesai diservis','good');render()},
 buyveh:el=>{const k=el.dataset.v;if(!pay(V[k].cost))return;capex(V[k].cost);S.fleet.push({id:nid(),type:k,cond:100});toast(V[k].n+' baru siap jalan','good');render()},
 route:()=>{if(!useE(10)||!pay(2e6))return;exp(2e6,'Logistik',null);S.energy-=10;S.routeOpt=7;toast('Rute dioptimasi, biaya kirim -20% selama 7 hari','good');render()},
 selstaff:el=>{U.sdm=el.dataset.v;renderMain()},
 hire:el=>{const c=S.cands.find(x=>x.id===el.dataset.v);if(S.staff.length>=maxStaff())return toast('Slot karyawan penuh. Riset Manajemen Operasional untuk menambah.','bad');if(!pay(c.sal*3))return;exp(c.sal*3,'Gaji',null);S.cands=S.cands.filter(x=>x!==c);S.staff.push(c);U.sdm=c.id;U.sdmTab='tim';tut('worker');toast(c.name+' bergabung! Tugaskan ke bisnis.','good');render()},
 train:el=>{const s=staffById(el.dataset.v),c=5e5*s.lvl;if(!useE(8)||!pay(c))return;exp(c,'Pelatihan',bizById(s.biz));S.energy-=8;const ks=['spd','qual','svc'];for(let i=0;i<2;i++){const k=pick(ks);s[k]=Math.min(100,s[k]+ri(2,4))}S.today.train++;toast(s.name+' selesai pelatihan','good');render()},
 lvlstaff:el=>{const s=staffById(el.dataset.v),c=2e6*s.lvl,avg=(s.spd+s.qual+s.svc)/3;if(avg<55+s.lvl*4)return toast('Kemampuan rata-rata '+Math.round(avg)+', butuh '+(55+s.lvl*4)+'. Latih dulu.','bad');if(!pay(c))return;exp(c,'Pelatihan',bizById(s.biz));s.lvl++;s.spd=Math.min(100,s.spd+2);s.qual=Math.min(100,s.qual+2);s.svc=Math.min(100,s.svc+2);s.sal=Math.round(s.sal*1.12/5e3)*5e3;toast(s.name+' naik ke Lv '+s.lvl,'good');render()},
 fire:el=>{const s=staffById(el.dataset.v);confirmM('Berhentikan '+s.name+'?','Pesangon '+rp(s.sal*5)+' dibayar sekarang.','Berhentikan',()=>{exp(s.sal*5,'Gaji',null);S.staff=S.staff.filter(x=>x!==s);U.sdm=null})},
 loan:el=>{const v=+el.dataset.v;S.debt+=v;S.cash+=v;toast('Pinjaman '+rps(v)+' cair','good');render()},
 repay:el=>{const v=el.dataset.v==='all'?S.debt:Math.min(+el.dataset.v,S.debt);if(!pay(v))return;S.cash-=v;S.debt-=v;toast('Pinjaman dibayar '+rps(v),'good');render()},
 assetshop:()=>showModal('Beli aset',()=>Object.entries(A).map(([k,a])=>{const own=a.one&&hasM(k);return`<div class="row"><div class="grow"><b>${a.n}</b><div class="small mut">${a.cat} · ${a.d}</div></div><button class="btn sm pri" data-a="buyasset" data-v="${k}" ${own?'disabled':''}>${own?'Dimiliki':rps(a.cost)}</button></div>`}).join('')+Object.entries(V).map(([k,v])=>`<div class="row"><div class="grow"><b>${v.n}</b><div class="small mut">Kendaraan · kapasitas ${fmt(v.cap)} kg</div></div><button class="btn sm pri" data-a="buyveh" data-v="${k}">${rps(v.cost)}</button></div>`).join('')),
 buyasset:el=>{const k=el.dataset.v,a=A[k];if(a.one&&hasM(k))return;if(!pay(a.cost))return;capex(a.cost);const x={id:nid(),type:k,lvl:k==='kos'||k==='gudang'?1:0,city:regOpen(CITY[U.city].r)?U.city:'sukamaju',inv:a.cost};if(k==='lahan')x.ha=2;if(k==='kos')x.occ=0;S.assets.push(x);toast(a.n+' dibeli','good');if(U.modal){U.modal=null;renderModal()}render()},
 upasset:el=>{const a=S.assets.find(x=>x.id===el.dataset.v),c=A[a.type].cost*.6*a.lvl;if(!pay(c))return;capex(c);a.inv+=c;a.lvl++;toast(A[a.type].n+' naik ke Lv '+a.lvl,'good');render()},
 selres:el=>{U.res=el.dataset.v;renderMain()},
 dores:()=>{const id=U.res,c=resCost(id);if(resLocked(id)||S.active)return;if(S.rp<c.p)return toast('Poin riset kurang ('+fmt(S.rp)+'/'+fmt(c.p)+')','bad');if(!useE(15)||!pay(c.m))return;exp(c.m,'Riset',null);S.rp-=c.p;S.energy-=15;S.active={id,left:c.h,tot:c.h};toast('Riset '+RES[id].n+' dimulai, selesai dalam '+c.h+' jam','good');render()},
 rushres:()=>{const g=Math.ceil(S.active.left*4);if(S.gems<g)return toast('Permata kurang','bad');S.gems-=g;finishRes();render()},
 reg:el=>{U.reg=el.dataset.v;const f=Object.entries(CITY).find(([,c])=>c.r===U.reg);U.city=f[0];renderMain()},
 city:el=>{U.city=el.dataset.v;renderMain()},
 claim:el=>{const id=el.dataset.v,m=[...MAIN,...DAILY,...ACH].find(x=>x.id===id),daily=DAILY.includes(m);if(!isDone(m))return;(daily?S.today.claimed:S.claimed)[id]=1;S.gems+=m.g;if(m.c)S.cash+=m.c;addXp(m.g*10);toast('Hadiah diklaim: '+m.g+' permata'+(m.c?' dan '+rps(m.c):''),'good');render()},
 frmodal:()=>showModal('Jual franchise',()=>`<p class="mut">Mitra membayar Rp 50 jt di awal dan royalti 5% dari omzet harian.</p>${Object.entries(CITY).filter(([k,c])=>regOpen(c.r)&&!S.fr.some(f=>f.city===k)).map(([k,c])=>`<div class="row"><div class="grow"><b>${c.n}</b><div class="small mut">Perkiraan omzet ${rps(8e6*c.beli/3)}/hari</div></div><button class="btn sm pri" data-a="sellfr" data-v="${k}">Jual lisensi</button></div>`).join('')}`),
 sellfr:el=>{const k=el.dataset.v;S.fr.push({id:nid(),city:k,day:S.day,base:8e6*CITY[k].beli/3});inc(50e6,'Biaya Franchise',null);news('Franchise baru dibuka di '+CITY[k].n+'!','good',1);closeModal()},
 gemshop:()=>showModal('Toko permata',()=>`<div class="kpis">${kpi('Permata',fmt(S.gems))}${kpi('Energi',Math.floor(S.energy)+' / '+maxE())}</div><div class="acts"><button class="btn pri" data-a="refill" ${S.gems<60?'disabled':''}>Isi penuh energi · 60 permata</button><button class="btn" data-a="gem2cash" ${S.gems<100?'disabled':''}>Tukar 100 permata jadi Rp 10 jt</button></div><p class="small mut">Energi pulih 2 per jam game dan terisi penuh saat naik level. Permata didapat dari misi dan naik level.</p>`),
 refill:()=>{if(S.gems<60)return;S.gems-=60;S.energy=maxE();renderModal();renderTop()},
 gem2cash:()=>{if(S.gems<100)return;S.gems-=100;S.cash+=10e6;renderModal();renderTop()},
 rename:()=>{const v=$('#pname').value.trim().slice(0,28);if(v){S.name=v;toast('Nama disimpan','good');save();render()}},
 savenow:()=>{save();toast(S.saved?'Progres tersimpan':'Browser ini tidak mengizinkan penyimpanan','good');renderMain()},
 newgame:el=>confirmM('Mulai game baru?','Progres sekarang akan diganti.','Mulai',()=>{newGame(el.dataset.v==='mid');U.view='home';U.biz=null;U.sdm=null;save()}),
 cfyes:()=>{const f=U.cfn;U.cfn=null;U.modal=null;f&&f();renderModal();render()},
 dtab:el=>{U.dtab=el.dataset.v;renderMain()},
 tool:el=>{const v=el.dataset.v;U.km=v;U.kpend=null;U.ksel=null;U.khov=null;if(U.view!=='kota'){U.kc=homeHub();go('kota')}else render()},
 kmode:el=>{U.km=el.dataset.v;U.kpend=null;U.ksel=null;U.khov=null;render()},
 kpick:el=>{U.kt=el.dataset.v;U.kpend=null;renderMain()},
 kcancel:()=>{U.kpend=null;U.khov=null;renderMain()},
 kconfirm:()=>{const p=U.kpend,c=U.kc;if(!p)return;if(!tileOk(c,p.i,p.j)){U.kpend=null;renderMain();return toast('Petak sudah terpakai','bad')}if(!regOpen(CITY[c].r))return toast('Wilayah belum terbuka','bad');const cost=openCost(p.t,c);if(!useE(20)||!pay(cost))return;const first=!S.biz.some(b=>b.city===c);capex(cost);S.energy-=20;const b=addBiz(p.t,c,1,{tile:{i:p.i,j:p.j}});U.biz=b.id;U.kpend=null;U.khov=null;news(T[p.t].n+' baru dibangun di '+CITY[c].n+'!','good',1);sfx('coin');tut('build');if(first)tut('expand');save();render()},
 tutskip:()=>{S.tut.skip=true;renderTop()},
 tutreset:()=>{S.tut={step:0};toast('Tutorial dimulai ulang','good');render()},
 mute:()=>{S.set.mute=!S.set.mute;if(!S.set.mute)auInit();auApply();render()},
 music:()=>{S.set.vol=S.set.vol||{};S.set.vol.mus=S.set.vol.mus>0?0:.3;if(S.set.mute){S.set.mute=false}auInit();auApply();renderTop()},
 notifs:()=>{notifsModal();renderTop()},
 cloudnow:()=>{if(!CL.db)return toast('Cloud save belum tersedia di tampilan ini. Progres tetap tersimpan di browser ini.','or');if(CL.state==='konflik'){cloudInit();return}cloudSave(true)},
 cloudload:()=>{const d=U.cloudOffer;if(!d)return;S=JSON.parse(JSON.stringify(d.state));S.cloudAt=d.savedAt;CL.at=d.savedAt;migrate();U.cloudOffer=null;U.modal=null;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}TOWN.key='';toast('Simpanan cloud dimuat','good');render()},
 cloudkeep:()=>{const d=U.cloudOffer;CL.at=d?d.savedAt:CL.at;U.cloudOffer=null;closeModal();cloudSave(true)},
 afkclaim:()=>claimOffline(),
 close:()=>closeModal(),
 ovclose:(el,e)=>{if(e.target===el)closeModal()}
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el)return;const f=A_ACT[el.dataset.a];if(f){sfx('tap');if(el.dataset.a!=='ovclose')e.stopPropagation();f(el,e)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&U.modal)closeModal();if((e.key==='Enter'||e.key===' ')&&e.target.matches('[tabindex][data-a]')){e.preventDefault();e.target.click()}});
document.addEventListener('change',e=>{const el=e.target,c=el.dataset.c;if(!c)return;
 if(c==='sf'){U.sf=el.value;renderMain()}
 else if(c==='assign'){const s=staffById(el.dataset.v),b=bizById(el.value);if(b&&staffOf(b).length>=T[b.type].slots&&s.biz!==b.id){toast('Slot '+bizName(b)+' penuh','bad');renderMain();return}s.biz=el.value||null;tut('worker');toast(s.name+(b?' dirotasi ke '+bizName(b):' dilepas dari tugas'),'good');renderMain()}
 else if(c==='kcity'){U.kc=el.value;U.kpend=null;U.ksel=null;U.khov=null;renderMain()}
 else if(c==='obcity'){U.ob=el.value;renderModal()}
 else if(c==='hopen'||c==='hclose'){const b=bizById(U.biz),v=+el.value;if(c==='hopen')b.hours[0]=v;else b.hours[1]=v;if(b.hours[1]<=b.hours[0])b.hours[1]=Math.min(24,b.hours[0]+1);renderModal()}
});
document.addEventListener('input',e=>{if(e.target.dataset.vol){S.set.vol[e.target.dataset.vol]=+e.target.value/100;auInit();auApply();return}if(e.target.id!=='price')return;tut('price');const b=bizById(U.biz),t=T[b.type];b.price=+e.target.value/100;$('#pv').textContent=rp(t.ref*b.price*menuMult(b).p);$('#pd').textContent=Math.round(priceF(b)*100)+'%'});
document.addEventListener('pointerdown',()=>{pDown=true;if(!S.set.mute)auInit()});document.addEventListener('pointerup',()=>{pDown=false});
function busy(){const a=document.activeElement;return pDown||(a&&a.closest&&a.closest('main')&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))}
let timer=null;
function loop(){clearTimeout(timer);timer=setTimeout(()=>{if(S.run&&!U.modal){simHour();S.lastTs=Date.now();renderTop();if(!busy()&&U.view!=='kota')renderMain();else if(U.view==='kota')updateCityWeather($('#kmap svg'))}else S.lastTs=Date.now();loop()},1000/S.speed)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});

/*@@V2@@*/
function migrate(){S.set=S.set||{};if(S.set.mute===undefined)S.set.mute=true;S.set.vol=S.set.vol||{amb:.4,mus:.3,sfx:.6};if(!S.seed)S.seed=1+Math.floor(Math.random()*2147483645);if(!S.wseed)S.wseed=1+Math.floor(Math.random()*9999);if(!S.tut)S.tut={step:1};if(![1,2,4].includes(S.speed))S.speed=1;for(const v of S.fleet)if(!V[v.type])v.type='pickup';ensureTiles()}
let worldZoom=1,worldX=0,worldY=0;
function applyWorldCamera(){const n=document.querySelector('#living-world .townbox');if(n)n.style.transform='translate('+worldX+'px,'+worldY+'px) scale('+worldZoom+')'}
let drag=null;
document.addEventListener('pointerdown',e=>{if(e.target.closest('#living-world')&&!e.target.closest('[data-a]')){drag={x:e.clientX,y:e.clientY,ox:worldX,oy:worldY};e.target.setPointerCapture?.(e.pointerId)}});
document.addEventListener('pointermove',e=>{if(drag){worldX=Math.max(-600,Math.min(600,drag.ox+e.clientX-drag.x));worldY=Math.max(-400,Math.min(400,drag.oy+e.clientY-drag.y));applyWorldCamera()}});
for(const event of ['pointerup','pointercancel'])document.addEventListener(event,()=>{drag=null});
document.addEventListener('wheel',e=>{if(e.target.closest('#living-world')){e.preventDefault();worldZoom=Math.max(.8,Math.min(2.5,worldZoom*Math.exp(-e.deltaY*.001)));applyWorldCamera()}},{passive:false});
// Optional Supabase Auth. No passwords or service-role keys are stored locally.
const AUTH_CONFIG=window.JURAGAN_AUTH||{};
let account=null;
function showAccount(){
 let gate=document.getElementById('account-gate');if(gate)gate.remove();
 gate=document.createElement('div');gate.id='account-gate';gate.innerHTML='<section><h1>Juragan Indonesia</h1><p>Bangun kerajaan bisnismu.</p><form><label>Email<input type="email" name="email" required autocomplete="email"></label><label>Password<input type="password" name="password" minlength="8" required autocomplete="current-password"></label><button class="btn pri" type="submit" value="login">Masuk</button><button class="btn" type="submit" value="register">Daftar</button></form><p role="status"></p><button class="btn" data-guest>Main sebagai tamu / kembali</button></section>';document.body.append(gate);
 const status=gate.querySelector('[role=status]');
 if(!AUTH_CONFIG.url||!AUTH_CONFIG.anonKey)status.textContent='Login online belum dikonfigurasi. Mode tamu tersedia.';
 if(account){status.textContent='Masuk sebagai '+account.email;const out=document.createElement('button');out.className='btn';out.textContent='Keluar';out.onclick=()=>{save();location.reload()};gate.querySelector('section').append(out)}
 gate.querySelector('[data-guest]').onclick=()=>gate.remove();
 gate.querySelector('form').onsubmit=async e=>{
  e.preventDefault();if(account){status.textContent='Keluar terlebih dahulu untuk mengganti akun.';return}
  if(!AUTH_CONFIG.url||!AUTH_CONFIG.anonKey){status.textContent='Administrator perlu mengatur Supabase Auth.';return}
  const f=new FormData(e.target),signup=e.submitter?.value==='register';status.textContent='Memproses...';
  try{const res=await fetch(AUTH_CONFIG.url.replace(/\/$/,'')+'/auth/v1/'+(signup?'signup':'token?grant_type=password'),{method:'POST',headers:{apikey:AUTH_CONFIG.anonKey,'Content-Type':'application/json'},body:JSON.stringify({email:f.get('email'),password:f.get('password')})});const data=await res.json();if(!res.ok)throw Error(data.msg||data.message||'Autentikasi gagal');
  if(!data.access_token||!data.user){status.textContent='Periksa email untuk konfirmasi akun, lalu masuk.';return}
  save();account={id:data.user.id,email:data.user.email};KEY='juragan-indonesia-v3:'+account.id;CL.db=null;CL.unsub?.();U.modal=null;U.view='home';start({});gate.remove();
  }catch(err){status.textContent=err.message}
 };
}
function start(d){
 let st=d&&d.v===VER?d:null,fromHot=!!st;
 if(!st){try{const r=localStorage.getItem(KEY);if(r){const p=JSON.parse(r);if(p&&p.v===VER)st=p}}catch(e){}}
 if(st)S=st;else newGame(true);
 migrate();
 $('#logo').src=IMG.logo_mark[0];$('#hills').src=IMG.hdr[0];
 try{window.claude?.hot?.snapshot?.(()=>S)}catch(e){}
 render();loop();applyWorldCamera();
 if(!fromHot)offerOffline();else S.lastTs=Date.now();
 if(!account)setTimeout(cloudInit,50);
}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
if(!window.claude)showAccount();
}
