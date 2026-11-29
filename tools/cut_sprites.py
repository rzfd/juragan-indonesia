"""Potong sprite dari master_visual_02.png dan hapus latar krem.
Hasil: assets/sprites/*.png (RGBA). Jalankan: python3 tools/cut_sprites.py"""
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as ndi
from collections import deque
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M=np.asarray(Image.open(os.path.join(ROOT,'assets/raw/pack/references/master_visual_02.png')).convert('RGB')).astype(np.int16)
B={'gerobak':(22,195,205,328),'kios':(195,200,355,322),'warung':(310,128,532,318),'restoran':(520,135,750,315),'bianglala':(728,95,925,300),'arcade':(920,110,1200,302),
'peternakan':(10,352,262,500),'pertanian':(226,330,455,500),'pabrik':(418,315,612,500),'gudang':(606,340,800,500),'minimarket':(792,345,982,500),'hotel':(972,330,1200,500),
'bos':(1222,135,1305,302),'staf':(1302,135,1395,302),'opbiru':(1400,145,1462,302),'ophijau':(1462,140,1530,302),'petani':(1225,345,1310,487),'kurir':(1318,340,1428,487),'koki':(1435,340,1508,487),
'pohon1':(25,525,115,645),'pohon2':(115,530,195,645),'pohon3':(195,535,282,645),'kelapa':(290,530,380,645),'lampu':(482,530,520,640),'payung':(865,555,948,645),'truk':(1110,515,1270,635),'angkot':(965,520,1115,635),'motor':(1275,535,1370,625)}
def cut(name,box,t1=10,t2=46):
    x0,y0,x1,y1=box;a=M[y0:y1,x0:x1];h,w,_=a.shape
    border=np.concatenate([a[0],a[-1],a[:,0],a[:,-1]]);bg=np.median(border,axis=0)
    lum=a.mean(2);far=np.abs(a-bg).sum(2)
    vis=np.zeros((h,w),bool);q=deque()
    for y in range(h):
        for x in (0,w-1):
            if far[y,x]<t2*1.6: vis[y,x]=1;q.append((y,x))
    for x in range(w):
        for y in (0,h-1):
            if not vis[y,x] and far[y,x]<t2*1.6: vis[y,x]=1;q.append((y,x))
    while q:
        y,x=q.popleft();c=a[y,x]
        for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
            ny,nx=y+dy,x+dx
            if 0<=ny<h and 0<=nx<w and not vis[ny,nx]:
                d=np.abs(a[ny,nx]-c).sum()
                if d<t1 and far[ny,nx]<t2 and lum[ny,nx]>150:
                    vis[ny,nx]=1;q.append((ny,nx))
    fg=~vis
    fg=ndi.binary_opening(fg,iterations=1)
    lab,n=ndi.label(fg)
    if n>1:
        sizes=ndi.sum(fg,lab,range(1,n+1));big=sizes.max()
        keep=[i+1 for i,s in enumerate(sizes) if s>=big*0.12]
        fg=np.isin(lab,keep)
    fg=ndi.binary_fill_holes(fg)
    yy,xx=np.mgrid[0:h,0:w];edge=np.minimum(np.minimum(xx,w-1-xx),np.minimum(yy,h-1-yy));ramp=np.clip(edge/9.0,0,1)
    alpha=Image.fromarray((fg*255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    alpha=Image.fromarray((np.asarray(alpha)*ramp).astype(np.uint8))
    img=Image.fromarray(a.astype(np.uint8)).convert('RGBA');img.putalpha(alpha)
    bb=img.getbbox();img=img.crop(bb)
    img.save(os.path.join(ROOT,'assets/sprites',name+'.png'))
    return img
import sys
T2={'peternakan':95,'restoran':90,'gerobak':90,'warung':80,'arcade':80,'bianglala':70,'kios':80}
for k,b in B.items(): cut(k,b,t2=T2.get(k,46))
print('done')
