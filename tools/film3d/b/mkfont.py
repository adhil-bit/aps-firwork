import re,subprocess,io,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
S=4;cap=96
v=open('/tmp/lg/v2.svg').read()
P=[p for p in re.findall(r'<path fill-rule="evenodd" fill="rgb\(100%, 100%, 100%\)"[^>]*d="([^"]+)"',v)]
n=np.array([[float(a),float(b)] for p in P for a,b in re.findall(r'(-?[\d.]+) (-?[\d.]+)',p)]);x0,y0=n.min(0);x1,y1=n.max(0);print(len(P),x0,y0,x1,y1)
C=cap*S;k=C/(y1-y0);pw=(x1-x0)*k
f=ImageFont.truetype('/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf',800);f.set_variation_by_axes([800]);b=f.getbbox('N');f=ImageFont.truetype('/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf',int(800*1.5*C/(b[3]-b[1])));f.set_variation_by_axes([800])
gap=int(.36*C);iw=f.getlength('IN');pad=int(.95*C);W=int(pw+gap+iw)+2*pad;H=C+2*pad
svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><g transform="translate({pad-x0*k},{pad-y0*k}) scale({k})" fill="#fff" fill-rule="evenodd">'+''.join(f'<path d="{p}"/>' for p in P)+'</g></svg>'
im=Image.open(io.BytesIO(subprocess.run(['rsvg-convert'],input=svg.encode(),capture_output=True).stdout)).split()[-1]
ImageDraw.Draw(im).text((pad+pw+gap,pad+C),'IN',font=f,fill=255,anchor='ls')
a=np.asarray(im)>127
sd=(nd.distance_transform_edt(~a)-nd.distance_transform_edt(a))/C;sd=nd.zoom(sd,1/S,order=1);h,w=sd.shape
q=np.clip(np.round(sd*32767/0.5),-32767,32767).astype(np.int16)
with open('/tmp/m26/b/font.h','w') as o:
  o.write('// PopperzIn from the shop logo as a signed distance field; value*0.5/32767 cap heights, positive outside\n#define FW %d\n#define FH %d\n#define FCAP %d\n#define FPAD %d\nstatic const short FSD[%d]={\n'%(w,h,cap,pad//S,w*h)+','.join(map(str,q.flatten()))+'};\n')
Image.fromarray(((sd<0)*255).astype(np.uint8)).save('/tmp/m26/b/font.png');print(w,h,(w-2*(pad//S))/cap)
