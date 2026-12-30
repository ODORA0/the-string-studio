"""Straightens boards out of the studio's photos and makes web-sized copies.
Run: python3 tools/prepare_images.py   (needs pillow, numpy)"""
import os, json
import numpy as np
from PIL import Image, ImageDraw, ImageOps, ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__)); A=os.path.join(HERE,'../../Assets'); OUT=os.path.join(HERE,'../public/img')
files={f[:8]:f for f in os.listdir(A) if f.lower().endswith(('.jpg','.jpeg'))}
def load(k): return ImageOps.exif_transpose(Image.open(os.path.join(A,files[k]))).convert('RGB')
def homog(src,dst):
    M=[];b=[]
    for (x,y),(u,v) in zip(src,dst):
        M+= [[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]; b+=[u,v]
    return np.append(np.linalg.solve(np.array(M,float),np.array(b,float)),1).reshape(3,3)
def ap(H,p):
    q=H@np.array([p[0],p[1],1.]); return q[:2]/q[2]
# the real ring that ends the board sequence. corners clockwise from the one that becomes top-left, in % of the photo. disc = left,right,top,bottom nails.
B={
 'ring-blue':('2bf0b4dd',[(9,57.3),(49.5,20),(103,40.6),(66.5,94)],[(23,51),(93.7,52),(57,26.8),(57,78)]),
}
N=1000
HIRES={'4682c810','9f97774c','cba72d96','066e887f'}
for name,(k,c,disc) in B.items():
    N=1500 if k in HIRES else 1100
    im=load(k);w,h=im.size;src=[(x/100*w,y/100*h) for x,y in c]
    H=homog(src,[(0,N/2),(N/2,0),(N,N/2),(N/2,N)] if disc and name!='ring-rose' else [(0,0),(N,0),(N,N),(0,N)])
    if disc:
        p=[ap(H,(x/100*w,y/100*h)) for x,y in disc]
        # stretch the nail ring to a true circle using its outermost nails
        x0,x1=p[0][0],p[1][0];y0,y1=p[2][1],p[3][1]
        if x0>x1:x0,x1=x1,x0
        mx,my=(x1-x0)*.006,(y1-y0)*.006;x0-=mx;x1+=mx;y0-=my;y1+=my
        H=np.array([[N/(x1-x0),0,-x0*N/(x1-x0)],[0,N/(y1-y0),-y0*N/(y1-y0)],[0,0,1]])@H
    I=np.linalg.inv(H);I/=I[2,2]
    o=im.transform((N,N),Image.PERSPECTIVE,I.flatten()[:8],Image.BICUBIC).filter(ImageFilter.UnsharpMask(1.6,70 if k in HIRES else 110,2)).convert('RGBA')
    if disc:
        m=Image.new('L',(N*2,N*2),0);ImageDraw.Draw(m).ellipse((6,6,2*N-6,2*N-6),fill=255);o.putalpha(m.resize((N,N),Image.LANCZOS))
    o.save(f'{OUT}/art/{name}.webp',quality=86,method=6)
def debar(im):
    a=np.asarray(im.convert('L')).astype(int);rows=np.where((a>24).mean(1)>.25)[0];cols=np.where((a>24).mean(0)>.25)[0]
    return im.crop((cols[0]+3,rows[0]+3,cols[-1]-2,rows[-1]-2))
BARS='014227f3 1763102b 19d83e3c 4869278f 841ac8dd 918e9c17 d6773557 da948ccc ebea470f faa2f5bc 93521191'.split()
import sys
if 'art' in sys.argv: sys.exit()
LIST=json.load(open(HERE+'/photos.json'));meta={}
for k in LIST:
    im=load(k)
    if k in BARS: im=debar(im)
    im.thumbnail((1100,1400),Image.LANCZOS);im.save(f'{OUT}/photo/{k}.webp',quality=78,method=6);meta[k]=im.size
    sm=im.copy();sm.thumbnail((560,1100),Image.LANCZOS);os.makedirs(f'{OUT}/photo/s',exist_ok=True);sm.save(f'{OUT}/photo/s/{k}.webp',quality=76,method=6)
json.dump(meta,open(HERE+'/../src/photo-sizes.json','w'))
