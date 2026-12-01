# Exporta as peças top-down (recortadas por seg.py das folhas novas) para assets/tokens/td e gera js/dados/tokpecas.js
import json, os, numpy as np
from PIL import Image
CROP='/home/claude/td/crop/'; OUT='/home/claude/forja/assets/tokens/td/'; J='/home/claude/forja/js/dados/tokpecas.js'
rng=lambda k,a,b,ex=(): [f'{k}{i:03d}' for i in range(a,b+1) if i not in ex]
SEL={
 'corpo':['b000','b001','b002','b003','b058','b026','b027','b028','b029','b059','b060','b061','b062'],
 'cabeca':rng('b',4,9)+rng('b',14,19)+rng('b',30,35)+['b040']+rng('b',45,49)+rng('b',63,68),  # v15: só as peças grandes e nítidas (folhas b/c)
 'chapeu':[f'c{i:03d}' for i in (8,9,10,30,29,31,35,36,37,48,38,39,40,52,53)]+['b010','b011','b012','b013','b020','b021','b022'],
 'roupa':['b089','b090','b091','b092','b093','b094','b100','b113','b114','b116','b150','b117','b151','c041','c042','c043','c045','c046','c047']+rng('c',63,70)+rng('c',84,90)+['c101']+rng('c',0,7)+rng('c',21,28),
 'calca':['b142','b157','b158','b159','b160','b161','b162','b163','b164','b143'],
 'bota':[f'c{i:03d}' for i in (105,107,109,110,113,114,116,119,127,128,130,132,133,147,148,150)],
 'escudo':[f'c{i:03d}' for i in (187,188,189,190,191,192,193,194,197)],
}
ARMA={'espadaCurta':'c167','espadaLonga':'c163','espadaGrande':'c170','rapieira':'c166','cimitarra':'c172','adaga':'c169','maca':'c157','martelo':'c158','machadinha':'c177','machadoBatalha':'c176','machadoGrande':'c176','cajado':'c124','arcoCurto':'c180','arcoLongo':'c175','varinha':'c195','lanca':'c178'}
ABA={85,86,94,104,107,108,112,113,114,117,118,126}; ELMO={84,87,88,90,96,97,98,99,100,101,102,103,127}
TIPO_C={8:'elmo',9:'elmo',10:'elmo',30:'elmo',29:'aba',31:'aba',35:'aba',36:'aba',37:'aba',48:'aba'}
TUNICA={'c041','c043','c045','c046','c047','c090','c063','b113','b114'}
METAL={'c064','c065','c066','c067','c069','c070','c085','c086','c087','c089','e137','e139','e140','e143','e144','b151'}
from scipy import ndimage as nd
def gola(im):
    # abre o buraco escuro da gola (vira transparente) para o pescoço do corpo aparecer por baixo
    a=np.array(im).astype(np.int16); H,W=a.shape[:2]; lum=a[...,:3].mean(-1); esc=(lum<46)&(a[...,3]>0)
    zona=np.zeros_like(esc); zona[:int(H*.32),int(W*.27):int(W*.73)]=True; esc&=zona
    lab,n=nd.label(esc); 
    if not n: return im
    ys,xs=np.nonzero(a[...,3]>100); top=ys.min(); cx=W//2
    best=None
    for i in range(1,n+1):
        yy,xx=np.nonzero(lab==i)
        if len(yy)<20 or len(yy)>0.06*W*H: continue
        if xx.min()<=int(W*.27) or xx.max()>=int(W*.73)-1 or yy.max()>=int(H*.32)-1: continue
        sc=len(yy)-abs(xx.mean()-cx)*3-(yy.mean()-top)*2
        if best is None or sc>best[0]: best=(sc,i)
    if not best: return im
    mk=nd.binary_dilation(lab==best[1],iterations=1); mk=nd.binary_fill_holes(mk)
    al=a[...,3].astype(float); soft=nd.gaussian_filter(mk.astype(float),1.0); al=al*(1-np.clip(soft*1.2,0,1))
    a[...,3]=al.astype(np.int16); return Image.fromarray(a.astype(np.uint8))
def hexc(v): return '#%02x%02x%02x'%tuple(int(x) for x in v)
def pele_de(a):
    px=a[a[...,3]>220][:,:3].astype(int); r,g,b=px[:,0],px[:,1],px[:,2]; s=(r>g)&(g>b)&(r-b>30)&(r>110)
    return hexc(np.median(px[s],0)) if s.sum()>25 else None
def cor_media(a):
    px=a[a[...,3]>220][:,:3]; return hexc(np.median(px,0)) if len(px) else '#555555'
def lum(h): h=h.lstrip('#'); return 0.3*int(h[0:2],16)+0.59*int(h[2:4],16)+0.11*int(h[4:6],16)
corpos=json.load(open('/home/claude/td/corpos.json'))
M={}
for k,ids in list(SEL.items())+[('arma',list(dict.fromkeys(ARMA.values())))]:
    os.makedirs(OUT+k,exist_ok=True); M[k]=[]
    for c in ids:
        im=Image.open(CROP+c+'.png').convert('RGBA'); s=min(1,170/max(im.size)); 
        if s<1: im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
        im.save(OUT+f'{k}/{c}.webp',quality=86,method=6); a=np.array(im); m=a[...,3]>100; H,W=m.shape
        e={'id':c,'w':W,'h':H}
        if k=='corpo':
            r=corpos[c]; e.update({kk:(round(v*s,1) if isinstance(v,(int,float)) else v) for kk,v in r.items() if kk not in('w','h')}); e['fem']=1 if c in('b026','b027','b028','b029','b059','b060','b061','b062') else 0
            e['porte']={'b000':2,'b001':1,'b002':2,'b003':3,'b058':2,'b026':2,'b027':1,'b028':2,'b029':2,'b059':1,'b060':2,'b061':1,'b062':1}[c]
        elif k=='cabeca':
            e['pele']=pele_de(a); e['cor']=cor_media(a); e['calvo']=1 if c in('b014','e059') else 0
            e['fem']=1 if c in ('b018','b030','b031','b032','b033','b034','b035','b040','b045','b046','b047','b048','b049','b064','b066','e043','e044','e046','e048','e050','e052','e053','e055','e056') else 0
        elif k=='chapeu':
            n=int(c[1:]); e['tipo']=('aba' if n in ABA else 'elmo' if n in ELMO else 'capuz') if c[0]=='e' else TIPO_C.get(n,'capuz') if c[0]=='c' else {'b013':'aba','b020':'aba','b021':'aba','b022':'elmo'}.get(c,'capuz')
        elif k=='roupa':
            ys,xs=np.nonzero(m[:max(3,int(H*.12))]); e['nx']=round(float(xs.mean()),1) if len(xs) else W/2
            ws=[(np.ptp(np.nonzero(r)[0])+1) if r.any() else 0 for r in m]; e['ombro']=int(max(ws[:int(H*.45)]))
            L=a[...,:3].astype(int).mean(-1); cxn=int(round(e['nx'])); col=[(L[y,max(0,cxn-2):cxn+3].mean() if m[y,cxn] else 999) for y in range(int(H*.4))]
            runs=[]; st=None
            for i,v in enumerate(col[:int(H*.32)]+[999]):
                if v<75 and st is None: st=i
                elif v>=75 and st is not None:
                    if i-st>=2: runs.append((st,i))
                    st=None
            runs=[r for r in runs if r[0]<H*.16]
            if runs: r=max(runs,key=lambda r:r[1]-r[0]); e['gb']=round(min(r[1]/H,0.24),3)
            else: e['gb']=0.08
            e['longo']=0; e['pernas']=0; e['tunica']=1 if c in TUNICA else 0
            e['cor']=cor_media(a); px=a[m][:,:3].astype(int); e['metal']=1 if c in METAL else 0
        elif k in('calca','bota','escudo'): e['cor']=cor_media(a)
        M[k].append(e)
M['armaDe']=ARMA
open(J,'w').write('// Peças do token pintado (vista de cima), recortadas das folhas novas — ver tools/arte/tokens\nexport const TD = '+json.dumps(M,separators=(',',':'))+';\n')
print({k:len(v) for k,v in M.items()})
