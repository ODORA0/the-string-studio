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
# corners clockwise from the one that becomes top-left, in % of the photo. disc = left,right,top,bottom nails.
B={
 'ring-blue':('2bf0b4dd',[(9,57.3),(49.5,20),(103,40.6),(66.5,94)],[(23,51),(93.7,52),(57,26.8),(57,78)]),
 'swirl-gold':('44e18edc',[(-1,53.5),(41,14),(101,45.5),(53,93)],[(13,47),(81.3,49),(47,25.2),(45,77.8)]),
 'star-ten':('27ff6a1c',[(0.8,47),(51.3,11.6),(101.5,45),(55.5,84.2)],None),
 'flower-rose':('a59f9075',[(8.3,14.6),(91.3,14.9),(90.8,77.3),(7.3,77.3)],None),
 'leaf-cream':('9f97774c',[(11,18.6),(89.5,15.1),(91,78.2),(9.4,76)],None),
 'eye-green':('4682c810',[(36,15.8),(94.7,35.7),(69.6,82),(7.3,61.8)],None),
 'leaf-diamond':('cba72d96',[(6,51),(53,17.8),(99.6,55),(47.1,89)],None),
 'swirl-orange':('02d92d31',[(8,35.8),(64,12),(101,47),(34.5,75)],[(21.7,43),(83.8,43),(54,20.8),(51,65.2)]),
 'drop-sunset':('7299abc0',[(1,55.5),(40,1.5),(103,28),(66.5,89)],[(12.2,49),(98.5,50),(50,12.6),(56,78.2)]),
 'sweep-yellow':('661ab613',[(8.5,46.5),(61,25),(101,58),(40,93)],[(20,54),(85.2,52),(55,32),(51,77.8)]),
 'ring-rose':('066e887f',[(2,8.7),(102,3.5),(97.5,71),(15.5,75.7)],[(10,40),(98.3,36),(53,6.8),(56,73.2)]),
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
# the close-up: a wide crop for desktops and a tall one for phones, from the same sharp photo
im=load('d40b6ee2')
for n,b,z in (('macro',(0,590,1840,1625),(2400,1350)),('macro-tall',(330,330,1390,2130),(1060,1800))):
    im.crop(b).resize(z,Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,60,2)).save(f'{OUT}/{n}.webp',quality=82,method=6)
json.dump(meta,open(HERE+'/../src/photo-sizes.json','w'))
