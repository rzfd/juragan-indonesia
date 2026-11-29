"""Rakit src/ + build/pack.js + build/ts-bundle.js jadi dist/index.html (satu file, siap publish).
Jalankan: node tools/build_ts.mjs && python3 tools/build_assets.py && python3 tools/build.py"""
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
r=lambda p:open(os.path.join(ROOT,p),encoding='utf-8').read()
pack=os.path.join(ROOT,'build/pack.js')
if not os.path.exists(pack):raise SystemExit('build/pack.js belum ada, jalankan dulu: python3 tools/build_assets.py')
tsbundle=os.path.join(ROOT,'build/ts-bundle.js')
if not os.path.exists(tsbundle):raise SystemExit('build/ts-bundle.js belum ada, jalankan dulu: node tools/build_ts.mjs')
ALIAS='for(const[a,b]of[["pabrikB","pabrik"],["scTernak","ternak"],["scGudang","gudang"],["scResto","resto"],["frResto","resto"],["chef","koki"],["daging","bahan_ayam"],["bumbu","bahan_tepung"],["avatar","av_bos"],["detail","resto"]])IMG[a]=IMG[b];\n'
assets=r('src/art.js')+'const IMG={};for(const k in ART)IMG[k]=[ART[k],200,172];\n'+r('build/pack.js')+'for(const k in PACK)IMG[k]=PACK[k];\n'+ALIAS
game=r('src/game.js').replace('/*@@V2@@*/',r('src/v2.js')).replace('/*@@DATA@@*/',r('build/ts-bundle.js')+'\n').replace('/*@@ASSETS@@*/',assets)
out=r('src/head.html')+r('src/style.css')+r('src/mid.html')+game+r('src/tail.html')
os.makedirs(os.path.join(ROOT,'dist'),exist_ok=True)
open(os.path.join(ROOT,'dist/index.html'),'w',encoding='utf-8').write(out)
print('dist/index.html',len(out)//1024,'KB')
