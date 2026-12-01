import json, os, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
SRC='/home/claude/hf_src/herocreator-work/assets'; OUT='/home/claude/hf_work/g'; os.makedirs(OUT,exist_ok=True)
def mascara(fn):
    a=np.array(Image.open(os.path.join(SRC,fn)).convert('RGBA')).astype(np.int16)
    rgb=a[...,:3]; mx=rgb.max(-1); mn=rgb.min(-1)
    if a[...,3].min()<200: fg=a[...,3]>200
    else: fg=~(((mx-mn)<14)&(mn>185))
    fg=nd.binary_opening(fg,iterations=1); fg=nd.binary_fill_holes(nd.binary_closing(fg,iterations=2))
    return a, fg
def cortes(p, n, a0):
    L=len(p); w=L/n; ps=nd.uniform_filter1d(p.astype(float),5); out=[0]
    for k in range(1,n):
        e=int(k*w); lo=max(1,int(e-0.3*w)); hi=min(L-1,int(e+0.3*w)); i=lo+int(np.argmin(ps[lo:hi])); out.append(i)
    out.append(L); return out
REG={ # nome: (folha, x0,y0,x1,y1, linhas, colunas, categoria)
 'fr_cab':('front-catalog-sheet.png',575,6,1108,434,5,8,'cabeca'),
 'mo_cab':('modular-front-sheet.png',608,4,1012,374,4,5,'cabeca'),
 'mo_exp':('modular-front-sheet.png',1236,626,1536,1024,5,4,'expressao'),
 'mo_cab2':('modular-front-sheet.png',1010,4,1536,292,3,6,'cabelo'),
 'mo_bar':('modular-front-sheet.png',1020,290,1536,358,1,9,'barba'),
 'mo_rou':('modular-front-sheet.png',604,360,1536,490,1,10,'roupa'),
 'mo_rou2':('modular-front-sheet.png',604,490,1536,628,1,10,'roupa'),
 'mo_capa':('modular-front-sheet.png',762,828,1232,1022,1,6,'capa'),
 'fi_cab':('first-modular-sheet.png',722,4,1064,280,3,5,'cabeca'),
 'fi_bar':('first-modular-sheet.png',728,280,1076,440,4,8,'barba'),
 'fi_cab2':('first-modular-sheet.png',1074,4,1536,440,5,6,'cabelo'),
 'fi_rou':('first-modular-sheet.png',192,442,1140,600,1,10,'roupa'),
 'fi_rou2':('first-modular-sheet.png',192,600,1140,768,1,10,'roupa'),
 'fi_rou3':('first-modular-sheet.png',192,768,1040,886,1,9,'roupa'),
 'fi_capa':('first-modular-sheet.png',1156,880,1536,1024,1,6,'capa'),
 'fr_rou':('front-catalog-sheet.png',4,440,580,546,1,7,'roupa'),
 'fr_rou2':('front-catalog-sheet.png',4,546,500,652,1,6,'roupa'),
 'fr_rou3':('front-catalog-sheet.png',4,652,500,758,1,6,'roupa'),
 'fr_arm':('front-catalog-sheet.png',665,436,990,748,2,3,'roupa'),
 'fr_elmo':('front-catalog-sheet.png',860,856,1090,940,1,3,'elmo'),
 'fr_elmo2':('front-catalog-sheet.png',610,940,1100,1024,1,9,'elmo'),
}
cache={}; cat=[]
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',11)
for nome,(fn,x0,y0,x1,y1,R,Cc,catg) in REG.items():
    if fn not in cache: cache[fn]=mascara(fn)
    a,fg=cache[fn]; m=fg[y0:y1,x0:x1]
    cx=cortes(m.sum(0),Cc,x0); cy=cortes(m.sum(1),R,y0)
    for r in range(R):
        for c in range(Cc):
            sub=m[cy[r]:cy[r+1], cx[c]:cx[c+1]]
            if sub.sum()<400: continue
            l,n=nd.label(sub); tam=nd.sum(sub,l,range(1,n+1)); keep=np.isin(l,[j+1 for j,t in enumerate(tam) if t>0.12*tam.max()])
            ys,xs=np.nonzero(keep)
            if len(ys)<400: continue
            Y0,Y1,X0,X1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
            km=keep[Y0:Y1,X0:X1]; gy,gx=y0+cy[r]+Y0, x0+cx[c]+X0
            crop=a[gy:gy+km.shape[0], gx:gx+km.shape[1]].copy().astype(np.uint8)
            al=(nd.gaussian_filter(km.astype(float),0.6)*255).clip(0,255).astype(np.uint8)
            if crop[...,3].min()<255: al=np.minimum(al,crop[...,3])
            crop[...,3]=al; pid=f'{nome}_{r}{c}'
            if a[...,3].min()>=200:  # folhas com xadrez pintado: limpa o fundo que sobrou
                rgb=crop[...,:3].astype(int); bgl=((rgb.max(-1)-rgb.min(-1))<16)&(rgb.min(-1)>180)
                if catg in ('cabelo','barba'): crop[...,3][bgl]=0
                else:
                    lab2,_=nd.label(bgl); borda=set(np.unique(np.concatenate([lab2[0],lab2[-1],lab2[:,0],lab2[:,-1]])))-{0}
                    crop[...,3][np.isin(lab2,list(borda))]=0
                for _ in range(3):
                    tr=crop[...,3]<30; viz=nd.binary_dilation(tr)&~tr&bgl; crop[...,3][viz]=0
                crop[...,3]=np.minimum(crop[...,3],(nd.gaussian_filter((crop[...,3]>0).astype(float),0.5)*255).astype(np.uint8))
                er=nd.binary_erosion(crop[...,3]>30,iterations=1); crop[...,3]=np.where(er,crop[...,3],0).astype(np.uint8)
                # contorno escuro no lugar do halo claro
                tr=crop[...,3]<30; borda=nd.binary_dilation(tr,iterations=2)&~tr
                rgb=crop[...,:3].astype(int); claro=(rgb.min(-1)>150)&((rgb.max(-1)-rgb.min(-1))<40)
                sel=borda&claro; crop[...,0][sel]=28; crop[...,1][sel]=22; crop[...,2][sel]=20
            Image.fromarray(crop).save(f'{OUT}/{pid}.png'); cat.append({'id':pid,'cat':catg,'w':int(km.shape[1]),'h':int(km.shape[0])})
json.dump(cat,open('/home/claude/hf_work/gcat.json','w'))
from collections import Counter; print(Counter(c['cat'] for c in cat))
# folhas de contato por categoria
for catg in sorted(set(c['cat'] for c in cat)):
    its=[c for c in cat if c['cat']==catg]; T=110; cols=12; rows=(len(its)+cols-1)//cols
    W=Image.new('RGB',(cols*T,rows*(T+14)),(70,60,60)); d=ImageDraw.Draw(W)
    for i,c in enumerate(its):
        im=Image.open(f"{OUT}/{c['id']}.png"); s=min((T-4)/im.width,(T-4)/im.height); im=im.resize((max(1,int(im.width*s)),max(1,int(im.height*s))))
        X=(i%cols)*T; Y=(i//cols)*(T+14); W.paste(im,(X+(T-im.width)//2,Y+(T-im.height)//2),im); d.text((X+2,Y+T),c['id'][-9:],fill=(255,255,0),font=f)
    W.save(f'/home/claude/shots/cat_{catg}.png')
