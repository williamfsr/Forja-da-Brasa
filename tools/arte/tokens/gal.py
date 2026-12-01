import sys, json
from PIL import Image, ImageDraw, ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',12)
ids=sys.argv[2:]; out=sys.argv[1]; cel=int(__import__('os').environ.get('CEL','110')); cols=int(__import__('os').environ.get('COLS','12'))
rows=(len(ids)+cols-1)//cols; G=Image.new('RGB',(cols*cel,rows*cel),(225,222,215)); d=ImageDraw.Draw(G)
for i,c in enumerate(ids):
    im=Image.open(f'crop/{c}.png'); s=min((cel-16)/im.width,(cel-16)/im.height,3); im=im.resize((max(1,int(im.width*s)),max(1,int(im.height*s))))
    x=(i%cols)*cel; y=(i//cols)*cel; G.paste(im,(x+(cel-im.width)//2,y+14+(cel-14-im.height)//2),im); d.text((x+2,y+1),c,fill=(0,0,200),font=f)
G.save(out)
