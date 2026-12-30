"""Cuts the logo out of its white background: one version for light sections, one for dark."""
import base64,io,re,subprocess,os
import numpy as np
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));pdf=H+'/../../Assets/string_studio_logo.pdf'
svg=subprocess.run(['pdftocairo','-svg',pdf,'-'],capture_output=True,text=True).stdout
im=Image.open(io.BytesIO(base64.b64decode(re.search(r'base64,([^"]+)"',svg).group(1)))).convert('RGB')
c=np.asarray(im).astype(float)/255
al=np.clip((1-c.min(2)-.05)/.62,0,1);a3=np.maximum(al,1e-3)[...,None]
col=np.clip((c-(1-a3))/a3,0,1)
def save(col,name,box=None):
    o=Image.fromarray((np.dstack([col,al])*255).astype('uint8'),'RGBA')
    o=o.crop(box or o.getchannel('A').point(lambda v:255*(v>40)).getbbox());o.save(f'{H}/../public/img/{name}.webp',quality=92,method=6);print(name,o.size)
r,g,b=col[...,0],col[...,1],col[...,2]
brass=(r>b+.08)[...,None];teal=((g>r+.18)&(g-b>-.1)&(g>.38))[...,None]
light=np.where(brass,np.clip(col*1.15,0,1),np.where(teal,np.array([.50,.80,.79]),np.array([.95,.98,.97])))
save(col,'logo');save(light,'logo-light')
# just the SA mark, for the header
s=im.size[0]/720;box=tuple(int(v*s) for v in (208,92,516,418))
save(col,'mark',box);save(light,'mark-light',box)
