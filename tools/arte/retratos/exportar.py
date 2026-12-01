import os, json, numpy as np
from PIL import Image
G='/home/claude/hf_work/g'; OUT='/home/claude/forja/assets/retrato'; os.makedirs(OUT,exist_ok=True)
FEM=set('fr_cab_04 fr_cab_05 fr_cab_06 fr_cab_14 fr_cab_15 fr_cab_16 fr_cab_17 fr_cab_24 fr_cab_25 fr_cab_26 fr_cab_27 fr_cab_34 fr_cab_35 fr_cab_36 fr_cab_44 fr_cab_45 fr_cab_47 mo_cab_21 mo_cab_22 mo_cab_23 mo_cab_24 mo_cab_31 mo_cab_32 mo_cab_33 mo_cab_34'.split())
BARBADO=set('fr_cab_12 fr_cab_32 fr_cab_40 fr_cab_42 mo_cab_04'.split())
CALVO=set('mo_cab_10 mo_cab_20 mo_cab_30 fi_cab_13'.split())
FORA=set('fr_cab_37 fr_cab_46 mo_cab2_14 mo_bar_08 fr_elmo_02 fr_elmo2_08 mo_rou_08 mo_rou2_02 mo_rou2_06 fi_rou3_02 mo_rou2_00 mo_rou2_01'.split())
ROUPAS={
 'tunica':'fr_rou_00 fr_rou_01 fr_rou_04 mo_rou_00 mo_rou_01 fi_rou_00 fr_rou_03',
 'couro':'fr_rou_02 fr_rou_06 fr_rou2_01 fr_rou2_02 fr_rou2_03 fr_rou2_04 mo_rou_03 mo_rou2_04 fi_rou_07 fi_rou2_00 fi_rou3_05',
 'manto':'fr_rou_05 fr_rou3_00 fr_rou3_01 fr_rou3_02 fr_rou3_03 fr_rou3_04 fr_rou3_05 fr_rou2_05 mo_rou_02 mo_rou_09 fi_rou_01 fi_rou_06 fi_rou2_01 fi_rou2_06 fi_rou3_07',
 'media':'mo_rou_06 mo_rou2_03 mo_rou2_05 mo_rou2_07 fi_rou2_04 fi_rou2_05 fi_rou3_04 fr_rou2_00 mo_rou2_04',
 'pesada':'fr_arm_00 fr_arm_01 fr_arm_02 fr_arm_10 fr_arm_11 fr_arm_12 mo_rou_04 mo_rou_05 mo_rou_07 fi_rou2_08 fi_rou2_09',
 'capuz':'mo_rou2_08 mo_rou2_09 fi_rou_02 fi_rou_03 fi_rou_04 fi_rou_05 fi_rou_08 fi_rou_09 fi_rou2_02 fi_rou2_03 fi_rou3_00 fi_rou3_01 fi_rou3_03 fi_rou3_06 fi_rou3_08',
}
tipo_roupa={i:k for k,v in ROUPAS.items() for i in v.split()}
MAX={'cabeca':240,'expressao':240,'roupa':360,'capa':420,'cabelo':260,'barba':170,'elmo':240}
cat=json.load(open('/home/claude/hf_work/gcat.json'))
out={'cabeca':[],'roupa':[],'capa':[],'cabelo':[],'barba':[],'elmo':[]}
def media(a,m):
    p=a[...,:3][m]; return '#%02x%02x%02x'%tuple(int(x) for x in p.mean(0)) if len(p) else '#888888'
for c in cat:
    i=c['id']
    if i in FORA: continue
    im=Image.open(f'{G}/{i}.png').convert('RGBA'); s=MAX[c['cat']]/max(im.size)
    if s<1: im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
    k='cabeca' if c['cat']=='expressao' else c['cat']
    os.makedirs(f'{OUT}/{k}',exist_ok=True); im.save(f'{OUT}/{k}/{i}.webp','WEBP',quality=86,method=6)
    e={'id':i,'w':im.width,'h':im.height}
    a=np.array(im).astype(int); op=a[...,3]>200
    if k=='cabeca':
        H,W=op.shape; face=np.zeros_like(op); face[int(H*.45):int(H*.62), int(W*.35):int(W*.65)]=True
        e['pele']=media(a,op&face); topo=np.zeros_like(op); topo[:int(H*.12),:]=True; e['cabelo']=media(a,op&topo)
        e['fem']=int(i in FEM or i.startswith('mo_exp_3') or i.startswith('mo_exp_4')); e['barba']=int(i in BARBADO); e['calvo']=int(i in CALVO)
        if i.startswith('mo_exp_'): e['fam']='h' if int(i[-2])<3 else 'm'
    if k=='roupa': e['tipo']=tipo_roupa.get(i,'tunica')
    if k=='cabelo': e['cor']=media(a,op)
    out[k].append(e)
open('/home/claude/forja/js/dados/retratos.js','w').write('// Catálogo de peças do retrato (recortadas das folhas do Conclave Hero Forge; ver tools/arte/retratos)\nexport const PECAS = '+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
print({k:len(v) for k,v in out.items()})
