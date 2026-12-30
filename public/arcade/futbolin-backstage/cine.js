// Acabado de cine: imagen en alto rango, brillos que resplandecen, revelado cálido, viñeta y reflejo del campo barnizado.
import * as THREE from 'three';
const vert = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const shader = (fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: 'varying vec2 u;' + fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...o });
export function makeCine(R, { samples = 4 } = {}) {
  const ok = R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float'), type = THREE.HalfFloatType, sz = new THREE.Vector2();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const qs = new THREE.Scene().add(quad), qc = new THREE.Camera();
  const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(qs, qc); };
  let main = null, mir = null, mips = []; const LV = 5;
  const down = shader('uniform sampler2D t;uniform vec2 p;uniform float first;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);vec3 s=min(texture2D(t,u+o*p).rgb,vec3(24.));if(first>.5){float b=max(s.r,max(s.g,s.b));s*=max(0.,b-1.05)/max(b,1e-3);s/=1.+dot(s,vec3(.12));}c+=s;}gl_FragColor=vec4(c*.25,1.);}', { t: { value: null }, p: { value: sz.clone() }, first: { value: 0 } });
  const up = shader('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*2.;c+=texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/16.*.82,1.);}', { t: { value: null }, p: { value: sz.clone() } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const last = shader(`uniform sampler2D t,g;uniform float e,k,vig,time,asp;
vec3 aces(vec3 v){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=a*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(b*v,0.,1.);}
void main(){vec3 c=min(texture2D(t,u).rgb,vec3(60.))+texture2D(g,u).rgb*k;c=aces(c*e/.6);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);c+=mix(vec3(-.0008,.0,.0022),vec3(.012,.004,-.014),smoothstep(.02,.6,l)); // sombras frías, luces cálidas
vec2 q=(u-.5)*vec2(min(asp,1.3),min(1./asp,1.3));c*=1.-vig*smoothstep(.18,.95,dot(q,q)*2.);
c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
c+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, g: { value: null }, e: { value: 1 }, k: { value: 0.5 }, vig: { value: 0.5 }, time: { value: 0 }, asp: { value: 1 } });
  // Reflejo: los muñecos y las barras vueltos del revés bajo el campo, con un color sencillo
  const mirM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color() }, vc: { value: 0 }, sun: { value: new THREE.Vector3(0, 1, 0) }, p: { value: 1 } }, vertexShader: 'uniform float vc;uniform vec3 c;attribute vec3 color;varying vec3 a,n,w;void main(){a=mix(c,color,vc);n=normalize(mat3(modelMatrix)*normal);n.y=-n.y;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: 'uniform vec3 sun;uniform float p;varying vec3 a,n,w;void main(){if(w.y>.0005)discard;vec3 m=normalize(n);gl_FragColor=vec4(a*(.22+1.5*max(0.,dot(m,sun)))*p,clamp(1.+w.y*5.,0.,1.));}' });
  const ms = new THREE.Scene(), twins = [], F = new THREE.Matrix4().makeScale(1, -1, 1); ms.matrixWorldAutoUpdate = false;
  const api = {
    ok, mirror: ok, bloom: ok, uRef: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, sun: mirM.uniforms.sun, exposure: last.uniforms.e, glow: last.uniforms.k, vig: last.uniforms.vig, power: mirM.uniforms.p,
    reflect(src, color) { const m = mirM.clone(); m.uniforms.sun = mirM.uniforms.sun; m.uniforms.p = mirM.uniforms.p; m.uniforms.vc.value = color ? 0 : 1; if (color) m.uniforms.c.value.set(color); const o = new THREE.Mesh(src.geometry, m); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; o.frustumCulled = false; ms.add(o); twins.push([o, src]); },
    size() { // según el tamaño del lienzo
      R.getDrawingBufferSize(sz); if (!ok || (main && main.width === sz.x && main.height === sz.y)) return; const o = { type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      main?.dispose(); mir?.dispose(); mips.forEach((m) => m.dispose()); main = new THREE.WebGLRenderTarget(sz.x, sz.y, { ...o, samples }); mir = new THREE.WebGLRenderTarget(Math.ceil(sz.x / 2), Math.ceil(sz.y / 2), { ...o, samples: 2 });
      mips = Array.from({ length: LV }, (_, i) => new THREE.WebGLRenderTarget(Math.max(2, sz.x >> (i + 2)), Math.max(2, sz.y >> (i + 2)), { ...o, depthBuffer: false })); api.uRef.value = mir.texture;
    },
    render(S, cam, now = 0) {
      if (!ok) { R.toneMappingExposure = last.uniforms.e.value; R.setRenderTarget(null); R.render(S, cam); return; }
      api.size(); api.uRes.value.set(main.width, main.height); S.updateMatrixWorld(); cam.updateMatrixWorld();
      if (api.mirror) { for (const [o, s] of twins) { o.geometry = s.geometry; o.visible = s.visible; o.matrixWorld.multiplyMatrices(F, s.matrixWorld); } R.setRenderTarget(mir); R.setClearColor(0, 0); R.clear(); R.render(ms, cam); }
      R.setRenderTarget(main); R.render(S, cam); let from = main;
      if (api.bloom) { mips.forEach((m, i) => { down.uniforms.t.value = from.texture; down.uniforms.first.value = i ? 0 : 1; down.uniforms.p.value.set((i ? 0.5 : 1) / from.width, (i ? 0.5 : 1) / from.height); pass(down, m); from = m; }); R.autoClear = false; for (let i = LV - 1; i > 0; i--) { up.uniforms.t.value = mips[i].texture; up.uniforms.p.value.set(1 / mips[i].width, 1 / mips[i].height); pass(up, mips[i - 1]); } R.autoClear = true; }
      const u = last.uniforms; u.t.value = main.texture; u.g.value = mips[0].texture; if (!api.bloom) u.k.value = 0; u.time.value = ((now / 40) % 97) | 0; u.asp.value = main.width / main.height; pass(last, null);
    },
  };
  return api;
}
