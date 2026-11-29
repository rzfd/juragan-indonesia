/* ================= v0.2 ================= */
/* ---- seeded rng, weather, clock ---- */
function rand(){if(!S.seed)S.seed=1+Math.floor(Math.random()*2147483645);S.seed=S.seed*16807%2147483647;return(S.seed-1)/2147483646}
const hsh=(a,b)=>{let x=(a*2654435761^(b*40503+0x9e3779b9))>>>0;x=(x^(x>>>15))*2246822519>>>0;return(x^(x>>>13))>>>0};
function weatherOf(d){const h=hsh(d,S.wseed||7)%100;const kind=h<58?'cerah':h<82?'berawan':'hujan';return{kind,base:29+(h%6),rs:10+(h%7),re:10+(h%7)+3+(h%4)}}
function raining(d=S.day,h=S.hour){const w=weatherOf(d);return w.kind==='hujan'&&h>=w.rs&&h<w.re}
function tempAt(d=S.day,h=S.hour){const w=weatherOf(d);return Math.round(w.base-5*Math.cos((h-14)/24*2*Math.PI)/1.2-(raining(d,h)?3:0)-(w.kind==='berawan'?1:0))}
const partOfDay=h=>h>=5&&h<10?'Pagi':h<15&&h>=10?'Siang':h>=15&&h<18?'Sore':'Malam';
function wxIcon(sz=34){const w=weatherOf(S.day),r=raining(),night=S.hour<5||S.hour>=18;
 if(r)return`<svg width="${sz}" height="${sz}" viewBox="0 0 40 40"><path d="M11 24h19a6 6 0 0 0 0-12 9 9 0 0 0-17 1 5.5 5.5 0 0 0-2 11z" fill="#e8eef5" stroke="#8aa0b4" stroke-width="1.5"/><path d="M14 28l-2 5M21 28l-2 5M28 28l-2 5" stroke="#5f8fd6" stroke-width="2.2" stroke-linecap="round"/></svg>`;
 if(night)return`<svg width="${sz}" height="${sz}" viewBox="0 0 40 40"><path d="M24 6a13 13 0 1 0 10 21A11 11 0 1 1 24 6z" fill="#ffe08a" stroke="#d9a93a" stroke-width="1.4"/></svg>`;
 if(w.kind==='berawan')return`<svg width="${sz}" height="${sz}" viewBox="0 0 40 40"><circle cx="15" cy="15" r="7" fill="#ffc83d"/><path d="M12 30h19a6 6 0 0 0 0-12 9 9 0 0 0-17 1 5.5 5.5 0 0 0-2 11z" fill="#fff" stroke="#9fb0bf" stroke-width="1.5"/></svg>`;
 return`<svg width="${sz}" height="${sz}" viewBox="0 0 40 40"><g stroke="#ffb300" stroke-width="2.4" stroke-linecap="round"><path d="M20 3v5M20 32v5M3 20h5M32 20h5M8 8l3.5 3.5M28.5 28.5L32 32M8 32l3.5-3.5M28.5 11.5L32 8"/></g><circle cx="20" cy="20" r="8.5" fill="#ffc83d" stroke="#f0a400" stroke-width="1.4"/></svg>`}
function wxLabel(){const w=weatherOf(S.day);return raining()?'Hujan':w.kind==='berawan'?'Berawan':'Cerah'}
function weatherCard(){return`<div class="wx">${wxIcon(34)}<div><small>${partOfDay(S.hour)} Hari · ${wxLabel()}</small><b>${clock()}</b></div><b class="t">${tempAt()}°C</b></div>`}

/* ---- avatars by role ---- */
const AVR={Koki:'av_koki',Pelayan:'av_staf',Kasir:'av_staf',Operator:'av_operator_biru',Peternak:'av_petani',Manajer:'av_bos'};
function face(s,sz=44){let k=AVR[s.role]||'av_staf';if(s.role==='Operator'&&s.id&&parseInt(s.id.slice(1))%2)k='av_operator_hijau';return`<img src="${IMG[k][0]}" width="${sz}" height="${sz}" class="face" alt="" draggable="false">`}

/* ---- notifications ---- */
function toast(m,k){if(quiet)return;const box=$('#toasts');const el=document.createElement('div');el.className='toast '+(k||'good');
 const ic=k==='bad'?'<span class="ti" style="background:#f2b33d">!</span>':k==='or'?'<span class="ti" style="background:#5b8fd6">i</span>':'<span class="ti" style="background:#4caf50">✓</span>';
 const t=k==='bad'?'Perhatian':k==='or'?'Info':'Berhasil';
 el.innerHTML=ic+'<div class="tt"><b></b><span></span></div><button class="tx" aria-label="Tutup notifikasi">✕</button>';
 el.querySelector('.tt b').textContent=t;el.querySelector('.tt span').textContent=m;el.querySelector('.tx').onclick=()=>el.remove();
 box.appendChild(el);setTimeout(()=>el.remove(),4200);if(box.children.length>3)box.children[0].remove();sfx(k==='bad'?'err':'ok')}

/* ---- tutorial ---- */
const TUT=[['build','Bangun bisnis baru di peta kota','Buka mode Bangun di bar bawah, pilih bangunan, lalu ketuk petak kosong.'],['stock','Atur stok restoran','Buka Kelola Stok di Detail Bisnis restoran, ubah target atau beli porsi.'],['worker','Tugaskan atau rekrut karyawan','Di SDM, rekrut kandidat atau pindahkan karyawan ke bisnis.'],['price','Atur harga jual','Di Detail Bisnis, tab Harga, geser harga jual.'],['afk','Klaim hasil saat kamu pergi','Tekan Lanjutkan Hari, atau klaim hasil offline saat kembali.'],['expand','Ekspansi ke kota lain','Buka bisnis di kota yang belum punya bisnismu.']];
function tut(ev){if(!S.tut||S.tut.skip||S.tut.step>=TUT.length)return;if(TUT[S.tut.step][0]!==ev)return;S.tut.step++;S.gems+=20;toast('Tutorial '+S.tut.step+'/'+TUT.length+' selesai, +20 permata','good');if(S.tut.step>=TUT.length)news('Tutorial selesai. Selamat berbisnis, Juragan!','good',0)}
function tutCard(){if(!S.tut||S.tut.skip||S.tut.step>=TUT.length)return'';const t=TUT[S.tut.step];return`<div class="tut"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#3f9a45" stroke-width="1.8"><path d="M3 5h7a3 3 0 0 1 2 1 3 3 0 0 1 2-1h7v14h-7a2 2 0 0 0-2 1 2 2 0 0 0-2-1H3z"/><path d="M12 6v14"/></svg><div class="grow"><b>Tutorial (${S.tut.step+1}/${TUT.length})</b><div class="small" title="${esc(t[2])}">${t[1]}</div>${bar(S.tut.step/TUT.length*100)}</div><button class="btn sm" data-a="tutskip">Lewati</button></div>`}

/* ---- audio (synthesised, no external files) ---- */
const AU={ctx:null,g:{},amb:null,mus:null,next:0};
function auInit(){if(AU.ctx)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;AU.ctx=new C();for(const k of['amb','mus','sfx']){AU.g[k]=AU.ctx.createGain();AU.g[k].connect(AU.ctx.destination)}auApply();
 const n=AU.ctx.createBuffer(1,AU.ctx.sampleRate*2,AU.ctx.sampleRate),d=n.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3}
 const src=AU.ctx.createBufferSource();src.buffer=n;src.loop=true;const f=AU.ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=500;src.connect(f);f.connect(AU.g.amb);src.start();AU.amb=src;
 setInterval(auMusic,250)}catch(e){AU.ctx=null}}
function auApply(){if(!AU.ctx)return;const v=S.set.vol||{amb:.4,mus:.3,sfx:.6},m=S.set.mute?0:1;AU.g.amb.gain.value=.18*v.amb*m;AU.g.mus.gain.value=.12*v.mus*m;AU.g.sfx.gain.value=.25*v.sfx*m}
const SCALE=[0,2,4,7,9,12,14,16];
function tone(f,t,dur,type,g,dest){const o=AU.ctx.createOscillator(),a=AU.ctx.createGain();o.type=type;o.frequency.value=f;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.01);a.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(a);a.connect(dest);o.start(t);o.stop(t+dur+.05)}
function auMusic(){if(!AU.ctx||S.set.mute||!(S.set.vol||{}).mus||document.hidden)return;const now=AU.ctx.currentTime;if(AU.next<now)AU.next=now+.1;while(AU.next<now+.6){const step=Math.floor(AU.next/.33)%16;const pat=[0,4,2,5,7,5,4,2,0,2,4,7,9,7,5,4];if(step%2===0)tone(392*Math.pow(2,SCALE[pat[step]%8]/12)/2,AU.next,.5,'triangle',.5,AU.g.mus);if(step%4===0)tone(98,AU.next,.6,'sine',.6,AU.g.mus);AU.next+=.33}}
function sfx(k){if(!AU.ctx||S.set.mute)return;const t=AU.ctx.currentTime;if(k==='ok'){tone(880,t,.12,'sine',.5,AU.g.sfx);tone(1320,t+.08,.18,'sine',.4,AU.g.sfx)}else if(k==='err'){tone(220,t,.2,'square',.25,AU.g.sfx)}else if(k==='coin'){tone(1568,t,.08,'square',.2,AU.g.sfx);tone(2093,t+.06,.2,'square',.2,AU.g.sfx)}else tone(660,t,.06,'sine',.35,AU.g.sfx)}

/* ---- city grid ---- */
const GRID=8,TW=100,TH=50,OX=450,OY=150;
const isRoad=(i,j)=>j===3||i===4;
const tpos=(i,j)=>[OX+(i-j)*TW/2,OY+(i+j)*TH/2];
const PLACEABLE={kos:1,gudang:1,lahan:1};
function cityItems(c){return[...S.biz.filter(b=>b.city===c).map(b=>({o:b,kind:'biz',t:b.type})),...S.assets.filter(a=>PLACEABLE[a.type]&&a.city===c).map(a=>({o:a,kind:'aset',t:a.type}))]}
function occAt(c,i,j){return cityItems(c).find(x=>x.o.tile&&x.o.tile.i===i&&x.o.tile.j===j)}
const TILE_ORDER=(()=>{const a=[];for(let i=0;i<GRID;i++)for(let j=0;j<GRID;j++)if(!isRoad(i,j))a.push([i,j]);return a.sort((p,q)=>(Math.abs(p[0]-3.5)+Math.abs(p[1]-3.5))-(Math.abs(q[0]-3.5)+Math.abs(q[1]-3.5)))})();
function freeTile(c){for(const[i,j]of TILE_ORDER)if(!occAt(c,i,j))return{i,j};return null}
function ensureTiles(){for(const c of new Set([...S.biz.map(b=>b.city),...S.assets.filter(a=>PLACEABLE[a.type]).map(a=>a.city)]))for(const x of cityItems(c))if(!x.o.tile){x.o.tile=freeTile(c)||{i:0,j:0}}}
const SPRW={lahan:150,bianglala:130,ternak:140,sapi:140,karaoke:150,gudang:130,pertanian:150};
function sprImg(k,cx,by,w,o=''){const d=IMG[k];if(!d)return'';const h=w*d[2]/d[1];return`<image href="${d[0]}" x="${(cx-w/2).toFixed(1)}" y="${(by-h).toFixed(1)}" width="${w}" height="${h.toFixed(1)}" ${o}/>`}
function cityScene(c,o={}){
 const items=cityItems(c),occ={};for(const x of items)if(x.o.tile)occ[x.o.tile.i+','+x.o.tile.j]=x;
 let g='<defs><linearGradient id="csky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dbe9ef"/><stop offset="1" stop-color="#f4efe7"/></linearGradient><pattern id="rainp" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><path d="M6 0v10" stroke="#9fb8d6" stroke-width="1.6" opacity=".8"/></pattern></defs>';
 g+=`<rect x="0" y="0" width="900" height="640" fill="url(#csky)"/><ellipse cx="200" cy="150" rx="260" ry="70" fill="#d6e2c9"/><ellipse cx="700" cy="140" rx="300" ry="80" fill="#cfdcc0"/>`;
 const c0=tpos(0,0),c1=tpos(GRID,0),c2=tpos(GRID,GRID),c3=tpos(0,GRID);const top=[[c0[0],c0[1]-TH/2],[c1[0]-TW/2,c1[1]-TH/2+0],[c2[0],c2[1]-TH/2],[c3[0]+TW/2,c3[1]-TH/2]];
 const P_=a=>a.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
 const L=tpos(0,GRID-1),B=tpos(GRID-1,GRID-1),R=tpos(GRID-1,0);
 const lx=L[0]-TW/2,ly=L[1],bx=B[0],byy=B[1]+TH/2,rx=R[0]+TW/2,ry=R[1];
 g+=`<polygon points="${P_([[lx,ly],[bx,byy],[bx,byy+22],[lx,ly+22]])}" fill="#c9a37a"/><polygon points="${P_([[bx,byy],[rx,ry],[rx,ry+22],[bx,byy+22]])}" fill="#b48c63"/>`;
 for(let i=0;i<GRID;i++)for(let j=0;j<GRID;j++){const[x,y]=tpos(i,j),r=isRoad(i,j);const pts=P_([[x,y-TH/2],[x+TW/2,y],[x,y+TH/2],[x-TW/2,y]]);
  g+=`<polygon points="${pts}" fill="${r?'#d8d1c4':(i+j)%2?'#c2d6a8':'#bcd2a2'}" stroke="${r?'#cfc6b6':'#b2c897'}" stroke-width="1" data-t="${i},${j}"/>`;
  if(r&&!(i===4&&j===3)){g+=j===3?`<line x1="${x-18}" y1="${y-9}" x2="${x+18}" y2="${y+9}" stroke="#fffaf0" stroke-width="3" stroke-dasharray="9 7"/>`:`<line x1="${x+18}" y1="${y-9}" x2="${x-18}" y2="${y+9}" stroke="#fffaf0" stroke-width="3" stroke-dasharray="9 7"/>`}}
 g+='<g data-build-highlight pointer-events="none">';
 if(o.hl)g+=`<polygon points="${P_((()=>{const[x,y]=tpos(o.hl.i,o.hl.j);return[[x,y-TH/2],[x+TW/2,y],[x,y+TH/2],[x-TW/2,y]]})())}" fill="${o.hl.ok?'#4caf50':'#e0393e'}" opacity=".45" stroke="#fff" stroke-width="2"/>`;
 g+='</g>';
 if(o.sel){const[x,y]=tpos(o.sel.i,o.sel.j);g+=`<polygon points="${P_([[x,y-TH/2],[x+TW/2,y],[x,y+TH/2],[x-TW/2,y]])}" fill="none" stroke="#f08c00" stroke-width="3"/>`}
 const draw=[];
 for(let i=0;i<GRID;i++)for(let j=0;j<GRID;j++){const k=i+','+j,[x,y]=tpos(i,j);
  if(occ[k]){const it=occ[k],w=(SPRW[it.t]||122),fl=it.o.flip;draw.push({z:i+j+.5,s:`<g${fl?` transform="translate(${2*x} 0) scale(-1 1)"`:''}>${sprImg(BIMG[it.t]||it.t,x,y+TH/2+6,w)}</g>`})}
  else if(!isRoad(i,j)&&hsh(i*31+j,c.length*97)%100<30){const tk=['pohon1','pohon2','pohon3','kelapa'][hsh(i,j+c.length)%4];draw.push({z:i+j+.2,s:sprImg(tk,x+(hsh(j,i)%20-10),y+12,52)})}
  else if(!isRoad(i,j)&&(isRoad(i+1,j)||isRoad(i,j+1))&&hsh(i,j*7)%100<20)draw.push({z:i+j+.1,s:sprImg('lampu',x+30,y+10,18)})}

 draw.sort((a,b)=>a.z-b.z);g+=draw.map(d=>d.s).join('');
 g+='<g data-build-ghost pointer-events="none">';
 if(o.ghost){const[x,y]=tpos(o.ghost.i,o.ghost.j);g+=sprImg(BIMG[o.ghost.t]||o.ghost.t,x,y+TH/2+6,SPRW[o.ghost.t]||122,'opacity=".6"')}
 g+='</g>';
 if(o.anim&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){
  // Visual traffic has its own clock. Separate lanes and fade at both ends
  // so respawning is invisible; negative offsets start the city already alive.
  const p=(i,j)=>tpos(i,j).map(n=>n.toFixed(1)).join(' ');
  const line=(a,b)=>'M'+p(...a)+' L'+p(...b);
  const veh=(k,w,path,dur,offset,flip=false,walk=false)=>{
   const d=IMG[k];if(!d)return'';const h=w*d[2]/d[1],begin=-offset;
   return `<g class="city-actor" opacity="0" pointer-events="none" data-route="${path}" data-duration="${dur}" data-offset="${offset}" data-walk="${walk?1:0}"><g class="motion-body"><g transform="translate(${-w/2} ${-h+5})${flip?` translate(${w} 0) scale(-1 1)`:''}"><image href="${d[0]}" width="${w}" height="${h.toFixed(1)}"/></g></g></g>`

  };
  g+=veh('truck',48,line([-.9,2.82],[7.9,2.82]),24,5)
    +veh('kurir',29,line([7.9,3.18],[-.9,3.18]),19,12,true)
    +veh('angkot',46,line([4.18,-.9],[4.18,7.9]),27,17,true)
    +veh('motor',28,line([3.82,7.9],[3.82,-.9]),21,7)
    +veh('staf',15,line([-.7,2.64],[7.7,2.64]),55,13,false,true)
    +veh('bos',15,line([7.7,3.36],[-.7,3.36]),61,34,true,true);
 }
 const night=cityLight(S.hour).opacity;
 g+=`<rect class="tint" x="0" y="0" width="900" height="640" fill="${cityLight(S.hour).color}" opacity="${night}" pointer-events="none"/><rect class="rain" x="0" y="0" width="900" height="640" fill="url(#rainp)" opacity="${raining()?.55:0}" pointer-events="none"/>`;
 return`<svg class="city" viewBox="40 60 820 520" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Peta kota ${esc(CITY[c].n)}">${g}</svg>`;
}
// Interpolate the lighting curve over the existing game clock.
function cityLight(h){
 const opacity=h<5?.36:h<7?.36*(7-h)/2:h<17?0:h<19?.14*(h-17)/2:h<21?.14+.22*(h-19)/2:.36;
 const mix=Math.max(0,Math.min(1,(h-19)/2));
 const color=h>=17&&h<21?'rgb('+[230,173,121].map((n,i)=>Math.round(n+([37,54,83][i]-n)*mix)).join(',')+')':'#253653';
 return {opacity,color};
}
let TOWN={key:'',node:null};
function homeHub(){const cnt={};for(const b of S.biz)cnt[b.city]=(cnt[b.city]||0)+1;return Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]||'sukamaju'}
function townNode(){const c=homeHub(),key=c+'|'+cityItems(c).map(x=>x.t+(x.o.tile?x.o.tile.i+'.'+x.o.tile.j:'')+(x.o.flip?'f':'')).join(',');
 if(TOWN.key!==key||!TOWN.node){const d=document.createElement('div');d.className='townbox';d.innerHTML=cityScene(c,{anim:true});TOWN={key,node:d}}
 updateCityWeather(TOWN.node.querySelector('svg'));return TOWN.node}
function updateCityWeather(sv){
 if(!sv)return;const t=sv.querySelector('.tint'),r=sv.querySelector('.rain'),light=cityLight(S.hour);
 if(t){t.style.opacity=light.opacity;t.style.fill=light.color}
 if(r)r.style.opacity=raining()?.55:0;
}
// One refresh-rate-independent animation clock for all visible city actors.
const CityMotion=(()=>{
 let frame=0,last=null,elapsed=0,scene=null,actors=[];
 const reduced=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 function bind(svg){
  scene=svg;actors=[];
  if(!svg)return;
  for(const node of svg.querySelectorAll('[data-route]')){
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');
   path.setAttribute('d',node.dataset.route);
   if(typeof path.getTotalLength!=='function')continue;
   const length=path.getTotalLength();
   actors.push({node,path,length,body:node.querySelector('.motion-body'),duration:+node.dataset.duration,offset:+node.dataset.offset,walk:node.dataset.walk==='1'});
  }
 }
 function paint(){
  for(const a of actors){
   const t=((elapsed+a.offset)%a.duration)/a.duration;
   // Ease into/out of the road; modest mid-route braking near the junction.
   const progress=t-Math.sin(t*2*Math.PI)*.055;
   const p=a.path.getPointAtLength(progress*a.length);
   const alpha=smooth(t/.08)*smooth((1-t)/.08);
   a.node.setAttribute('transform','translate('+p.x.toFixed(2)+' '+p.y.toFixed(2)+')');
   a.node.setAttribute('opacity',alpha.toFixed(3));
   const phase=(elapsed+a.offset)*(a.walk?11:7);
   a.body.setAttribute('transform','translate(0 '+(-Math.abs(Math.sin(phase))*(a.walk?1.6:.28)).toFixed(2)+')');
  }
 }
 function tick(now){
  frame=0;if(!scene||!scene.isConnected||document.hidden||!S.run||reduced()||World3D.isOpen()){last=null;return}
  if(last!==null)elapsed+=Math.min(.05,Math.max(0,(now-last)/1000));
  last=now;paint();frame=requestAnimationFrame(tick);
 }
 function sync(){
  const svg=document.querySelector('#townslot .city, #kmap .city');
  if(svg!==scene){bind(svg);paint()}
  const active=svg&&actors.length&&!document.hidden&&S.run&&!reduced()&&!World3D.isOpen();
  if(active&&!frame){last=null;frame=requestAnimationFrame(tick)}
  else if(!active&&frame){cancelAnimationFrame(frame);frame=0;last=null}
 }
 return {sync};
})();
function syncCityMotion(){CityMotion.sync()}
document.addEventListener('visibilitychange',()=>{if(S)syncCityMotion()});

/* ---- build mode (Kota) ---- */
const BUILDABLE=['gerobak','kios','warung','kopi','resto','mini','karaoke','bianglala','ternak','sapi','pabrik'];
function kotaCities(){return Object.entries(CITY).filter(([,c])=>regOpen(c.r)).map(([k])=>k)}
function vKota(){
 const c=U.kc||homeHub();U.kc=c;const m=U.km||'view';const sel=U.ksel?cityItems(c).find(x=>x.o.id===U.ksel):null;
 const ghost=m==='build'&&U.kt&&U.khov?{...U.khov,t:U.kt}:null;
 const hl=U.khov&&(m==='build'||m==='move')?{...U.khov,ok:tileOk(c,U.khov.i,U.khov.j)&&(m!=='build'||canAfford(U.kt,c))}:null;
 let side='';
 if(m==='build'){side=`<h3>Pilih bangunan</h3><div class="pick">${BUILDABLE.map(t=>`<button class="pk ${U.kt===t?'on':''}" data-a="kpick" data-v="${t}">${spr(t)}<span><b>${T[t].n}</b><small>${rps(openCost(t,c))} · 20 energi</small></span></button>`).join('')}</div>`;
  if(U.kpend){const p=U.kpend;side=`<h3>Konfirmasi bangun</h3><div class="confirm">${spr(p.t,'big')}<p><b>${T[p.t].n}</b> di ${esc(CITY[c].n)}, petak (${p.i+1},${p.j+1}).</p><div class="kpis">${kpi('Biaya',rps(openCost(p.t,c)))}${kpi('Energi','20')}${kpi('Kas setelah',rps(S.cash-openCost(p.t,c)),S.cash-openCost(p.t,c)<0?'rd':'')}</div><div class="acts"><button class="btn" data-a="kcancel">Batal</button><button class="btn pri" data-a="kconfirm">Bangun sekarang</button></div></div>`}}
 else if(m==='move')side=`<h3>Pindah bangunan</h3><p class="mut">${sel?'Ketuk petak kosong untuk memindahkan '+esc(sel.kind==='biz'?bizName(sel.o):A[sel.t].n)+'.':'Ketuk bangunan yang mau dipindah.'}</p>`;
 else if(m==='rotate')side=`<h3>Rotasi</h3><p class="mut">Ketuk bangunan untuk membalik arah hadapnya.</p>`;
 else if(m==='sell')side=`<h3>Jual bangunan</h3><p class="mut">Ketuk bisnis yang mau dijual. Kamu menerima 50% dari total investasinya.</p>`;
 else side=`<h3>${esc(CITY[c].n)}</h3><p class="mut">${cityItems(c).length} bangunan di kota ini. Pilih alat di bawah peta untuk membangun, memindah, merotasi atau menjual.</p>${weatherCard()}`;
 return`<div class="g"><section class="card s8">${ph(17,'Kota: Mode Bangun')}<div class="hd"><select id="kc" data-c="kcity" aria-label="Pilih kota">${kotaCities().map(k=>`<option value="${k}" ${k===c?'selected':''}>${esc(CITY[k].n)} (${cityItems(k).length})</option>`).join('')}</select><div class="chips" style="margin:0">${[['build','Bangun'],['move','Pindah'],['rotate','Rotasi'],['sell','Jual'],['view','Lihat']].map(([v,l])=>`<button class="chip ${m===v?'on':''}" data-a="kmode" data-v="${v}">${l}</button>`).join('')}</div></div>
 <button class="btn pri" data-3d-open data-city="${c}" style="margin-bottom:8px">Jelajah kota 3D ↗</button><div class="kmap" id="kmap">${cityScene(c,{ghost,hl,sel:sel&&sel.o.tile,anim:m==='view'})}</div><p class="small mut">${m==='build'?(U.kt?'Arahkan atau ketuk petak kosong. Hijau berarti bisa dibangun.':'Pilih bangunan di panel kanan dulu.'):'Petak abu-abu adalah jalan dan tidak bisa dibangun.'}</p></section>
 <section class="card s4">${side}</section></div>`;
}
function tileOk(c,i,j){return i>=0&&j>=0&&i<GRID&&j<GRID&&!isRoad(i,j)&&!occAt(c,i,j)}
// Shared transaction for the 2D and 3D placement tools.
function cityBuildError(c,t,i,j){
 if(!CITY[c]||!BUILDABLE.includes(t))return 'Jenis bangunan tidak tersedia';
 if(!regOpen(CITY[c].r))return 'Wilayah belum terbuka';
 if(!Number.isInteger(i)||!Number.isInteger(j)||!tileOk(c,i,j))return 'Petak terpakai atau merupakan jalan';
 if(S.cash<openCost(t,c))return 'Kas tidak cukup';
 if(S.energy<20)return 'Energi kurang, butuh 20 energi';
 return '';
}
function commitCityBuild(c,t,i,j){
 const error=cityBuildError(c,t,i,j);if(error){toast(error,'bad');return null}
 const first=!S.biz.some(b=>b.city===c);capex(openCost(t,c));S.energy-=20;
 const b=addBiz(t,c,1,{tile:{i,j}});U.biz=b.id;
 news(T[t].n+' baru dibangun di '+CITY[c].n+'!','good',1);sfx('coin');tut('build');if(first)tut('expand');save();return b;
}
function moveCityBuilding(c,item,i,j){
 if(!cityItems(c).some(other=>other.o===item?.o)||!Number.isInteger(i)||!Number.isInteger(j)||!tileOk(c,i,j)){
  toast('Petak tujuan harus kosong dan bukan jalan','bad');return false;
 }
 item.o.tile={i,j};toast('Bangunan dipindah','good');save();return true;
}
function rotateCityBuilding(item){
 if(!item)return false;
 item.o.flip=!item.o.flip;save();return true;
}
function canAfford(t,c){return t&&S.cash>=openCost(t,c)&&S.energy>=20}
function tileFromEvent(e){const sv=$('#kmap svg');if(!sv)return null;const pt=sv.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(sv.getScreenCTM().inverse());const u=(q.x-OX)/(TW/2),v=(q.y-OY)/(TH/2);const i=Math.round((u+v)/2),j=Math.round((v-u)/2);return i>=0&&j>=0&&i<GRID&&j<GRID?{i,j}:null}
function kotaRender(){if(U.view==='kota')renderMain()}
// Only update the preview layers on hover, without rebuilding the map.
function updateBuildPreview(t){
 const sv=$('#kmap svg');if(!sv)return;
 const hi=sv.querySelector('[data-build-highlight]'),gh=sv.querySelector('[data-build-ghost]');if(!hi||!gh)return;
 hi.replaceChildren();gh.replaceChildren();if(!t)return;
 const [x,y]=tpos(t.i,t.j),ok=tileOk(U.kc,t.i,t.j)&&(U.km!=='build'||canAfford(U.kt,U.kc));
 const poly=document.createElementNS('http://www.w3.org/2000/svg','polygon');
 poly.setAttribute('points',[[x,y-TH/2],[x+TW/2,y],[x,y+TH/2],[x-TW/2,y]].map(p=>p.join(',')).join(' '));
 poly.setAttribute('fill',ok?'#4caf50':'#e0393e');poly.setAttribute('opacity','.45');poly.setAttribute('stroke','#fff');poly.setAttribute('stroke-width','2');hi.appendChild(poly);
 if(U.km==='build'&&U.kt)gh.innerHTML=sprImg(BIMG[U.kt]||U.kt,x,y+TH/2+6,SPRW[U.kt]||122,'opacity=".6"');
}
let previewFrame=0;
function isPreviewing(){return U.view==='kota'&&!U.kpend&&(U.km==='build'&&U.kt||U.km==='move'&&U.ksel)}
document.addEventListener('pointermove',e=>{
 if(!isPreviewing()||!e.target.closest('#kmap'))return;
 const t=tileFromEvent(e);if((!t&&!U.khov)||(t&&U.khov&&t.i===U.khov.i&&t.j===U.khov.j))return;
 U.khov=t;if(!previewFrame)previewFrame=requestAnimationFrame(()=>{previewFrame=0;if(isPreviewing())updateBuildPreview(U.khov)});
});
document.addEventListener('pointerout',e=>{
 if(!isPreviewing()||!e.target.closest?.('#kmap')||e.relatedTarget?.closest?.('#kmap'))return;
 U.khov=null;updateBuildPreview(null);
});
document.addEventListener('click',e=>{if(U.view!=='kota'||!e.target.closest('#kmap'))return;const t=tileFromEvent(e);if(!t)return;const c=U.kc,m=U.km,it=occAt(c,t.i,t.j);
 if(m==='build'){if(!U.kt)return toast('Pilih bangunan dulu di panel kanan','or');if(!tileOk(c,t.i,t.j))return toast('Petak ini tidak bisa dibangun','bad');U.khov=t;U.kpend={t:U.kt,i:t.i,j:t.j};kotaRender()}
 else if(m==='move'){if(!U.ksel){if(it){U.ksel=it.o.id;kotaRender()}return}const s=cityItems(c).find(x=>x.o.id===U.ksel);if(it&&it.o===s?.o){U.ksel=null;kotaRender();return}if(moveCityBuilding(c,s,t.i,t.j)){U.ksel=null;U.khov=null;kotaRender()}}
 else if(m==='rotate'){if(rotateCityBuilding(it))kotaRender()}
 else if(m==='sell'){if(!it)return;if(it.kind!=='biz')return toast('Aset properti tidak bisa dijual dari sini','or');U.biz=it.o.id;A_ACT.sellbiz()}
});

/* ---- region map (patch svg) ---- */
const SLOTS=[[180,346],[465,313],[760,317],[990,392],[680,457],[878,276]];
function regionMap(r,small){const cs=Object.entries(CITY).filter(([,c])=>c.r===r),op=regOpen(r);
 return`<div class="rmap ${small?'sm':''}">${im('peta_wilayah')}${cs.map(([k,c],n)=>{const[x,y]=SLOTS[n%6],cnt=S.biz.filter(b=>b.city===k).length;return`<button class="rpin ${k===U.city?'on':''} ${x>900?'left':''}" style="left:${(x/12).toFixed(2)}%;top:${(y/7).toFixed(2)}%" data-a="city" data-v="${k}"><i class="${cnt?'has':''}">${cnt||''}</i><span>${esc(c.n.replace('Kota ',''))}${cnt?'':'<small>'+(op?'Kosong':'Terkunci')+'</small>'}</span></button>`}).join('')}${op?'':`<div class="rlock">Terbuka di Lv. ${REG[r].lv}</div>`}</div>`}

/* ---- route map (patch svg) ---- */
const ROUTES=[[[145,250],[320,250],[355,385],[710,375],[810,430]],[[145,250],[320,250],[490,262],[600,285]],[[145,250],[320,250],[345,540],[700,530],[715,600]]];
function routeMap(){const resto=S.biz.filter(b=>b.type==='resto').slice(0,3);return`<div class="routemap">${im('peta_rute_base')}<svg viewBox="0 0 1000 650" preserveAspectRatio="none">${resto.map((b,n)=>{const r=ROUTES[n];const e=r[r.length-1];return`<polyline points="${r.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${['#789CB5','#91AD8A','#C99885'][n]}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="14 16"/><circle cx="${e[0]}" cy="${e[1]}" r="20" fill="#C99885" stroke="#FFF9EE" stroke-width="5"/>`}).join('')}<circle cx="145" cy="250" r="22" fill="#91AD8A" stroke="#FFF9EE" stroke-width="5"/></svg></div>`}

/* ---- offline progress ---- */
const OFF_MS=120000,OFF_CAP=24;
function offlinePending(){if(!S.lastTs)return 0;const h=Math.floor((Date.now()-S.lastTs)/OFF_MS);return clamp(h,0,OFF_CAP)}
function offerOffline(){const h=offlinePending();if(h<1)return;const mins=Math.round((Date.now()-S.lastTs)/60000);U.offH=h;
 showModal('Selamat datang kembali',()=>`<p>Kamu pergi sekitar <b>${fmt(mins)} menit</b>. Bisnismu tetap berjalan selama <b>${h} jam game</b>${h>=OFF_CAP?' (batas maksimal '+OFF_CAP+' jam)':''}.</p><p class="small mut">Waktu offline dihitung 1 jam game per 2 menit nyata. Gaji, sewa dan stok diproses seperti biasa. Simulasi berhenti lebih awal kalau kas habis.</p><div class="acts"><button class="btn pri" data-a="afkclaim">Klaim hasil</button></div>`)}
function claimOffline(){const h=U.offH||0;U.offH=0;S.lastTs=Date.now();if(h<1)return;const c0=S.cash,d0=S.day;let n=0;for(;n<h;n++){if(S.cash<0)break;simHour()}
 save();tut('afk');const diff=S.cash-c0;U.modal=null;renderModal();render();showModal('Hasil saat offline',()=>`<div class="kpis">${kpi('Jam diproses',n+(n<h?' dari '+h:''))}${kpi('Perubahan kas',rp(diff),diff>=0?'gn':'rd')}${kpi('Hari game',d0===S.day?'Hari '+S.day:'Hari '+d0+' ke '+S.day)}</div>${n<h?'<p class="rd small">Simulasi dihentikan karena kas habis. Ambil pinjaman atau kurangi biaya.</p>':''}<div class="acts"><button class="btn pri" data-a="close">Lanjut main</button></div>`)}

/* ---- cloud save & player board (artifact db) ---- */
const CL={db:null,uid:null,state:'lokal',at:0,busy:false,last:0,board:[],unsub:null};
async function cloudInit(){try{if(!window.claude||!claude.use)return;const db=await claude.use('db'),user=await claude.use('user');if(!db||!user)return;const uid=await user.id();if(!uid)return;CL.db=db;CL.uid=uid;CL.state='memeriksa';renderTop();
 const snap=await db.doc('data/users/'+uid+'/save').get();
 if(snap.exists){const d=snap.data();if(d&&d.v===VER&&d.state&&d.savedAt>(S.localAt||0)+1000&&d.savedAt!==S.cloudAt){U.cloudOffer=d;showModal('Ada simpanan cloud yang lebih baru',()=>`<p>Simpanan cloud: <b>Hari ${d.state.day}</b>, Lv ${d.state.lvl}, kas ${rps(d.state.cash)}, disimpan ${new Date(d.savedAt).toLocaleString('id-ID')}.</p><p>Simpanan di browser ini: <b>Hari ${S.day}</b>, Lv ${S.lvl}, kas ${rps(S.cash)}.</p><div class="acts"><button class="btn" data-a="cloudkeep">Pakai yang di browser ini</button><button class="btn pri" data-a="cloudload">Pakai simpanan cloud</button></div>`)}else{CL.at=d.savedAt}}
 CL.state='tersinkron';renderTop();cloudSave(true);
 CL.unsub=db.collection('board').orderBy('worth','desc').limit(20).onSnapshot(s=>{CL.board=s.docs.map(x=>({id:x.id,...x.data()}));if(U.view==='leaderboard'||U.view==='home')renderMain()},()=>{});
 }catch(e){CL.state='lokal';renderTop()}}
async function cloudSave(force){if(!CL.db||CL.busy)return;if(!force&&Date.now()-CL.last<30000)return;CL.busy=true;CL.state='menyimpan';renderTop();try{
 const ref=CL.db.doc('data/users/'+CL.uid+'/save');const cur=await ref.get();
 if(cur.exists){const d=cur.data();if(d.savedAt>(CL.at||0)+1000&&d.savedAt!==S.cloudAt&&d.savedAt>(S.localAt||0)){CL.state='konflik';CL.busy=false;renderTop();return}}
 const now=Date.now();S.cloudAt=now;let st=JSON.parse(JSON.stringify(S));if(JSON.stringify(st).length>200000)st.hist=st.hist.slice(-10);
 await ref.set({v:VER,savedAt:now,day:S.day,state:st});CL.at=now;CL.last=now;CL.state='tersinkron';
 await CL.db.doc('board/'+CL.uid).set({name:String(S.name).slice(0,28),lvl:S.lvl,worth:Math.round(worth()),day:S.day,at:now});
 }catch(e){CL.state='gagal'}CL.busy=false;renderTop()}
function cloudChip(){const m={lokal:['Simpan lokal','Hanya di browser ini'],memeriksa:['Cloud Save','Memeriksa...'],menyimpan:['Cloud Save','Menyimpan...'],tersinkron:['Cloud Save','Tersinkron '+(CL.at?new Date(CL.at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}):'')],konflik:['Cloud Save','Ada versi lebih baru'],gagal:['Cloud Save','Gagal, coba lagi']}[CL.state];
 return`<button class="cloud ${CL.state}" data-a="cloudnow" title="Simpan sekarang"><svg width="26" height="26" viewBox="0 0 40 40"><path d="M11 30h19a7 7 0 0 0 1-14 10 10 0 0 0-19 2 6 6 0 0 0-1 12z" fill="${CL.state==='tersinkron'?'#5cb251':CL.state==='gagal'||CL.state==='konflik'?'#e0393e':'#a9b7c4'}"/>${CL.state==='tersinkron'?'<path d="M15 23l4 4 7-8" stroke="#fff" stroke-width="2.6" fill="none"/>':''}</svg><span><b>${m[0]}</b><small>${m[1]}</small></span></button>`}

/* ---- bottom bar & header extras ---- */
function bottomBar(){return`<div class="bb"><div class="bbg"><button class="ib ${S.set.mute?'':'on'}" data-a="mute" aria-label="${S.set.mute?'Nyalakan suara':'Matikan suara'}">${S.set.mute?'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l4 6M21 9l-4 6"/></svg>':'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 8a5 5 0 0 1 0 8"/></svg>'}</button><button class="ib ${(S.set.vol||{}).mus&&!S.set.mute?'on':''}" data-a="music" aria-label="Musik"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="7" cy="17" r="3"/><path d="M10 17V5l9-2v12"/><circle cx="16" cy="15" r="3"/></svg></button></div>
 <div class="bbg"><button class="ib ${S.run?'':'on'}" data-a="run" aria-label="${S.run?'Jeda':'Jalankan'}">${S.run?'<svg viewBox="0 0 20 20"><rect x="4" y="3" width="4" height="14" rx="1" fill="currentColor"/><rect x="12" y="3" width="4" height="14" rx="1" fill="currentColor"/></svg>':'<svg viewBox="0 0 20 20"><path d="M5 3l12 7-12 7z" fill="currentColor"/></svg>'}</button>${[1,2,4].map(v=>`<button class="ib sp ${S.speed===v&&S.run?'on':''}" data-a="setspeed" data-v="${v}">${v}x</button>`).join('')}</div>
 ${tutCard()}
 <div class="bbg tools">${[['build','Bangun','<path d="M14 4l6 6-9 9H5v-6z"/><path d="M4 20h16"/>'],['move','Pindah','<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>'],['rotate','Rotasi','<path d="M20 12a8 8 0 1 1-3-6.3"/><path d="M20 4v5h-5"/>'],['sell','Jual','<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>']].map(([v,l,p])=>`<button class="tool ${U.view==='kota'&&U.km===v?'on':''}" data-a="tool" data-v="${v}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${p}</svg>${l}</button>`).join('')}</div>
 <img class="kurirb" src="${IMG.kurir[0]}" alt=""></div>`}
function headerRight(){const unread=S.news.filter(n=>!n.r).length;return`<button class="bell" data-a="notifs" aria-label="Notifikasi"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>${unread?`<span class="dot">${Math.min(unread,9)}</span>`:''}</button>${cloudChip()}<button class="prof" data-a="nav" data-v="pengaturan"><img src="${IMG.av_bos[0]}" alt=""><span><b>Lv. ${S.lvl}</b><span class="xpp">XP ${fmt(S.xp)} / ${fmt(need(S.lvl))}</span></span></button>`}
function notifsModal(){showModal('Notifikasi',()=>S.news.slice(0,25).map(n=>`<div class="ncard ${n.k||'good'}"><span class="ti" style="background:${n.k==='bad'?'#f2b33d':n.k==='or'?'#5b8fd6':'#4caf50'}">${n.k==='bad'?'!':n.k==='or'?'i':'✓'}</span><div class="grow"><b>Hari ${n.d}, ${String(n.h).padStart(2,'0')}:00</b><div>${esc(n.t)}</div></div></div>`).join('')||'<div class="empty">Belum ada notifikasi.</div>');S.news.forEach(n=>n.r=1)}

/*@@WORLD3D@@*/
