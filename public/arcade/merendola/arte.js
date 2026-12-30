// Merendola Blindada: modelos y escenario. Todo se construye con formas simples y color por vértice.
'use strict';
const T3 = THREE, INK = '#2b1a2e';
const grad = new T3.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, T3.LuminanceFormat);
grad.magFilter = grad.minFilter = T3.NearestFilter; grad.needsUpdate = true;
const toon = new T3.MeshToonMaterial({ vertexColors: true, gradientMap: grad });
const flat = new T3.MeshBasicMaterial({ vertexColors: true });
const line = new T3.ShaderMaterial({
  side: T3.BackSide,
  vertexShader: 'attribute vec3 on;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*on);p.xyz+=n*min(.035+.0028*-p.z,.16);gl_Position=projectionMatrix*p;}',
  fragmentShader: 'void main(){gl_FragColor=vec4(.17,.10,.18,1.);}'
});
// El escenario se deshace en puntos justo delante de la cámara, para que nada tape la pelea
// Solo alrededor del tanque y si está más cerca que él. foco: centro en píxeles, radio y distancia
const FOCO = { value: new T3.Vector4(0, 0, 1, 0) }, TRAMA = 'if(q<foco.w&&fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.0058))))>.16+max(0.,(length(gl_FragCoord.xy-foco.xy)-foco.z)/(foco.z*.29)))discard;';
const toonE = toon.clone(); toonE.onBeforeCompile = s => { s.uniforms.foco = FOCO; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 foco;\nvoid main() {\nfloat q=length(vViewPosition);' + TRAMA); };
const lineE = new T3.ShaderMaterial({ side: T3.BackSide, uniforms: { foco: FOCO }, vertexShader: line.vertexShader.replace('void main(){', 'varying float q;void main(){').replace('vec3 n=', 'q=length(p.xyz);vec3 n='), fragmentShader: line.fragmentShader.replace('void main(){', 'uniform vec4 foco;varying float q;void main(){' + TRAMA) });
// Acabado de los tanques y sus pilotos: dos tonos de borde suave, sombra teñida, brillo y contraluz. El contorno toma el color de lo que rodea
const ACABADO = `#include <dithering_fragment>
{ vec3 N=normalize(normal),V=normalize(vViewPosition),D=directionalLights[0].direction,b=diffuseColor.rgb;float n=dot(N,D);
  float a=smoothstep(-.12,.16,n),c=smoothstep(.40,.80,n);vec3 osc=b*mix(vec3(.70,.50,.56),vec3(.56,.60,.80),smoothstep(.2,-.6,b.r-b.b)),q=mix(osc,b*.93,a);
  q=mix(q,min(b*1.10+.03,1.),c);q+=b*vec3(.20,.05,.02)*smoothstep(.26,.0,abs(n-.02))*.55;
  q+=vec3(1.,.97,.9)*smoothstep(.45,.8,pow(max(dot(N,normalize(D+V)),0.),30.))*.16;
  float r=1.-max(dot(N,V),0.);r=r*r*r;q+=mix(b,vec3(.75,.88,1.),.5)*smoothstep(.25,.6,r)*max(N.y*.5+.5,0.)*.38;gl_FragColor=vec4(q+totalEmissiveRadiance,1.);}`;
const CONTORNO = ['attribute vec3 on;attribute vec3 color;varying vec3 tono;void main(){tono=color*.20+vec3(.03,.012,.035);vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*on);p.xyz+=n*min(.018+.0024*-p.z,.14);gl_Position=projectionMatrix*p;}', 'varying vec3 tono;void main(){gl_FragColor=vec4(tono,1.);}'];
// Cada tanque lleva su par de materiales: así giran sus ruedas (rd: centro de la rueda de cada vértice) y puede destellar al recibir
// Brazos: rd.z = 2 + peso marca los del piloto; «brazo» dice cuánto sube cada uno (x, y) y cuánto se abren (z, w)
const RUEDAN = 'attribute vec3 rd;uniform float giro;uniform vec4 brazo;vec3 gira(vec3 v,float a,float b){float s=sin(a),k=cos(a);v=vec3(v.x,v.y*k+v.z*s,v.z*k-v.y*s);s=sin(b);k=cos(b);return vec3(v.x*k-v.y*s,v.x*s+v.y*k,v.z);}vec3 rueda(vec3 v,vec2 c){if(rd.z<.5)return v;if(rd.z>1.5){float w=dot(c,c)>.5?rd.z-2.:smoothstep(.6,1.,rd.z-2.),l=position.x<0.?-1.:1.;vec2 b=l<0.?brazo.xz:brazo.yw;vec3 o=vec3(l*.5,.66,-.02)*step(.5,dot(c,c));return gira(v-o,b.x*w,-l*b.y*w)+o;}float s=sin(giro),k=cos(giro);vec2 u=v.yz-c;return vec3(v.x,c.x+u.x*k-u.y*s,c.y+u.x*s+u.y*k);}\n';
// Dibujos sobre la pintura: rd.z = -1 marca los vértices pintados. Se calculan en el dibujado, así no hay texturas que cargar
const DIBUJA = `uniform float dib;varying vec3 vQ;varying float vT;
float dado(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
vec3 pinta(vec3 c){
  float k=dot(c,vec3(.3,.6,.1));vec3 osc=vec3(.05,.03,.06),cla=vec3(.96,.94,.88),otro=k>.22?osc:cla,p=vQ;
  if(dib<1.5){float s=p.z+.35-abs(fract(p.y*1.25+p.x*.62+.2)-.5)*1.9-.18*sin(p.y*9.);return s>1.35?vec3(1.,.78,.1):s>.85?vec3(1.,.33,.03):s>.6?osc:c;}
  if(dib<2.5){float s=sin(p.z*8.+1.5*sin(p.y*2.3+p.x*1.7)+.9*sin(p.x*3.+p.y*2.));return s>.25?otro:c;}
  if(dib<3.5){float a=sin(p.x*2.1+1.7*sin(p.z*1.6+p.y))+sin(p.z*2.4+1.3*sin(p.y*2.2+p.x)),b=sin(p.z*2.9+p.x*1.4+4.)+sin(p.y*3.1-p.z*1.3+1.);return a>.75?c*.32:b>.8?mix(c,cla,.5):c;}
  if(dib<4.5){vec3 q=floor(p/.44+vec3(.5,.35,.3));return mod(q.x+q.y+q.z,2.)>.5?otro:c;}
  if(dib>5.5){
    // Se proyecta por la cara que mira al que mira: los motivos salen enteros en lados, morro y tapa
    vec3 n=abs(normalize(cross(dFdx(p),dFdy(p))));vec2 u=n.x>n.y&&n.x>n.z*1.05?p.zy:n.y>n.z?p.xz:p.xy;
    if(dib<6.5){vec2 g=u/.52;g.x+=.5*mod(floor(g.y),2.);return length(fract(g)-.5)<.29?otro:c;}
    if(dib<7.5)return fract((u.x+u.y)*1.15)>.5?otro:c;
    if(dib>10.5){vec2 g=step(.5,fract(u*1.35+.12));float m=(g.x+g.y)*.5;return mix(cla,k>.7?vec3(.85,.08,.1):c,m);}
    vec2 g=u/.74;g.x+=.5*mod(floor(g.y),2.);vec2 w=fract(g)-.5;
    if(dib<8.5){float a=length((w-vec2(-.1,-.17))*vec2(.85,1.15)),b=max(abs(w.x-.02)-.035,abs(w.y-.06)-.24),f=max(abs(w.x-.11)-.12,abs(w.y-.25+.35*(w.x-.02))-.05);return a<.14||b<0.||f<0.?otro:c;}
    if(dib<9.5){vec2 h=w*2.9;h.y-=.12;h.x=abs(h.x);float a=h.x*h.x+h.y*h.y-.6;return a*a*a-h.x*h.x*h.y*h.y*h.y<0.?(k>.22&&c.r>.8&&c.g<.35?cla:vec3(1.,.1,.25)):c;}
    float a=atan(w.x,w.y),r=length(w),q=abs(fract(a/1.2566+.5)-.5)*1.2566;return r*(cos(q)+1.38*sin(q))<.3?vec3(1.,.72,.05):c;
  }
  vec3 r=c;for(int i=0;i<2;i++){vec3 g=p*(i==0?1.15:1.9)+float(i)*7.3,u=floor(g),w=fract(g)-.5;float h=dado(u);vec3 o=w-(vec3(dado(u+3.),dado(u+5.),dado(u+9.))-.5)*.35;if(o.y<0.)o.y*=h>.6?.35:.9;float d=length(o)+.045*sin(atan(o.z+o.x,o.y)*7.);if(h>.3&&d<.31)r=d>.255?osc:h>.82?vec3(.7,1.,.08):h>.64?vec3(1.,.12,.4):h>.47?vec3(.05,.6,.9):vec3(1.,.7,.05);}
  return r;
}
`;
function pinturas(dibujo = 0) {
  const giro = { value: 0 }, brazo = { value: new T3.Vector4(0, 0, 0, 0) }, dib = { value: dibujo }, M = new T3.MeshToonMaterial({ vertexColors: true, gradientMap: grad }), L = new T3.ShaderMaterial({ side: T3.BackSide, uniforms: { giro, brazo }, vertexShader: RUEDAN + CONTORNO[0].replace('vec4(position,1.)', 'vec4(rueda(position,rd.xy),1.)').replace('normalMatrix*on', 'normalMatrix*rueda(on,vec2(0.))'), fragmentShader: CONTORNO[1] });
  M.onBeforeCompile = s => { s.uniforms.giro = giro; s.uniforms.brazo = brazo; s.vertexShader = RUEDAN + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=rueda(objectNormal,vec2(0.));').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=rueda(transformed,rd.xy);'); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', ACABADO); };
  if (dibujo) { const f = M.onBeforeCompile; M.onBeforeCompile = s => { f(s); s.uniforms.dib = dib; s.vertexShader = 'varying vec3 vQ;varying float vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;vT=rd.z<-.5?1.:0.;').replace('#include <begin_vertex>\ntrans', '#include <begin_vertex>\nvQ=position;vT=rd.z<-.5?1.:0.;\ntrans'); s.fragmentShader = DIBUJA + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(vT>.5)diffuseColor.rgb=pinta(diffuseColor.rgb);'); }; }
  return { M, L, giro, brazo };
}

// Caja redondeada
function rbox(w, h, d, r = .2, s = 4) {
  const g = new T3.BoxGeometry(w, h, d, s, s, s), p = g.attributes.position, n = g.attributes.normal, v = new T3.Vector3(), c = new T3.Vector3();
  r = Math.min(r, w / 2, h / 2, d / 2);
  // Las filas interiores se llevan al borde del redondeo
  const snap = (a, half) => { const t = a / half; return Math.abs(t) > .99 ? a : Math.abs(t) < .01 ? 0 : Math.sign(a) * (half - r); };
  for (let i = 0; i < p.count; i++) {
    v.set(snap(p.getX(i), w / 2), snap(p.getY(i), h / 2), snap(p.getZ(i), d / 2));
    c.set(T3.MathUtils.clamp(v.x, r - w / 2, w / 2 - r), T3.MathUtils.clamp(v.y, r - h / 2, h / 2 - r), T3.MathUtils.clamp(v.z, r - d / 2, d / 2 - r));
    v.sub(c).normalize(); n.setXYZ(i, v.x, v.y, v.z); c.addScaledVector(v, r); p.setXYZ(i, c.x, c.y, c.z);
  }
  return g;
}
const sph = (r, a = 16, b = 12) => new T3.SphereGeometry(r, a, b);
const dome = (r, a = 20) => new T3.SphereGeometry(r, a, 8, 0, Math.PI * 2, 0, Math.PI / 2);
const cyl = (r, h, r2 = r, s = 20) => new T3.CylinderGeometry(r2, r, h, s);
const tor = (r, t, arc = Math.PI * 2, s = 20) => new T3.TorusGeometry(r, t, 8, s, arc);
const lathe = (pts, s = 28) => new T3.LatheGeometry(pts.map(p => new T3.Vector2(p[0], p[1])), s);
function prism(pts, depth, bevel = .12) {
  const s = new T3.Shape(pts.map(p => new T3.Vector2(p[0], p[1])));
  const g = new T3.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); g.translate(0, 0, -depth / 2); return g;
}

// El escenario va con menos saturación que los tanques, para que la pelea se lea
const calma = c => { const k = new T3.Color(c), h = k.getHSL({}); return h.s < .02 ? k.multiplyScalar(.95) : k.setHSL(h.h, h.s * .6, h.l * .84 + .1); };
// Junta muchas piezas en una sola malla (una llamada de dibujo más su contorno)
class Build {
  constructor(soft) { this.soft = soft; this.p = []; this.n = []; this.c = []; this.o = []; this.r = []; this.eje = null; this.tinta = ''; }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    g = g.index ? g.toNonIndexed() : g.clone();
    g.applyMatrix4(new T3.Matrix4().compose(new T3.Vector3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, ry, rz)), new T3.Vector3(sx, sy, sz)));
    const p = g.attributes.position.array, n = g.attributes.normal.array, col = this.soft ? calma(color) : new T3.Color(color), m = new Map(), k = i => Math.round(p[i] * 200) + ',' + Math.round(p[i + 1] * 200) + ',' + Math.round(p[i + 2] * 200);
    for (let i = 0; i < p.length; i += 3) { const q = k(i), a = m.get(q) || [0, 0, 0]; a[0] += n[i]; a[1] += n[i + 1]; a[2] += n[i + 2]; m.set(q, a); }
    if (this.eje) this.rueda = true; const [ey, ez] = this.eje || [0, 0]; for (let i = 0; i < p.length; i += 3) { const a = m.get(k(i)), l = Math.hypot(...a) || 1; this.p.push(p[i], p[i + 1], p[i + 2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(col.r, col.g, col.b); this.o.push(a[0] / l, a[1] / l, a[2] / l); this.r.push(ey, ez, this.eje ? 1 : color === this.tinta ? -1 : 0); }
    return this;
  }
  geo() {
    const g = new T3.BufferGeometry(), f = (k, a) => g.setAttribute(k, new T3.Float32BufferAttribute(a, 3));
    f('position', this.p); f('normal', this.n); f('color', this.c); f('on', this.o); if (this.rueda) f('rd', this.r); g.computeBoundingSphere(); return g;
  }
}
function solid(geo, o = {}) {
  const m = new T3.Mesh(geo, o.mat || (o.flat || o.plano ? flat : o.esc ? toonE : toon)); m.castShadow = o.cast !== false && !o.flat; m.receiveShadow = !!o.recv;
  if (!o.flat && o.line !== false) m.add(new T3.Mesh(geo, o.lin || (o.esc ? lineE : line)));
  return m;
}

// ---------- Personajes ----------
const TEAM = ['#1f8fe0', '#f0433a'], TEAMD = ['#145f9b', '#a82620'];
const HULL = {
  pura(b, t, m) {
    b.add(rbox(2, .6, 3.4, .25), '#8d97a8', 0, .85, 0).add(cyl(1.36, 1.05), m, 0, 1.6, 0).add(cyl(1.4, .4), TEAM[t], 0, 1.42, 0).add(tor(1.36, .09), '#f8fbff', 0, 2.1, 0, Math.PI / 2);
    for (const s of [-1, 1]) b.add(rbox(.5, .22, .7, .1), '#3a2a35', s * 1.52, 1.95, 0);
    b.add(cyl(.09, .9, .09, 8), '#8d97a8', .75, 1.6, -1.6).add(sph(.2, 10, 8), '#fff', .75, 2.1, -1.6);
  },
  kiko(b, t, m) {
    b.add(rbox(1.9, 1.35, 3, .45), m, 0, 1.25, 0).add(rbox(1.96, .4, 3.06, .14), TEAM[t], 0, 1.02, 0).add(rbox(1.2, .1, .28, .04), '#5a2438', 0, 1.93, -.75).add(rbox(1.2, .1, .28, .04), '#5a2438', 0, 1.93, -1.15);
    for (const z of [-.75, -1.15]) b.add(rbox(1.05, .9, .2, .12), '#b9692c', 0, 2.1, z).add(rbox(.82, .66, .24, .1), '#ffd58c', 0, 2.1, z);
    b.add(rbox(.14, .2, .4, .06), '#fff', 1, 1.45, .4).add(cyl(.2, .1, .2, 12), '#fff', -.45, 1.25, 1.52, Math.PI / 2).add(cyl(.2, .1, .2, 12), '#ffe27a', .45, 1.25, 1.52, Math.PI / 2);
  },
  blanca(b, t, m) {
    b.add(rbox(2.4, 1.6, 3.6, .16), m, 0, 1.45, -.3).add(rbox(2.44, .66, 3.64, .12), TEAM[t], 0, 1.1, -.3)
      .add(prism([[-.8, 0], [.8, 0], [0, 1.1]], 2.1, .06), '#eaf4ff', 0, 1.45, 1.5, Math.PI / 2, Math.PI / 2, 0).add(rbox(2.2, .75, .16, .06), '#ffffff', 0, 1.45, 2.55, Math.PI / 2);
    for (const s of [-1, 1]) b.add(sph(.45, 10, 8), '#2f2633', s * 1.12, 1.85, -.8, 0, 0, 0, .35, .75, 1.2).add(sph(.3, 10, 8), '#2f2633', s * 1.13, 1.9, .7, 0, 0, 0, .35, .8, 1);
    b.add(cyl(.5, .3, .5, 14), '#f0433a', 0, 2.3, -1.6);
  },
  gambin(b, t, m) {
    b.add(rbox(2.3, .95, 3.8, .45), m, 0, 1.15, 0).add(rbox(2.36, .46, 3.86, .18), TEAM[t], 0, 1.05, 0).add(rbox(2.1, .12, 3.5, .06), '#c9d2dc', 0, 1.64, 0)
      .add(cyl(.42, 2), '#c9d2dc', 0, 1.98, -1.65, 0, 0, Math.PI / 2).add(tor(.24, .07, 5, 14), '#7d8796', 1.02, 1.98, -1.65, 0, Math.PI / 2, 0);
    for (const s of [-1, 1]) b.add(sph(.34, 10, 8), '#8fb6d8', s * .62, 1.72, -.85, 0, 0, 0, .7, .4, 2.1).add(sph(.07, 6, 6), INK, s * .62, 1.83, -.3);
  }
};
const TUR = {
  pura(b, t) { b.add(dome(1.28), '#eef3f8', 0, 0, 0, 0, 0, 0, 1, .55, 1).add(tor(1.25, .1), '#8d97a8', 0, .03, 0, Math.PI / 2).add(rbox(.34, .24, 1.1, .12), '#3a2a35', 0, .5, -.95).add(cyl(.42, .3), '#8d97a8', 0, .35, .95, Math.PI / 2); },
  kiko(b, t) { b.add(lathe([[0, 0], [.5, 0], [.62, .15], [.85, .6], [.8, .68], [.7, .6], [0, .5]]), '#ffffff').add(tor(.72, .07), TEAM[t], 0, .34, 0, Math.PI / 2).add(cyl(.3, .4), '#ff8fb0', 0, .32, .72, Math.PI / 2); },
  blanca(b, t) { b.add(cyl(1.2, .8), '#ffcf3f', 0, .4, 0).add(cyl(1.23, .14), '#f29a2e', 0, .1, 0); for (const [a, y, r] of [[.9, .5, .2], [2, .35, .26], [3, .55, .16], [4.1, .4, .24], [5.3, .5, .18]]) b.add(sph(r, 10, 8), '#d99118', Math.sin(a) * 1.16, y, Math.cos(a) * 1.16, 0, a, 0, 1, 1, .3); b.add(cyl(.5, .5), '#f29a2e', 0, .42, 1.1, Math.PI / 2); },
  gambin(b, t) { b.add(dome(.98), '#ffe14a', 0, .02, 0, 0, 0, 0, 1, .75, 1).add(cyl(.98, .14), '#fff7c2', 0, .05, 0).add(cyl(.32, .4), '#c9d2dc', 0, .35, .85, Math.PI / 2); }
};
const GUN0 = {
  pura: [2.2, b => b.add(cyl(.24, 1.9), '#3a2a35', 0, 0, .95, Math.PI / 2).add(cyl(.34, .4), '#f0433a', 0, 0, 1.95, Math.PI / 2), .38, .95],
  kiko: [1.7, b => b.add(cyl(.17, 1.4), '#f4f6fa', 0, 0, .7, Math.PI / 2).add(cyl(.27, .28), '#5a2438', 0, 0, 1.45, Math.PI / 2), .34, .75],
  blanca: [2.5, b => b.add(cyl(.42, 1.6, .42), '#ffffff', 0, 0, .8, Math.PI / 2).add(cyl(.42, .5, .27), '#ffffff', 0, 0, 1.85, Math.PI / 2).add(cyl(.33, .35), '#1f8fe0', 0, 0, 2.2, Math.PI / 2), .42, 1.1],
  gambin: [3.1, b => b.add(cyl(.17, 2.8), '#7d8796', 0, 0, 1.4, Math.PI / 2).add(cyl(.26, .5), '#ffd34d', 0, 0, 2.85, Math.PI / 2).add(cyl(.23, .16), '#ffd34d', 0, 0, 1.2, Math.PI / 2), .38, .8]
};
const smile = (b, y, z, r = .16, c = INK) => b.add(tor(r, .035, Math.PI, 10), c, 0, y, z, 0, 0, Math.PI);
const HEAD = {   // [dibujo, altura en la torreta, ojos: [x, y, z, radio]]
  pura: [b => { b.add(sph(.62), '#a45bd0', 0, .1, 0, 0, 0, 0, 1.1, .8, .9).add(tor(.36, .07), '#ffffff', 0, .5, 0, Math.PI / 2).add(sph(.56), '#ffcfa6', 0, 1, 0).add(sph(.6), '#dcdfe8', 0, 1.13, -.13, 0, 0, 0, 1.02, .92, .92).add(sph(.29), '#dcdfe8', 0, 1.8, -.12).add(tor(.17, .06), '#f0433a', 0, 1.62, -.12, Math.PI / 2);
    for (const s of [-1, 1]) b.add(tor(.2, .035), '#f0433a', s * .22, 1.05, .56).add(sph(.1, 8, 6), '#ff9d8c', s * .37, .84, .42).add(sph(.07, 8, 6), '#ffd34d', s * .56, .85, .02); b.add(sph(.1, 8, 6), '#ffb48a', 0, .93, .58); smile(b, .82, .5); }, .5, [.22, 1.05, .5, .15]],
  kiko: [b => { b.add(sph(.72), '#ffd83d', 0, .62, 0, 0, 0, 0, 1, 1.05, .95).add(new T3.ConeGeometry(.2, .42, 10), '#ff8a1f', 0, .66, .82, Math.PI / 2, 0, 0, 1.3, 1, .8);
    b.add(dome(.62), '#fffaf0', 0, 1.02, -.04, -.12, 0, .12); for (let i = 0; i < 7; i++) b.add(new T3.ConeGeometry(.15, .26, 4), '#fffaf0', Math.sin(i * .9) * .57, .98, Math.cos(i * .9) * .57 - .04, Math.PI);
    for (const s of [-1, 1]) b.add(sph(.3, 10, 8), '#ffc21a', s * .74, .5, 0, 0, 0, s * .5, .45, 1, .8).add(sph(.09, 8, 6), '#ff9a6b', s * .46, .55, .55); }, .42, [.25, .8, .6, .2]],
  blanca: [b => { b.add(sph(.72), '#ffffff', 0, .15, 0, 0, 0, 0, 1.15, .8, 1).add(tor(.44, .08), '#f0433a', 0, .52, .05, Math.PI / 2).add(sph(.17, 10, 8), '#ffd34d', 0, .42, .56).add(sph(.58), '#ffffff', 0, 1.1, 0, 0, 0, 0, .95, 1.1, .95).add(sph(.42), '#ffb3b8', 0, .84, .4, 0, 0, 0, 1.15, .72, .85).add(sph(.34), '#2f2633', .27, 1.27, .17, 0, 0, 0, 1, 1.15, 1.1);
    for (const s of [-1, 1]) b.add(sph(.075, 8, 6), '#b85e6c', s * .17, .92, .74).add(new T3.ConeGeometry(.13, .42, 8), '#f3dfb5', s * .33, 1.75, 0, 0, 0, -s * .35).add(sph(.26, 10, 8), s > 0 ? '#2f2633' : '#ffffff', s * .74, 1.3, 0, 0, 0, s * .4, 1.2, .55, .5); b.add(sph(.22, 10, 8), '#ffffff', 0, 1.65, .15); smile(b, .74, .74, .13, '#b85e6c'); }, .72, [.23, 1.23, .46, .16]],
  gambin: [b => { for (let i = 0; i < 4; i++) b.add(sph(.5 - i * .035), i % 2 ? '#ff9a6e' : '#ff7247', 0, .1 + i * .3, -.18 + Math.pow(i - 1.6, 2) * .07, 0, 0, 0, 1, .62, 1); b.add(sph(.5), '#ff7247', 0, 1.2, .16, 0, 0, 0, .95, .85, 1.12);
    for (const s of [-1, 1]) { b.add(tor(.7, .03, 1.7, 12), '#d94a26', s * .2, 1.2, .55, 0, s * .5 + Math.PI / 2, .6).add(sph(.24, 10, 8), '#4b2b20', s * .2, .98, .64, 0, 0, s * .45, 1.15, .42, .5).add(sph(.2, 8, 6), '#ff9a6e', s * .56, .55, .2, 0, 0, s * .6, .6, 1.3, .6); }
    b.add(cyl(.47, .2), '#22345f', 0, 1.6, .08).add(cyl(.45, .24, .62), '#ffffff', 0, 1.8, .06).add(sph(.1, 8, 6), '#ffd34d', 0, 1.62, .54).add(rbox(.7, .07, .4, .03), '#22345f', 0, 1.52, .48, .25); }, .5, [.2, 1.3, .56, .16]]
};
const SHELL = {
  pura: b => b.add(cyl(.24, .5), '#c9822f', 0, 0, 0, Math.PI / 2).add(sph(.24, 10, 8), '#c9822f', 0, 0, .25).add(sph(.24, 10, 8), '#c9822f', 0, 0, -.25),
  kiko: b => b.add(rbox(.55, .55, .16, .1), '#b9692c').add(rbox(.4, .4, .2, .08), '#ffd58c'),
  blanca: b => b.add(sph(.36, 12, 10), '#ffcf3f').add(sph(.12, 8, 6), '#d99118', .2, .2, .2).add(sph(.1, 8, 6), '#d99118', -.25, .1, .2),
  gambin: b => b.add(sph(.27, 12, 10), '#ffe14a', 0, 0, 0, 0, 0, 0, 1, 1, 1.5).add(sph(.09, 8, 6), '#d9b01c', 0, 0, .42)
};
const cache = {}, geo = (k, f, luego) => cache[k] || (cache[k] = (b => { f(b); const g = b.hecha || b.geo(); if (luego) luego(g); return g; })(new Build()));

const eyesOf = e => b => { for (const s of [-1, 1]) b.add(sph(e[3], 12, 10), '#ffffff', s * e[0], 0, e[2], 0, 0, 0, 1, 1.12, .6).add(sph(e[3] * .55, 10, 8), INK, s * e[0] * .92, 0, e[2] + e[3] * .42, 0, 0, 0, 1, 1.1, .5).add(sph(e[3] * .2, 6, 6), '#ffffff', s * e[0] * .92 + .04, .05, e[2] + e[3] * .72); };

