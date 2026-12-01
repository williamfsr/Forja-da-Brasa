import numpy as np, json
from PIL import Image, ImageDraw
from scipy import ndimage as nd
B=['b000','b001','b002','b003','b058','b026','b027','b028','b029','b059','b060','b061','b062']
def anc(c):
    a=np.array(Image.open(f'crop/{c}.png')); m=a[...,3]>100; H,W=m.shape
    ws=np.array([ (np.ptp(np.nonzero(r)[0])+1) if r.any() else 0 for r in m]); xs=[np.nonzero(r)[0] for r in m]
    lo,hi=int(H*.17),int(H*.36); neck=lo+int(np.argmin(ws[lo:hi]))
    head=m[:neck]; ys,xx=np.nonzero(head); hcx=xx.mean(); hw=np.percentile([ws[y] for y in range(int(neck*.3),neck)],90)
    sh=int(H*.25)+int(np.argmax(ws[int(H*.25):int(H*.5)])); span=ws[sh]
    # torso width: count longest central run at y
    def run(y):
        r=m[y]; cx=int(hcx); l=cx; 
        while l>0 and r[l-1]: l-=1
        rr=cx
        while rr<W-1 and r[rr+1]: rr+=1
        return l,rr
    hipY=int(H*.58); hl,hr=run(hipY)
    # skin color: median of pixels in chest band not dark
    band=a[int(H*.3):int(H*.45)]; px=band[band[...,3]>200][:,:3].astype(int); lum=px.mean(1); sk=np.median(px[lum>np.percentile(lum,50)],0)
    # feet: bottom rows blobs
    bot=m[int(H*.9):]; lab,n=nd.label(bot.any(0)[None,:].repeat(1,0)); cols=np.nonzero(bot.any(0))[0]
    return dict(w=W,h=H,neck=int(neck),hcx=float(hcx),hw=float(hw),ht=int(ys.min()),sh=int(sh),span=int(span),sx0=int(xs[sh].min()),hip=hipY,hl=int(hl),hr=int(hr),pele='#%02x%02x%02x'%tuple(int(v) for v in sk),pe0=int(cols.min()),pe1=int(cols.max()))
R={c:anc(c) for c in B}
json.dump(R,open('corpos.json','w'),indent=0)
G=Image.new('RGB',(13*130,240),(220,220,215))
for i,c in enumerate(B):
    im=Image.open(f'crop/{c}.png'); r=R[c]; d=ImageDraw.Draw(im)
    d.line([(0,r['neck']),(r['w'],r['neck'])],fill='red'); d.line([(0,r['sh']),(r['w'],r['sh'])],fill='blue'); d.line([(r['hl'],r['hip']),(r['hr'],r['hip'])],fill='lime',width=2)
    d.ellipse([r['hcx']-r['hw']/2,r['ht'],r['hcx']+r['hw']/2,r['neck']],outline='yellow')
    G.paste(im,(i*130,0),im)
G.save('dbg_corpos.png'); print({c:(R[c]['pele'],R[c]['w'],R[c]['h']) for c in B})
