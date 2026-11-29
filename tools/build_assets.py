"""Gabungkan sprite, render HD dan SVG patch jadi build/pack.js (data URI + ukuran).
Jalankan: python3 tools/build_assets.py"""
from PIL import Image,ImageDraw
import base64,io,json,re,urllib.parse
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SP=os.path.join(ROOT,'assets/sprites/');PX=os.path.join(ROOT,'assets/raw/patch_v02/');PK=os.path.join(ROOT,'assets/raw/pack/')
def enc(im,q=86):
    b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6);return ['data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode(),im.width,im.height]
def fit(im,w):
    im=im.crop(im.getbbox())
    return im.resize((w,round(im.height*w/im.width)),Image.LANCZOS) if im.width>w else im
L=lambda p:Image.open(p).convert('RGBA')
out={}
spr={'resto':'restoran','mini':'minimarket','karaoke':'arcade','sapi':'peternakan','pabrik':'pabrik','gudang':'gudang','kos':'hotel','lahan':'pertanian','gerobak':'gerobak','bianglala':'bianglala','kios':'kios','truck':'truk','angkot':'angkot','motor':'motor','koki':'koki','bos':'bos','staf':'staf','opbiru':'opbiru','ophijau':'ophijau','petani':'petani','kurir':'kurir','pohon1':'pohon1','pohon2':'pohon2','pohon3':'pohon3','kelapa':'kelapa','lampu':'lampu','payung':'payung'}
for k,n in spr.items(): out[k]=enc(fit(L(SP+n+'.png'),300 if k not in('pohon1','pohon2','pohon3','kelapa','lampu','payung') else 140))
out['ternak']=enc(fit(L(PX+'buildings/peternakan_ayam_hd.png'),420))
out['kopi']=enc(fit(L(PK+'individual_hd/warung_varian_01_original.png'),420))
out['warung']=enc(fit(L(PK+'individual_hd/warung_varian_02_original.png'),420))
for n in ['bos','koki','kurir_motor','operator_biru','operator_hijau','petani','staf']:
    im=L(PX+'avatars/'+n+'.png');sz=max(im.size);c=Image.new('RGBA',(sz,sz),(0,0,0,0));c.alpha_composite(im,((sz-im.width)//2,(sz-im.height)//2))
    out['av_'+n]=enc(c,90)
for f in ['branding/logo_mark','events/ramadan_banner','icons/bahan_ayam','icons/bahan_beras','icons/bahan_minyak','icons/bahan_pakan','icons/bahan_telur','icons/bahan_tepung','icons/medal_bronze','icons/medal_gold','icons/medal_silver','icons/trophy','maps/peta_rute_base','maps/peta_wilayah']:
    s=open(PX+f+'.svg').read()
    assert not re.search(r'<script|on\w+=|href|foreignObject',s,re.I),f
    m=re.search(r'viewBox="0 0 (\d+) (\d+)"',s);out[f.split('/')[1]]=['data:image/svg+xml;charset=utf-8,'+urllib.parse.quote(s),int(m.group(1)),int(m.group(2))]
os.makedirs(os.path.join(ROOT,'build'),exist_ok=True);open(os.path.join(ROOT,'build/pack.js'),'w').write('const PACK='+json.dumps(out,separators=(',',':'))+';\n')
print(sum(len(v[0]) for v in out.values())//1024,'KB',len(out))
