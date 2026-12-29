// shots_a: rocket, pot, chak.  ./shots_a <shot> <time in web frames> <W> <H> [exposure mul] > raw rgb24
#include "core.h"
#define SPF .12f
#define D2R 0.0174533f
static int SHOT,FILMF;static float XMUL=1;
static Obj RK;static V FUSE_P;static float FUSE_A;
static V path3(V a,V b,V c,float u){u=cl(u,0,1);return u<.5f?mix(a,b,u*2):mix(b,c,u*2-1);}
static void fuse_light(V p,float a){FUSE_P=p;FUSE_A=a;if(a>0){fire_light(p,v3(1,.62f,.25f),.0011f*a,.004f,0);}}
static void fuse_fx(float t,unsigned seed){if(FUSE_A<=0)return;float fl=.8f+.3f*sinf(t*9.1f)*sinf(t*3.3f);glow(FUSE_P,.0016f,mul(WHITEHOT,5*FUSE_A*fl));glow(FUSE_P,.007f,mul(GOLD,.55f*FUSE_A*fl));
 Emitter e={0};e.pos=FUSE_P;e.dir=v3(0,1,0);e.spread=1.5f;e.speed=.55f;e.speedvar=.6f;e.rate=70;e.life=.16f;e.lifevar=.5f;e.drag=4;e.grav=9.8f;e.br=.5f*FUSE_A;e.sz=.55f;e.t0=-9;e.t1=99;e.expo=.035f;e.c0=HOT;e.c1=GOLD;e.seed=seed;emitter_draw(&e,t*SPF);}
/* ================= ROCKET ================= */
static float rk_jet(float t){return ss(25.6f,27.3f,t)*(1-.93f*ss(27.4f,29,t));}
static float cdark(const Obj*o,V q,int*part){*part=0;float rr=hypotf(q.x,q.z);float n=.004f*fbmn(q.x*60+3,q.z*60,3);float d=len(v3(q.x,(q.y+.004f)*1.55f,q.z))-(.036f+n);(void)rr;return d*.6f;}
static void mdark(const Obj*o,V q,int part,Mat*m){float f=fbmn(q.x*300,q.z*300+q.y*200,4);m->a=mul(v3(.30f,.20f,.14f),.5f+.8f*f);m->sp=.03f;m->gl=10;m->bump=.6f;}
static void rocket_setup(float t,int land){
 float u=cl(t/9.5f,0,1);float eo=1-powf(1-u,1.8f);eo=lerp(eo,ss(0,1,u),.35f);float tilt=(1-eo)*88.6f*D2R;
 float lift=.065f*powf(ss(26.2f,29.6f,t),1.5f);
 float sp=cl((t-10)/12,0,1);sp=lerp(sp,ss(0,1,sp),.25f);float spin=(80-108*(1-sp))*D2R;
 Obj*o=put(T_ROCKET,v3(0,.010f+lift,0),0,tilt,1,0);o->piv=v3(-.0192f,-.335f,0);obj_rot(o,0,tilt,spin);RK=*o;
 Obj*c=put(T_CUSTOM,v3(0,0,0),.4f,0,1,0);c->csdf=cdark;c->cmat=mdark;c->bc=v3(0,.01f,0);c->br=.045f;
 /* near props, dim and out of focus */
 float sx=land?1:1;Obj*p;p=put(T_POT,v3(-.165f*sx,0,.615f),1.1f,0,1,1);p->dim=.75f;p=put(T_CHAK,v3(-.065f*sx,0,.70f),.6f,0,1,0);p->dim=.75f;p=put(T_BUNDLE,v3(-.33f,0,.50f),-.5f,0,1,0);p->dim=.75f;
 float s1=ss(0,9,t),s2=ss(10,21,t);float th=10*D2R*s2;float cz=lerp(.90f,.48f,s1),cy=lerp(.06f,.14f,s1)+.06f*s2;
 V eye=v3(cz*sinf(th),cy,cz*cosf(th));V tg=l2w(&RK,v3(0,.085f,0));tg=mix(tg,v3(tg.x*.6f,tg.y,tg.z),0);
 float s4=ss(21.5f,27,t);float fy=land?lerp(.52f,.36f,s1)-.07f*s4:FILMF?lerp(.52f,.36f,s1)-.06f*s4:lerp(.46f,.30f,s1)-.11f*s4;float fov=(land?lerp(28,38,s1):lerp(34,44,s1))+(land?9:13)*s4;
 cam_set(eye,tg,fov,land?.66f:.5f,fy,0,lerp(.006f,.0035f,s1));
 LAMP.aim=mix(v3(-.16f,.22f,.1f),tg,s1);LAMP.inner=lerp(.988f,.9975f,s1);LAMP.outer=lerp(.84f,.972f,s1);SAFE_MIN=land?.15f:.05f;LAMP.i=2.3f*(1-.7f*ss(22,26,t));
 /* fuse */
 float fu=(t-22)/4.6f;float fa=ss(21.6f,22.6f,t)*(1-ss(26.4f,27.2f,t));V fp=l2w(&RK,path3(v3(.004f,-.045f,.013f),v3(.009f,-.020f,.009f),v3(.004f,.001f,.003f),fu));fuse_light(fp,fa);
 float J=rk_jet(t);if(J>0){float fl=1+.07f*sinf(t*11)+.05f*sinf(t*23.7f);V b=l2w(&RK,v3(0,-.05f,0));fire_light(b,v3(1,.72f,.38f),.020f*J*fl,.035f,1);fire_light(l2w(&RK,v3(0,-.16f,0)),GOLD,.05f*J*fl,.09f,0);fire_light(v3(0,.03f,.0f),GOLD,.02f*J*fl,.08f,0);}
 EXPO=rest_env(t,30)*XMUL;}
static void rk_mod(const Emitter*e,float birth,unsigned id,Spark*s){float J=rk_jet(birth/SPF);s->br*=J;s->v0=mul(s->v0,.45f+.55f*J);}
static void rocket_fx(float t,int land){float ts=t*SPF;fuse_fx(t,11);float J=rk_jet(t);
 if(t>25){V b=l2w(&RK,v3(0,-.004f,0));V dn=norm(sub(l2w(&RK,v3(0,-1,0)),l2w(&RK,v3(0,0,0))));
  Emitter e={0};e.pos=b;e.dir=dn;e.spread=.15f;e.speed=4.2f;e.speedvar=.6f;e.rate=7000;e.life=.062f;e.lifevar=.7f;e.drag=7;e.grav=6;e.br=42;e.sz=1.15f;e.t0=25.5f*SPF;e.t1=99;e.expo=.04f;e.c0=v3(1,.80f,.50f);e.c1=v3(1,.45f,.10f);e.seed=21;e.mod=rk_mod;emitter_draw(&e,ts);
  Emitter f=e;f.spread=.36f;f.speed=3.2f;f.speedvar=.5f;f.rate=1100;f.life=.26f;f.drag=2.2f;f.grav=9.8f;f.br=12;f.sz=.7f;f.expo=.045f;f.c0=HOT;f.c1=EMBER;f.seed=22;f.bounce=1;f.tw=.25f;emitter_draw(&f,ts);
  {Emitter c2=e;c2.spread=.05f;c2.speed=3.2f;c2.rate=3000;c2.life=.03f;c2.br=8;c2.sz=1.1f;c2.c0=WHITEHOT;c2.c1=HOT;c2.seed=23;emitter_draw(&c2,ts);}glow(l2w(&RK,v3(0,-.006f,0)),.004f,mul(WHITEHOT,2.5f*J));for(int k=0;k<5;k++)glow(l2w(&RK,v3(0,-.03f-.035f*k,0)),.011f-.0012f*k,mul(GOLD,.30f*J*(1-.17f*k)));
  SmokeEm s={0};s.pos=add(b,mul(dn,.10f));s.vel=mul(dn,.9f);s.wind=v3(.04f,0,0);s.rate=90;s.life=1.8f;s.rise=.10f;s.r0=.02f;s.grow=.07f;s.dens=.035f;s.wind=v3(.09f,0,0);s.t0=26*SPF;s.t1=99;s.seed=5;s.jit=.5f;smoke_draw(&s,ts);}}
/* ================= POT ================= */
static float pot_h(float t){return (.03f+.35f*ss(15,21.5f,t))*(1-.74f*ss(22.2f,25,t));}
static float pot_on(float t){return ss(14.4f,15.4f,t)*(1-.90f*ss(22.6f,25,t));}
static void pot_setup(float t,int land){float sp=cl(t/11,0,1);sp=lerp(sp,ss(0,1,sp),.25f);float az=(7+15*ss(0,11,t))*D2R;float a=(68-99*(1-sp))*D2R;
 Obj*o=put(T_POT,v3(0,0,0),0,0,1,0);obj_rot(o,0,0,a);RK=*o;
 float s3=ss(15,22,t);float cy=lerp(.12f,.09f,ss(0,11,t)),cz=lerp(.42f,.60f,s3);V eye=v3(cz*sinf(az),cy,cz*cosf(az));V tg=v3(0,lerp(.05f,.16f,s3),0);
 float fov=land?lerp(26,48,s3):lerp(34,60,s3);float fy=land?lerp(.56f,.60f,s3):FILMF?lerp(.50f,.50f,s3):lerp(.42f,.42f,s3);
 cam_set(eye,tg,fov,land?.66f:.5f,fy,cz,lerp(.0035f,.0022f,s3));
 SAFE_MIN=land?.16f:.08f;LAMP.aim=v3(0,.04f,0);LAMP.inner=.9965f;LAMP.outer=.945f;LAMP.i=2.1f*(1-.7f*ss(12,15,t));
 float h=.09f;float fa=ss(11.6f,12.4f,t)*(1-ss(14.6f,15.3f,t));V fp=l2w(&RK,path3(v3(.009f,h+.019f,-.001f),v3(.003f,h+.011f,.002f),v3(0,h+.002f,0),(t-12)/2.7f));fuse_light(fp,fa);
 float on=pot_on(t),H=pot_h(t);if(on>0){float fl=1+.06f*sinf(t*9.7f)+.05f*sinf(t*21.3f);float pw=on*powf(H/.38f,.6f)*fl;
  fire_light(v3(0,h+.012f+H*.16f,0),v3(1,.74f,.40f),.040f*pw,.022f,1);fire_light(v3(0,h+H*.55f,0),GOLD,.11f*pw,.10f,0);}
 EXPO=rest_env(t,26)*XMUL;}
static void pot_mod(const Emitter*e,float birth,unsigned id,Spark*s){float tb=birth/SPF;float on=pot_on(tb),H=pot_h(tb);float v=sqrtf(2*9.8f*H)*1.02f;s->v0=mul(s->v0,v);s->br*=on;s->life*=.45f+.55f*sqrtf(H/.38f);}
static void pot_fx(float t,int land){float ts=t*SPF;fuse_fx(t,31);if(t<14)return;float h=.09f;float on=pot_on(t),H=pot_h(t);
 Emitter e={0};e.pos=v3(0,h+.003f,0);e.dir=v3(0,1,0);e.spread=.07f;e.speed=1.15f;e.speedvar=.25f;e.rate=4200;e.life=.13f;e.lifevar=.5f;e.drag=3;e.grav=9.8f;e.br=2.2f;e.sz=.8f;e.t0=14.3f*SPF;e.t1=99;e.expo=.03f;e.c0=WHITEHOT;e.c1=HOT;e.seed=41;e.mod=pot_mod;emitter_draw(&e,ts);
 Emitter f=e;f.spread=.25f;f.speed=1.0f;f.speedvar=.30f;f.rate=3000;f.life=.62f;f.lifevar=.45f;f.drag=1.3f;f.br=1.5f;f.sz=.72f;f.expo=.05f;f.c0=HOT;f.c1=EMBER;f.seed=42;f.tw=.15f;f.wind=v3(.15f,0,0);emitter_draw(&f,ts);
 Emitter g=f;g.spread=.33f;g.speed=.8f;g.rate=160;g.life=1.0f;g.drag=.6f;g.br=1.3f;g.sz=.8f;g.bounce=1;g.seed=43;g.tw=.4f;g.c0=GOLD;emitter_draw(&g,ts);
 glow(v3(0,h+.004f,0),.004f,mul(WHITEHOT,4*on));glow(v3(0,h+.012f+H*.05f,0),.008f+H*.02f,mul(GOLD,.35f*on));
 SmokeEm s={0};s.pos=v3(0,h+.10f,0);s.vel=v3(.05f,.9f,0);s.wind=v3(.07f,0,0);s.rate=80;s.life=2.4f;s.rise=.16f;s.r0=.02f;s.grow=.075f;s.dens=.026f;s.wind=v3(.10f,0,0);s.t0=15.2f*SPF;s.t1=25.5f*SPF;s.seed=6;s.jit=.4f;smoke_draw(&s,ts);}
/* ================= CHAK ================= */
static float ck_e(float t){float a=ss(12.2f,16.2f,t);return a*a*(1-.93f*ss(19.8f,23,t));}
#define CKN 6200
static float CKP[CKN];static const float CKW=2*3.14159f*17;
static void ck_init(void){float a=0;for(int i=0;i<CKN;i++){CKP[i]=a;a+=CKW*ck_e(i*.0005f/SPF)*.0005f;}}
static float ck_phi(float ts){float x=cl(ts/.0005f,0,CKN-1.01f);int i=(int)x;return lerp(CKP[i],CKP[i+1],x-i);}
static void chak_setup(float t,int land){float s1=ss(0,9,t),s2=ss(9.5f,14.5f,t),s3=ss(13,20,t);float el=lerp(35,62,s1)*D2R,az=lerp(-10,10,s1)*D2R;float d=lerp(.388f,.43f,s2)+.04f*s3;
 V eye=v3(d*cosf(el)*sinf(az),d*sinf(el),d*cosf(el)*cosf(az));float fov=land?lerp(19,29,s2):lerp(32,49,s2);
 cam_set(eye,v3(0,.004f,0),fov,land?.66f:.5f,land?.5f:FILMF?.46f:.36f,d,lerp(.0035f,.002f,s2));
 float ts=t*SPF;float E=ck_e(t);float phi=ck_phi(ts);Obj*o=put(T_CHAK,v3(0,0,0),0,0,1,0);obj_rot(o,0,0,phi);o->blur=fminf(CKW*E*.045f,1.1f);RK=*o;
 SAFE_MIN=lerp(.25f,.10f,ss(11,15,t));LAMP.aim=v3(0,0,0);LAMP.inner=.9972f;LAMP.outer=.955f;LAMP.i=2.0f*(1-.7f*ss(10,13,t));
 float fa=ss(9.6f,10.4f,t)*(1-ss(12.6f,13.4f,t));V fp=l2w(&RK,path3(v3(.054f,.0022f,.011f),v3(.043f,.0055f,.008f),v3(.033f,.0062f,.001f),(t-10)/2.8f));fuse_light(fp,fa);
 if(E>0){float fl=1+.05f*sinf(t*8.3f)+.04f*sinf(t*19.1f);for(int k=0;k<10;k++){float a=k*.62832f+t*.9f;fire_light(v3(.065f*cosf(a),.045f,.065f*sinf(a)),v3(1,.62f,.26f),.0011f*E*fl,.03f,0);}REFL=2.2f;}
 EXPO=rest_env(t,24)*XMUL;}
static void ck_mod(const Emitter*e,float birth,unsigned id,Spark*s){float E=ck_e(birth/SPF);float ph=ck_phi(birth)+.35f;float c=cosf(ph),sn=sinf(ph);float R=.035f;
 float h1=hrand(e->seed,id,11),h2_=hrand(e->seed,id,12),h3=hrand(e->seed,id,13);V tang=v3(sn,0,c),rad=v3(c,0,-sn);/* matches obj_rot spin sense */
 s->p0=v3(R*c,.006f,-R*sn);float v=e->speed*(.55f+.45f*E)*(.75f+.5f*h1);s->v0=add(mul(tang,v),add(mul(rad,v*(.10f+.25f*h2_)),v3(0,e->speedvar*h3*h3,0)));s->br*=E;}
static void chak_fx(float t,int land){float ts=t*SPF;fuse_fx(t,51);float E=ck_e(t);if(t<12.5f)return;
 Emitter e={0};e.pos=v3(0,0,0);e.dir=v3(0,1,0);e.speed=1.55f;e.speedvar=.35f;e.rate=3400;e.life=.22f;e.lifevar=.45f;e.drag=12.5f;e.grav=1.2f;e.br=11;e.sz=1.3f;e.t0=12.5f*SPF;e.t1=99;e.expo=.075f;e.c0=v3(1,.86f,.56f);e.c1=v3(1,.26f,.025f);e.seed=61;e.mod=ck_mod;e.tw=.1f;emitter_draw(&e,ts);
 Emitter f=e;f.speed=2.1f;f.speedvar=1.0f;f.rate=150;f.life=.42f;f.expo=.05f;f.drag=8;f.grav=9.8f;f.br=1.5f;f.bounce=1;f.seed=62;f.c0=HOT;f.c1=EMBER;f.tw=.4f;emitter_draw(&f,ts);
 /* nozzle flame swept round the rim during the exposure */
 float p1=ck_phi(ts)+.35f,p0=ck_phi(ts-.045f)+.35f;if(p1-p0>6.2832f)p0=p1-6.2832f;if(E>.01f){int K=40;float R=.0355f;V a=v3(R*cosf(p0),.007f,-R*sinf(p0));for(int k=1;k<=K;k++){float p=lerp(p0,p1,(float)k/K);V b=v3(R*cosf(p),.007f,-R*sinf(p));streak(a,b,1.3f,mul(WHITEHOT,1.2f*E/K*(p1-p0>6?1:.5f+.5f*k/K)*8));a=b;}
  }
 SmokeEm s={0};s.pos=v3(0,.03f,0);s.vel=v3(0,.35f,0);s.wind=v3(.05f,0,.01f);s.rate=50;s.life=2.0f;s.rise=.14f;s.r0=.03f;s.grow=.09f;s.dens=.010f;s.t0=13.5f*SPF;s.t1=23.5f*SPF;s.seed=7;s.jit=.5f;smoke_draw(&s,ts);}
void shot_setup(float t,int land){if(SHOT==0)rocket_setup(t,land);else if(SHOT==1)pot_setup(t,land);else chak_setup(t,land);}
void shot_fx(float t,int land){if(SHOT==0)rocket_fx(t,land);else if(SHOT==1)pot_fx(t,land);else chak_fx(t,land);}
int main(int ac,char**av){if(ac<5){fprintf(stderr,"shots_a <rocket|pot|chak> <t> <W> <H> [expmul]\n");return 1;}SHOT=!strcmp(av[1],"rocket")?0:!strcmp(av[1],"pot")?1:2;float t=atof(av[2]);int W=atoi(av[3]),H=atoi(av[4]);if(ac>5)XMUL=atof(av[5]);
 FILMF=(H>W&&!(W==540&&H==960));if(getenv("SPP"))core_spp=atoi(getenv("SPP"));ck_init();core_frame(t,W,H,stdout);return 0;}
