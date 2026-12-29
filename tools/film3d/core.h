/* core.h - Popperz m26 shared renderer core. USAGE (units: metres, y up, z toward viewer, origin = subject on slate):
 1. #include "core.h"; define  void shot_setup(float t,int landscape)  and  void shot_fx(float t,int landscape).
 2. main: core_frame(t,W,H,stdout) -> resets scene, calls shot_setup, renders, DoF, calls shot_fx, post, writes raw rgb24.
    build: gcc -O3 -march=native -ffast-math [-fopenmp] shots.c -lm ; env CORE_THREADS=1 limits cores; core_spp=1 for drafts.
 3. shot_setup: cam_set(eye,target,vfov_deg,fx,fy,focus_dist,aperture_m) (fx,fy = screen fraction where target lands, so
    landscape uses fx=.66), then Obj*o=put(T_ROCKET|T_POT|T_CHAK|T_SPARK|T_BUNDLE|T_BOX|T_TUBE|T_CUSTOM,pos,yaw,tilt,scale,var);
    optional o->spin,o->piv (local pivot),o->b,o->r (box half size/radius; tube radius,height,wall),o->par,o->glow,o->blur,
    o->dim, o->csdf/o->cmat for custom shapes. obj_rot(o,yaw,tilt,spin) re-sets rotation. Local frames: see sdo().
 4. Lights: LAMP (.i intensity, 1.8 = lit, .p,.aim,.c), RIM (aqua, .i), fire_light(pos,col,intensity,radius,shadow) with
    inverse-square falloff (intensity 0.02 lights paper well at 10 cm). EXPO = final exposure; rest_env(t,n) gives the
    .45 rest-look ramp for an n-frame shot. SAFE=0 switches the text-safe darkening off (auto on for web sizes).
 5. shot_fx (after scene; depth-tested, all closed-form in time): spark_draw(&Spark,t,expo), emitter_draw(&Emitter,t) (ids
    from seeds, birth=(i+rand)/rate, optional .mod callback edits each spark), glow(pos,radius_m,col), smoke_puff(pos,r,
    dens,seed), smoke_draw(&SmokeEm,t). hrand(seed,i,k) = stable random. HOT/GOLD/EMBER/WHITEHOT colours. Sparks are
    reflected in the slate automatically (REFL). sd_popperz(x,y)/sd_glyph(c,x,y) = 2D letter distances (cap height 1). */
#ifndef CORE_H
#define CORE_H
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#ifdef _OPENMP
#include <omp.h>
#endif
#define SI static inline
typedef struct{float x,y,z;}V;
SI V v3(float x,float y,float z){return (V){x,y,z};}
SI V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}SI V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}
SI V mul(V a,float s){return v3(a.x*s,a.y*s,a.z*s);}SI float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
SI float len(V a){return sqrtf(dot(a,a));}SI V norm(V a){return mul(a,1/(len(a)+1e-12f));}
SI V crs(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
SI V mix(V a,V b,float t){return add(mul(a,1-t),mul(b,t));}SI V had(V a,V b){return v3(a.x*b.x,a.y*b.y,a.z*b.z);}
SI float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
SI float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
SI float fr(float x){return x-floorf(x);}SI float lerp(float a,float b,float t){return a+(b-a)*t;}
SI unsigned hu(unsigned a,unsigned b){unsigned h=a*374761393u+b*668265263u+0x9e3779b9u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=0x85ebca6bu;return h^(h>>13);}
SI float h2(int x,int y){return (hu((unsigned)x,(unsigned)y)&0xffffff)/16777216.f;}
SI float hrand(unsigned seed,unsigned i,unsigned k){return (hu(hu(seed,i),k)&0xffffff)/16777216.f;}
SI float ns(float x,float y){float fx=floorf(x),fy=floorf(y);int i=(int)fx,j=(int)fy;float a=x-fx,b=y-fy;a=a*a*(3-2*a);b=b*b*(3-2*b);return (h2(i,j)*(1-a)+h2(i+1,j)*a)*(1-b)+(h2(i,j+1)*(1-a)+h2(i+1,j+1)*a)*b;}
SI float fbmn(float x,float y,int n){float s=0,a=.5f;for(int i=0;i<n;i++){s+=a*ns(x,y);x=x*2.03f+17;y=y*2.03f+5;a*=.5f;}return s;}
SI float fbm(float x,float y){return fbmn(x,y,4);}
static V HOT={1,.86f,.6f},GOLD={1,.60f,.20f},EMBER={.9f,.18f,.03f},WHITEHOT={1,.95f,.86f};
/* ---------- lettering (2D distance, cap height 1, glyph cell GADV wide) ---------- */
#define GADV .72f
SI float sdseg2(float px,float py,float ax,float ay,float bx,float by){float pax=px-ax,pay=py-ay,bax=bx-ax,bay=by-ay;float h=cl((pax*bax+pay*bay)/(bax*bax+bay*bay+1e-9f),0,1);return hypotf(pax-bax*h,pay-bay*h);}
SI float sdarcr(float px,float py,float cx,float cy,float r){if(px>=cx)return fabsf(hypotf(px-cx,py-cy)-r);return fminf(hypotf(px-cx,py-cy-r),hypotf(px-cx,py-cy+r));}
static float sd_glyph(int c,float x,float y){const float w=.095f,L=.10f,Rr=.50f,T=1-w,B=w,M=.47f;float d=1e9f;float r=(T-M)*.5f,cx=Rr-r,cy=(T+M)*.5f;
 switch(c){
 case 'P':case 'R':d=sdseg2(x,y,L,B,L,T);d=fminf(d,sdseg2(x,y,L,T,cx,T));d=fminf(d,sdseg2(x,y,L,M,cx,M));d=fminf(d,sdarcr(x,y,cx,cy,r));if(c=='R')d=fminf(d,sdseg2(x,y,cx-.03f,M,Rr,B));break;
 case 'O':{float hx=(Rr-L)*.5f,ox=(Rr+L)*.5f;float qy=fmaxf(fabsf(y-.5f)-(.5f-w-hx),0);d=fabsf(hypotf(x-ox,qy)-hx);}break;
 case 'E':d=sdseg2(x,y,L,B,L,T);d=fminf(d,sdseg2(x,y,L,T,Rr-.03f,T));d=fminf(d,sdseg2(x,y,L,.5f,Rr-.10f,.5f));d=fminf(d,sdseg2(x,y,L,B,Rr-.03f,B));break;
 case 'I':d=sdseg2(x,y,L,B,L,T);break;
 case 'N':d=sdseg2(x,y,L,B,L,T);d=fminf(d,sdseg2(x,y,L,T,Rr,B));d=fminf(d,sdseg2(x,y,Rr,B,Rr,T));break;
 case 'Z':d=sdseg2(x,y,L,T,Rr,T);d=fminf(d,sdseg2(x,y,Rr,T,L,B));d=fminf(d,sdseg2(x,y,L,B,Rr,B));break;}
 return d-w;}
/* x in [0,7*GADV], y in [0,1]; negative inside ink */
static float sd_popperz(float x,float y){ /* "PopperzIn" in small caps: P and I tall, the rest .78 high; same total width as before */
 static const char s[]="POPPERZIN";static const float k[]={1,.78f,.78f,.78f,.78f,.78f,.78f,1,.78f};static const float X[]={.02f,.70f,1.255f,1.80f,2.345f,2.85f,3.40f,3.97f,4.26f};
 float d=1e9f;for(int i=0;i<9;i++){float gx=(x-X[i]-.04f)/k[i],gy=y/k[i];if(gx<-.5f||gx>1.1f)continue;d=fminf(d,sd_glyph(s[i],gx,gy)*k[i]);}return d;}
/* ---------- scene ---------- */
enum{T_ROCKET,T_POT,T_CHAK,T_SPARK,T_BUNDLE,T_BOX,T_TUBE,T_CUSTOM};
typedef struct{V a;float sp,gl,mt;V em;float bump;}Mat;
typedef struct Obj{int ty,var;V p,piv,b;float m[9];float sc,r,par,glow,blur,dim,spin;V bc;float br;V wc;float wr;
 float(*csdf)(const struct Obj*,V,int*);void(*cmat)(const struct Obj*,V,int,Mat*);}Obj;
#define MAXO 24
static Obj OB[MAXO];static int NOB;
static void obj_rot(Obj*o,float yaw,float tilt,float spin){ /* local = Ry(spin)*Rz(tilt)*Ry(yaw)*(world-p) */
 float cy=cosf(yaw),sy=sinf(yaw),ct=cosf(tilt),st=sinf(tilt),cs=cosf(spin),sn=sinf(spin);
 float A[9]={cy,0,sy, 0,1,0, -sy,0,cy};float Bm[9]={ct,st,0, -st,ct,0, 0,0,1};float C[9]={cs,0,sn, 0,1,0, -sn,0,cs};float t[9];
 for(int i=0;i<3;i++)for(int j=0;j<3;j++){t[i*3+j]=0;for(int k=0;k<3;k++)t[i*3+j]+=Bm[i*3+k]*A[k*3+j];}
 for(int i=0;i<3;i++)for(int j=0;j<3;j++){o->m[i*3+j]=0;for(int k=0;k<3;k++)o->m[i*3+j]+=C[i*3+k]*t[k*3+j];}o->spin=spin;}
static Obj*put(int ty,V p,float yaw,float tilt,float sc,int var){Obj*o=&OB[NOB<MAXO?NOB++:MAXO-1];memset(o,0,sizeof*o);o->ty=ty;o->p=p;o->sc=sc;o->var=var;o->dim=1;o->b=v3(.05f,.05f,.05f);o->r=.002f;obj_rot(o,yaw,tilt,0);
 static const float bc[8][4]={{0,-.085f,0,.29f},{0,.05f,0,.066f},{.008f,.006f,0,.052f},{0,.15f,0,.155f},{.15f,.006f,0,.158f},{0,0,0,0},{0,0,0,0},{0,0,0,.1f}};
 o->bc=v3(bc[ty][0],bc[ty][1],bc[ty][2]);o->br=bc[ty][3];return o;}
SI V loc(const Obj*o,V p){V q=sub(p,o->p);const float*m=o->m;float s=1/o->sc;return v3((m[0]*q.x+m[1]*q.y+m[2]*q.z)*s+o->piv.x,(m[3]*q.x+m[4]*q.y+m[5]*q.z)*s+o->piv.y,(m[6]*q.x+m[7]*q.y+m[8]*q.z)*s+o->piv.z);}
SI V l2w_dir(const Obj*o,V n){const float*m=o->m;return v3(m[0]*n.x+m[3]*n.y+m[6]*n.z,m[1]*n.x+m[4]*n.y+m[7]*n.z,m[2]*n.x+m[5]*n.y+m[8]*n.z);}
SI V l2w(const Obj*o,V q){return add(o->p,mul(l2w_dir(o,sub(q,o->piv)),o->sc));}
static void obj_final(void){for(int i=0;i<NOB;i++){Obj*o=&OB[i];if(o->ty==T_BOX){o->bc=v3(0,o->b.y,0);o->br=len(o->b)+.002f;}if(o->ty==T_TUBE){o->bc=v3(0,o->b.y*.5f,0);o->br=hypotf(o->b.x,o->b.y*.5f)+.002f;}o->wc=l2w(o,o->bc);o->wr=o->br*o->sc;}}
/* ---------- shapes (local frames) ---------- */
SI float sdbox(V p,V b,float r){V d=v3(fabsf(p.x)-b.x+r,fabsf(p.y)-b.y+r,fabsf(p.z)-b.z+r);float o=len(v3(fmaxf(d.x,0),fmaxf(d.y,0),fmaxf(d.z,0)));return o+fminf(fmaxf(d.x,fmaxf(d.y,d.z)),0)-r;}
SI float sdcap(V p,V a,V b,float r){V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);return len(sub(pa,mul(ba,h)))-r;}
SI float sdcyl(float rr,float y,float r,float y0,float y1,float rnd){float dr=rr-r+rnd,dy=fmaxf(y0-y,y-y1)+rnd;return fminf(fmaxf(dr,dy),0)+hypotf(fmaxf(dr,0),fmaxf(dy,0))-rnd;}
/* ROCKET: body axis +y, base y=0, top y=.14, cone to y=.19; stick at -x from y=-.335 to .115; fuse hangs below base. parts 0 body 1 cone 2 stick 3 twine 4 end plug
   POT: cone base on y=0, 9 cm tall, fuse on top.  CHAK: disc flat on y=0, radius 3.5 cm, fuse at +x rim.
   SPARK: wire along +y, 0..30 cm, coating from 10 cm up; par = burnt fraction from the top, glow = hot wire.
   BUNDLE: six sparklers lying along +x (0..30 cm) with a paper band.  BOX: half size b, corner r, sits on y=0.
   TUBE: b.x radius, b.y height, b.z wall, open top, base on y=0. */
static float sdo(const Obj*o,V q,int*part){int ty=o->ty;float d=1e9f,e;*part=0;
 switch(ty){
 case T_ROCKET:{float bd=sdcap(q,v3(-.004f,-.36f,0),v3(-.004f,.185f,0),.027f);if(bd>.02f)return bd;
  float rr=hypotf(q.x,q.z);float ang=atan2f(q.z,q.x);
  float wr=.0002f*sinf(q.y*310+ang*2)+.00015f*sinf(ang*9+q.y*120);
  d=sdcyl(rr,q.y,.016f+wr,.0f,.14f,.0012f);
  /* crimped tissue end + clay plug */
  e=sdcyl(rr,q.y,.0125f,-.0012f,.004f,.0008f);if(e<d){d=e;*part=4;}
  float t=(q.y-.137f)/.053f;float cr=.0192f*(1-t)+.0006f;e=fmaxf((rr-cr)*.93f,fmaxf(.137f-q.y,q.y-.189f))-.0004f;if(e<d){d=e;*part=1;}
  e=sdbox(sub(q,v3(-.0192f,-.110f,0)),v3(.0028f,.225f,.0028f),.0007f);if(e<d){d=e;*part=2;}
  /* twine bindings round body and stick */
  for(int k=0;k<2;k++){float yy=k?.108f:.014f;V c=v3(-.0025f,yy,0);float qx=(q.x-c.x)*.92f,qz=q.z;float ring=hypotf(hypotf(qx,qz)-.0178f,q.y-yy+.0012f*sinf(ang*1.0f+k))-.0010f;if(ring<d){d=ring;*part=3;}}
  e=fminf(sdcap(q,v3(.004f,.002f,.003f),v3(.009f,-.020f,.009f),.0012f),sdcap(q,v3(.009f,-.020f,.009f),v3(.004f,-.044f,.013f),.0012f));if(e<d){d=e;*part=3;}
 }break;
 case T_POT:{float h=.09f;float rr=hypotf(q.x,q.z);float t=cl(q.y/h,0,1);float ang=atan2f(q.z,q.x);float R0=.036f*(1-t)+.009f*t+.00018f*sinf(ang*11+q.y*260)+.00012f*sinf(q.y*520-ang*3);
  d=fmaxf((rr-R0)*.955f,fmaxf(-q.y,q.y-h)-.0000f)-.0006f;
  e=sdcyl(rr,q.y,.0062f,h-.002f,h+.0025f,.001f);if(e<d){d=e;*part=4;}
  e=fminf(sdcap(q,v3(0,h,0),v3(.003f,h+.011f,.002f),.0011f),sdcap(q,v3(.003f,h+.011f,.002f),v3(.009f,h+.019f,-.001f),.0011f));if(e<d){d=e;*part=3;}
 }break;
 case T_CHAK:{float Rr=.035f;float rr=hypotf(q.x,q.z);float a=atan2f(q.z,q.x);float s=rr/.0044f-a/(2*(float)M_PI);float bump=.0017f*(.5f-.5f*cosf(2*(float)M_PI*s));if(rr<.0128f)bump=.0019f;
  d=fmaxf(rr-Rr,fabsf(q.y-.0048f)-(.0030f+bump))*.62f;
  if(o->blur<.05f){e=fminf(sdcap(q,v3(Rr-.003f,.005f,0),v3(Rr+.008f,.0045f,.008f),.0010f),sdcap(q,v3(Rr+.008f,.0045f,.008f),v3(Rr+.019f,.0012f,.011f),.0010f));if(e<d){d=e;*part=3;}}
 }break;
 case T_SPARK:{float rr=hypotf(q.x,q.z);float bd=sdcyl(rr,q.y,.004f,0,.30f,0);if(bd>.006f)return bd;d=sdcyl(rr,q.y,.0008f,0,.30f,.0003f);float yb=.30f-o->par*.20f;
  float rc=.0021f+.0005f*ns(q.y*900,atan2f(q.z,q.x)*2.2f)+.0003f*ns(q.y*2600,7);if(q.y>yb)rc=.0012f+.0004f*ns(q.y*1500,3);
  e=sdcyl(rr,q.y,rc,.10f,.299f,.0006f)*.7f;if(e<d){d=e;*part=1;}
 }break;
 case T_BUNDLE:{float bd=sdcap(q,v3(0,.006f,0),v3(.30f,.006f,0),.016f);if(bd>.01f)return bd;
  for(int k=0;k<6;k++){float z=(k%3-1)*.0052f+(k/3)*.0026f,y=.0025f+(k/3)*.0046f,x0=(k*37%5)*.003f;e=sdcap(q,v3(x0,y-.0012f,z),v3(x0+.30f,y-.0012f,z),.0008f);if(e<d){d=e;*part=0;}
   e=sdcap(q,v3(x0+.10f,y,z),v3(x0+.297f,y,z),.0021f+.0004f*ns(q.x*900,k*3.1f))*.8f;if(e<d){d=e;*part=1;}}
  e=sdbox(sub(q,v3(.19f,.0052f,.0013f)),v3(.022f,.0058f,.0098f),.003f);e=fmaxf(e,-(sdbox(sub(q,v3(.19f,.0052f,.0013f)),v3(.03f,.0052f,.0092f),.003f)));if(e<d){d=e;*part=2;}
 }break;
 case T_BOX:d=sdbox(sub(q,v3(0,o->b.y,0)),o->b,o->r);break;
 case T_TUBE:{float rr=hypotf(q.x,q.z);float w=o->b.z*.5f;float dr=fabsf(rr-(o->b.x-w))-w,dy=fmaxf(-q.y,q.y-o->b.y);d=fminf(fmaxf(dr,dy),0)+hypotf(fmaxf(dr,0),fmaxf(dy,0))-.0003f;e=sdcyl(rr,q.y,o->b.x-w,0,o->b.y*.82f,0);if(e<d){d=e;*part=1;}}break;
 case T_CUSTOM:if(o->csdf)d=o->csdf(o,q,part);break;}
 return d;}
/* ---------- materials ---------- */
static V C_RED={.62f,.045f,.035f},C_YEL={.86f,.56f,.07f},C_GRN={.03f,.27f,.15f},C_BLU={.05f,.14f,.42f},C_PAP={.80f,.74f,.60f},C_KRA={.50f,.36f,.22f},C_FOIL={.85f,.62f,.24f},C_INK={.05f,.04f,.05f},C_PNK={.72f,.12f,.30f},C_CLAY={.42f,.30f,.22f},C_TWINE={.46f,.38f,.24f};
/* paper fibre tint and print wear, u,w in metres on the sheet */
static V paper_tex(V base,float u,float w){float f1=fbmn(u*1100,w*260,3),f2=fbmn(u*240+7,w*1500+3,3),bl=fbmn(u*70+3,w*70,3);return mul(base,.80f+.13f*f1+.11f*f2+.14f*(bl-.5f));}
static float INK_WEAR=1;
static float print_wear(float u,float w){float a=fbmn(u*210+9,w*210+4,4);float b=fbmn(u*900,w*900,2);return INK_WEAR*(ss(.64f,.74f,a)*(.5f+.5f*b)+.15f*ss(.72f,.80f,b));}
static V ink(V under,V inkc,float cov,float u,float w){float k=cov*(1-.85f*cl(print_wear(u,w),0,1))*(.86f+.14f*ns(u*1700,w*1700));return mix(under,inkc,k);}
static void mat_twine(V q,Mat*m){float tw=fr(dot(q,v3(610,870,450)));float f=ns(q.x*2500+q.z*900,q.y*2500);m->a=mul(C_TWINE,(.55f+.5f*ss(.0f,.5f,tw)*ss(1,.5f,tw))*(.8f+.4f*f));m->sp=.02f;m->gl=8;m->bump=.25f;}
static void mat_card(V q,V n,Mat*m,V base){float u=fabsf(n.y)>.7f?q.x:(fabsf(n.x)>.7f?q.z:q.x),w=fabsf(n.y)>.7f?q.z:q.y;m->a=paper_tex(base,u,w);m->sp=.04f;m->gl=12;m->bump=.10f;}
static void mat_obj(const Obj*o,V q,V nl,int part,Mat*m){int ty=o->ty,var=o->var;m->a=C_PAP;m->sp=.045f;m->gl=14;m->mt=0;m->em=v3(0,0,0);m->bump=.12f;
 if(ty==T_CUSTOM){if(o->cmat)o->cmat(o,q,part,m);return;}
 if(part==3&&ty!=T_SPARK&&ty!=T_BUNDLE){mat_twine(q,m);return;}
 switch(ty){
 case T_ROCKET:{float ang=atan2f(q.z,q.x);float R0=.016f;float u=ang*R0;
  if(part==2){float g=fbmn(q.y*40,q.z*2600+q.x*1300,4),g2=ns(q.y*14,3);m->a=mul(v3(.62f,.47f,.27f),.62f+.55f*g+.12f*g2);if(fr(q.y*7.3f+.3f)<.018f)m->a=mul(m->a,.55f);m->sp=.05f;m->gl=10;m->bump=.2f;return;}
  if(part==4){m->a=mul(C_CLAY,.7f+.6f*fbm(q.x*900,q.z*900));m->sp=.01f;m->bump=.4f;return;}
  if(part==1){float cu=ang*.012f;V c=var%2?C_GRN:C_YEL;float seam=fabsf(ang-1.9f);c=paper_tex(c,cu,q.y);float tip=ss(.176f,.19f,q.y);c=mix(c,mul(c,.5f),tip*.6f);if(seam<.05f)c=mul(c,.62f);float st=fr(ang*6/(2*(float)M_PI)+q.y*9);if(st<.12f)c=ink(c,C_RED,1,cu,q.y);m->a=c;m->sp=.10f;m->gl=30;m->bump=.10f;return;}
  /* body wrap: seam at ang 2.3, label strip centred ang 0 running along the axis */
  float sd=ang-2.3f;float yo=sd>0&&sd<.8f?.0016f:0;float y=q.y+yo;V base=var%2?C_BLU:C_RED;V c=paper_tex(base,u,y);
  float yn=y/.14f;
  if(yn>.80f){V b2=paper_tex(C_YEL,u,y);float sx=fr(yn*22),sa=fr(ang*5/(float)M_PI+floorf(yn*22)*.5f);float dd=hypotf((sx-.5f)*.9f,sa-.5f);c=ink(b2,base,ss(.30f,.26f,dd),u,y);}
  else if(yn<.16f){V b2=paper_tex(C_GRN,u,y);float tri=fabsf(fr(ang*8/(2*(float)M_PI))-.5f)*2;c=ink(b2,C_YEL,ss(.02f,.0f,yn/.16f-.25f-.5f*tri),u,y);}
  else{float st=fr(ang*3/(float)M_PI+yn*2.2f);c=ink(c,C_YEL,ss(.06f,.045f,fabsf(st-.5f))*.9f,u,y);}
  if(fabsf(yn-.80f)<.012f||fabsf(yn-.16f)<.012f)c=ink(c,C_INK,.9f,u,y);
  /* label */
  float la=ang;if(fabsf(la)<.62f&&yn>.17f&&yn<.745f){V lb=paper_tex(v3(.84f,.78f,.62f),u+1,y);float bx=fminf(.62f-fabsf(la),fminf(yn-.17f,.745f-yn)*8.7f);
   float tx=(y-.0295f)/.0139f,tyy=.5f+la/.87f;float dg=sd_popperz(tx,tyy);float cov=ss(.03f,-.03f,dg);INK_WEAR=.35f;V c2=ink(lb,var%2?C_BLU:v3(.50f,.03f,.03f),cov,u+1,y);INK_WEAR=1;
   if(bx>.04f&&bx<.075f)c2=ink(c2,C_FOIL,.9f,u,y);c=c2;m->sp=.05f;}
  if(yn<.03f||yn>.972f){c=paper_tex(C_KRA,u,y*3);}
  if(sd>-.004f/R0*.2f&&sd<.05f)c=mul(c,.55f+.45f*ss(0,.05f,sd));
  m->a=c;m->sp=.07f;m->gl=22;m->bump=.14f;}break;
 case T_POT:{float h=.09f;float t=q.y/h;float ang=atan2f(q.z,q.x);float R0=.036f*(1-t)+.009f*t;float u=ang*R0;float sd=ang-2.4f;
  if(part==4){m->a=mul(C_CLAY,.6f+.7f*fbm(q.x*1200,q.z*1200));m->sp=.01f;m->bump=.5f;return;}
  if(q.y<.0012f){m->a=mul(C_CLAY,.6f+.5f*fbm(q.x*400,q.z*400));m->sp=.01f;return;}
  V c;float tri=fabsf(fr(ang*9/(2*(float)M_PI))-.5f)*2;
  if(t<.06f){c=paper_tex(C_FOIL,u,q.y);m->mt=.8f;m->sp=.7f;m->gl=26;m->a=mul(c,.8f+.4f*ns(ang*60,q.y*900));m->bump=.3f;return;}
  if(t<.40f){V b=paper_tex(var%2?C_BLU:C_RED,u,q.y);float z=(t-.06f)/.34f;c=ink(b,C_YEL,ss(.03f,-.03f,z-.25f-.55f*tri)+ss(.03f,-.0f,fabsf(z-.47f-.55f*tri)-.05f)*.0f,u,q.y);}
  else if(t<.60f){V lb=paper_tex(v3(.84f,.78f,.62f),u,q.y);float z=(t-.40f)/.20f;float capm=.0085f;float tx=-ang*R0/capm+2.52f,tyy=(q.y-(.50f*h-capm*.5f))/capm;float dg=1e9f;if(tx>-.2f&&tx<5.3f)dg=sd_popperz(tx,tyy);
   INK_WEAR=.35f;c=ink(lb,var%2?C_BLU:v3(.50f,.03f,.03f),ss(.035f,-.035f,dg),u,q.y);INK_WEAR=1;if(fabsf(z-.5f)>.40f)c=ink(c,C_INK,.85f,u,q.y);
   /* small star ornaments on the back of the band */
   if(fabsf(ang)>1.6f){float sx=fr(ang*4/(float)M_PI)-.5f,sy=z-.5f;c=ink(c,C_RED,ss(.16f,.12f,fabsf(sx)*.9f+fabsf(sy)),u,q.y);}}
  else if(t<.93f){V b=paper_tex(C_GRN,u,q.y);float z=(t-.60f)/.33f;float row=floorf(z*5);float sx=fr(ang*(7-row)/(float)M_PI+row*.5f)-.5f,sy=fr(z*5)-.5f;float rs=R0*(float)M_PI/(7-row),hs=.33f*h/5;c=ink(b,C_YEL,ss(.0021f,.0015f,hypotf(sx*rs,sy*hs)),u,q.y);}
  else c=paper_tex(C_KRA,u,q.y);
  if(sd>-.02f&&sd<.07f)c=mul(c,.55f+.45f*ss(0,.07f,sd));
  m->a=c;m->sp=.07f;m->gl=22;m->bump=.14f;}break;
 case T_CHAK:{float rr=hypotf(q.x,q.z);float ang0=atan2f(q.z,q.x);int K=o->blur>.02f?9:1;V acc=v3(0,0,0);
  for(int k=0;k<K;k++){float ang=ang0+(K>1?o->blur*((k+.5f)/K-.5f):0);float qx=rr*cosf(ang),qz=rr*sinf(ang);V c;
   if(rr<.0128f&&nl.y>.3f){V lb=paper_tex(var%2?C_YEL:v3(.84f,.78f,.62f),qx,qz);float capm=.0040f;float dg=sd_popperz(qx/capm+2.52f,qz/-capm+.5f);INK_WEAR=.35f;c=ink(lb,v3(.50f,.03f,.03f),ss(.06f,-.06f,dg),qx,qz);INK_WEAR=1;if(rr>.0112f)c=ink(c,C_RED,.9f,qx,qz);}
   else{float a2=ang<0?ang+2*(float)M_PI:ang;float s=rr/.0044f-ang/(2*(float)M_PI);float ring=floorf(s);float nn=ring+ang/(2*(float)M_PI)+1;float along=3.1416f*.0044f*nn*nn;(void)a2;
    V pc=paper_tex(var%3==0?v3(.70f,.62f,.50f):var%3==1?v3(.66f,.50f,.56f):v3(.56f,.64f,.50f),along,rr*3);
    float st=fr(along/.011f+ring*.37f);c=ink(pc,C_RED,ss(.0f,.03f,st)*ss(.26f,.23f,st),along,rr);c=ink(c,C_BLU,ss(.30f,.32f,st)*ss(.38f,.36f,st),along,rr);
    float cv=.5f-.5f*cosf(2*(float)M_PI*s);c=mul(c,.42f+.58f*cv);if(nl.y<.3f)c=mul(c,.8f);}
   acc=add(acc,c);}
  m->a=mul(acc,1.f/K);m->sp=.05f;m->gl=14;m->bump=o->blur>.02f?.02f:.14f;}break;
 case T_SPARK:case T_BUNDLE:{float yy=ty==T_SPARK?q.y:q.x;
  if(part==2){m->a=paper_tex(C_RED,q.x,q.z+q.y);float dg=sd_popperz((q.x-.171f)/.0075f*1.0f,(q.z+.0045f)/.0075f*-1+1.0f);if(nl.y>.5f)m->a=ink(m->a,C_YEL,ss(.05f,-.05f,dg),q.x,q.z);m->sp=.08f;m->gl=20;return;}
  if(part==1){float g=ns(yy*1800,(q.z+q.x)*1800),g2=ns(yy*500,q.z*700+3);V c=mul(v3(.20f,.20f,.205f),.45f+.6f*g+.4f*g2);m->sp=.25f*g;m->gl=30;m->bump=.5f;
   if(ty==T_SPARK){float yb=.30f-o->par*.20f;if(q.y>yb){c=mul(v3(.07f,.065f,.06f),.5f+g);float hot=expf(-(q.y-yb)/.014f)*o->glow;m->em=mul(v3(1,.33f,.06f),hot*1.6f);m->sp=.02f;}}
   m->a=c;return;}
  m->a=mul(v3(.50f,.50f,.52f),.8f+.3f*ns(yy*900,3));m->mt=1;m->sp=.7f;m->gl=40;m->bump=.02f;}break;
 case T_BOX:{V base=var==0?C_KRA:var==2?v3(.80f,.78f,.72f):var==3?v3(.05f,.05f,.055f):C_RED;mat_card(q,nl,m,base);if(var==3){m->sp=.25f;m->gl=40;}
  if(var==1){float u,w,hu_,hw;if(fabsf(nl.y)>.7f){u=q.x;w=-q.z;hu_=o->b.x;hw=o->b.z;}else if(fabsf(nl.z)>.7f){u=nl.z>0?q.x:-q.x;w=q.y-o->b.y;hu_=o->b.x;hw=o->b.y;}else{u=nl.x>0?-q.z:q.z;w=q.y-o->b.y;hu_=o->b.z;hw=o->b.y;}
   float capm=fminf(hw*.62f,hu_*2*.80f/5.04f);if(fabsf(w)<capm*.95f){V lb=paper_tex(v3(.84f,.78f,.62f),u,w);float dg=1e9f;float tx=u/capm+2.52f;if(tx>-.3f&&tx<5.4f)dg=sd_popperz(tx,w/capm+.5f);INK_WEAR=.35f;m->a=ink(lb,v3(.50f,.03f,.03f),ss(.04f,-.04f,dg),u,w);INK_WEAR=1;if(fabsf(w)>capm*.86f)m->a=ink(m->a,C_FOIL,.9f,u,w);}
   else{float st=fr((u+w)*90);m->a=ink(m->a,C_YEL,ss(.07f,.05f,fabsf(st-.5f))*.9f,u,w);}m->sp=.07f;m->gl=22;}}break;
 case T_TUBE:{float ang=atan2f(q.z,q.x);float rr=hypotf(q.x,q.z);float u=ang*o->b.x;
  if(part==1){m->a=mul(C_CLAY,.25f+.3f*fbm(q.x*900,q.z*900));m->sp=.01f;return;}
  if(nl.y>.6f||rr<o->b.x-o->b.z*.5f){float lay=fr(rr/.0007f);m->a=mul(C_KRA,(.6f+.3f*lay)*(.8f+.4f*ns(ang*40,rr*3000)));m->sp=.02f;return;}
  V pal[4]={C_RED,C_GRN,C_BLU,C_YEL};V c=paper_tex(var<0?C_KRA:pal[var&3],u,q.y);float st=fr(ang/(2*(float)M_PI)+q.y*14);if(var>=0)c=ink(c,pal[(var+3)&3],ss(.04f,.03f,fabsf(st-.5f)),u,q.y);
  if(fabsf(ang-2.2f)<.05f)c=mul(c,.6f);m->a=c;m->sp=.06f;m->gl=20;}break;}
 m->a=mul(m->a,o->dim);}
/* ---------- camera, lights, buffers ---------- */
typedef struct{V eye,F,R,U;float foc,fx,fy,zf,ap;}Cam;static Cam CAM;
static int CW,CH,CNP,CQW,CQH;static float PXS=1;static float*IM,*ZB,*FXB,*SMK,*COC;static signed char*IDB;
static void cam_set(V eye,V tgt,float vfov,float fx,float fy,float focus,float ap){CAM.eye=eye;CAM.F=norm(sub(tgt,eye));CAM.R=norm(crs(CAM.F,v3(0,1,0)));CAM.U=crs(CAM.R,CAM.F);CAM.foc=CH*.5f/tanf(vfov*.5f*(float)M_PI/180);CAM.fx=fx;CAM.fy=fy;CAM.zf=focus>0?focus:len(sub(tgt,eye));CAM.ap=ap;}
SI int proj(V p,float*x,float*y,float*z){V d=sub(p,CAM.eye);*z=dot(d,CAM.F);if(*z<.02f)return 0;*x=CW*CAM.fx+CAM.foc*dot(d,CAM.R)/ *z;*y=CH*CAM.fy-CAM.foc*dot(d,CAM.U)/ *z;return 1;}
SI V ray_dir(float x,float y){return norm(add(CAM.F,add(mul(CAM.R,(x-CW*CAM.fx)/CAM.foc),mul(CAM.U,-(y-CH*CAM.fy)/CAM.foc))));}
typedef struct{V p,c;float i,r;int sh;}FireL;static FireL FLT[12];static int NFL;
static void fire_light(V p,V c,float i,float r,int shadow){if(NFL<12&&i>1e-6f)FLT[NFL++]=(FireL){p,c,i,r,shadow};}
static struct{V p,aim,c;float i,inner,outer,k;}LAMP;static struct{V d,c;float i;}RIM;static V AMBC;static float EXPO=1,REFL=1,GRAIN=1,BLOOM=1,HAZE=1;static int SAFE=-1,core_spp=3;static float FRAME_T;
static float rest_env(float t,float n){float a=ss(0,3,t),b=ss(n-1,n-4,t);return .45f+.55f*a*b;}
static void scene_reset(void){NOB=0;NFL=0;LAMP.p=v3(.55f,1.05f,.75f);LAMP.aim=v3(0,.04f,0);LAMP.c=v3(1,.80f,.58f);LAMP.i=1.8f;LAMP.inner=.9975f;LAMP.outer=.955f;LAMP.k=9;
 RIM.d=norm(v3(-.75f,.42f,-.52f));RIM.c=v3(.50f,.93f,.88f);RIM.i=.22f;AMBC=v3(.006f,.008f,.011f);EXPO=1;}
/* ---------- distance queries ---------- */
static float scene_sdf(V p,unsigned mask,int*hit){float d=1e9f;*hit=-1;for(int i=0;i<NOB;i++){if(!(mask>>i&1))continue;const Obj*o=&OB[i];float bd=len(sub(p,o->wc))-o->wr;if(bd>d)continue;if(bd>.03f){d=bd;*hit=-2;continue;}int pt;float e=sdo(o,loc(o,p),&pt)*o->sc;if(e<d){d=e;*hit=i;}}return d;}
SI unsigned ray_mask(V ro,V rd,float maxt,float pad,float*tn,float*tf){unsigned m=0;float a=1e9f,b=0;for(int i=0;i<NOB;i++){V oc=sub(ro,OB[i].wc);float r=OB[i].wr+pad;float bb=dot(oc,rd),cc=dot(oc,oc)-r*r;float disc=bb*bb-cc;if(disc<=0)continue;float s=sqrtf(disc);float t1=-bb+s,t0=-bb-s;if(t1<0||t0>maxt)continue;m|=1u<<i;if(t0<a)a=t0;if(t1>b)b=t1;}if(tn)*tn=fmaxf(a,0);if(tf)*tf=b;return m;}
static float shadow(V p,V l,float maxd,float k){float tn,tf;unsigned m=ray_mask(p,l,maxd,.02f,&tn,&tf);if(!m)return 1;float r=1,t=fmaxf(tn,.0015f);tf=fminf(tf,maxd);int h;for(int i=0;i<40&&t<tf;i++){float d=scene_sdf(add(p,mul(l,t)),m,&h);if(d<.00015f)return 0;r=fminf(r,k*d/t);if(r<.02f)return 0;t+=cl(d,.0015f,.08f);}return ss(0,1,r);}
static float occl(V p,V n,int isfloor){unsigned m=0;for(int i=0;i<NOB;i++)if(len(sub(p,OB[i].wc))<OB[i].wr+.06f)m|=1u<<i;float ao=1;int h;
 for(int k=0;k<3;k++){float hh=isfloor?(.004f+.012f*k*k):(.003f+.008f*k*k);V q=add(p,mul(n,hh));float d=m?scene_sdf(q,m,&h):1e9f;if(!isfloor)d=fminf(d,q.y);ao*=.42f+.58f*cl(d/hh,0,1);}return ao;}
/* ---------- shading ---------- */
SI float specf(V n,V l,V vd,float gl){V hv=norm(add(l,vd));return (gl+8)*.0398f*powf(fmaxf(dot(n,hv),0),gl);}
static V lighting(V p,V n,V vd,const Mat*m,float ao,int isfloor){V dif=mul(AMBC,ao*(.6f+.4f*n.y)),spc=v3(0,0,0);V ps=add(p,mul(n,.0009f));
 {V d=sub(LAMP.p,p);float dd=dot(d,d),dl=sqrtf(dd);V l=mul(d,1/dl);float ndl=dot(n,l);if(ndl>0&&LAMP.i>0){V ax=norm(sub(LAMP.aim,LAMP.p));float sp=ss(LAMP.outer,LAMP.inner,-dot(l,ax));sp=sp*sp;if(sp>.0005f){float sh=shadow(ps,l,dl,LAMP.k);float w=LAMP.i*sp*sh/dd;dif=add(dif,mul(LAMP.c,w*ndl));spc=add(spc,mul(LAMP.c,w*ndl*specf(n,l,vd,m->gl)));}}}
 if(RIM.i>0){float ndl=dot(n,RIM.d);float w=RIM.i*(isfloor?.35f:1)*ao;if(ndl>0){dif=add(dif,mul(RIM.c,w*ndl));spc=add(spc,mul(RIM.c,w*ndl*specf(n,RIM.d,vd,m->gl)));}
  if(!isfloor){float fz=powf(1-fmaxf(dot(n,vd),0),3);float back=fmaxf(dot(n,RIM.d)+.3f,0);dif=add(dif,mul(RIM.c,RIM.i*.5f*fz*back*ao));}}
 for(int i=0;i<NFL;i++){const FireL*f=&FLT[i];V d=sub(f->p,p);float dd=dot(d,d);float dl=sqrtf(dd);V l=mul(d,1/dl);float ndl=dot(n,l);if(!isfloor)ndl=ndl*.85f+.15f;if(ndl<=0)continue;float w=f->i/(dd+f->r*f->r);if(w<2e-4f)continue;
  float sh=f->sh?shadow(ps,l,fmaxf(dl-f->r,0.001f),f->r>0?fminf(dl/f->r*.7f,24):16):1;if(!f->sh)sh=.35f+.65f*ao;dif=add(dif,mul(f->c,w*ndl*sh));spc=add(spc,mul(f->c,w*ndl*sh*specf(n,l,vd,m->gl)));}
 float F=m->sp+(1-m->sp)*powf(1-fmaxf(dot(n,vd),0),5)*(isfloor?.55f:.25f);
 V col=mul(had(m->a,dif),1-.75f*m->mt);float sw=m->mt>0?lerp(F,1,m->mt):F;col=add(col,mul(had(spc,m->mt>0?mix(v3(1,1,1),m->a,m->mt):v3(1,1,1)),sw));col=add(col,m->em);
 return v3(fmaxf(col.x,0),fmaxf(col.y,0),fmaxf(col.z,0));}
/* slate floor */
static V sky(V rd){float hz=expf(-fmaxf(rd.y,0)*7);return mul(v3(.0030f,.0040f,.0056f),HAZE*(.25f+hz));}
SI float slate_a(float x,float z){float w=ns(x*9,z*9),w2=ns(x*37+5,z*31);return fbmn(x*3.2f+3+.7f*w+.22f*w2,z*8.5f+9+.25f*w2,4)*5.5f;}
SI float slate_m(float x,float z){float m=fbmn(x*6.5f+20,z*5.5f+5,3);float c=ns(x*55+9,z*23+2);return ss(.44f,.60f,m)*ss(.25f,.55f,c);}
SI float slate_h(float x,float z){float lv=slate_a(x,z);float f=lv-floorf(lv);float terr=(ss(0,.16f,f)-f)*slate_m(x,z);return terr*.00042f+fbmn(x*60,z*95,3)*.00085f+fbmn(x*260,z*300,2)*.00020f;}
static V shade_floor(V p,V vd,float t){float foot=t/CAM.foc/fmaxf(vd.y,.03f);float bs=1/(1+foot*foot/(.004f*.004f));
 float e=fmaxf(.0007f,foot*.7f);float h0=slate_h(p.x,p.z),hx=slate_h(p.x+e,p.z),hz=slate_h(p.x,p.z+e);float mic=bs*.5f;V n=norm(v3(-(hx-h0)/e*bs+(ns(p.x*2300,p.z*2300)-.5f)*.10f*mic,1,-(hz-h0)/e*bs+(ns(p.x*2300+31,p.z*2300+7)-.5f)*.10f*mic));
 float a=slate_a(p.x,p.z);float lv=floorf(a);float tone=.86f+.24f*h2((int)lv,77)+.40f*(fbmn(p.x*3,p.z*3,3)-.5f)+.30f*(fbmn(p.x*40,p.z*160,3)-.5f)*bs;float gr=ns(p.x*900,p.z*900)*bs+.5f*(1-bs);
 Mat m={0};m.a=mul(v3(.034f,.038f,.041f),tone*(.82f+.36f*gr));float edge=ss(.10f,.0f,a-lv)*bs*slate_m(p.x,p.z);m.a=mul(m.a,1-.10f*edge);m.sp=.045f+.05f*edge;
 float dust=ss(.55f,.8f,fbmn(p.x*5+40,p.z*5,3));m.a=add(m.a,mul(v3(.012f,.011f,.010f),dust));
 m.gl=24+40*ns(p.x*13,p.z*13);m.sp+=.03f*ss(.6f,.9f,ns(p.x*1500,p.z*1500))*bs;float ao=occl(p,v3(0,1,0),1);V c=lighting(p,n,vd,&m,ao,1);
 float dist=hypotf(p.x,p.z);float fog=expf(-dist*dist/(1.5f*1.5f));return mix(sky(v3(-vd.x,0,-vd.z)),c,fog);}
static V trace(V ro,V rd,float px,float*zout,int*id,float*nearm){float tfl=rd.y<-1e-4f?-ro.y/rd.y:1e9f;float tn,tf;unsigned m=ray_mask(ro,rd,tfl,px*2,&tn,&tf);*nearm=1e9f;
 if(m){float t=tn;tf=fminf(tf,tfl);int h=-1;for(int s=0;s<110&&t<tf;s++){V p=add(ro,mul(rd,t));float d=scene_sdf(p,m,&h);float nm=d/(t*px+1e-6f);if(h>=0&&nm<*nearm)*nearm=nm;
   if(d<.00009f+t*px*.35f&&h>=0){const Obj*o=&OB[h];V q=loc(o,p);int part,pp;sdo(o,q,&part);float e=fmaxf(.00025f,t*px*.6f)/o->sc;
    float d1=sdo(o,add(q,v3(e,-e,-e)),&pp),d2=sdo(o,add(q,v3(-e,-e,e)),&pp),d3=sdo(o,add(q,v3(-e,e,-e)),&pp),d4=sdo(o,add(q,v3(e,e,e)),&pp);
    V nl=norm(v3(d1-d2-d3+d4,-d1-d2+d3+d4,-d1+d2-d3+d4));Mat mt;mat_obj(o,q,nl,part,&mt);
    if(mt.bump>0){float sc=mt.bump;float bx=fbmn(q.x*700+q.z*420,q.y*700,3)-.5f,by=fbmn(q.z*700+9,q.y*640+q.x*380,3)-.5f,bz=fbmn(q.x*150+q.y*90,q.z*150+q.y*120,3)-.5f;nl=norm(add(nl,v3((bx+bz)*sc,by*sc*.6f,(by-bz)*sc)));}
    V n=l2w_dir(o,nl);V vd=mul(rd,-1);if(dot(n,vd)<0)n=norm(add(n,mul(vd,-dot(n,vd)*1.02f)));float ao=occl(p,n,0);*zout=t;*id=h+1;return lighting(p,n,vd,&mt,ao,0);}
   t+=d*.92f;}}
 if(tfl<50){V p=add(ro,mul(rd,tfl));*zout=tfl;*id=0;return shade_floor(p,mul(rd,-1),tfl);}
 *zout=1e9f;*id=-1;return sky(rd);}
/* ---------- render + depth of field ---------- */
static void core_alloc(int W,int H){CW=W;CH=H;CNP=W*H;CQW=(W+3)/4;CQH=(H+3)/4;PXS=sqrtf(W*(float)H/(540.f*960.f));IM=calloc(CNP*3,4);ZB=calloc(CNP,4);FXB=calloc(CNP*3,4);COC=calloc(CNP,4);IDB=calloc(CNP,1);SMK=calloc(CQW*CQH*4,4);}
static void core_render(void){obj_final();float px=1/CAM.foc;float cmax=CW*.05f;
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<CH;j++)for(int i=0;i<CW;i++){int k=j*CW+i;float z,nm;int id;float rot=h2(i,j);V c=trace(CAM.eye,ray_dir(i+.5f,j+.5f),px,&z,&id,&nm);int n=1;
  if((id>0||nm<2.5f)&&core_spp>1){static const float jx[6]={.5f,.2f,.8f,.35f,.65f,.1f},jy[6]={.5f,.75f,.25f,.15f,.85f,.45f};float zs=z;int ids=id;
   for(int s=1;s<core_spp&&s<6;s++){float z2,n2;int i2;V c2=trace(CAM.eye,ray_dir(i+fr(jx[s]+rot),j+fr(jy[s]+rot*1.7f)),px,&z2,&i2,&n2);c=add(c,c2);n++;if(z2<zs){zs=z2;ids=i2;}}
   c=mul(c,1.f/n);if(id<=0&&ids>0&&n>1){/* keep floor depth for mostly-floor pixels */}else{z=zs;id=ids;}}
  IM[k*3]=c.x;IM[k*3+1]=c.y;IM[k*3+2]=c.z;ZB[k]=z;IDB[k]=(signed char)id;
  float zz=fminf(z,60);V pd=ray_dir(i+.5f,j+.5f);float zc=zz*dot(pd,CAM.F);float co=CAM.ap*CAM.foc*fabsf(zc-CAM.zf)/(zc*CAM.zf);COC[k]=fminf(co,cmax);}
 if(CAM.ap<=0)return;
 /* near-field reach map at quarter res */
 float*nr=calloc(CQW*CQH,4),*n2=calloc(CQW*CQH,4);float gmax=0;for(int k=0;k<CNP;k++){int q=(k/CW/4)*CQW+(k%CW)/4;if(COC[k]>nr[q])nr[q]=COC[k];if(COC[k]>gmax)gmax=COC[k];}
 if(gmax<.7f){free(nr);free(n2);return;}
 int rad=(int)ceilf(gmax/4)+1;for(int j=0;j<CQH;j++)for(int i=0;i<CQW;i++){float mx=0;for(int d=-rad;d<=rad;d++){int x=i+d;if(x<0||x>=CQW)continue;float c=nr[j*CQW+x];if(c>=abs(d)*4-4&&c>mx)mx=c;}n2[j*CQW+i]=mx;}
 for(int j=0;j<CQH;j++)for(int i=0;i<CQW;i++){float mx=0;for(int d=-rad;d<=rad;d++){int y=j+d;if(y<0||y>=CQH)continue;float c=n2[y*CQW+i];if(c>=abs(d)*4-4&&c>mx)mx=c;}nr[j*CQW+i]=mx;}
 float*out=malloc(CNP*12);
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<CH;j++)for(int i=0;i<CW;i++){int k=j*CW+i;float c0=COC[k];float R=nr[(j/4)*CQW+i/4];float*o=out+k*3;if(R<.6f&&c0<.6f){o[0]=IM[k*3];o[1]=IM[k*3+1];o[2]=IM[k*3+2];continue;}
  float rot=h2(i*3+1,j*7+5)*6.2832f;
  /* self layer: gather inside own circle */
  float sr=0,sg=0,sb=0,sw=0;{int N=c0<1.2f?6:c0<4?14:c0<10?28:44;float rr=fmaxf(c0,.5f);for(int s=0;s<N;s++){float a=rot+s*2.39996f,r=rr*sqrtf((s+.5f)/N);int x=i+(int)lroundf(r*cosf(a)),y=j+(int)lroundf(r*sinf(a));if(x<0||y<0||x>=CW||y>=CH)continue;int kk=y*CW+x;
    float w=(COC[kk]+.75f>=r||ZB[kk]>ZB[k])?1:.02f;if(ZB[kk]>ZB[k]+.02f&&COC[kk]+.75f<r)w=.25f;sr+=IM[kk*3]*w;sg+=IM[kk*3+1]*w;sb+=IM[kk*3+2]*w;sw+=w;}
   if(sw<=0){sr=IM[k*3];sg=IM[k*3+1];sb=IM[k*3+2];sw=1;}sr/=sw;sg/=sw;sb/=sw;}
  /* near layer: blurred foreground spilling over */
  if(R>c0+1.5f){int N=R<8?24:R<20?48:72;float fr_=0,fg=0,fb=0,fa=0;for(int s=0;s<N;s++){float u=(s+.5f)/N;float a=rot+s*2.39996f,r=R*u;int x=i+(int)lroundf(r*cosf(a)),y=j+(int)lroundf(r*sinf(a));if(x<0||y<0||x>=CW||y>=CH)continue;int kk=y*CW+x;float ck=COC[kk];
    if(ck<r||ck<c0+1.5f||ZB[kk]>=ZB[k])continue;float w=2*R*r/(N*ck*ck)*1.0f;/* area element of 1/r density */fr_+=IM[kk*3]*w;fg+=IM[kk*3+1]*w;fb+=IM[kk*3+2]*w;fa+=w;}
   if(fa>1){fr_/=fa;fg/=fa;fb/=fa;fa=1;}sr=sr*(1-fa)+fr_;sg=sg*(1-fa)+fg;sb=sb*(1-fa)+fb;}
  o[0]=sr;o[1]=sg;o[2]=sb;}
 memcpy(IM,out,CNP*12);free(out);free(nr);free(n2);}
/* ---------- sparks (closed form in time) ---------- */
static void splat(float x,float y,float r,V c){int R0=(int)ceilf(r*2.3f);int xi=(int)floorf(x),yi=(int)floorf(y);if(xi<-R0||yi<-R0||xi>=CW+R0||yi>=CH+R0)return;float k=1/(r*r),w0=1/((float)M_PI*r*r);
 for(int j=yi-R0;j<=yi+R0;j++)if(j>=0&&j<CH)for(int i=xi-R0;i<=xi+R0;i++)if(i>=0&&i<CW){float dx=i+.5f-x,dy=j+.5f-y,d=(dx*dx+dy*dy)*k;if(d<5){float w=w0*expf(-d);float*p=FXB+(j*CW+i)*3;p[0]+=c.x*w;p[1]+=c.y*w;p[2]+=c.z*w;}}}
SI int zvis(float x,float y,float z){int xi=(int)x,yi=(int)y;if(xi<0||yi<0||xi>=CW||yi>=CH)return 1;return z<ZB[yi*CW+xi]+.004f;}
/* world-space streak a->b, radius r px (before PXS), energy c (radiance*px) ; also mirrored into the slate */
static void streak(V a,V b,float r,V c){float x0,y0,z0,x1,y1,z1;if(!proj(a,&x0,&y0,&z0)||!proj(b,&x1,&y1,&z1))return;float L=hypotf(x1-x0,y1-y0);if(L>CW*1.5f)return;float zm=.5f*(z0+z1);
 float coc=CAM.ap>0?fminf(CAM.ap*CAM.foc*fabsf(zm-CAM.zf)/(zm*CAM.zf),CW*.05f):0;r=sqrtf(r*r*PXS*PXS+coc*coc*.4f);if(r<.55f)r=.55f;int n=1+(int)(L/(r*.8f));if(n>400)n=400;V e=mul(c,PXS*PXS/n);
 for(int i=0;i<n;i++){float t=(i+.5f)/n;float x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;if(!zvis(x,y,z0+(z1-z0)*t))continue;splat(x,y,r,e);}
 if(REFL>0&&a.y>=0&&b.y>=0){V am=v3(a.x,-a.y,a.z),bm=v3(b.x,-b.y,b.z);if(!proj(am,&x0,&y0,&z0)||!proj(bm,&x1,&y1,&z1))return;float hgt=.5f*(a.y+b.y);float rr=sqrtf(r*r+powf(hgt*.10f*CAM.foc/zm,2))+.6f*PXS;if(rr>CW*.08f)return;
  V mid=mul(add(am,bm),.5f);V vd=norm(sub(mid,CAM.eye));float F=.035f+.55f*powf(1-fabsf(vd.y),4);L=hypotf(x1-x0,y1-y0);n=1+(int)(L/(rr*.9f));if(n>200)n=200;V e2=mul(c,REFL*F*PXS*PXS/n);
  for(int i=0;i<n;i++){float t=(i+.5f)/n;float x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;int xi=(int)x,yi=(int)y;if(xi<0||yi<0||xi>=CW||yi>=CH||IDB[yi*CW+xi]!=0)continue;float g=.6f+.8f*h2(xi/2,yi/2);splat(x,y,rr,mul(e2,g));}}}
static void glow(V p,float rad_m,V c){float x,y,z;if(!proj(p,&x,&y,&z))return;if(!zvis(x,y,z-.003f))return;float r=fmaxf(rad_m*CAM.foc/z,.7f);if(r>CW*.25f)r=CW*.25f;splat(x,y,r,mul(c,r*r*3.14f));}
typedef struct{V p0,v0,c0,c1;float birth,life,drag,grav,br,sz,tw;int bounce;unsigned id;V wind;}Spark;
SI V spark_pos(const Spark*s,float tau){float k=fmaxf(s->drag,.02f);float e=(1-expf(-k*tau))/k;V vt=v3(s->wind.x,-s->grav/k+s->wind.y,s->wind.z);return add(s->p0,add(mul(sub(s->v0,vt),e),mul(vt,tau)));}
static void spark_draw(const Spark*s,float t,float expo){float tau=t-s->birth;if(tau<=0||tau>s->life+expo)return;float t1=fminf(tau,s->life),t0=fmaxf(tau-expo,0);if(t1<=t0)return;
 float tl=-1;V pl=v3(0,0,0);if(spark_pos(s,t1).y<.0015f&&s->p0.y>.0015f){float a=0,b=t1;for(int i=0;i<12;i++){float mm=.5f*(a+b);if(spark_pos(s,mm).y<.0015f)b=mm;else a=mm;}tl=a;pl=spark_pos(s,tl);}
 float sp=len(sub(spark_pos(s,t1),spark_pos(s,t0)));float x0,y0,z0;int K=4;if(proj(spark_pos(s,t1),&x0,&y0,&z0)){float Lp=sp*CAM.foc/z0;K=2+(int)(Lp/(14*PXS));if(K>14)K=14;}
 V a=spark_pos(s,t0);if(tl>=0&&t0>tl)a=pl;for(int k=0;k<K;k++){float ta=t0+(t1-t0)*k/K,tb=t0+(t1-t0)*(k+1)/K;V b=spark_pos(s,tb);float u=tb/s->life;float w=(k+1.f)/K;float bri=s->br*(1-ss(.55f,1,u))*(u<.1f?1.25f:1)*w*w*(tb-ta)/expo*K*.5f;
   if(tl>=0&&tb>tl){if(!s->bounce){if(ta>=tl)break;b=pl;bri*=.8f;}else{b=pl;bri*=.35f;}}
   if(s->tw>0&&u>s->tw)bri*=hrand(s->id,(unsigned)(tb*40),9)<.35f?2.4f:.15f;
   V c=mix(s->c0,s->c1,ss(.08f,.8f,u));float head=k==K-1?1.6f:1;streak(a,b,s->sz*(.55f+.45f*w),mul(c,bri*head));a=b;(void)ta;}}
typedef struct Emitter{V pos,dir;float spread,speed,speedvar,rate,life,lifevar,drag,grav,br,sz,t0,t1,expo,tw;V c0,c1,wind;unsigned seed;int bounce;void(*mod)(const struct Emitter*,float birth,unsigned id,Spark*);}Emitter;
static void emitter_draw(const Emitter*e,float t){float lm=e->life*(1+e->lifevar)+e->expo;long i0=(long)floorf((fmaxf(t-lm,e->t0))*e->rate)-1,i1=(long)ceilf(fminf(t,e->t1)*e->rate);V ax=norm(e->dir);V u=norm(crs(ax,fabsf(ax.y)<.9f?v3(0,1,0):v3(1,0,0))),w=crs(ax,u);
 for(long i=i0;i<=i1;i++){unsigned id=(unsigned)(i+1000000);float birth=(i+hrand(e->seed,id,0))/e->rate;if(birth<e->t0||birth>e->t1||birth>t)continue;Spark s;memset(&s,0,sizeof s);
  float ph=hrand(e->seed,id,1)*6.2832f,ct=1-hrand(e->seed,id,2)*(1-cosf(e->spread)),st=sqrtf(fmaxf(1-ct*ct,0));V d=add(mul(ax,ct),add(mul(u,st*cosf(ph)),mul(w,st*sinf(ph))));
  float h3=hrand(e->seed,id,3),h4=hrand(e->seed,id,4);s.p0=e->pos;s.v0=mul(d,e->speed*(1+e->speedvar*(h3*2-1)));s.birth=birth;s.life=e->life*(1+e->lifevar*(h4*2-1));s.drag=e->drag;s.grav=e->grav;s.br=e->br*(.5f+hrand(e->seed,id,5));s.sz=e->sz;s.c0=e->c0;s.c1=e->c1;s.tw=hrand(e->seed,id,6)<e->tw?.5f:0;s.bounce=e->bounce;s.id=hu(e->seed,id);s.wind=e->wind;
  if(e->mod)e->mod(e,birth,id,&s);if(s.br<=0)continue;spark_draw(&s,t,e->expo);}}
/* ---------- smoke (quarter res, lit by the fire lights) ---------- */
static float SMOKE_LAMP=.5f;static float SAFE_MIN=.36f; /* brightness left in the text-safe area */
static void smoke_puff(V p,float r,float dens,float seed){float x,y,z;if(!proj(p,&x,&y,&z)||dens<=0)return;float rp=r*CAM.foc/z/4;if(rp<.5f||rp>CQW*1.2f)return;x/=4;y/=4;
 V c=mul(AMBC,.6f);{V d=sub(LAMP.p,p);c=add(c,mul(LAMP.c,SMOKE_LAMP*LAMP.i*.06f/dot(d,d)));}for(int l=0;l<NFL;l++){V d=sub(FLT[l].p,p);c=add(c,mul(FLT[l].c,FLT[l].i*.25f/(dot(d,d)+r*r+FLT[l].r*FLT[l].r)));}
 int R0=(int)ceilf(rp);for(int j=(int)y-R0;j<=(int)y+R0;j++)if(j>=0&&j<CQH)for(int i=(int)x-R0;i<=(int)x+R0;i++)if(i>=0&&i<CQW){float dx=(i+.5f-x)/rp,dy=(j+.5f-y)/rp;float d2=dx*dx+dy*dy;if(d2>=1)continue;
   int fx_=i*4+2<CW?i*4+2:CW-1,fy_=j*4+2<CH?j*4+2:CH-1;if(ZB[fy_*CW+fx_]<z-r*.3f)continue;float f=(1-d2);f*=f;float wx=ns(dx*1.3f+seed*3.1f,dy*1.3f+seed)-.5f,wy=ns(dx*1.3f+seed*5.3f+9,dy*1.3f+seed*2)-.5f;float nz=fbmn(dx*1.1f+seed*13.1f+wx*2.2f,dy*2.3f+seed*7.7f+wy*2.2f,4);float a=dens*1.7f*f*ss(.40f,.78f,nz+.22f*f);float*s=SMK+(j*CQW+i)*4;s[0]+=c.x*a;s[1]+=c.y*a;s[2]+=c.z*a;s[3]+=a;}}
typedef struct SmokeEm{V pos,vel,wind;float rate,life,rise,r0,grow,dens,t0,t1,jit;unsigned seed;}SmokeEm;
static void smoke_draw(const SmokeEm*e,float t){long i0=(long)floorf(fmaxf(t-e->life,e->t0)*e->rate)-1,i1=(long)ceilf(fminf(t,e->t1)*e->rate);for(long i=i0;i<=i1;i++){unsigned id=(unsigned)(i+1000000);float birth=(i+hrand(e->seed,id,0))/e->rate;if(birth<e->t0||birth>e->t1||birth>t)continue;float age=t-birth;if(age>e->life)continue;float u=age/e->life;
  V j=v3(hrand(e->seed,id,1)-.5f,hrand(e->seed,id,2)-.5f,hrand(e->seed,id,3)-.5f);float k=3;float ev=(1-expf(-k*age))/k;V p=add(e->pos,add(mul(add(e->vel,mul(j,e->jit)),ev),add(v3(0,e->rise*age,0),mul(e->wind,age*sqrtf(age)))));p=add(p,mul(j,e->r0));
  p.x+=.012f*sinf(age*2.1f+j.x*20)*age;float r=e->r0+e->grow*sqrtf(age);float d=e->dens*ss(0,.12f,u)*(1-ss(.4f,1,u))*(e->r0*e->r0)/(r*r)*4;smoke_puff(p,r,d,hrand(e->seed,id,4)*50);}}
/* ---------- post ---------- */
static void blurq(float*b,int w,int h,float sig){int r=(int)(sig*2.5f)+1;float*kk=malloc((2*r+1)*4),*t=malloc(w*h*4);float s=0;for(int i=-r;i<=r;i++){kk[i+r]=expf(-i*i/(2*sig*sig));s+=kk[i+r];}for(int i=0;i<=2*r;i++)kk[i]/=s;
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float a=0;for(int d=-r;d<=r;d++){int x=i+d;x=x<0?0:x>=w?w-1:x;a+=b[j*w+x]*kk[d+r];}t[j*w+i]=a;}
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float a=0;for(int d=-r;d<=r;d++){int y=j+d;y=y<0?0:y>=h?h-1:y;a+=t[y*w+i]*kk[d+r];}b[j*w+i]=a;}free(kk);free(t);}
static void core_post(FILE*out){int safe=SAFE;if(safe<0)safe=(CW==540&&CH==960)?1:(CW==1280&&CH==720)?2:0;int NQ=CQW*CQH;
 /* smoke composite */
 for(int j=0;j<CH;j++)for(int i=0;i<CW;i++){float qx=cl((i-1.5f)/4,0,CQW-1.001f),qy=cl((j-1.5f)/4,0,CQH-1.001f);int x=(int)qx,y=(int)qy;float a=qx-x,b=qy-y;int x1=x+1<CQW?x+1:x,y1=y+1<CQH?y+1:y;float*s0=SMK+(y*CQW+x)*4,*s1=SMK+(y*CQW+x1)*4,*s2=SMK+(y1*CQW+x)*4,*s3=SMK+(y1*CQW+x1)*4;float sm[4];for(int c=0;c<4;c++)sm[c]=(s0[c]*(1-a)+s1[c]*a)*(1-b)+(s2[c]*(1-a)+s3[c]*a)*b;
  float tr=expf(-sm[3]*.6f);float*p=IM+(j*CW+i)*3,*f=FXB+(j*CW+i)*3;for(int c=0;c<3;c++)p[c]=(p[c]+f[c]*(.5f+.5f*tr))*tr+sm[c];}
 /* bloom */
 float*q[3];for(int c=0;c<3;c++){q[c]=calloc(NQ,4);}for(int j=0;j<CH;j++)for(int i=0;i<CW;i++){int k=(j/4)*CQW+i/4;float*p=IM+(j*CW+i)*3;for(int c=0;c<3;c++)q[c][k]+=fminf(p[c],60)*.0625f;}
 float*q2[3];for(int c=0;c<3;c++){q2[c]=malloc(NQ*4);blurq(q[c],CQW,CQH,1.6f*PXS);memcpy(q2[c],q[c],NQ*4);blurq(q2[c],CQW,CQH,7*PXS);}
 unsigned fs=hu((unsigned)(FRAME_T*977+13),(unsigned)CW);
 unsigned char*o8=malloc(CNP*3);
 for(int j=0;j<CH;j++)for(int i=0;i<CW;i++){float qx=cl((i-1.5f)/4,0,CQW-1.001f),qy=cl((j-1.5f)/4,0,CQH-1.001f);int x=(int)qx,y=(int)qy;float a=qx-x,b=qy-y;int x1=x+1<CQW?x+1:x,y1=y+1<CQH?y+1:y;int k0=y*CQW+x,k1=y*CQW+x1,k2=y1*CQW+x,k3=y1*CQW+x1;
  float vx=(i+.5f-CW*.5f)/(CW*.5f),vy=(j+.5f-CH*.5f)/(CH*.5f);float vg=1-.22f*powf((vx*vx+vy*vy)*.5f,1.3f);float sf=1;
  float sk=1-SAFE_MIN;if(safe==1)sf=1-sk*ss(.44f,.72f,(j+.5f)/CH);if(safe==2)sf=1-sk*ss(.54f,.28f,(i+.5f)/CW);if(safe==3)sf=1-sk*ss(.62f,.86f,(j+.5f)/CH);
  float g=(hrand(fs,i,j)+hrand(fs,j+7919,i)+hrand(fs,i+31,j+17)-1.5f)*1.15f*GRAIN;float*p=IM+(j*CW+i)*3;
  for(int c=0;c<3;c++){float bl=(q[c][k0]*(1-a)+q[c][k1]*a)*(1-b)+(q[c][k2]*(1-a)+q[c][k3]*a)*b,b2=(q2[c][k0]*(1-a)+q2[c][k1]*a)*(1-b)+(q2[c][k2]*(1-a)+q2[c][k3]*a)*b;
   float xx=(p[c]*.86f+BLOOM*(bl*.10f+b2*.07f))*EXPO*vg*sf*1.5f;xx=xx*(2.51f*xx+.03f)/(xx*(2.43f*xx+.59f)+.14f);xx=powf(cl(xx,0,1),1/2.2f);xx=xx*255+g*(.55f+.9f*ss(0,.25f,xx)*ss(1.1f,.5f,xx))+hrand(fs,i*3+c,j)-.5f;o8[(j*CW+i)*3+c]=(unsigned char)cl(xx+.5f,0,255);}}
 fwrite(o8,1,CNP*3,out);free(o8);for(int c=0;c<3;c++){free(q[c]);free(q2[c]);}}
void shot_setup(float t,int landscape);void shot_fx(float t,int landscape);
static void core_frame(float t,int W,int H,FILE*out){
 #ifdef _OPENMP
 {const char*e=getenv("CORE_THREADS");if(e)omp_set_num_threads(atoi(e));}
 #endif
 if(!IM)core_alloc(W,H);memset(FXB,0,CNP*12);memset(SMK,0,CQW*CQH*16);FRAME_T=t;scene_reset();int land=W>H;shot_setup(t,land);core_render();shot_fx(t,land);core_post(out);}
#endif
