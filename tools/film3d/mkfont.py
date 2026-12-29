from PIL import Image, ImageDraw, ImageFont
import numpy as np
from scipy import ndimage as nd
S=4; cap=96  # final px per cap height
# find size so cap height == cap*S
for sz in range(100,1200):
    f=ImageFont.truetype("/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf", sz); f.set_variation_by_name("Bold")
    b=f.getbbox("E")
    if b[3]-b[1]>=cap*S: break
txt="POPPERZIN"
fs=ImageFont.truetype("/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf", int(sz*.80)); fs.set_variation_by_name("Bold")
for_ch=[f,fs,fs,fs,fs,fs,fs,f,fs]; track=int(0.045*cap*S)
# lay out with tracking
xs=[];x=0
for ch,ff in zip(txt,for_ch):
    xs.append(x); x+=ff.getlength(ch)+track
tw=int(x-track); bb=f.getbbox("E"); top=bb[1]
pad=int(0.45*cap*S)
Wd=tw+2*pad; Ht=cap*S+2*pad
im=Image.new("L",(Wd,Ht),0); d=ImageDraw.Draw(im)
for ch,x0,ff in zip(txt,xs,for_ch): d.text((pad+x0,pad+cap*S),ch,font=ff,fill=255,anchor="ls")
a=np.asarray(im)>127
sd=nd.distance_transform_edt(~a)-nd.distance_transform_edt(a)   # positive outside
sd=sd/(cap*S)  # in cap heights
sd=nd.zoom(sd,1.0/S,order=1)
h,w=sd.shape
q=np.clip(np.round(sd*32767/0.5),-32767,32767).astype(np.int16)
with open("/tmp/m26/b/font.h","w") as o:
    o.write("// POPPERZ in Lora Bold as a 2D signed distance field; units: value*0.5/32767 cap heights, positive outside\n")
    o.write("#define FW %d\n#define FH %d\n#define FCAP %d\n#define FPAD %d\n"%(w,h,cap,pad//S))
    o.write("static const short FSD[%d]={\n"%(w*h))
    o.write(",".join(map(str,q.flatten())))
    o.write("};\n")
Image.fromarray(((sd<0)*255).astype(np.uint8)).save("/tmp/m26/b/font.png")
print(w,h,(w-2*(pad//S))/cap)
