"""Composite public/photos/card-duo.jpg from the Energy and Sleep card shots.

Usage: python3 scripts/compose-duo.py . public/photos/card-duo.jpg
Rebuilds a clean ground where the Energy carton stood, then mattes each
carton (with its strips and reflection) off its own ground and places
them side by side, Sleep a step back. Needs numpy and Pillow.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter
root=sys.argv[1]; out=sys.argv[2]
def load(n): return np.asarray(Image.open(f"{root}/public/photos/{n}").convert("RGB")).astype(np.float32)
E=load("card-energy.jpg"); S=load("card-sleep.jpg"); H,W,_=E.shape
def ground(a):
    L=a[:,60:300].mean(axis=1); R=a[:,1260:1360].mean(axis=1)
    t=np.clip((np.arange(W)-180)/(1310-180),0,1)[None,:,None]
    return L[:,None,:]*(1-t)+R[:,None,:]*t
def blur(x,r): return np.asarray(Image.fromarray(np.clip(x*255,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
gE=ground(E)
# the clean ground, with grain, where the energy carton stood
band=np.zeros((H,W),np.float32); band[660:1720,320:1260]=1; band=blur(band,40)[...,None]
canvas=E*(1-band)+(gE+np.random.default_rng(1).normal(0,2.0,(H,W,1)))*band
def matte(a):
    d=np.abs(a-ground(a)).max(axis=2)
    m=np.clip((d-5)/18,0,1)
    m[:640]=0; m[1650:]=0; m[:,:340]=0; m[:,1240:]=0
    # fill the carton solid (its flat faces are close to nothing in the ground's colour only at the edges)
    m=blur(m,2)
    return m
def place(a,s,dx,dy):
    m=matte(a)
    img=Image.fromarray(a.astype(np.uint8)); mi=Image.fromarray((m*255).astype(np.uint8))
    nw,nh=int(W*s),int(H*s)
    img=np.asarray(img.resize((nw,nh),Image.LANCZOS)).astype(np.float32); mi=np.asarray(mi.resize((nw,nh),Image.LANCZOS)).astype(np.float32)[...,None]/255
    # anchor: the carton's base (y≈1280 in the source) lands on y=1280+dy
    ox=int(W/2-W*s/2)+dx; oy=int(1280-1280*s)+dy
    y0,x0=max(oy,0),max(ox,0); y1,x1=min(oy+nh,H),min(ox+nw,W)
    sub=img[y0-oy:y1-oy, x0-ox:x1-ox]; sm=mi[y0-oy:y1-oy, x0-ox:x1-ox]
    canvas[y0:y1,x0:x1]=canvas[y0:y1,x0:x1]*(1-sm)+sub*sm
s=0.74
place(S,s,255,-28)   # Sleep, a step back on the right
place(E,s,-255,0)    # Energy, in front on the left
Image.fromarray(np.clip(canvas,0,255).astype(np.uint8)).save(out,quality=90)
