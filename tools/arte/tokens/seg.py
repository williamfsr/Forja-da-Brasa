import json, numpy as np, os
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
U='/mnt/user-data/uploads/'; O='/home/claude/td/'
FOL={'a':'03bbc243-image.png','b':'36d887ec-image.png','c':'18899e16-image.png','d':'57854ea3-image.png','e':'953dde6a-image.png'}
info={}
try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13)
except: f=None
for k,fn in FOL.items():
    im=Image.open(U+fn).convert('RGBA'); a=np.array(im); al=a[...,3]
    fg=al>110; fgc=nd.binary_opening(fg,iterations=1); lab,n=nd.label(fgc)
    objs=nd.find_objects(lab); its=[]
    def corte(m, y0,x0, li, out, d=0):
        H,W=m.shape
        for ax in (0,1):
            p=m.sum(axis=1-ax).astype(float); L=len(p)
            if L<50: continue
            lo,hi=int(L*0.2),int(L*0.8); seg=p[lo:hi]; j=int(np.argmin(seg))+lo
            if p[j] <= max(2, 0.04*p.max()) and d<6:
                if ax==0: corte(m[:j],y0,x0,li,out,d+1); corte(m[j:],y0+j,x0,li,out,d+1)
                else: corte(m[:,:j],y0,x0,li,out,d+1); corte(m[:,j:],y0,x0+j,li,out,d+1)
                return
        if m.sum()<120: return
        ys,xs=np.nonzero(m); out.append((y0+ys.min(),x0+xs.min(),y0+ys.max()+1,x0+xs.max()+1,li))
    for i,sl in enumerate(objs):
        y0,x0=sl[0].start,sl[1].start
        corte(lab[sl]==i+1,y0,x0,i+1,its)
    its.sort(key=lambda t:(t[0]//40,t[1]))
    vis=im.copy(); bg=Image.new('RGBA',im.size,(235,235,228,255)); bg.alpha_composite(vis); d=ImageDraw.Draw(bg)
    for j,(y0,x0,y1,x1,li) in enumerate(its):
        cid=f'{k}{j:03d}'; sl=(slice(y0,y1),slice(x0,x1)); c=a[sl].copy(); c[...,3]=np.where(nd.binary_dilation(lab[sl]==li,iterations=2),c[...,3],0)
        Image.fromarray(c).save(O+'crop/'+cid+'.png'); info[cid]=[int(x0),int(y0),int(x1-x0),int(y1-y0)]
        d.rectangle([x0,y0,x1,y1],outline=(255,0,0,255)); d.text((x0+1,y0+1),str(j),fill=(0,0,255,255),font=f,stroke_width=2,stroke_fill=(255,255,255,255))
    bg.convert('RGB').save(O+f'ct/{k}.png'); print(k,len(its))
json.dump(info,open(O+'info.json','w'))
