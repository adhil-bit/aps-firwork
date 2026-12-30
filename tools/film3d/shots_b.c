/* shots_b.c - Popperz m26: shots spark, cake, name. usage: shots_b <shot> <time> <W> <H> [gain] > raw rgb24
   build: gcc -O3 -march=native -ffast-math shots_b.c -o shots_b -lm */
#include "core.h"
#include "b/font.h"
#define DEG (3.14159265f/180)
#define PI 3.14159265f
static int SHOT;static float GAIN=1;
enum{S_SPARK,S_CAKE,S_NAME};
#define DT_SPARK .11f
#define DT_CAKE .10f
#define DT_NAME .174f
static V orbit(float az,float dist,float y){return v3(sinf(az)*dist,y,cosf(az)*dist);}
static V rvec(unsigned seed,unsigned i,unsigned k){float cz=1-2*hrand(seed,i,k),sz=sqrtf(fmaxf(1-cz*cz,0)),ph=hrand(seed,i,k+1)*6.2832f;return v3(sz*cosf(ph),cz,sz*sinf(ph));}
/* ================= 3D letters: Lora Bold raster distance field, extruded, chamfered, on a gentle arc ================= */
#define FWC ((FW-2*FPAD)/(float)FCAP)
#define LCAP .0775f
#define LRA 1.7f
#define LT .024f
static float fsd(float X,float Y){float x=X*FCAP+FPAD-.5f,y=(1-Y)*FCAP+FPAD-.5f;float cx=cl(x,0,FW-1.001f),cy=cl(y,0,FH-1.001f);int i=(int)cx,j=(int)cy;float a=cx-i,b=cy-j;const short*p=FSD+j*FW+i;
 float d=((p[0]*(1-a)+p[1]*a)*(1-b)+(p[FW]*(1-a)+p[FW+1]*a)*b)*(.5f/32767);return d+hypotf(x-cx,y-cy)/FCAP;}
SI void letters_uv(V q,float*u,float*dz){float zz=q.z+LRA;*u=atan2f(q.x,zz)*LRA;*dz=hypotf(q.x,zz)-LRA;}
static float letters_sdf(const Obj*o,V q,int*part){float u,dz;letters_uv(q,&u,&dz);float d2=(fsd(u/LCAP+FWC*.5f,q.y/LCAP)-.010f)*LCAP;float wz=fabsf(dz)-LT;float c=.0042f;
 float d=fmaxf(fmaxf(d2,wz),(d2+wz+c)*.7071f);*part=wz>d2+.0006f?0:1;return d*.96f-.0004f;}
static void letters_mat0(const Obj*o,V q,int part,Mat*m);
static void letters_mat(const Obj*o,V q,int part,Mat*m){letters_mat0(o,q,part,m);m->a=mul(m->a,o->dim);}
static void letters_mat0(const Obj*o,V q,int part,Mat*m){float u,dz;letters_uv(q,&u,&dz);
 int isin=u/LCAP+FWC*.5f>7.25f;if(part==0){V base=isin?v3(.10f,.38f,.12f):v3(.84f,.80f,.62f);V c=paper_tex(base,u,q.y);float bl=fbmn(u*18+3,q.y*18,4);c=mul(c,.86f+.28f*bl);
  float d2=(fsd(u/LCAP+FWC*.5f,q.y/LCAP)-.010f)*LCAP;float edge=ss(-.0060f,-.0012f,d2);float fz=fbmn(u*520,q.y*520,3);c=mix(c,mul(v3(.50f,.43f,.33f),.7f+.6f*fz),edge*ss(.30f,.62f,fz+.35f*edge)*.85f);
  float st=ss(.62f,.75f,fbmn(u*9+40,q.y*30+7,3));c=mix(c,had(c,v3(.86f,.80f,.70f)),st*.5f);
  c=mul(c,.80f+.20f*ss(0,.03f,q.y));m->a=c;m->sp=.03f;m->gl=9;m->bump=.10f;}
 else{float lay=fr(dz/.0017f+.15f*ns(u*60,q.y*60));float g=ns(u*1300,q.y*1300+dz*700);V base=isin?v3(.05f,.27f,.09f):v3(.47f,.42f,.34f);
  m->a=mul(base,(.66f+.34f*ss(.08f,.45f,lay)*ss(1,.7f,lay))*(.75f+.5f*g));if(fabsf(dz)>LT-.0012f)m->a=mul(isin?v3(.12f,.38f,.14f):v3(.78f,.75f,.68f),.85f+.2f*g);m->sp=.02f;m->gl=8;m->bump=.30f;}}
/* ================= multi-shot cake: 16 kraft tubes in a printed wrap ================= */
#define CKH .135f
#define CKW .0705f
#define CELL .035f
static const V FUA={.0705f,.030f,.020f},FUB={.088f,.010f,.028f},FUC={.114f,.0016f,.020f};
static float cake_sdf(const Obj*o,V q,int*part){*part=0;float d=sdbox(sub(q,v3(0,.066f,0)),v3(CKW,.064f,CKW),.0035f);
 float e=sdbox(sub(q,v3(0,.0016f,0)),v3(.073f,.0016f,.073f),.0008f);if(e<d){d=e;*part=5;}
 if(q.y>.04f){float cx=cl(floorf(q.x/CELL),-2,1)*CELL+CELL*.5f,cz=cl(floorf(q.z/CELL),-2,1)*CELL+CELL*.5f;float rr=hypotf(q.x-cx,q.z-cz);
  e=sdcyl(rr,q.y,.0166f,.04f,CKH,.0007f);if(e<d){d=e;*part=1;}
  float h=sdcyl(rr,q.y,.0139f,.052f,.3f,0);if(-h>d){d=-h;*part=2;}}
 e=fminf(sdcap(q,FUA,FUB,.0013f),sdcap(q,FUB,FUC,.0013f));if(e<d){d=e;*part=3;}
 e=sdbox(sub(q,v3(.0712f,.034f,.020f)),v3(.0006f,.009f,.012f),.0004f);if(e<d){d=e;*part=4;}
 return d;}
static void cake_mat0(const Obj*o,V q,int part,Mat*m);
static void cake_mat(const Obj*o,V q,int part,Mat*m){cake_mat0(o,q,part,m);m->a=mul(m->a,o->dim);}
static void cake_mat0(const Obj*o,V q,int part,Mat*m){
 if(part==3){mat_twine(q,m);float w=o->par;float along=q.x>FUB.x?.5f+.5f*(q.x-FUB.x)/(FUC.x-FUB.x):.5f*(q.x-FUA.x)/(FUB.x-FUA.x);/* 0 at box, 1 at tip C */if(1-along<w)m->a=mul(v3(.05f,.045f,.04f),.5f+ns(q.x*3000,q.y*3000));return;}
 if(part==4){m->a=paper_tex(v3(.70f,.62f,.46f),q.z,q.y);m->sp=.12f;m->gl=30;return;}
 if(part==5){m->a=mul(v3(.36f,.31f,.25f),.7f+.5f*fbm(q.x*300,q.z*300+q.y*900));m->sp=.02f;return;}
 float cx=cl(floorf(q.x/CELL),-2,1),cz=cl(floorf(q.z/CELL),-2,1);float lx=q.x-(cx+.5f)*CELL,lz=q.z-(cz+.5f)*CELL;float rr=hypotf(lx,lz),ang=atan2f(lz,lx);float tv=h2((int)cx+7,(int)cz+3);
 if(part==2){ /* inside a tube */
  if(q.y<.0535f){m->a=mul(C_CLAY,.35f+.4f*fbm(q.x*900,q.z*900));if(rr<.0022f)m->a=mul(C_TWINE,.5f);m->sp=.01f;m->bump=.4f;return;}
  float sp=fr(ang/(2*PI)+q.y*11);float soot=ss(.052f,.135f,q.y);V c=mul(C_KRA,(.30f+.45f*soot)*(.8f+.25f*tv)*(.82f+.3f*ns(ang*9,q.y*900)));if(sp<.035f)c=mul(c,.7f);m->a=c;m->sp=.02f;m->gl=8;m->bump=.15f;return;}
 if(part==1){ /* tube rim and the bit of wall above the wrap */
  if(q.y>CKH-.0012f){float lay=fr(rr/.00062f+.3f*ns(ang*5,3));m->a=mul(C_KRA,(.62f+.34f*lay)*(.82f+.3f*tv)*(.8f+.4f*ns(ang*40,rr*3000)));m->sp=.02f;m->bump=.2f;return;}
  m->a=mul(paper_tex(C_KRA,ang*.0166f,q.y),.8f+.3f*tv);float sp=fr(ang/(2*PI)+q.y*14);if(sp<.04f)m->a=mul(m->a,.72f);m->sp=.04f;return;}
 /* wrap */
 if(q.y>.1288f&&fabsf(q.x)<CKW-.001f&&fabsf(q.z)<CKW-.001f){ /* top sheet between tubes: glued red tissue, torn round the mouths */
  V c=paper_tex(mul(C_RED,.8f),q.x,q.z);float glue=ss(.0185f,.0172f,rr+.0012f*ns(ang*7,tv*9));c=mix(c,mul(C_KRA,.7f),glue);c=mul(c,.75f+.4f*fbmn(q.x*90,q.z*90,3));m->a=c;m->sp=.03f;m->bump=.25f;return;}
 float u,w=q.y;int face;if(fabsf(q.z)>=fabsf(q.x)){face=q.z>0?0:2;u=q.z>0?q.x:-q.x;}else{face=q.x>0?1:3;u=q.x>0?-q.z:q.z;}
 float us=u+face*.31f;V c;
 if(w<.014f){V b=paper_tex(C_GRN,us,w);float tri=fabsf(fr(u/.0117f)-.5f)*2;c=ink(b,C_YEL,ss(.03f,-.03f,w/.014f-.22f-.6f*tri),us,w);}
 else if(w>.117f){c=paper_tex(C_FOIL,us,w);c=mul(c,.8f+.4f*ns(u*500,w*900));m->a=c;m->mt=.8f;m->sp=.7f;m->gl=26;m->bump=.3f;if(w<.1185f||w>.1275f){m->a=paper_tex(C_KRA,us,w*3);m->mt=0;m->sp=.05f;}return;}
 else{float cy=.066f;float rad=hypotf(u,w-cy),an=atan2f(w-cy,u);V b=paper_tex(C_RED,us,w);
  float ray=fabsf(fr(an*14/(2*PI))-.5f)*2;c=ink(b,C_YEL,ss(.42f,.50f,ray)*ss(.066f,.060f,rad)*ss(.036f,.040f,rad),us,w);
  {float du=fabsf(fabsf(u)-.056f),dw=fabsf(fabsf(w-cy)-.041f);c=ink(c,C_YEL,ss(.0052f,.0044f,hypotf(du,dw)),us,w);}
  if(rad<.0375f){V lb=paper_tex(v3(.84f,.78f,.62f),us+1,w);float cap=.0118f;float tx=(u+2.47f*cap)/cap,ty=(w-cy+cap*.42f)/cap;float dg=sd_popperz(tx,ty);
   V c2=ink(lb,v3(.50f,.03f,.03f),ss(.035f,-.035f,dg),us,w);
   if(rad>.0335f)c2=ink(c2,C_INK,.9f,us,w);else if(rad>.0305f&&rad<.0318f)c2=ink(c2,C_RED,.9f,us,w);
   for(int k=-2;k<=2;k++){float sx=u-k*.0085f;float sy1=w-cy+.0165f,sy2=w-cy-.0175f;float a1=fabsf(sx)+fabsf(sy1),a2=fabsf(sx)+fabsf(sy2);float sz=k==0?.0034f:.0024f;c2=ink(c2,k==0?C_RED:C_GRN,fmaxf(ss(sz,sz*.8f,a1),ss(sz,sz*.8f,a2)),us,w);}
   c=c2;}
  if(fabsf(w-.014f)<.0012f||fabsf(w-.117f)<.0012f)c=ink(c,C_INK,.9f,us,w);}
 if(face==2){float sd=u-.031f;if(sd>-.001f&&sd<.012f)c=mul(c,.55f+.45f*ss(0,.012f,sd));}
 {float we=ss(.004f,.0f,fminf(CKW-fabsf(q.x),CKW-fabsf(q.z)));c=mix(c,v3(.62f,.56f,.44f),we*.35f*ns(w*700,us*90));}
 m->a=c;m->sp=.07f;m->gl=22;m->bump=.14f;}
/* ================= clay lump holding the sparkler ================= */
static float clay_sdf(const Obj*o,V q,int*part){*part=0;float bd=len(sub(q,v3(0,.008f,0)))-.034f;if(bd>.01f)return bd;float n=fbmn(q.x*70+3,q.z*70+q.y*50,3)-.5f;float n2=ns(q.x*260,q.z*260+q.y*200)-.5f;
 float d=len(v3(q.x,(q.y-.002f)*1.55f,q.z*1.1f))-.026f-.0045f*n-.0012f*n2;
 float dent=len(sub(q,v3(.016f,.024f,.012f)))-.011f;d=fmaxf(d,-dent*.8f);return d*.62f;}
static void clay_mat(const Obj*o,V q,int part,Mat*m){float f=fbm(q.x*240,q.z*240+q.y*200);float dry=ss(.45f,.7f,fbmn(q.x*40+9,q.z*40+q.y*60,3));m->a=mix(mul(C_CLAY,.55f+.6f*f),v3(.40f,.34f,.28f),dry*.6f);m->a=mul(m->a,o->dim);m->sp=.03f;m->gl=10;m->bump=.45f;}
/* ================= sky: shells and bursts shared by cake and name ================= */
static V SH_L[3],SH_B[4];static float SH_T0[3],SH_T1[4],SH_R[4];
#define CAKE_YAW_END (-9*DEG)
static void sky_init(int land){static const int tub[3][2]={{0,-1},{-2,0},{1,1}};
 for(int i=0;i<3;i++){float lx=(tub[i][0]+.5f)*CELL,lz=(tub[i][1]+.5f)*CELL;float cy=cosf(CAKE_YAW_END),sy=sinf(CAKE_YAW_END);SH_L[i]=v3(cy*lx-sy*lz,CKH,sy*lx+cy*lz);SH_T0[i]=.2f*i;SH_T1[i]=1.2f+(1+2*i)*DT_NAME;}
 SH_T1[3]=1.2f+11.5f*DT_NAME;
 if(land){SH_B[0]=v3(.02f,.41f,-.42f);SH_B[1]=v3(-.43f,.35f,.16f);SH_B[2]=v3(.45f,.335f,.20f);SH_B[3]=v3(-.04f,.37f,-.62f);SH_R[0]=.27f;SH_R[1]=.20f;SH_R[2]=.19f;SH_R[3]=.33f;}
 else{SH_B[0]=v3(.02f,.66f,-.45f);SH_B[1]=v3(-.235f,.53f,.10f);SH_B[2]=v3(.245f,.475f,.14f);SH_B[3]=v3(.03f,.54f,-.68f);SH_R[0]=.37f;SH_R[1]=.28f;SH_R[2]=.26f;SH_R[3]=.42f;}}
static V shell_pos(int i,float s){float u=cl((s-SH_T0[i])/(SH_T1[i]-SH_T0[i]),0,1);float f=1-powf(1-u,2.3f);V p=mix(SH_L[i],SH_B[i],f);float w=sinf(u*PI);p.x+=.018f*w*(i-1)+.004f*sinf(u*23+i*2.1f)*u;p.z+=.004f*cosf(u*19+i)*u;return p;}
static int CUR_SHELL;
static void comet_mod(const Emitter*e,float birth,unsigned id,Spark*s){int i=CUR_SHELL;V p=shell_pos(i,birth),p2=shell_pos(i,birth+.01f);V vel=mul(sub(p2,p),100);float sp=len(vel);
 s->p0=add(p,mul(rvec(e->seed,id,11),.004f));s->v0=add(mul(vel,.10f+.12f*hrand(e->seed,id,13)),s->v0);s->br*=.50f+.50f*cl(sp/.9f,0,1);s->life*=.6f+.5f*cl(sp/.9f,0,1);}
static void shells_draw(float s,float fade){
 for(int i=0;i<3;i++){if(s<SH_T0[i])continue;CUR_SHELL=i;
  Emitter e;memset(&e,0,sizeof e);e.dir=v3(0,-1,0);e.spread=PI;e.speed=.10f;e.speedvar=.8f;e.rate=1900;e.life=.40f;e.lifevar=.7f;e.drag=5;e.grav=.9f;e.br=1.5f*fade;e.sz=.70f;e.t0=SH_T0[i];e.t1=SH_T1[i];e.expo=.045f;e.tw=.35f;e.c0=GOLD;e.c1=EMBER;e.seed=77+i*13;e.mod=comet_mod;e.wind=v3(.02f,0,0);
  emitter_draw(&e,s);
  if(s<SH_T1[i]){V b=shell_pos(i,s);float sp=len(sub(b,shell_pos(i,s-.03f)))/.03f;float k=(.42f+.58f*cl(sp/.8f,0,1))*fade;glow(b,.0024f,mul(HOT,.55f*k));for(int j=0;j<8;j++){V a=shell_pos(i,s-.014f*(j+1));float w=1-j/8.f;streak(a,b,1.5f*(.45f+.55f*w),mul(mix(GOLD,HOT,w),11*k*w*w));b=a;}}}}
typedef struct{V c;float t0,R,life,drag,g,P,br,hang;int n;unsigned seed;int kind;V ch,cb,ct,lc;}Burst;
SI V bstar(const Burst*b,V d,float v0,float tau){float k=b->drag;float e=(1-expf(-k*tau))/k;float fall=b->g*(tau-e)/k;return v3(b->c.x+d.x*v0*e+.012f*tau,b->c.y+d.y*v0*e-fall,b->c.z+d.z*v0*e);}
static float BURST_REF=24;
static void burst_draw(const Burst*b,float s){float tau=s-b->t0;if(tau<=0)return;float sd=b->seed*.37f;
 for(int i=0;i<b->n;i++){float h0=hrand(b->seed,i,0),h1=hrand(b->seed,i,1),hh2=hrand(b->seed,i,2),h3=hrand(b->seed,i,3),h4=hrand(b->seed,i,4),h5=hrand(b->seed,i,5);
  float cz=1-2*h0,sz=sqrtf(fmaxf(1-cz*cz,0)),ph=h1*6.2832f;V d=v3(sz*cosf(ph),cz,sz*sinf(ph));
  float lob=ns(d.x*2.3f+sd,d.y*2.3f+d.z*3.1f+sd);float k=(.82f+.34f*lob)*(1+.07f*(hh2-.5f));if(h3<.08f)k*=.5f+.4f*h4;
  float L=b->life*(.70f+.42f*h4);if(h5<.06f)L*=.55f;float v0=b->R*b->drag*k/(1-expf(-b->drag*b->life));
  float P=b->P*(.6f+.8f*hrand(b->seed,i,8));float q=hrand(b->seed,i,6);float br=b->br*(.28f+1.0f*q*q+.2f*hh2)*(.40f+.60f*ss(.05f,.55f,tau));float fph=hrand(b->seed,i,7)*100;float wob=fph*.7f;
  float ta=fmaxf(tau-P,0),tb=fminf(tau,L);
  if(tb>ta+1e-4f){V pa=bstar(b,d,v0,ta),pb=bstar(b,d,v0,tb);float x0,y0,z0,x1,y1,z1;int K=6;if(proj(pa,&x0,&y0,&z0)&&proj(pb,&x1,&y1,&z1)){K=5+(int)(hypotf(x1-x0,y1-y0)/(6*PXS));if(K>30)K=30;}
   V prev=pa;{float ag=tau-ta;prev.y-=b->hang*ag*sqrtf(ag);prev.x+=.006f*sinf(ta*9+wob)*ag;prev.z+=.004f*cosf(ta*7+wob)*ag;}
   for(int kk=0;kk<K;kk++){float t0=ta+(tb-ta)*kk/K,t1=ta+(tb-ta)*(kk+1)/K,tm=.5f*(t0+t1);float ag1=tau-t1;V p=bstar(b,d,v0,t1);p.y-=b->hang*ag1*sqrtf(ag1);p.x+=.006f*sinf(t1*9+wob)*ag1;p.z+=.004f*cosf(t1*7+wob)*ag1;
    float age=tau-tm,a=age/P,u=tm/L;float em=(.16f+.84f*ss(0,.24f,u))*(1-ss(.72f,1,u));float fd=powf(1-a,1.7f);
    float fl=b->kind==1?(.25f+1.5f*ns(tm*36+fph,fph)):(.65f+.7f*ns(tm*22+fph,fph));float head=1+2.4f*expf(-age/.04f);
    float e=br*em*fd*fl*head*(t1-t0)*BURST_REF;V col=mix(mix(b->ch,b->cb,ss(0,.20f,a)),b->ct,ss(.30f,1,a));if(b->kind==2)col=mix(col,b->ch,ss(.55f,.80f,u)*(1-ss(0,.5f,a)));
    if(e>1e-5f)streak(prev,p,.50f+.30f*q*(1-a),mul(col,e));prev=p;}}
  /* dying star leaves a falling ember */
  if(tau>L*.92f&&h3>.40f){float te=tau-L*.92f;float el=1.5f+2.2f*h1;if(te<el){V p0=bstar(b,d,v0,L*.92f);float vf=.07f+.08f*h0;float ex=.07f;float ta2=fmaxf(te-ex,0);
    V a=v3(p0.x+.012f*sinf(ta2*4+wob)+.02f*ta2,p0.y-vf*ta2,p0.z+.01f*cosf(ta2*3+wob)),c=v3(p0.x+.012f*sinf(te*4+wob)+.02f*te,p0.y-vf*te,p0.z+.01f*cosf(te*3+wob));
    if(c.y>.012f){float tw=.45f+.9f*ns(te*7+fph,3);float e=br*.050f*BURST_REF*ss(0,.15f,te)*(1-ss(.5f,1,te/el))*tw;streak(a,c,.6f,mul(mix(mix(b->cb,GOLD,.6f),EMBER,ss(0,1,te/el)),e));}}}
 }}
static Burst mk_burst(int i,int land){Burst b;memset(&b,0,sizeof b);b.c=SH_B[i];b.t0=SH_T1[i];b.R=SH_R[i];b.seed=901+i*57;
 b.ch=v3(1,.84f,.56f);b.cb=v3(1,.54f,.15f);b.ct=v3(1,.32f,.05f);b.lc=v3(1,.72f,.40f);
 if(i==0){b.life=2.5f;b.drag=1.9f;b.g=.36f;b.P=1.05f;b.br=1.6f;b.hang=.032f;b.n=560;b.kind=1;}
 if(i==1){b.life=2.0f;b.drag=2.5f;b.g=.28f;b.P=.62f;b.br=2.0f;b.hang=.020f;b.n=400;b.kind=2;b.ch=v3(1,.80f,.45f);b.cb=v3(1,.07f,.045f);b.ct=v3(.75f,.02f,.02f);b.lc=v3(1,.20f,.12f);}
 if(i==2){b.life=2.2f;b.drag=2.2f;b.g=.30f;b.P=.80f;b.br=1.9f;b.hang=.024f;b.n=380;b.kind=0;b.ch=v3(.80f,1,.92f);b.cb=v3(.08f,.85f,.72f);b.ct=v3(.03f,.38f,.60f);b.lc=v3(.25f,.92f,.82f);}
 if(i==3){b.life=3.4f;b.drag=1.6f;b.g=.34f;b.P=1.5f;b.br=1.25f;b.hang=.030f;b.n=520;b.kind=1;b.lc=v3(1,.74f,.42f);}
 return b;}
static float burst_env(float tau){return ss(0,.62f,tau)*(1-.93f*ss(.9f,2.9f,tau));}
static float burst_env3(float tau){return ss(0,.8f,tau)*(1-.55f*ss(1.2f,3.4f,tau));}
/* ================= shots ================= */
static V SPK_BP;static float SPK_A;static Obj*SPK_O;
static float spark_amt(float t){return ss(7,10.5f,t)*(1-ss(16.3f,19,t));}
static void cake_endcam(int land,V*eye,V*tgt,float*fy){if(land){*eye=orbit(-9*DEG,1.0f,.085f);*tgt=v3(0,.33f,0);*fy=.36f;}else{*eye=orbit(-9*DEG,1.5f,.07f);*tgt=v3(0,.50f,0);*fy=.30f;}}
static float name_expo(float t){return .45f+.55f*ss(0,3,t)-.20f*ss(17,23,t);}
void shot_setup(float t,int land){
 if(SHOT==S_SPARK){float a=ss(0,6.5f,t),dn=ss(9,16.5f,t);float az=(-7+13*a)*DEG;float ey=.20f+.10f*a-.045f*dn;float ty=lerp(.185f,.285f,a)-.075f*dn;float tx=-.058f+.016f*dn;
  float dist=lerp(.60f,.38f,a);ty=lerp(.150f,.285f,a)-.075f*dn;V tgt=v3(tx,ty,0);V eye=add(orbit(az,dist,ey),v3(tx,0,0));
  cam_set(eye,tgt,land?36:40,land?.66f:.5f,land?.44f:.34f,0,.0045f);
  float A=spark_amt(t);SPK_A=A;float lit=ss(7,11,t);LAMP.i=1.8f*lerp(1,.30f,lit);LAMP.aim=v3(-.03f,.12f,0);
  Obj*c=put(T_CUSTOM,v3(0,0,0),.4f,0,1,0);c->csdf=clay_sdf;c->cmat=clay_mat;c->bc=v3(0,.008f,0);c->br=.036f;
  Obj*o=put(T_SPARK,v3(.0f,.012f,0),0,12*DEG,1,0);float burnt=.09f*ss(8.3f,16.8f,t)+.004f*ss(7,8.5f,t);o->par=burnt/.20f;o->glow=ss(6.8f,8,t)*(.55f+.45f*A);SPK_O=o;
  SPK_BP=l2w(o,v3(0,.30f-burnt,0));
  {Obj*l1=put(T_SPARK,v3(.19f,.0026f,-.055f),.35f,90*DEG,1,1);Obj*l2=put(T_SPARK,v3(.215f,.0026f,-.10f),.18f,90*DEG,1,2);if(!land&&CW==540){l1->dim=.42f;l2->dim=.42f;c->dim=.6f;}}
  float fl=1+.05f*sinf(t*2.1f)+.03f*sinf(t*3.7f+1);fire_light(add(SPK_BP,v3(0,.004f,.01f)),v3(1,.78f,.50f),.060f*A*fl+.0010f*lit,.105f,1);
  EXPO=rest_env(t,20)*lerp(1,.80f,A)*GAIN;}
 if(SHOT==S_CAKE){sky_init(land);float a=ss(0,9.5f,t),b=ss(12.6f,22.5f,t);float az=lerp(13,-27,a)*DEG;az=lerp(az,-9*DEG,ss(12.6f,22.5f,t));V eyeA=orbit(az,lerp(.60f,.44f,a),lerp(.17f,.42f,a));V tgtA=v3(0,lerp(.072f,.095f,a),0);
  V eyeB,tgtB;float fyB;cake_endcam(land,&eyeB,&tgtB,&fyB);V eye=mix(eyeA,eyeB,b),tgt=mix(tgtA,tgtB,b);
  float fov=land?lerp(34,40,b):40;float fx=land?lerp(.66f,.5f,b):.5f,fy=land?lerp(.52f,fyB,b):lerp(lerp(.40f,.345f,a),fyB,b);
  cam_set(eye,tgt,fov,fx,fy,lerp(len(sub(tgtA,eyeA)),.9f,b),.0035f*(1-b*.6f));
  float yaw=lerp(27,-9,a)*DEG;/* camera-relative turn 76 deg */Obj*o=put(T_CUSTOM,v3(0,0,0),yaw,0,1,0);o->csdf=cake_sdf;o->cmat=cake_mat;o->bc=v3(.012f,.068f,0);o->br=.132f;o->par=cl((t-10)/3,0,1);
  float lit=ss(10,13,t);float dk=1-ss(17,22.5f,t);LAMP.i=1.8f*lerp(1,.30f,lit)*dk;LAMP.aim=v3(0,.07f,0);RIM.i*=dk;o->dim=.08f+.92f*dk;HAZE=.12f+.88f*dk;
  float s=(t-13)*DT_CAKE;
  if(t>9.6f&&t<13.6f){float w=cl((t-10)/3,0,1);V lp=w<.5f?mix(FUC,FUB,w*2):mix(FUB,FUA,w*2-1);V wp=l2w(o,lp);float k=ss(9.6f,10.6f,t)*(1-ss(13,13.6f,t));fire_light(add(wp,v3(.004f,.008f,.004f)),v3(1,.62f,.30f),.0022f*k,.012f,1);}
  for(int i=0;i<3;i++){float tau=s-SH_T0[i];if(tau<0)continue;float m=ss(0,.14f,tau)*(1-ss(.14f,.62f,tau));V mouth=SH_L[i];
   if(m>.002f){fire_light(add(mouth,v3(0,.03f,0)),v3(1,.70f,.38f),.0060f*m,.045f,1);{V cd_=norm(v3(CAM.eye.x,0,CAM.eye.z));fire_light(add(mouth,add(v3(0,.06f,0),mul(cd_,.10f))),v3(1,.66f,.34f),.016f*m,.05f,1);}fire_light(add(mouth,v3(0,-.045f,0)),v3(1,.62f,.30f),.0012f*m,.012f,1);}
   if(s<SH_T1[i]){V p=shell_pos(i,s);V p2=shell_pos(i,s+.01f);float sp=len(sub(p2,p))*100;fire_light(p,v3(1,.70f,.40f),.012f*cl(sp/.8f,0,1)*dk,.03f,0);}}
  EXPO=rest_env(t,26)*GAIN;}
 if(SHOT==S_NAME){sky_init(land);V eyeA,tgtA;float fyA;cake_endcam(land,&eyeA,&tgtA,&fyA);float c=ss(3,14.5f,t);float az=(-9+18*ss(3.5f,17.5f,t))*DEG;
  float d2=land?1.12f:2.62f,y2=land?.27f:.40f;float dA=land?1.0f:1.5f;float cd=ss(.5f,10,t);float dist=lerp(dA,d2,cd),ey=lerp(land?.085f:.07f,y2,cd);V eye=orbit(az,dist,ey);V tgt=mix(tgtA,v3(0,.058f,0),c);
  float fy=lerp(fyA,land?.615f:.468f,c);cam_set(eye,tgt,40,.5f,fy,len(sub(eye,v3(0,.06f,0))),.0022f*c);
  Obj*o=put(T_CUSTOM,v3(0,0,0),0,0,1,0);o->csdf=letters_sdf;o->cmat=letters_mat;o->bc=v3(0,.06f,-.022f);o->br=.435f;
  HAZE=.12f+.88f*ss(0,6,t);o->dim=.08f+.92f*ss(0,3,t);LAMP.i=0;RIM.i=.30f*ss(1.5f,8,t);float s=1.2f+t*DT_NAME;
  for(int i=0;i<4;i++){float tau=s-SH_T1[i];if(tau<=0)continue;float ev=i==3?burst_env3(tau):burst_env(tau);V lp=add(SH_B[i],v3(.012f*tau,-.06f*SH_R[i]*tau*tau,0));V dl=sub(lp,v3(lp.x*.5f,.06f,0));
   Burst bb=mk_burst(i,land);float I=2.0f*dot(dl,dl)*(i==0?1.1f:i==3?.75f:1.15f);fire_light(lp,bb.lc,I*ev,SH_R[i]*.5f,1);}
  {float k=ss(8,17,t);fire_light(v3(.05f,.42f,.55f),v3(1,.72f,.46f),(land?.16f:.42f)*k,.25f,1);}
  if(land&&CW==1280&&CH==720)SAFE=0;
  EXPO=name_expo(t)*GAIN;}}
/* ---- sparkler ball: branching iron sparks, closed form ---- */
static V lobe_dir(int m,float s){float a=hrand(5,m,0)*6.2832f+.7f*sinf(s*1.1f+m),b=(hrand(5,m,1)*2-1)*1.2f+.4f*sinf(s*.9f+m*1.7f);return v3(cosf(a)*cosf(b),sinf(b),sinf(a)*cosf(b));}
static V sparkler_bp(float tt){float burnt=.09f*ss(8.3f,16.8f,tt)+.004f*ss(7,8.5f,tt);return l2w(SPK_O,v3(0,.30f-burnt,0));}
static void sparkler_ball(float t){float s=t*DT_SPARK;const float rate=13000,E=.026f;long i0=(long)floorf((s-.30f)*rate),i1=(long)ceilf(s*rate);unsigned sd=4321;
 for(long i=i0;i<=i1;i++){unsigned id=(unsigned)(i+2000000);float birth=(i+hrand(sd,id,0))/rate;if(birth>s)continue;float tb=birth/DT_SPARK;float A=spark_amt(tb);if(hrand(sd,id,1)>A*1.02f)continue;
  Spark p;memset(&p,0,sizeof p);V bp=sparkler_bp(tb);V d=rvec(sd,id,2);if(hrand(sd,id,4)<.6f){int m=(int)(hrand(sd,id,5)*26);d=norm(add(mul(lobe_dir(m,s),.95f),mul(d,.42f)));}
  float h6=hrand(sd,id,6),h7=hrand(sd,id,7);int flier=hrand(sd,id,8)<.09f;float v=(.42f+.70f*h6)*(flier?2.0f:1);
  p.p0=add(bp,mul(d,.0022f));p.v0=mul(d,v);p.birth=birth;p.life=(.022f+.034f*h7)*(flier?2.6f:1);p.drag=7;p.grav=9.8f;p.br=3.4f+3.0f*h6;p.sz=.50f;p.c0=WHITEHOT;p.c1=GOLD;p.id=id;
  if(s-birth<p.life+E)spark_draw(&p,s,E);
  int nc=hrand(sd,id,9)<.72f?1+(int)(hrand(sd,id,10)*3.2f):0;if(!nc)continue;V pe=spark_pos(&p,p.life),pv=norm(sub(pe,spark_pos(&p,p.life-.003f)));float tc=birth+p.life;if(tc>s)continue;
  for(int c=0;c<nc;c++){Spark q;memset(&q,0,sizeof q);V dd=norm(add(pv,mul(rvec(sd,id,20+c*3),.95f)));q.p0=pe;q.v0=mul(dd,v*(.45f+.35f*hrand(sd,id,40+c)));q.birth=tc;q.life=.010f+.020f*hrand(sd,id,50+c);q.drag=9;q.grav=9.8f;q.br=p.br*1.15f;q.sz=.46f;q.c0=WHITEHOT;q.c1=GOLD;q.id=id*7+c;
   if(s-tc<q.life+E)spark_draw(&q,s,E);
   if(hrand(sd,id,60+c)<.42f){V qe=spark_pos(&q,q.life),qv=norm(sub(qe,spark_pos(&q,q.life-.002f)));float tg=tc+q.life;if(tg>s)continue;for(int g=0;g<2;g++){Spark r;memset(&r,0,sizeof r);V d3=norm(add(qv,mul(rvec(sd,id,70+c*5+g*2),1.0f)));r.p0=qe;r.v0=mul(d3,v*.38f);r.birth=tg;r.life=.007f+.010f*hrand(sd,id,90+c*2+g);r.drag=10;r.grav=9.8f;r.br=p.br*.9f;r.sz=.44f;r.c0=WHITEHOT;r.c1=GOLD;r.id=id*13+c*2+g;if(s-tg<r.life+E)spark_draw(&r,s,E);}}}}}
static void mask_mul(float(*f)(int,int,float),float t){for(int j=0;j<CH;j++)for(int i=0;i<CW;i++){float sf=f(i,j,t);float*p=IM+(j*CW+i)*3,*q=FXB+(j*CW+i)*3;for(int c=0;c<3;c++){p[c]*=sf;q[c]*=sf;}}
 for(int j=0;j<CQH;j++)for(int i=0;i<CQW;i++){float sf=f(i*4+2,j*4+2,t);float*s=SMK+(j*CQW+i)*4;s[0]*=sf;s[1]*=sf;s[2]*=sf;}}
static float name_maskp(int i,int j,float t){return 1-.92f*ss(.57f,.65f,(j+.5f)/CH)*(1-ss(5,9.5f,t));}
static float name_mask(int i,int j,float t){float a=1-.62f*ss(.46f,.30f,(i+.5f)/CW),b=1-.62f*ss(.72f,.84f,(j+.5f)/CH);float k=ss(0,5,t);return lerp(a,1,k)*lerp(1,b,k);}
void shot_fx(float t,int land){
 if(SHOT==S_SPARK){float s=t*DT_SPARK;float A=SPK_A;float lit=ss(6.8f,8,t);
  if(lit>0){glow(SPK_BP,.0030f,mul(v3(1,.80f,.52f),lit*(.5f+.9f*A)));}
  sparkler_ball(t);
  SmokeEm sm;memset(&sm,0,sizeof sm);sm.pos=add(SPK_BP,v3(0,.01f,0));sm.vel=v3(.02f,.10f,0);sm.wind=v3(.035f,0,0);sm.rate=30;sm.life=1.2f;sm.rise=.20f;sm.r0=.005f;sm.grow=.022f;sm.dens=.035f;sm.t0=7.2f*DT_SPARK;sm.t1=99;sm.jit=.03f;sm.seed=31;smoke_draw(&sm,s);}
 if(SHOT==S_CAKE){float s=(t-13)*DT_CAKE;Obj*o=&OB[0];
  if(t>9.6f&&t<13.4f){float w=cl((t-10)/3,0,1);V lp=w<.5f?mix(FUC,FUB,w*2):mix(FUB,FUA,w*2-1);V wp=l2w(o,lp);float k=ss(9.6f,10.6f,t)*(1-ss(12.9f,13.4f,t));glow(add(wp,v3(0,.0012f,0)),.0018f,mul(HOT,.8f*k));
   Emitter e;memset(&e,0,sizeof e);e.pos=add(wp,v3(0,.0015f,0));e.dir=v3(.3f,1,.2f);e.spread=1.2f;e.speed=.42f;e.speedvar=.6f;e.rate=520;e.life=.10f;e.lifevar=.7f;e.drag=5;e.grav=6;e.br=.42f*k;e.sz=.5f;e.t0=-9;e.t1=99;e.expo=.03f;e.c0=HOT;e.c1=GOLD;e.seed=19;emitter_draw(&e,t*DT_CAKE);
   SmokeEm sm;memset(&sm,0,sizeof sm);sm.pos=wp;sm.vel=v3(0,.08f,0);sm.wind=v3(.02f,0,0);sm.rate=20;sm.life=.9f;sm.rise=.12f;sm.r0=.004f;sm.grow=.020f;sm.dens=.04f*k;sm.t0=-9;sm.t1=99;sm.jit=.02f;sm.seed=5;smoke_draw(&sm,t*DT_CAKE);}
  for(int i=0;i<3;i++){float tau=s-SH_T0[i];if(tau<0)continue;float m=ss(0,.14f,tau)*(1-ss(.14f,.62f,tau));V mouth=SH_L[i];
   if(m>.002f){glow(add(mouth,v3(0,.004f,0)),.008f,mul(v3(1,.80f,.52f),.30f*m));
    Emitter e;memset(&e,0,sizeof e);e.pos=add(mouth,v3(0,-.004f,0));e.dir=sub(shell_pos(i,SH_T0[i]+.2f),mouth);e.spread=.42f;e.speed=1.35f;e.speedvar=.7f;e.rate=3600;e.life=.28f;e.lifevar=.7f;e.drag=5;e.grav=2.5f;e.br=.95f;e.bounce=1;e.sz=.55f;e.t0=SH_T0[i];e.t1=SH_T0[i]+.14f;e.expo=.04f;e.c0=HOT;e.c1=GOLD;e.seed=140+i;emitter_draw(&e,s);}
   SmokeEm sm;memset(&sm,0,sizeof sm);sm.pos=add(mouth,v3(0,.006f,0));sm.vel=v3(0,.55f,0);sm.wind=v3(.03f,0,0);sm.rate=34;sm.life=1.5f;sm.rise=.10f;sm.r0=.011f;sm.grow=.050f;sm.dens=.07f;sm.t0=SH_T0[i];sm.t1=SH_T0[i]+.55f;sm.jit=.10f;sm.seed=60+i;smoke_draw(&sm,s);}
  shells_draw(s,1);}
 if(SHOT==S_NAME){float s=1.2f+t*DT_NAME;shells_draw(s,1);if(getenv("DBG"))for(int i=0;i<3;i++){float x,y,z;V p=shell_pos(i,s);proj(p,&x,&y,&z);fprintf(stderr,"shell %d at %.2f %.2f %.2f -> %.0f %.0f\n",i,p.x,p.y,p.z,x,y);}
  for(int i=0;i<4;i++){Burst b=mk_burst(i,land);float tau=s-b.t0;if(tau<=0)continue;burst_draw(&b,s);
   float fl=ss(0,.10f,tau)*(1-ss(.10f,.50f,tau));(void)fl;
   for(int k=0;k<5;k++){V j=rvec(b.seed,k,30);float r=b.R*(.30f+.20f*sqrtf(tau));V p=add(b.c,add(mul(j,b.R*.33f*(1-expf(-tau*1.5f))),v3(.03f*tau,-.015f*tau,0)));smoke_puff(p,r,.0035f*ss(.3f,1.2f,tau)*(1-ss(1.6f,3.6f,tau)),b.seed+k*3.1f);}}
  if(land&&CW==1280&&CH==720)mask_mul(name_mask,t);if(CW==540&&CH==960&&t<9.5f)mask_mul(name_maskp,t);}
}
int main(int c,char**v){if(c<5){fprintf(stderr,"usage: shots_b <spark|cake|name> <time> <W> <H> [gain]\n");return 1;}
 SHOT=!strcmp(v[1],"spark")?S_SPARK:!strcmp(v[1],"cake")?S_CAKE:S_NAME;if(c>5)GAIN=atof(v[5]);if(getenv("SPP"))core_spp=atoi(getenv("SPP"));core_frame(atof(v[2]),atoi(v[3]),atoi(v[4]),stdout);return 0;}
