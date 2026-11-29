/* ---------- hand-drawn SVG illustrations ---------- */
const ART=(()=>{
const OL='#4a3a30',SW=1.3,F=n=>Math.round(n*10)/10;
const DEFS=`<defs><linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9f1ff"/><stop offset="1" stop-color="#86c6ee"/></linearGradient><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3e07a"/><stop offset="1" stop-color="#86c75c"/></linearGradient><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd8ff"/><stop offset="1" stop-color="#eaf8ff"/></linearGradient><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".55" stop-color="#f5b301"/><stop offset="1" stop-color="#d98a00"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="#fff6c8"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient></defs>`;
const svg=(vb,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${DEFS}${body}</svg>`;
const uri=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
function sh(hx,f){const n=parseInt(hx.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const m=f<0?0:255,a=Math.abs(f);r=Math.round(r+(m-r)*a);g=Math.round(g+(m-g)*a);b=Math.round(b+(m-b)*a);return'#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1)}
function Iso(cx,cy,k){
 const p=(x,y,z=0)=>[F(cx+(x-y)*k),F(cy+(x+y)*k/2-z*k)];
 const pts=a=>a.map(q=>q.join(',')).join(' ');
 const poly=(a,fill,o='')=>`<polygon points="${pts(a)}" fill="${fill}" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round" ${o}/>`;
 const fy=(y,x0,x1,z0,z1,c,o)=>poly([p(x0,y,z0),p(x1,y,z0),p(x1,y,z1),p(x0,y,z1)],c,o);
 const fx=(x,y0,y1,z0,z1,c,o)=>poly([p(x,y1,z0),p(x,y0,z0),p(x,y0,z1),p(x,y1,z1)],c,o);
 const ft=(x0,y0,x1,y1,z,c,o)=>poly([p(x0,y1,z),p(x1,y1,z),p(x1,y0,z),p(x0,y0,z)],c,o);
 const box=(x,y,z,sx,sy,sz,c,top)=>fy(y+sy,x,x+sx,z,z+sz,sh(c,-.12))+fx(x+sx,y,y+sy,z,z+sz,c)+ft(x,y,x+sx,y+sy,z+sz,top||sh(c,.25));
 const tile=(x0,y0,x1,y1,d=.9,top='url(#gr)')=>fy(y1,x0,x1,-d,0,'#b98a55')+fx(x1,y0,y1,-d,0,'#cf9e66')+ft(x0,y0,x1,y1,0,top);
 const winY=(y,x0,x1,z0,z1,fr='#ffffff')=>fy(y+.02,x0,x1,z0,z1,'url(#gl)')+`<line x1="${p((x0+x1)/2,y+.02,z0)[0]}" y1="${p((x0+x1)/2,y+.02,z0)[1]}" x2="${p((x0+x1)/2,y+.02,z1)[0]}" y2="${p((x0+x1)/2,y+.02,z1)[1]}" stroke="${fr}" stroke-width="1.4"/>`+`<polygon points="${pts([p(x0+.15,y+.03,z1-.15),p(x0+.5,y+.03,z1-.15),p(x0+.15,y+.03,z1-.6)])}" fill="#fff" opacity=".7"/>`;
 const winX=(x,y0,y1,z0,z1,fr='#ffffff')=>fx(x+.02,y0,y1,z0,z1,'url(#gl)')+`<line x1="${p(x+.02,(y0+y1)/2,z0)[0]}" y1="${p(x+.02,(y0+y1)/2,z0)[1]}" x2="${p(x+.02,(y0+y1)/2,z1)[0]}" y2="${p(x+.02,(y0+y1)/2,z1)[1]}" stroke="${fr}" stroke-width="1.4"/>`;
 const awnY=(y,x0,x1,z,d,c1,c2,n=6)=>{let s='';const w=(x1-x0)/n;for(let i=0;i<n;i++){const a=x0+i*w,b=a+w,c=i%2?c2:c1;s+=poly([p(a,y,z),p(b,y,z),p(b,y+d,z-d*.55),p(a,y+d,z-d*.55)],c);const m=p(a+w/2,y+d,z-d*.55);s+=`<ellipse cx="${m[0]}" cy="${F(m[1]+1.5)}" rx="${F(w*k*.55)}" ry="${F(k*.32)}" fill="${c}" stroke="${OL}" stroke-width="${SW}"/>`}return s};
 const awnX=(x,y0,y1,z,d,c1,c2,n=5)=>{let s='';const w=(y1-y0)/n;for(let i=0;i<n;i++){const a=y1-i*w,b=a-w,c=i%2?c2:c1;s+=poly([p(x,a,z),p(x,b,z),p(x+d,b,z-d*.55),p(x+d,a,z-d*.55)],c)}return s};
 const txtY=(t,x,y,z,size,fill,o='')=>{const q=p(x,y,z);return`<text transform="matrix(1 .5 0 1 ${q[0]} ${q[1]})" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="${size}" fill="${fill}" ${o}>${t}</text>`};
 const txtX=(t,x,y,z,size,fill,o='')=>{const q=p(x,y,z);return`<text transform="matrix(1 -.5 0 1 ${q[0]} ${q[1]})" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="${size}" fill="${fill}" ${o}>${t}</text>`};
 const roofX=(x0,y0,x1,y1,z,h,c,wall)=>{const ym=(y0+y1)/2,o=.35;return poly([p(x1+o,y1+o,z),p(x1+o,y0-o,z),p(x1+o,ym,z+h)],wall||'#f4ead8')+poly([p(x0-o,y1+o,z),p(x1+o,y1+o,z),p(x1+o,ym,z+h),p(x0-o,ym,z+h)],c)+`<line x1="${p(x0-o,ym,z+h)[0]}" y1="${p(x0-o,ym,z+h)[1]}" x2="${p(x1+o,ym,z+h)[0]}" y2="${p(x1+o,ym,z+h)[1]}" stroke="${sh(c,.35)}" stroke-width="2"/>`+shingles(x0-o,x1+o,y1+o,ym,z,h,c)};
 const shingles=(x0,x1,y1,ym,z,h,c)=>{let s='';for(let i=1;i<4;i++){const t=i/4,yy=y1+(ym-y1)*t,zz=z+h*t,a=p(x0,yy,zz),b=p(x1,yy,zz);s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${sh(c,-.25)}" stroke-width="1"/>`}return s};
 const roofY=(x0,y0,x1,y1,z,h,c,wall)=>{const xm=(x0+x1)/2,o=.35;return poly([p(x0-o,y1+o,z),p(x1+o,y1+o,z),p(xm,y1+o,z+h)],wall||'#f4ead8')+poly([p(x1+o,y1+o,z),p(x1+o,y0-o,z),p(xm,y0-o,z+h),p(xm,y1+o,z+h)],c)+`<line x1="${p(xm,y1+o,z+h)[0]}" y1="${p(xm,y1+o,z+h)[1]}" x2="${p(xm,y0-o,z+h)[0]}" y2="${p(xm,y0-o,z+h)[1]}" stroke="${sh(c,.35)}" stroke-width="2"/>`};
 return{p,pts,poly,fy,fx,ft,box,tile,winY,winX,awnY,awnX,txtY,txtX,roofX,roofY,k};
}
/* screen-space props */
const tree=(x,y,s=1,c='#3f9a45')=>`<g transform="translate(${F(x)} ${F(y)}) scale(${s})"><ellipse cx="2" cy="1" rx="11" ry="4" fill="#2b4a20" opacity=".22"/><path d="M-2 0h4l-.6-14h-2.8z" fill="#8b5a33" stroke="${OL}" stroke-width="1.1"/><circle cx="0" cy="-22" r="12" fill="${c}" stroke="${OL}" stroke-width="1.2"/><circle cx="-7" cy="-17" r="7.5" fill="${c}" stroke="${OL}" stroke-width="1.2"/><circle cx="7" cy="-16" r="7" fill="${sh(c,-.12)}" stroke="${OL}" stroke-width="1.2"/><circle cx="-3" cy="-26" r="5" fill="${sh(c,.35)}"/><circle cx="-8" cy="-19" r="2.5" fill="${sh(c,.35)}"/></g>`;
const bush=(x,y,s=1)=>`<g transform="translate(${F(x)} ${F(y)}) scale(${s})"><ellipse cx="0" cy="0" rx="9" ry="6" fill="#4caf50" stroke="${OL}" stroke-width="1.1"/><ellipse cx="-3" cy="-2" rx="3.5" ry="2.4" fill="#86d36a"/></g>`;
const chick=(x,y,s=1,f=1)=>`<g transform="translate(${F(x)} ${F(y)}) scale(${s*f} ${s})"><ellipse cx="0" cy="1" rx="6" ry="2" fill="#000" opacity=".15"/><path d="M-6-5c0-5 4-8 8-7 2-4 7-3 7 1 0 2-2 3-3 4l1 4c0 4-5 4-9 3s-4-3-4-5z" fill="#fff" stroke="${OL}" stroke-width="1.1"/><path d="M4-15c1-2 3-2 3 0 1-1 3 0 2 2z" fill="#e8452c"/><path d="M9-10l3 1-3 1z" fill="#f5a623" stroke="${OL}" stroke-width=".6"/><circle cx="6.5" cy="-11" r=".9" fill="#222"/><path d="M-6-6c-3-1-4-4-2-6 1 2 2 3 3 3z" fill="#fff" stroke="${OL}" stroke-width="1"/><path d="M-1 1v3M2 1v3" stroke="#f5a623" stroke-width="1.2"/></g>`;
const umbrella=(x,y,c='#e8452c')=>`<g transform="translate(${F(x)} ${F(y)})"><ellipse cx="0" cy="2" rx="9" ry="3" fill="#000" opacity=".15"/><rect x="-6" y="-6" width="12" height="3" rx="1" fill="#a86b3c" stroke="${OL}" stroke-width="1"/><path d="M-4-3v5M4-3v5" stroke="${OL}" stroke-width="1.2"/><path d="M0-6v-12" stroke="${OL}" stroke-width="1.2"/><path d="M-12-17c4-7 20-7 24 0z" fill="${c}" stroke="${OL}" stroke-width="1.1"/><path d="M-4-17c1-5 7-5 8 0z" fill="#fff"/></g>`;
const lamp=(x,y)=>`<g transform="translate(${F(x)} ${F(y)})"><path d="M0 0v-26" stroke="#4d5a62" stroke-width="2"/><circle cx="0" cy="-28" r="3.4" fill="#ffe08a" stroke="${OL}" stroke-width="1"/></g>`;
const crate=(I,x,y,z=0,c='#d9a05b')=>I.box(x,y,z,.9,.9,.9,c);

/* buildings: each draws on its own tile around grid 0..10 */
function resto(I){let s=I.tile(0,0,10,10);
 s+=I.box(2,1.5,0,6.5,5.2,4.2,'#fbe0b8','#e8452c');
 s+=I.ft(2.15,1.65,8.35,6.55,4.2,'#c9381f');
 s+=I.fy(6.7,2,8.5,4.2,4.8,'#e8452c')+I.fx(8.5,1.5,6.7,4.2,4.8,'#f05a3c');
 s+=I.fy(4,2.2,8.4,4.8,7.6,'#e8452c')+I.fx(8.4,3.6,4,4.8,7.6,'#c9381f')+I.ft(2.2,3.6,8.4,4,7.6,'#ff7a55');
 s+=`<polygon points="${I.pts([I.p(2.45,4.02,5.05),I.p(8.15,4.02,5.05),I.p(8.15,4.02,7.35),I.p(2.45,4.02,7.35)])}" fill="none" stroke="#fff" stroke-width="1"/>`;
 s+=I.txtY('AYAM GORENG',2.75,4.03,5.55,6.2,'#fff');
 s+=I.txtY('sejak 2026',4.2,4.03,5.12,3.6,'#ffe0d6');
 s+=I.winY(6.7,2.5,4.6,.6,2.6)+I.winY(6.7,6.4,8.1,.6,2.6);
 s+=I.fy(6.72,4.9,6.1,0,2.8,'#8b5a33')+I.fy(6.74,5.05,5.95,.15,2.6,'url(#gl)');
 s+=I.winX(8.5,2,3.6,1,2.6)+I.winX(8.5,4.3,6,1,2.6);
 s+=I.awnY(6.7,2.2,8.3,3.3,1.3,'#e8452c','#ffffff',8);
 s+=I.txtX('OPEN',8.5,5.8,3.3,6,'#e8452c');
 const u=I.p(4,8.6,0),u2=I.p(7,8.8,0);s+=umbrella(u[0],u[1])+umbrella(u2[0],u2[1],'#2f9e44');
 const t=I.p(.8,8.5,0);s+=tree(t[0],t[1],.9)+bush(...I.p(9.3,1.2,0),.8)+tree(...I.p(9.2,4.5,0),.75,'#4aa64e');
 return s}
function mini(I){let s=I.tile(0,0,10,10);
 s+=I.box(1.8,1.8,0,6.8,5,4,'#eef4ff','#2f6fd6');
 s+=I.fy(6.8,1.8,8.6,3.2,4,'#2f6fd6')+I.fx(8.6,1.8,6.8,3.2,4,'#4b86e6');
 s+=I.txtY('MINIMARKET',2.6,6.82,3.3,6.6,'#ffd23f');
 s+=I.fy(6.82,2.2,8.2,.3,2.7,'url(#gl)');
 for(let i=0;i<5;i++){const x=2.5+i*1.15;s+=I.fy(6.83,x,x+.8,.5,1.2,['#e8452c','#ffd23f','#2f9e44','#f28c28','#7a52c7'][i])+I.fy(6.83,x,x+.8,1.5,2.2,['#2f9e44','#e8452c','#f28c28','#2f6fd6','#ffd23f'][i])}
 s+=I.fy(6.84,4.6,5.8,0,2.6,'#cfe7ff');
 s+=I.awnY(6.8,2,8.4,3.1,1,'#2f6fd6','#ffd23f',8);
 s+=I.winX(8.6,2.5,6,1,2.6);
 s+=crate(I,8.9,7.4)+crate(I,8.9,8.4,0,'#e3b26f')+crate(I,8.9,7.9,.9,'#d9a05b');
 s+=tree(...I.p(.9,8.8,0),.85)+lamp(...I.p(1.2,6.5,0));
 return s}
function kopi(I){let s=I.tile(0,0,10,10);
 s+=I.box(2.2,2.2,0,5.8,4.6,3.2,'#e2bf98');
 s+=I.roofX(2.2,2.2,8,6.8,3.2,2.2,'#6b4226','#e8cfa8');
 s+=I.winY(6.8,2.6,4.4,.7,2.4)+I.fy(6.82,4.8,5.9,0,2.5,'#6b4226');
 s+=I.winY(6.8,6.2,7.7,.7,2.4)+I.awnY(6.8,2.4,7.8,2.8,1,'#2f7d4f','#ffffff',6);
 s+=I.fx(8,4,6,2.95,3.55,'#2f7d4f')+I.txtX('KOPI',8.02,5.75,3.03,8,'#fff');
 const c=I.p(4.6,8.4,0);s+=`<g transform="translate(${c[0]} ${c[1]})"><rect x="-10" y="-6" width="20" height="4" rx="1.5" fill="#a86b3c" stroke="${OL}" stroke-width="1"/><path d="M-8-2v5M8-2v5" stroke="${OL}" stroke-width="1.2"/><path d="M-3-14h6l-1 7h-4z" fill="#fff" stroke="${OL}" stroke-width="1"/><path d="M-1-17c1-2-1-3 0-5" stroke="#bbb" fill="none"/></g>`;
 s+=tree(...I.p(9,2,0),.8)+bush(...I.p(1.2,8.6,0),.9)+bush(...I.p(8.8,7.6,0),.7);
 return s}
function karaoke(I){let s=I.tile(0,0,10,10);
 s+=I.box(2,2,0,6.4,5,4.4,'#7a52c7','#3e2a78');
 s+=I.fy(7,2.4,8,3.3,4.2,'#2b1d55')+I.txtY('KARAOKE',2.9,7.02,3.45,7.6,'#ffd23f');
 for(let i=0;i<7;i++){const q=I.p(2.6+i*.85,7.02,4.05);s+=`<circle cx="${q[0]}" cy="${q[1]}" r="1.3" fill="#ff6ad5"/>`}
 s+=I.winY(7,2.6,4.2,.6,2.6)+I.fy(7.02,4.6,5.9,0,2.8,'#3e2a78')+I.winY(7,6.3,7.8,.6,2.6);
 s+=I.winX(8.4,2.6,4.4,1,3)+I.winX(8.4,5,6.6,1,3);
 const n=I.p(5.2,4.5,5.6);s+=`<g transform="translate(${n[0]} ${n[1]})"><path d="M0 0v-14l9-3v14" fill="none" stroke="#ffd23f" stroke-width="2.4"/><ellipse cx="-2.5" cy="0" rx="3.5" ry="2.6" fill="#ffd23f" stroke="${OL}"/><ellipse cx="6.5" cy="-3" rx="3.5" ry="2.6" fill="#ffd23f" stroke="${OL}"/></g>`;
 s+=tree(...I.p(.9,8.7,0),.8,'#4aa64e')+lamp(...I.p(8.8,8.4,0))+bush(...I.p(9.2,2,0),.8);
 return s}
function ternak(I){let s=I.tile(0,0,10,10);
 s+=I.box(1.6,1.6,0,4.8,4.2,3,'#cf5a40');
 s+=I.roofX(1.6,1.6,6.4,5.8,3,2.4,'#7d2f22','#cf5a40');
 s+=I.fy(5.82,2.8,4.6,0,2.4,'#f4ead8')+`<path d="M${I.p(2.8,5.84,0)} L${I.p(4.6,5.84,2.4)} M${I.p(4.6,5.84,0)} L${I.p(2.8,5.84,2.4)}" stroke="#cf5a40" stroke-width="1.6"/>`;
 s+=I.winX(6.4,2.4,3.6,1.6,2.4,'#f4ead8');
 s+=I.box(7,1.8,0,1.2,1.2,4.2,'#d9dfe4','#9aa7b4');
 let fence='';for(let i=0;i<=8;i++){const x=1+i*1.05,a=I.p(x,9.2,0),b=I.p(x,9.2,.9);fence+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#f4ead8" stroke-width="2.2"/>`}
 const r1=I.p(1,9.2,.7),r2=I.p(9.4,9.2,.7);fence+=`<line x1="${r1[0]}" y1="${r1[1]}" x2="${r2[0]}" y2="${r2[1]}" stroke="#f4ead8" stroke-width="2"/>`;
 s+=[[3,7.4,1],[4.7,7.8,-1],[6.4,7.2,1],[7.8,6.6,-1],[8.4,8.2,1]].map(c=>{const q=I.p(c[0],c[1],0);return chick(q[0],q[1],.95,c[2])}).join('');
 s+=I.box(7.4,4.4,0,1.4,.9,.8,'#e5c15a','#f2d675');
 s+=fence+tree(...I.p(9.2,1,0),.8);
 return s}
function pabrik(I){let s=I.tile(0,0,10,10);
 s+=I.box(1.6,1.6,0,4,4.4,5.4,'#c9d2db','#97a5b3');
 s+=I.box(5.6,2.6,0,3,3.6,3.6,'#dfe5ea','#a9b6c2');
 s+=I.box(2.6,2.1,5.4,.9,.9,2.6,'#e8452c')+I.fy(3,2.6,3.5,6.3,6.9,'#fff')+I.fx(3.5,2.1,3,6.3,6.9,'#fff');
 const sm=I.p(3,2.5,8.2);s+=`<g fill="#fff" stroke="#c8d0d6" stroke-width="1"><circle cx="${sm[0]+3}" cy="${sm[1]-6}" r="6"/><circle cx="${sm[0]+11}" cy="${sm[1]-13}" r="8"/><circle cx="${sm[0]+22}" cy="${sm[1]-17}" r="6"/></g>`;
 s+=I.winY(6,2,3.5,2.6,4.2)+I.winY(6,4,5.3,2.6,4.2)+I.winX(8.6,3.2,4.6,1.4,2.8);
 s+=I.fy(6.02,2,5.3,0,1.9,'#f5b301')+[.4,.8,1.2,1.6].map(z=>{const a=I.p(2,6.04,z),b=I.p(5.3,6.04,z);return`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#c88b00" stroke-width="1"/>`}).join('');
 s+=I.fy(6.2,5.6,8.6,3.6,4.2,'#2f6fd6')+I.txtY('PABRIK',5.85,6.22,3.72,5,'#fff');
 s+=I.awnY(6.2,5.8,8.4,2.8,.9,'#f5b301','#ffffff',6);
 s+=crate(I,6.2,7.4)+crate(I,7.2,7.4,0,'#e3b26f')+crate(I,6.7,7.4,.9);
 s+=tree(...I.p(.8,8.8,0),.85)+bush(...I.p(9.2,1.4,0),.8)+bush(...I.p(4,8.6,0),.8);
 return s}
function gudang(I){let s=I.tile(0,0,10,10);
 s+=I.box(1.4,1.8,0,7.2,5,3.4,'#e9edf1');
 s+=I.roofY(1.4,1.8,8.6,6.8,3.4,1.6,'#3f7cac','#e9edf1');
 s+=I.fy(6.82,2.4,5,0,2.4,'#b8c2cc')+[.5,1,1.5,2].map(z=>{const a=I.p(2.4,6.84,z),b=I.p(5,6.84,z);return`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#8a97a3" stroke-width="1"/>`}).join('');
 s+=I.fy(6.82,5.6,8,0,2.4,'#b8c2cc');
 s+=I.winX(8.6,2.8,4.4,1.4,2.6)+I.winX(8.6,4.9,6.3,1.4,2.6);
 s+=I.box(2.8,7.6,0,1.1,1.1,.35,'#c49a6c')+crate(I,2.9,7.7,.35,'#d9a05b')+I.box(5,7.8,0,1.1,1.1,.35,'#c49a6c');
 s+=tree(...I.p(9.2,1.2,0),.8)+tree(...I.p(.7,8.9,0),.75,'#4aa64e');
 return s}
function kos(I){let s=I.tile(0,0,10,10);
 s+=I.box(2,2,0,6,4.6,5.2,'#f6e7c9');
 s+=I.roofX(2,2,8,6.6,5.2,2.2,'#d0643b','#f6e7c9');
 for(const z of[.6,3.1]){s+=I.winY(6.6,2.5,3.7,z,z+1.5)+I.winY(6.6,4.4,5.6,z,z+1.5)+I.winY(6.6,6.3,7.5,z,z+1.5);s+=I.winX(8,3,4.2,z,z+1.5)+I.winX(8,5,6.2,z,z+1.5)}
 s+=I.fy(6.9,2.3,7.7,2.6,2.75,'#a86b3c')+I.ft(2.3,6.6,7.7,6.9,2.75,'#c98a52');
 s+=I.fx(8,2.4,3.4,4.2,4.9,'#2f9e44')+I.txtX('KOS',8.02,3.3,4.3,6,'#fff');
 s+=bush(...I.p(3,8,0),.9)+bush(...I.p(6.8,8.3,0),.9)+tree(...I.p(9.2,2,0),.85)+tree(...I.p(.8,7.8,0),.75,'#4aa64e');
 return s}
function lahan(I){let s=I.tile(0,0,10,10);
 s+=I.ft(1,1,9,9,.02,'#9b6a3c');
 for(let i=0;i<7;i++){const y=1.6+i*1.1;s+=I.ft(1.4,y,8.6,y+.5,.1,'#7a4f2a');for(let j=0;j<6;j++){const q=I.p(1.9+j*1.25,y+.25,.1);s+=`<g transform="translate(${q[0]} ${q[1]})"><path d="M0 0c-3-2-4-5-2-6 1 2 2 3 2 6zM0 0c3-2 4-5 2-6-1 2-2 3-2 6z" fill="${j%2?'#4caf50':'#6cc04a'}" stroke="${OL}" stroke-width=".7"/></g>`}}
 s+=I.box(.2,.2,0,1.4,1.4,1.4,'#c98a52')+I.roofX(.2,.2,1.6,1.6,1.4,.8,'#d0643b','#c98a52');
 return s}
const BLD={resto,mini,kopi,karaoke,ternak,pabrik,gudang,kos,lahan};
const single=fn=>svg('14 -4 172 164',fn(Iso(100,62,8)));

/* scenes */
function town(){let s=`<rect width="400" height="260" fill="url(#sky)"/><g fill="#fff"><ellipse cx="70" cy="34" rx="30" ry="9"/><ellipse cx="92" cy="28" rx="20" ry="9"/><ellipse cx="300" cy="40" rx="34" ry="10"/><ellipse cx="324" cy="33" rx="20" ry="9"/></g>`;
 s+=`<path d="M0 92C70 60 150 70 210 86S330 62 400 80V260H0z" fill="#8fc96d"/><path d="M0 104C80 84 160 96 240 104S350 92 400 100V260H0z" fill="#79bb58"/>`;
 for(let i=0;i<6;i++)s+=`<rect x="${250+i*18}" y="${60+(i%3)*7}" width="14" height="${40-(i%3)*7}" fill="#b9d3e6" opacity=".8"/>`;
 const I=Iso(200,82,7.4);
 s+=I.ft(-14,-6,26,22,0,'#86c75c').replace(/stroke="[^"]+" stroke-width="[^"]+"/,'stroke="none"');
 s+=I.ft(-14,8.6,26,11,.01,'#7d858f')+I.ft(9.8,-6,12.2,22,.02,'#7d858f');
 for(let x=-13;x<26;x+=2.2)s+=I.ft(x,9.7,x+1.1,9.9,.03,'#fff');
 const put=(fn,ox,oy,sc)=>{const J=Iso(I.p(ox,oy)[0],I.p(ox,oy)[1],7.4*sc);return fn(J)};
 s+=put(pabrik,0,-2,1)+put(gudang,13,-3,.85)+put(kopi,-12,-1,.8);
 const tr=I.p(14,9.8,0);s+=`<g transform="translate(${tr[0]-10} ${tr[1]-8})">${truckSVG(1)}</g>`;
 s+=put(resto,-2,12,1.15)+put(mini,13,12.5,.85);
 for(const t of[[-10,14],[-12,6],[24,0],[25,8],[24,18],[8,22]])s+=tree(...I.p(t[0],t[1],0),1.1);
 return svg('0 0 400 260',s)}
function truckSVG(sc=1){const I=Iso(30,26,6*sc);return I.box(0,0,0,4.2,2,2.6,'#ffffff','#e7ecef')+I.fy(2.02,.2,4,1.4,1.9,'#2f9e44')+I.box(4.2,.1,0,1.6,1.8,1.8,'#2f6fd6','#5a90ea')+I.winY(1.9,4.5,5.5,1,1.6)+I.winX(5.8,.4,1.6,1,1.6)+[[.9,2],[3.4,2],[5.1,1.9]].map(([x,y])=>{const q=I.p(x,y,0);return`<ellipse cx="${q[0]}" cy="${q[1]}" rx="${3.2*sc}" ry="${3.6*sc}" fill="#2a2a2a" stroke="${OL}"/><circle cx="${q[0]}" cy="${q[1]}" r="${1.2*sc}" fill="#bbb"/>`}).join('')}
const truck=()=>svg('0 0 90 64',`<ellipse cx="45" cy="52" rx="34" ry="7" fill="#000" opacity=".12"/><g transform="translate(14 8)">${truckSVG(1.15)}</g>`);
const detail=()=>svg('26 8 150 172',`<rect x="0" y="0" width="200" height="200" fill="url(#sky)"/><path d="M0 60C50 40 120 44 200 58V200H0z" fill="#8fc96d"/>`+resto(Iso(100,72,8.6)));

/* characters & icons */
const arm=(x1,y1,x2,y2,w,c)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${OL}" stroke-width="${w+3}" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const chef=()=>svg('0 0 120 170',`<ellipse cx="60" cy="166" rx="46" ry="4" fill="#000" opacity=".1"/>
<path d="M8 170C8 130 28 112 60 112S112 130 112 170z" fill="#fff" stroke="${OL}" stroke-width="1.6"/>
<path d="M32 170V126c10 8 46 8 56 0v44z" fill="#f28c28" stroke="${OL}" stroke-width="1.6"/><path d="M40 128L48 114M80 128L72 114" stroke="#f28c28" stroke-width="4"/>
<path d="M50 112l10 12 10-12" fill="#e8452c" stroke="${OL}" stroke-width="1.3"/>
${arm(18,132,30,150,22,'#fff')}${arm(102,132,90,150,22,'#fff')}
${arm(30,152,86,140,15,'#f4cba3')}${arm(90,152,34,141,15,'#eab48b')}
<path d="M18 160h84" stroke="#fff" stroke-width="0"/>
<rect x="53" y="100" width="14" height="16" rx="5" fill="#e9b48a" stroke="${OL}" stroke-width="1.4"/>
<ellipse cx="60" cy="78" rx="25" ry="27" fill="#f4cba3" stroke="${OL}" stroke-width="1.6"/>
<ellipse cx="35" cy="82" rx="5" ry="7" fill="#eab48b" stroke="${OL}" stroke-width="1.4"/><ellipse cx="85" cy="82" rx="5" ry="7" fill="#eab48b" stroke="${OL}" stroke-width="1.4"/>
<path d="M36 70c2-12 46-14 48 0-6-4-12-5-24-4s-18 1-24 4z" fill="#3b2418" stroke="${OL}" stroke-width="1.4"/>
<path d="M34 60c-10-4-10-22 4-22 2-12 18-16 24-8 8-10 26-4 24 8 14 0 14 18 2 22z" fill="#fff" stroke="${OL}" stroke-width="1.6"/><rect x="35" y="55" width="50" height="12" rx="3" fill="#fff" stroke="${OL}" stroke-width="1.6"/><path d="M50 44c0 6 0 10 1 12M68 42c0 6 0 10-1 14" stroke="#d6dce2" stroke-width="1.4" fill="none"/>
<path d="M46 75c3-3 7-3 9 0M65 75c3-3 7-3 9 0" stroke="${OL}" stroke-width="2" fill="none" stroke-linecap="round"/>
<circle cx="50" cy="82" r="2.4" fill="#2a1a12"/><circle cx="70" cy="82" r="2.4" fill="#2a1a12"/><circle cx="50.8" cy="81.2" r=".8" fill="#fff"/><circle cx="70.8" cy="81.2" r=".8" fill="#fff"/>
<path d="M57 86c1 3 5 3 6 0" stroke="#b97a55" stroke-width="1.4" fill="none"/>
<path d="M48 93c6 8 18 8 24 0-6 3-18 3-24 0z" fill="#fff" stroke="${OL}" stroke-width="1.4"/><path d="M50 94c5 5 15 5 20 0" fill="#c0392b"/>
<circle cx="43" cy="90" r="4" fill="#f08a7a" opacity=".45"/><circle cx="77" cy="90" r="4" fill="#f08a7a" opacity=".45"/>`);
const avatar=()=>svg('0 0 60 60',`<circle cx="30" cy="30" r="29" fill="#e6f4e8" stroke="#fff" stroke-width="2"/><clipPath id="ac"><circle cx="30" cy="30" r="28"/></clipPath><g clip-path="url(#ac)"><path d="M8 62c2-14 12-18 22-18s20 4 22 18z" fill="#3f9a45" stroke="${OL}" stroke-width="1.2"/><path d="M24 44l6 6 6-6" fill="#fff" stroke="${OL}" stroke-width="1"/><rect x="25" y="38" width="10" height="8" rx="3" fill="#e9b48a" stroke="${OL}" stroke-width="1"/><ellipse cx="30" cy="28" rx="13" ry="14" fill="#f4cba3" stroke="${OL}" stroke-width="1.3"/><ellipse cx="17" cy="30" rx="2.6" ry="3.6" fill="#eab48b" stroke="${OL}"/><ellipse cx="43" cy="30" rx="2.6" ry="3.6" fill="#eab48b" stroke="${OL}"/><path d="M16 26c-2-12 6-18 15-18 10 0 16 6 14 17-3-5-7-8-12-8 2 2 2 4 1 5-4-4-10-5-14-3-2 1-3 4-4 7z" fill="#4a2c1a" stroke="${OL}" stroke-width="1.2"/><circle cx="25" cy="30" r="1.7" fill="#2a1a12"/><circle cx="35" cy="30" r="1.7" fill="#2a1a12"/><path d="M22 25c2-1 4-1 5 0M33 25c2-1 4-1 5 0" stroke="${OL}" stroke-width="1.3" stroke-linecap="round"/><path d="M25 35c3 3 7 3 10 0" stroke="#9b4a2f" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="21" cy="34" r="2.2" fill="#f08a7a" opacity=".4"/><circle cx="39" cy="34" r="2.2" fill="#f08a7a" opacity=".4"/></g>`);
const daging=()=>svg('0 0 40 40',`<path d="M10 22c-2-8 6-15 14-13 7 2 9 9 6 15-3 7-12 9-17 5-2-2-3-4-3-7z" fill="#f4a08f" stroke="${OL}" stroke-width="1.4"/><path d="M14 18c2-4 7-6 11-4" stroke="#fff" stroke-width="1.6" fill="none" opacity=".8"/><path d="M27 26l6 6" stroke="#f3ece1" stroke-width="4" stroke-linecap="round"/><circle cx="33.5" cy="32.5" r="2.4" fill="#f3ece1" stroke="${OL}"/>`);
const bumbu=()=>svg('0 0 40 40',`<path d="M10 14c0-3 3-4 5-4h10c2 0 5 1 5 4l2 18c0 3-2 4-5 4H13c-3 0-5-1-5-4z" fill="#f5b84a" stroke="${OL}" stroke-width="1.4"/><path d="M13 10c2-4 12-4 14 0" fill="#e09b2d" stroke="${OL}" stroke-width="1.2"/><path d="M14 9l12 0" stroke="#c0392b" stroke-width="2"/><circle cx="20" cy="24" r="5" fill="#fff4dc" stroke="${OL}" stroke-width="1"/><circle cx="18.5" cy="23" r="1.2" fill="#c0392b"/><circle cx="21.5" cy="25.5" r="1.2" fill="#8b5a33"/>`);
const agout=()=>svg('0 0 40 40',`<path d="M8 24c-3-9 4-17 13-16 8 1 11 8 9 14-3 7-11 9-16 7z" fill="#d98a2b" stroke="${OL}" stroke-width="1.4"/><path d="M11 19c2-5 7-8 12-7" stroke="#f7c46c" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="15" cy="23" r="1.2" fill="#a8631b"/><circle cx="21" cy="20" r="1.2" fill="#a8631b"/><circle cx="19" cy="26" r="1.2" fill="#a8631b"/><path d="M23 28l8 7" stroke="#f3ece1" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="35.5" r="2.4" fill="#f3ece1" stroke="${OL}"/>`);
const minimap=()=>svg('0 0 200 90',`<rect width="200" height="90" fill="#e7f1df"/><path d="M0 30C40 26 60 40 100 36S170 20 200 28M30 0c6 30 2 60 8 90M120 0c-4 30 6 60 0 90M0 70c50-6 120 4 200-4" stroke="#fff" stroke-width="6" fill="none"/><path d="M150 50c10-4 22 0 26 8-6 6-20 6-26-8z" fill="#bfe3f5"/><g fill="#cfe5c2"><circle cx="70" cy="62" r="8"/><circle cx="170" cy="80" r="10"/><circle cx="12" cy="50" r="7"/></g><path d="M26 76C46 66 52 52 60 46S90 40 96 30 120 20 150 16" stroke="#2f7fe6" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-dasharray="1 0"/><g stroke="${OL}" stroke-width="1"><path d="M26 76c-6-8-6-14 0-14s6 6 0 14z" fill="#3f9a45"/><path d="M60 46c-6-8-6-14 0-14s6 6 0 14z" fill="#3f9a45"/><path d="M96 30c-6-8-6-14 0-14s6 6 0 14z" fill="#f5b301"/><path d="M150 16c-6-8-6-14 0-14s6 6 0 14z" fill="#3f9a45"/></g><g fill="#fff"><circle cx="26" cy="67" r="2"/><circle cx="60" cy="37" r="2"/><circle cx="96" cy="21" r="2"/><circle cx="150" cy="7" r="2"/></g>`);
const map=()=>{let s=`<rect width="320" height="120" fill="#a9dcf2"/><g fill="none" stroke="#c8ecfa" stroke-width="1.5"><path d="M10 20c20-6 40 6 60 0M200 12c20-6 40 6 60 0M150 108c20-6 40 6 60 0"/></g>`;
 s+=`<path d="M18 62C50 38 110 40 150 46S230 44 268 52C290 58 300 72 286 84 250 98 190 92 150 92S60 96 30 88C12 82 8 72 18 62Z" fill="#86c75c" stroke="#5f9e42" stroke-width="1.5"/><path d="M18 62C50 38 110 40 150 46S230 44 268 52" fill="none" stroke="#b9e38d" stroke-width="3"/><path d="M286 84C250 98 190 92 150 92S60 96 30 88" stroke="#c4a26b" stroke-width="4" fill="none" opacity=".7"/>`;
 s+=`<ellipse cx="300" cy="96" rx="12" ry="7" fill="#86c75c" stroke="#5f9e42" stroke-width="1.5"/><path d="M60 54c20-6 40 2 60-4" stroke="#5f9e42" stroke-width="1" fill="none" opacity=".6"/>`;
 for(const t of[[50,64],[70,58],[120,70],[200,62],[230,72],[260,66],[160,58]])s+=tree(t[0],t[1],.42);
 s+=`<path d="M70 70c30-10 60 4 90-4s60 2 90-2" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 3" fill="none"/>`;
 for(const[x,y,c]of[[62,68,'#3f9a45'],[104,60,'#3f9a45'],[138,74,'#2f7fe6'],[176,66,'#e0393e']])s+=`<g transform="translate(${x} ${y})"><path d="M0 0c-7-9-7-16 0-16s7 7 0 16z" fill="${c}" stroke="${OL}" stroke-width="1"/><circle cx="0" cy="-10" r="2.4" fill="#fff"/></g>`;
 return svg('0 0 320 120',s)};
const ramart=()=>svg('0 0 130 100',`<circle cx="70" cy="58" r="40" fill="url(#glow)"/><circle cx="70" cy="56" r="22" fill="#ffd77a" opacity=".85"/><path d="M34 20a12 12 0 1 0 12 16 9 9 0 1 1-12-16z" fill="#fff3b0"/><g fill="#fff3b0"><path d="M100 14l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z"/><path d="M18 50l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z"/><circle cx="112" cy="40" r="1.4"/><circle cx="56" cy="16" r="1.2"/></g><g fill="#5b4aa8" opacity=".95"><path d="M0 100V80c8-6 14-6 22 0v20z"/><path d="M40 100V66c0-14 14-22 30-26 16 4 30 12 30 26v34z"/><rect x="26" y="50" width="7" height="50"/><path d="M26 50l3.5-10 3.5 10z"/><rect x="107" y="50" width="7" height="50"/><path d="M107 50l3.5-10 3.5 10z"/><path d="M70 40v-10M67 30h6" stroke="#5b4aa8" stroke-width="2"/><path d="M110 100V84c6-5 14-5 20 0v16z"/></g><g fill="#ffd77a" opacity=".9"><path d="M64 100V82a6 6 0 0 1 12 0v18z"/><rect x="50" y="76" width="5" height="9" rx="2.5"/><rect x="85" y="76" width="5" height="9" rx="2.5"/></g>`);
const trophy=()=>svg('0 0 80 100',`<ellipse cx="40" cy="95" rx="26" ry="4" fill="#000" opacity=".12"/><path d="M22 12h36v20c0 12-8 20-18 20S22 44 22 32z" fill="url(#gold)" stroke="${OL}" stroke-width="1.6"/><path d="M22 18H10c0 12 6 18 14 18M58 18h12c0 12-6 18-14 18" fill="none" stroke="#d98a00" stroke-width="5"/><path d="M22 18H10c0 12 6 18 14 18M58 18h12c0 12-6 18-14 18" fill="none" stroke="${OL}" stroke-width="1"/><path d="M34 52h12l-2 14h-8z" fill="#e0a000" stroke="${OL}" stroke-width="1.4"/><rect x="24" y="66" width="32" height="8" rx="2" fill="url(#gold)" stroke="${OL}" stroke-width="1.4"/><rect x="18" y="74" width="44" height="16" rx="3" fill="#8b5a33" stroke="${OL}" stroke-width="1.4"/><rect x="28" y="78" width="24" height="7" rx="1.5" fill="#f5d06a"/><path d="M30 16v16c0 6 3 10 6 12" stroke="#fff6c8" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/><path d="M40 22l2.4 5 5.4.7-4 3.7 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.7 5.4-.7z" fill="#fff6c8"/>`);
const medal=()=>svg('0 0 50 56',`<path d="M14 2h8l6 16h-8zM36 2h-8l-6 16h8z" fill="#2f7fe6" stroke="${OL}" stroke-width="1.2"/><path d="M22 2h6l-3 10z" fill="#e0393e"/><circle cx="25" cy="34" r="16" fill="url(#gold)" stroke="${OL}" stroke-width="1.5"/><circle cx="25" cy="34" r="11" fill="none" stroke="#fff3b0" stroke-width="1.5"/><path d="M25 26l2.4 5 5.4.7-4 3.7 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.7 5.4-.7z" fill="#fff6c8"/>`);
const lapIcon=()=>svg('0 0 44 48',`<rect x="4" y="28" width="8" height="16" rx="2" fill="#5cb251" stroke="${OL}" stroke-width="1.2"/><rect x="18" y="20" width="8" height="24" rx="2" fill="#3f9a45" stroke="${OL}" stroke-width="1.2"/><rect x="32" y="12" width="8" height="32" rx="2" fill="#2b7c37" stroke="${OL}" stroke-width="1.2"/><path d="M4 22L16 12l8 5L38 4" stroke="#f5b301" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 3h7v7" stroke="#f5b301" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
const logo=()=>svg('0 0 50 54',`<path d="M25 50C10 44 2 30 9 10c11 2 19 13 16 40z" fill="#4cb85e" stroke="#1f6b2e" stroke-width="1.2"/><path d="M25 50c13-7 21-22 14-40-10 3-17 14-14 40z" fill="#2f9e44" stroke="#1f6b2e" stroke-width="1.2"/><path d="M25 50V24M12 18c5 8 10 17 13 30M37 16c-5 8-9 18-12 32" stroke="#eafaee" stroke-width="1.4" fill="none" stroke-linecap="round"/>`);
const hdr=()=>svg('0 0 330 80',`<path d="M0 56C40 30 90 26 140 44S230 20 330 40V80H0z" fill="#cfe8c0"/><path d="M0 66C60 50 120 56 180 62S280 50 330 58V80H0z" fill="#b5dba1"/>${tree(70,62,.55)}${tree(250,58,.6,'#4aa64e')}${tree(270,62,.45)}<g transform="translate(150 34)"><path d="M0 14L18 2l18 12v16H0z" fill="#f6e7c9" stroke="${OL}" stroke-width="1"/><path d="M-3 15L18 0l21 15" fill="none" stroke="#c98a52" stroke-width="4" stroke-linejoin="round"/><rect x="14" y="18" width="8" height="12" fill="#a86b3c"/><rect x="4" y="16" width="7" height="6" fill="#bfe3ff" stroke="${OL}" stroke-width=".6"/><rect x="25" y="16" width="7" height="6" fill="#bfe3ff" stroke="${OL}" stroke-width=".6"/></g>`);
const frResto=()=>svg('20 18 160 120',resto(Iso(100,62,8)));
const OUT={};
for(const k in BLD)OUT[k]=uri(single(BLD[k]));
Object.assign(OUT,{town:uri(town()),detail:uri(detail()),pabrikB:OUT.pabrik,scTernak:OUT.ternak,scGudang:OUT.gudang,scResto:OUT.resto,truck:uri(truck()),chef:uri(chef()),avatar:uri(avatar()),daging:uri(daging()),bumbu:uri(bumbu()),agout:uri(agout()),minimap:uri(minimap()),map:uri(map()),ramart:uri(ramart()),trophy:uri(trophy()),medal:uri(medal()),lapIcon:uri(lapIcon()),logo:uri(logo()),hdr:uri(hdr()),frResto:uri(frResto())});
return OUT;
})();
