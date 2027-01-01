export const VERT = `attribute vec2 p; varying vec2 v; void main(){ v=p; gl_Position=vec4(p,0.,1.); }`;

/** 色のついたガラスを、光線を進めて描く。厚いところほど濃く、薄いふちほど明るい */
export const FRAG = `precision highp float;
varying vec2 v;
uniform vec2 res; uniform vec4 b[7];
uniform float k, flat_, crack, lump, rot, tilt, dark, soft, wob, time;
const float FL=-.6;
float smin(float a,float c,float q){ float h=max(q-abs(a-c),0.)/q; return min(a,c)-h*h*q*.25; }
float map(vec3 p){
  vec3 q=vec3(p.x,FL+(p.y-FL)/flat_,p.z);
  float d=9.;
  for(int i=0;i<7;i++){ vec3 c=b[i].xyz; c.y+=wob*.05*sin(time*9.+float(i)*1.9); c.x+=wob*.03*cos(time*8.+float(i)); d=smin(d,length(q-c)-b[i].w,k); }
  if(crack>.01){ float g=abs(sin(q.x*5.2+.9*sin(q.z*6.+q.y*5.)+.5*sin(q.y*11.))); d+=crack*.055*smoothstep(.34,0.,g)*smoothstep(1.15,.8,abs(q.x)); }
  if(lump>.01) d+=lump*.032*sin(q.x*8.+1.)*sin(q.y*9.)*sin(q.z*9.+2.);
  return d*mix(1.,flat_,.85);
}
vec3 nor(vec3 p){ vec2 e=vec2(.004,-.004); return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
float box(vec3 d,vec3 c,vec2 s,float f){ vec3 u=normalize(cross(vec3(0.,1.,.01),c)),w=cross(c,u); float z=dot(d,c); if(z<.05) return 0.; vec2 a=abs(vec2(dot(d,u),dot(d,w))/z)-s; return smoothstep(f,0.,max(a.x,a.y)); }
// 撮影スタジオの光。上の大きな面光源、左の細い光、奥の回り込み
vec3 env(vec3 d){
  float y=d.y*.5+.5;
  vec3 c=mix(mix(vec3(.74,.80,.84),vec3(1.),smoothstep(.15,.8,y)),mix(vec3(.07,.1,.11),vec3(.34,.42,.45),y),dark);
  c+=vec3(1.5)*box(d,normalize(vec3(-.35,.9,.45)),vec2(.42,.2),.34);
  c+=vec3(.9)*box(d,normalize(vec3(-1.,.25,.5)),vec2(.07,.5),.2);
  c+=vec3(.7,.95,1.)*.5*box(d,normalize(vec3(.9,.3,-.5)),vec2(.3,.6),.3);
  return c;
}
void main(){
  vec2 uv=v*vec2(1.,res.y/res.x);
  float ct=cos(tilt),stl=sin(tilt),cr=cos(rot),sr=sin(rot);
  vec3 ro=vec3(0.,0.,6.4), rd=normalize(vec3(uv*.272,-1.));
  ro.yz=mat2(ct,-stl,stl,ct)*ro.yz; rd.yz=mat2(ct,-stl,stl,ct)*rd.yz;
  ro.y-=.22;
  ro.xz=mat2(cr,sr,-sr,cr)*ro.xz; rd.xz=mat2(cr,sr,-sr,cr)*rd.xz;
  vec3 L=normalize(vec3(-.35,.9,.45)); L.xz=mat2(cr,sr,-sr,cr)*L.xz;
  mat2 un=mat2(cr,-sr,sr,cr);
  float t=4.6,mn=1.,tm=4.6; bool hit=false;
  for(int i=0;i<72;i++){ float d=map(ro+rd*t); if(d/t<mn){mn=d/t;tm=t;} if(d<.0012){hit=true;break;} t+=d*.9; if(t>9.) break; }
  // 床の影と、ガラスを抜けた色の光
  vec4 o=vec4(0.);
  float tf=(FL-ro.y)/rd.y;
  if(rd.y<0.){
    vec3 f=ro+rd*tf; float a=1.;
    for(int i=1;i<6;i++){ float h=.07*float(i)*float(i)*.55; a=min(a,.5+.5*map(f+L*h)/(h*.55+.05)); }
    a=clamp(a,0.,1.); float sh=1.-smoothstep(0.,1.,a);
    float fade=smoothstep(1.62,.95,length((un*f.xz)*vec2(.94,1.)));
    vec3 sc=mix(vec3(.0,.36,.38),vec3(.02,.05,.06),.35+dark*.65);
    float al=sh*fade*mix(.42,.75,dark);
    o=vec4(sc*al,al);
  }
  float px=.272*2./res.x;
  float cov=hit?1.:1.-smoothstep(0.,px*1.3,mn);
  if(cov>0.){
    if(!hit) t=tm;
    vec3 p=ro+rd*t,n=nor(p); if(!hit) p-=n*(map(p)+.004); n=normalize(n-rd*max(dot(n,rd)+.02,0.));
    vec3 rf=refract(rd,n,1./1.34); float th=.02;
    for(int i=0;i<18;i++){ float d=-map(p+rf*th); if(d<.002&&i>1) break; th+=max(d,.03); }
    th=max(th,.16); vec3 q=p+rf*th,n2=-nor(q); vec3 ex=refract(rf,n2,1.34); if(dot(ex,ex)<.1) ex=reflect(rf,n2);
    vec3 w=ex; w.xz=un*w.xz; vec3 r=reflect(rd,n); r.xz=un*r.xz;
    float dens=mix(1.25,.62,soft);
    vec3 sig=mix(vec3(2.7,.56,.68),vec3(2.5,.44,.38),soft)*dens;
    vec3 tr=exp(-sig*th)*(env(w)*.86+.1);
    vec3 glow=mix(vec3(.0,.55,.56),vec3(.1,.68,.78),soft)*(1.-exp(-th*1.7))*(.2+.26*max(dot(n,L),0.)+dark*.34);
    float back=pow(max(dot(n,normalize(vec3(-L.x*1.3,-.55,L.z))),0.),2.2)*smoothstep(.02,.34,p.y-FL);
    glow+=mix(vec3(.30,.95,.86),vec3(.5,1.,1.),soft)*back*mix(.5,.36,soft);
    float fr=.035+.965*pow(1.-max(dot(n,-rd),0.),5.);
    float ao=smoothstep(-.05,.5,p.y-FL);
    vec3 c=(tr+glow)*mix(.74,1.,ao)+env(r)*fr*.9;
    c+=vec3(1.)*box(r,normalize(vec3(-.35,.9,.45)),vec2(.42,.2),.3)*.34*mix(.75,1.15,soft);
    vec3 m=min(c,1.); c=mix(c,m*m*(3.-2.*m),.25);
    c=c/(1.+max(c-.9,0.)*.55);
    o=mix(o,vec4(clamp(c,0.,1.),1.),cov);
  }
  gl_FragColor=o;
}`;
