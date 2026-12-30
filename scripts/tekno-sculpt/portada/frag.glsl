#version 300 es
precision highp float;precision highp int;
uniform vec2 R;uniform vec2 J;uniform float S;uniform sampler2D cells;uniform sampler2D label;uniform vec4 site[40];uniform vec4 pos[40];uniform mat3 rot[40];uniform int N;uniform vec2 T0;
out vec4 o;
const float DISC=2.15;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return noise(p)*.5+noise(p*2.03)*.25+noise(p*4.1)*.125+noise(p*8.3)*.06;}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float cap(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
mat3 G;vec3 Gp;const float SC=1.17;
vec2 mn(vec2 a,vec2 b){return a.x<b.x?a:b;}
// the glove, in its own space: knuckles to +x, thumb on +z
vec2 glove(vec3 p){
 float d=ell(p-vec3(-.10,.10,0),vec3(.74,.66,.52));
 d=smin(d,ell(p-vec3(.22,.12,0),vec3(.52,.60,.54)),.2);
 // knuckles, a little flat in front
 d=smax(d,p.x-.70+.12*p.y*p.y,.22);
 // the fingers fold under and leave a deep crease
 float fold=ell(p-vec3(.16,-.40,.0),vec3(.56,.33,.50));
 d=smin(d,fold,.10);
 d=smin(d,cap(p,vec3(-.45,.0,0),vec3(-1.05,-.02,0),.50,.43),.28);
 float th=smin(cap(p,vec3(-.52,-.10,.36),vec3(-.10,.02,.56),.21,.235),cap(p,vec3(-.10,.02,.56),vec3(.36,-.05,.56),.25,.205),.05);
 d=smin(d,th,.035);
 float wr=smoothstep(-.35,-.7,p.x)*smoothstep(-1.12,-.85,p.x);
 d+=wr*.03*sin(p.x*36.+4.*noise(p*3.)+p.y*3.);
 d+=(fbm(p*4.)-.45)*.035;
 // creases that open from the thumb and the fold
 float s1=abs(p.z-.10-.06*sin(p.x*2.+.6));float s=smoothstep(.022,.0,s1)*step(-.1,p.y);
 d+=s*.016;
 vec2 r=vec2(d,1.);
 float q=length(p.yz);
 float rad=.50+.07*smoothstep(-1.05,-1.9,p.x);
 float cu=max(abs(p.x+1.52)-.40,q-rad);cu-=.035;cu+=(fbm(p*6.)-.45)*.018;
 r=mn(r,vec2(cu,2.));
 r=mn(r,vec2(length(vec2(p.x+1.10,q-.515))-.036,3.));r=mn(r,vec2(length(vec2(p.x+1.95,q-.585))-.036,3.));
 r=mn(r,vec2(cap(p,vec3(-1.6,0,0),vec3(-3.6,-.05,0),.42,.5)+.012*sin(p.x*26.+3.*sin(atan(p.y,p.z))),4.));
 return r;}
const float TL=-.10;const vec2 FC=vec2(.13,.465);const float FR=.205;
vec3 fold2(vec3 p){p.y-=.02;float c=cos(TL),k=sin(TL);p.xy=mat2(c,k,-k,c)*p.xy;return p;}
vec2 map(vec3 p){p=fold2(p);p.x=-abs(p.x);return glove(transpose(G)*(p-Gp)/SC)*vec2(SC*.8,1.);}
vec3 nor(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
bool bound(vec3 ro,vec3 rd,out float t0,out float t1){float a=(-1.1-ro.z)/rd.z,b=(3.0-ro.z)/rd.z;t0=max(0.,min(a,b));t1=min(12.,max(a,b));return t1>t0;}
float march(vec3 ro,vec3 rd,float mx,out float m){float t0,t1;m=0.;if(!bound(ro,rd,t0,t1))return -1.;t1=min(t1,mx);float t=t0;for(int i=0;i<96;i++){vec2 h=map(ro+rd*t);if(h.x<.0008*t+.0003){m=h.y;return t;}t+=h.x;if(t>t1)break;}return -1.;}
// broken record: every piece is a cell of the disc, moved and turned
struct Hit{float t;int id;vec2 q;vec3 n;float e;float side;};
Hit disc(vec3 ro,vec3 rd,float mx){Hit h;h.t=mx;h.id=-1;for(int i=0;i<N;i++){vec3 c=pos[i].xyz,oc=ro-c;
  // quick reject
  float b=dot(oc,rd),cc=dot(oc,oc)-site[i].z*site[i].z;if(b*b-cc<0.)continue;
  vec3 lo=transpose(rot[i])*oc,ld=transpose(rot[i])*rd;
  for(int k=0;k<5;k++){float z=mix(.02,-.02,float(k)/4.);if(ld.z>0.)z=-z;float t=(z-lo.z)/ld.z;if(t<.002||t>h.t)continue;vec2 q=(lo+ld*t).xy+site[i].xy;vec2 uv=q/(2.*DISC)+.5;if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))continue;vec4 s=texture(cells,uv);if(int(s.r*255.+.5)-1!=i)continue;if(length(q)>DISC||length(q)<.045)continue;
   h.t=t;h.id=i;h.q=q;h.e=s.g;h.side=k==0?0.:1.;h.n=rot[i]*vec3(0,0,ld.z>0.?-1.:1.);
   if(k>0){vec2 g=vec2(texture(cells,uv+vec2(.004,0)).g-texture(cells,uv-vec2(.004,0)).g,texture(cells,uv+vec2(0,.004)).g-texture(cells,uv-vec2(0,.004)).g);h.n=normalize(rot[i]*vec3(-normalize(g+1e-5),.15));}
   break;}}
 return h;}
// the collective's flower: six rings and a full centre, 1 = its outer edge
float flower(vec2 p){float d=length(p)-.384;for(int i=0;i<6;i++){float a=1.0472*float(i)+.5236;d=min(d,abs(length(p-.6*vec2(cos(a),sin(a)))-.356)-.05);}return d;}
float rnd1(inout vec3 s){s+=vec3(.137,.731,.419);return hash(s*61.7);}
float shadow(vec3 p,vec3 l,float d){float m;if(march(p,l,d,m)>0.)return 0.;return disc(p,l,d).id>=0?.0:1.;}
vec3 env(vec3 d){ // softboxes of a club: pink on the left, blue on the right, warm strip above
 vec3 c=mix(vec3(.018,.008,.035),vec3(.10,.02,.12),smoothstep(-.4,.8,d.y));
 c+=vec3(3.2,.25,1.5)*smoothstep(.72,.9,dot(d,normalize(vec3(-1,.25,.25))));
 c+=vec3(.15,1.7,3.4)*smoothstep(.76,.92,dot(d,normalize(vec3(1,.1,.1))));
 float st=smoothstep(.16,.08,abs(d.x*.9-.12-d.y*.1))*smoothstep(.45,.6,d.y)*smoothstep(-.3,.2,d.z);c+=vec3(5.,4.2,3.2)*st;
 c+=vec3(1.6,.9,.45)*smoothstep(.9,.98,dot(d,normalize(vec3(.35,-.5,.8))))*.6;return c;}
float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d);}
vec3 shade(vec3 p,vec3 n,vec3 rd,int kind,Hit h,inout vec3 s,bool deep){
 vec3 alb;float rough,f0=.04;bool gold=false;float an=0.;float r_=length(h.q);vec3 tg=vec3(0);
 if(kind<10){vec3 pw=fold2(p);bool blue=pw.x>0.;pw.x=-abs(pw.x);vec3 q=transpose(G)*(pw-Gp)/SC;float lea=noise(q*70.)*.6+noise(q*140.)*.4;
  if(kind==1){alb=(blue?vec3(.008,.055,.50):vec3(.60,.010,.016))*(.75+.5*fbm(q*4.));rough=.36+.14*lea;f0=.06;float st=smoothstep(.008,.0,abs(abs(q.z-.10-.06*sin(q.x*2.+.6))-.035))*step(.35,fract(q.x*22.))*step(-.1,q.y);alb=mix(alb,vec3(.85,.7,.45),st*.9);n=normalize(n+.10*(vec3(noise(q*60.),noise(q*60.+9.),noise(q*60.+21.))-.5));
   if(q.z>.05){vec2 u=(q.xy-FC)/FR;float fl=flower(u);if(fl<.03){gold=fl<.0;alb=gold?vec3(.80,.40,.07):vec3(.02);rough=.30+.12*lea;f0=gold?.55:.04;}}}
  else if(kind==2){alb=vec3(.03,.025,.03);rough=.35+.1*lea;float a=atan(q.z,q.y);vec2 u=vec2(.5+(q.x+1.52)/.74*(blue?-1.:1.),.5-(a-1.45)/.75);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float w=texture(label,vec2(u.x,.0+u.y*.25)).a;alb=mix(alb,vec3(.95,.62,.08),w);}n=normalize(n+.12*(vec3(noise(q*50.),noise(q*50.+9.),noise(q*50.+21.))-.5));}
  else if(kind==3){alb=vec3(.95,.60,.12);rough=.22;f0=.6;}
  else {float wv=noise(q*vec3(120,40,40));alb=vec3(.80,.74,.66)*(.72+.4*wv);rough=.8;}}
 else{float r=length(h.q);if(h.side>.5){alb=vec3(.03);rough=.25;f0=.06;}
  else if(r<.74){vec4 lb=texture(label,vec2(h.q/(1.48)+.5)*vec2(1,.75)+vec2(0,.25));alb=lb.rgb*lb.rgb;rough=.45;}
  else{alb=vec3(.012);rough=.16;f0=.09;float gr=sin(r*420.);an=(r<.80||r>2.09||abs(r-1.22)<.014||abs(r-1.66)<.014)?0.:1.;vec2 rr=normalize(h.q);vec3 rad=rot[h.id]*vec3(rr,0);n=normalize(n+rad*gr*.05*an);tg=rot[h.id]*vec3(-rr.y,rr.x,0);}
  float ed=smoothstep(.02,.0,h.e);if(h.side<.5)alb=mix(alb,vec3(.10),ed*.6);}
 vec3 v=-rd;float nv=max(dot(n,v),.02);vec3 F0=kind==3||gold?alb*(gold?.75:1.):vec3(f0);vec3 col=vec3(0);
 vec3 L[4],C[4];L[0]=vec3(-1.2,3.6,4.2);C[0]=vec3(1.,.93,.85)*42.;L[1]=vec3(-4.6,.6,1.2);C[1]=vec3(1.,.10,.5)*22.;L[2]=vec3(4.4,.8,.6);C[2]=vec3(.05,.55,1.)*42.;L[3]=vec3(.0,.35,-.35);C[3]=vec3(1.,.6,.22)*5.;
 for(int i=0;i<4;i++){vec3 lp=L[i]+(vec3(rnd1(s),rnd1(s),rnd1(s))-.5)*(i==0?1.6:1.);vec3 l=lp-p;float d=length(l);l/=d;float nl=dot(n,l);if(nl<=0.)continue;float sh=(deep&&i>0)?1.:shadow(p+n*.006,l,d);if(sh<=0.)continue;vec3 hh=normalize(l+v);float nh=max(dot(n,hh),0.);
  float sp;if(an>.5){float th=dot(tg,hh);sp=(pow(max(0.,sqrt(1.-th*th)),1400.)*1.0+pow(max(0.,sqrt(1.-th*th)),90.)*.026)*smoothstep(-.1,.5,nl)*(.8+.2*sin(r_*150.))*(.7+.3*sin(r_*23.));}else sp=ggx(nh,rough*rough)*.25/max(.1,nv*.5+.5);
  vec3 fr=F0+(1.-F0)*pow(1.-max(dot(v,hh),0.),5.);col+=C[i]/(d*d)*nl*((kind==3?0.:1.)*alb/3.1416+fr*sp*(an>.5?1.4:1.));}
 // ambient, held back in the folds
 float ao=1.;if(kind<10){ao=0.;for(int i=1;i<5;i++){float e=.05*float(i*i)*.5;ao+=clamp(map(p+n*e).x/e,0.,1.);}ao/=4.;}
 vec3 amb=mix(vec3(.05,.02,.10),vec3(.20,.08,.22),n.y*.5+.5);col+=alb*amb*ao*(kind==3?0.:1.);
 return col;}
void main(){
 vec3 X=normalize(vec3(1.,.34,.26));vec3 Z=normalize(cross(X,normalize(vec3(-.25,1.,-.15))));vec3 Y=cross(Z,X);float ro_=-.12;G=mat3(X,Y*cos(ro_)+Z*sin(ro_),-Y*sin(ro_)+Z*cos(ro_));Gp=vec3(-.805,-.28,.75);
 vec2 uv=(gl_FragCoord.xy+T0+J-.5*R)/R.x*2.;vec3 ro=vec3(0,-.25,8.2),ta=vec3(0,.05,0);vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);vec3 rd=normalize(f*3.15+r*uv.x+u*uv.y);
 vec3 s=vec3(gl_FragCoord.xy+T0,S*17.3);vec3 col=vec3(0),w=vec3(1);float a=0.;
 for(int b=0;b<3;b++){float m;float t=march(ro,rd,30.,m);Hit h=disc(ro,rd,t>0.?t:30.);
  if(t<0.&&h.id<0){if(b>0)col+=w*env(rd);break;}
  if(b==0)a=1.;
  bool d=h.id>=0;float tt=d?h.t:t;vec3 p=ro+rd*tt;vec3 n=d?h.n:nor(p);int k=d?10:int(m+.5);
  col+=w*min(shade(p,n,rd,k,h,s,b>0),vec3(6.));
  if(k==4)break;
  float fr=k==3?.75:(k==10?.012:.045)+(1.-.05)*pow(1.-max(dot(n,-rd),0.),5.)*(k==10?.2:.55);w*=fr*(k==3?vec3(1.,.72,.3):vec3(1));if(max(w.x,w.y)<.012)break;
  float rg=k==1?.30:k==2?.2:.03;rd=normalize(reflect(rd,n)+rg*(vec3(rnd1(s),rnd1(s),rnd1(s))-.5));if(dot(rd,d?h.n:n)<0.)break;ro=p+n*.008;}
 o=vec4(col,a);}
