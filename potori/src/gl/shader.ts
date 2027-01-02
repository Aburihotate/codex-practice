export const VERT = `attribute vec2 p; varying vec2 v; void main(){ v=p; gl_Position=vec4(p,0.,1.); }`;

/**
 * 色のついたガラスを、光線を進めて描く。商品撮影と同じ考えで、大きな面光源と、輪郭を締める黒い板を置く。
 * 光は 表面で映り込み → 屈折して中へ → 厚みのぶん色づき → 反対側で屈折して外へ。床には、抜けた光の色が落ちる。
 */
export const FRAG = `precision highp float;
varying vec2 v;
uniform vec2 res; uniform vec4 b[7];
uniform float k, flat_, crack, lump, bend, rot, tilt, dark, soft, wob, time, fade, pulse, lift; uniform vec3 lamp, sig, gc, sun; uniform vec2 jit;
const float FL=-.6, Z=.262;
mat2 un;
float map(vec3 p){
  vec3 q=vec3(p.x,FL+(p.y-FL)/flat_,p.z);
  q.z-=bend*sin(q.x*2.7); // まっすぐな棒を、空間ごとS字に曲げる
  float d[7]; float m=9.,s=0.;
  for(int i=0;i<7;i++){ vec3 c=b[i].xyz; float f=float(i); c.y+=wob*.05*sin(time*9.+f*1.9); c.x+=wob*.03*cos(time*8.+f);  d[i]=length(q-c)-b[i].w; m=min(m,d[i]); }
  for(int i=0;i<7;i++) s+=exp(-(d[i]-m)/k);
  float r=m-k*log(s);
  if(crack>.01){ float x=q.x*4.7+.55*sin(q.z*5.+1.)+.35*sin(q.y*7.); float g=abs(sin(x)); r+=crack*.05*exp(-g*g*38.)*smoothstep(1.2,.85,abs(q.x)); }
  if(lump>.01) r+=lump*.026*sin(q.x*7.+1.)*sin(q.y*8.)*sin(q.z*8.+2.);
  return r*mix(1.,flat_,.85)/(1.+bend);
}
vec3 nor(vec3 p){ vec2 e=vec2(.006,-.006); return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
// 角の丸い、ふちへ向かって消える面光源
float panel(vec3 d,vec3 c,vec2 s){ vec3 u=normalize(cross(vec3(0.,1.,.01),c)),w=cross(c,u); float z=dot(d,c); if(z<.05) return 0.; vec2 a=vec2(dot(d,u),dot(d,w))/z/s; a*=a; a*=a; return exp(-(a.x+a.y)); }
vec3 env(vec3 d){
  float y=d.y;
  vec3 hi=mix(vec3(1.02,1.03,1.04),vec3(.30,.42,.45),dark), mid=mix(vec3(.80,.87,.90),vec3(.08,.13,.15),dark), lo=mix(vec3(.93,.95,.96),vec3(.03,.05,.06),dark);
  vec3 c=mix(mix(lo,mid,smoothstep(-.7,.0,y)),hi,smoothstep(.0,.75,y));
  float side=smoothstep(.62,.96,abs(d.x))*smoothstep(.55,.0,abs(y-.05));
  c*=1.-.72*side*(1.-dark*.4);
  c+=vec3(1.55,1.55,1.5)*panel(d,sun,vec2(.62,.3));
  c+=vec3(.8,.9,.95)*panel(d,normalize(vec3(.95,.34,.15)),vec2(.13,.62));
  c+=vec3(.5,.8,.85)*panel(d,normalize(vec3(-.2,.25,-1.)),vec2(.9,.3))*(.5+dark*.8);
  return c*lamp;
}
// ガラス越しに見える世界。下は自分の影で暗く、上と奥は明るい。だから上が濃く、下が明るい
vec3 thru(vec3 d,float th){
  float y=d.y; vec3 c=mix(mix(vec3(.95),vec3(.76)*mix(vec3(1.),gc/max(gc.r,max(gc.g,gc.b)),.2),smoothstep(.08,.5,th)),vec3(1.18,1.18,1.16),smoothstep(-.62,.30,y))*mix(1.,.46,dark);
  float side=smoothstep(.5,.98,abs(d.x)); c*=1.-.5*side;
  c+=vec3(1.1)*panel(d,normalize(vec3(.1,.5,-.86)),vec2(.75,.34))*mix(.45,.8,dark);
  return c*mix(vec3(1.),lamp,.4);
}
void main(){
  un=mat2(cos(rot),-sin(rot),sin(rot),cos(rot));
  mat2 to=mat2(cos(rot),sin(rot),-sin(rot),cos(rot)), tl=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt));
  vec2 uv=v*vec2(1.,res.y/res.x)+jit*2./res.x;
  vec3 ro=vec3(0.,0.,6.4), rd=normalize(vec3(uv*Z,-1.));
  ro.yz=tl*ro.yz; rd.yz=tl*rd.yz; ro.y-=.2+lift;
  vec3 rw=rd;
  ro.xz=to*ro.xz; rd.xz=to*rd.xz;
  vec3 L=sun; L.xz=to*L.xz;
  // 立体を囲む箱に当たらない光線は、進めずに済ませる
  vec3 ia=(vec3(-1.5,-.64,-.95)-ro)/rd, ib=(vec3(1.5,.68,.95)-ro)/rd, na=min(ia,ib), xb=max(ia,ib);
  float t0=max(na.x,max(na.y,na.z)), t1=min(xb.x,min(xb.y,xb.z));
  float t=t0,mn=1.,tm=t0; bool hit=false;
  if(t1>t0) for(int i=0;i<80;i++){ float d=map(ro+rd*t); if(d/t<mn){mn=d/t;tm=t;} if(d<.001){hit=true;break;} t+=d*.85; if(t>t1) break; }
  vec4 o=vec4(0.);
  if(rd.y<0.){
    vec3 f=ro+rd*((FL-lift-ro.y)/rd.y); vec2 fw=un*f.xz;
    float edge=smoothstep(1.66,.9,length(fw*vec2(.95,.9))), oc=1.,th=0.;
    if(edge>0.) for(int i=1;i<9;i++){ float h=.016*float(i)*float(i)+.02; float d=map(f+L*h); oc=min(oc,.5+.5*d/(h*.42+.03)); th+=max(-d,0.)*(.032*float(i)); }
    float sh=1.-smoothstep(0.,1.,clamp(oc,0.,1.)), lens=1.-exp(-th*30.);
    vec3 cs=mix(mix(mix(vec3(.3),gc,.2),vec3(.01),dark),gc*mix(.94,.72,dark),lens*mix(.82,.55,dark))*mix(vec3(1.),lamp,.7);
    float a=sh*edge*mix(.34,.6,dark)*(1.+lens*.5), hot=sh*edge*pow(lens,1.6);
    cs=mix(cs,min(gc*1.12+.06,1.),hot*mix(.6,.5,dark)); a=min(1.,a*(1.+hot*.55));
    o=vec4(cs*a,a);
    // 記録した瞬間、床を光の輪が広がる
    if(pulse>0.){ float q=length(fw*vec2(.86,1.)),e=(q-pulse*1.9)/.13; float g=exp(-e*e)*(1.-pulse)*.7*smoothstep(1.75,1.2,q); o=o*(1.-g)+vec4(mix(gc*.9,gc*.7+.3,dark)*g,g); }
  }
  float px=Z*2./res.x, cov=hit?1.:1.-smoothstep(0.,px*1.4,mn);
  if(cov>0.){
    if(!hit) t=tm;
    vec3 p=ro+rd*t,n=nor(p); if(!hit) p-=n*(map(p)+.004);
    float nv=max(-dot(n,rd),0.); n=normalize(n-rd*max(.04-nv,0.)); nv=max(nv,.04);
    vec3 rf=refract(rd,n,1./1.4); float th=.03;
    for(int i=0;i<30;i++){ float d=-map(p+rf*th); if(d<.004&&i>1){ th+=d; break; } th+=max(d*.96,.012); }
    th=max(th,.1);
    vec3 q=p+rf*th,n2=-nor(q), ex=normalize(rf+n2*.34);
    ex.xz=un*ex.xz; vec3 r=reflect(rd,n); r.xz=un*r.xz;
    // 波長ごとに、わずかに曲がり方が違う
    vec3 nw=n; nw.xz=un*nw.xz;
    vec3 back=vec3(thru(normalize(ex+nw*.05),th).r,thru(ex,th).g,thru(normalize(ex-nw*.07),th).b);
    vec3 tr=exp(-sig*(th+.16+.26*smoothstep(.6,.42,flat_)))*back; // 薄く広がる形でも、ほかと同じ深さの色にする
    // 中で集まった光が、光源と反対側の下に明るくたまる
    float ga=max(dot(n,normalize(vec3(-L.x*1.2,-.5,-L.z*.2)-rd*.55)),0.);
    vec3 glow=mix(gc,gc*.92+.1,soft)*(pow(ga,2.6)*.62+.05+dark*.1)*(1.-exp(-th*2.6));
    float fr=.04+.96*pow(1.-nv,5.);
    float ao=mix(.8,1.,smoothstep(.0,.42*flat_,p.y-FL+lift*.8));
    vec3 c=(tr*.9+glow*mix(vec3(1.),lamp,.45))*ao+env(r)*fr*mix(1.,.8,dark);
    c+=lamp*panel(r,sun,vec2(.5,.22))*.42;
    c+=vec3(.9,1.,1.)*panel(r,normalize(vec3(.95,.34,.15)),vec2(.1,.5))*.16;
    // 暗い背景では、濃い色が沈まないよう、後ろから輪郭を照らす
    c+=dark*mix(vec3(.62,.68,.72),gc,.45)*lamp*pow(1.-nv,2.2)*(.42+.3*smoothstep(-.3,.8,n.y));
    c=c/(1.+max(c-.82,0.)*.62);
    o=mix(o,vec4(clamp(c,0.,1.),1.),cov);
  }
  gl_FragColor=o*fade;
}`;

/** 粗く描いた絵を、なめらかに引きのばして画面へ写す */
export const COPY = `precision highp float; varying vec2 v; uniform sampler2D tex; uniform vec2 part, edge; void main(){ gl_FragColor=texture2D(tex,min((v*.5+.5)*part,edge)); }`;
