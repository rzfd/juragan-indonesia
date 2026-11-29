"""Rakit src/ + build/pack.js jadi dist/index.html (satu file, siap publish).
Jalankan: npm run build"""
import base64
import json
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
r=lambda p:open(os.path.join(ROOT,p),encoding='utf-8').read()
pack=os.path.join(ROOT,'build/pack.js')
if not os.path.exists(pack):raise SystemExit('build/pack.js belum ada, jalankan dulu: python3 tools/build_assets.py')
ALIAS='for(const[a,b]of[["pabrikB","pabrik"],["scTernak","ternak"],["scGudang","gudang"],["scResto","resto"],["frResto","resto"],["chef","koki"],["daging","bahan_ayam"],["bumbu","bahan_tepung"],["avatar","av_bos"],["detail","resto"]])IMG[a]=IMG[b];\n'
assets=r('src/art.js')+'const IMG={};for(const k in ART)IMG[k]=[ART[k],200,172];\n'+r('build/pack.js')+'for(const k in PACK)IMG[k]=PACK[k];\n'+ALIAS
world='\n'.join(r('src/'+name) for name in ('world-traffic.js','world-streets.js','world-warung.js','world-couriers.js','world3d.js'))
game=r('src/game.js').replace('/*@@V2@@*/',r('src/v2.js')).replace('/*@@WORLD3D@@*/',world).replace('/*@@ASSETS@@*/',assets)
models={}
for name in ('warung','warung-staff','motor-courier','delivery-pickup'):
    path=os.path.join(ROOT,'assets/models',name+'.glb')
    if os.path.isfile(path):
        with open(path,'rb') as f:
            models[name]=base64.b64encode(f.read()).decode('ascii')
engine='function loadWorldEngine(){\n'+r('build/world-engine.js')+'\nreturn JuraganEngine;\n}\n'
engine+='const worldModelData='+json.dumps(models,separators=(',',':'))+';\n'
fonts = (
    ('Nunito','900','@fontsource/nunito','nunito-latin-900-normal.woff2'),
    ('Plus Jakarta Sans','400 800','@fontsource-variable/plus-jakarta-sans','plus-jakarta-sans-latin-wght-normal.woff2'),
)
font_css=[]
for family, weight, package, filename in fonts:
    path=os.path.join(ROOT,'node_modules',package,'files',filename)
    with open(path,'rb') as f:
        font_data=base64.b64encode(f.read()).decode('ascii')
    font_css.append(f'@font-face{{font-family:"{family}";font-weight:{weight};font-style:normal;'
                    f'font-display:swap;src:url(data:font/woff2;base64,{font_data}) format("woff2")}}')
licenses='\n'.join(r('node_modules/'+package+'/LICENSE') for package in ['three',*(font[2] for font in fonts)])
notices='<!-- Bundled dependency licenses\n'+licenses.replace('-->','--&gt;')+'\n-->\n'
out=r('src/head.html')+notices+'<style>'+''.join(font_css)+'</style>\n'+r('src/style.css')+r('src/mid.html')+engine+game+r('src/tail.html')
os.makedirs(os.path.join(ROOT,'dist'),exist_ok=True)
open(os.path.join(ROOT,'dist/index.html'),'w',encoding='utf-8').write(out)
print('dist/index.html',len(out)//1024,'KB')
