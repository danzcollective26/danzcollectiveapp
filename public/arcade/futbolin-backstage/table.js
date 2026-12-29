// La mesa y el bar en 3D. El bar del fondo se dibuja una sola vez, desenfocado, y queda como fondo: no cuesta nada por fotograma.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { man, tela } from './muneco.js';
import { campo, cuerpo, sala, flor, lienzo as canvas, mix, rnd, wall, top, FY } from './mesas.js';
import { makeCine } from './cine.js';
import { T, RODS, DIR, MINE } from './sim.js';

const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const ROJO = { shirt: '#c3261f', alt: '#f3f0e8', pat: 'liso', shorts: '#f3f0e8', sock: '#c3261f' };
function paint(geo, color) { const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('c2', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('lp', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); return g; }
// Dorsales: un trozo de camiseta con el número, pegado a la espalda
const dorsales = (ink) => canvas(704, 128, (g) => { g.font = '400 92px "Bowlby One",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; for (let i = 0; i < 11; i++) { g.save(); g.translate(i * 64 + 32, 68); g.scale(i > 8 ? 0.62 : 0.86, 1); g.fillText(i + 1, 0, 0); g.restore(); } });
function dorsal(n) { const g = new THREE.LatheGeometry([[0.0156, 0.0068], [0.0168, 0.012], [0.0174, 0.017], [0.0164, 0.0213], [0.0124, 0.0246]].map((p) => new THREE.Vector2(p[0] * 1.012, p[1])), 8, Math.PI - 0.62, 1.24).scale(1, 1, 0.685), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (n - 1 + u.getX(i)) / 11); return g; }

export async function makeTable(el) {
  const R = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
  const S = new THREE.Scene(), pm = new THREE.PMREMGenerator(R), room = new THREE.Group(), tab = new THREE.Group(), body = new THREE.Group(); tab.add(body); S.add(room, tab);
  S.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const [woodImg, wearImg, woodN, useImg] = await Promise.all([img('img/madera.jpg'), img('img/desgaste.jpg'), img('img/madera_n.jpg'), img('img/uso.jpg'), document.fonts?.load('400 40px "Bowlby One"')]), C = makeCine(R);

  const lamp = new THREE.SpotLight('#ffe2b4', 14, 7, 0.72, 0.9, 1.7); lamp.position.set(0.3, 1.95, 0.15); lamp.shadow.focus = 0.78; lamp.castShadow = true;
  const touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches; lamp.shadow.mapSize.setScalar(touch ? 1536 : 2048); lamp.shadow.bias = -0.0003; lamp.shadow.normalBias = 0.002; lamp.shadow.camera.near = 0.8; lamp.shadow.camera.far = 3.4; lamp.shadow.radius = 5;
  const hemi = new THREE.HemisphereLight('#ffe9cc', '#3a1c12', 0.35), rim = new THREE.DirectionalLight('#ff5a3c', 0.5); rim.position.set(-1.5, 0.9, -2);
  S.add(lamp, lamp.target, hemi, rim);

  const M = (o) => new THREE.MeshStandardMaterial(o), P = (o) => new THREE.MeshPhysicalMaterial(o);
  const wt = new THREE.Texture(woodImg ?? undefined); wt.wrapS = wt.wrapT = THREE.MirroredRepeatWrapping; wt.colorSpace = THREE.SRGBColorSpace; wt.anisotropy = 8; wt.needsUpdate = !!woodImg;
  const tex = (i, wrap) => { if (!i) return null; const t = new THREE.Texture(i); t.wrapS = t.wrapT = wrap; t.anisotropy = 8; t.needsUpdate = true; return t; }, wn = tex(woodN, THREE.MirroredRepeatWrapping), use = tex(useImg, THREE.RepeatWrapping);
  const metal = (color, roughness) => M({ color, metalness: 1, roughness, roughnessMap: roughness > 0.2 ? use : null, envMapIntensity: 1.6 }), black = M({ color: '#070508', roughness: 1 }), steel = M({ color: '#dfe4ea', metalness: 1, roughness: 0.34, roughnessMap: use, envMapIntensity: 1.7 });
  const fijo = new Set([black, steel]); // lo que no se tira al cambiar de mesa
  const feltM = P({ color: '#ffffff', specularIntensity: 0.4, clearcoatRoughness: 0.25, clearcoatRoughnessMap: use, envMapIntensity: 0.3 }), rampM = P({ roughness: 0.6, clearcoat: 0.3, side: THREE.DoubleSide });
  const uMir = { value: C.ok ? 1 : 0 }, uFx = { value: 0 }, uT = { value: 0 }, uLuz = { value: 1 }, uCub = { value: new THREE.Vector3(0, 0, 0) }, uA = { value: new THREE.Color('#d9ff6b') };
  feltM.onBeforeCompile = (s) => { // el suelo refleja los muñecos y, según la mesa, gira el disco, mueve el agua o enciende las baldosas
    Object.assign(s.uniforms, { uRef: C.uRef, uRes: C.uRes, uMir, uFx, uT, uLuz, uCub, uA });
    s.fragmentShader = `uniform sampler2D uRef;uniform vec2 uRes;uniform float uMir,uFx,uT,uLuz;uniform vec3 uCub,uA;
float az(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float agua(vec2 p){float t=uT*.55,c=0.;vec2 i=p;for(int n=0;n<4;n++){float q=t*(1.-3.2/float(n+1));i=p+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));c+=1./length(vec2(p.x/(sin(i.x+q)/.008),p.y/(cos(i.y+q)/.008)));}c=1.17-pow(c/4.,1.4);return pow(abs(c),8.);}
` + s.fragmentShader.replace('#include <map_fragment>', `vec2 mu=vMapUv;vec2 dm=(mu-.5)*vec2(.68,1.2);vec2 gx=dFdx(vMapUv),gy=dFdy(vMapUv);
 if(uFx==4.&&length(dm)<.246){float a=uT*2.;mu=mat2(cos(a),-sin(a),sin(a),cos(a))*dm/vec2(.68,1.2)+.5;}
 if(uFx==2.){mu+=vec2(sin(dm.y*38.+uT*1.7),cos(dm.x*41.+uT*1.4))*vec2(.0022,.0012);}
 vec4 tx=textureGrad(map,mu,gx,gy);diffuseColor*=tx;
 float cub=0.;if(uCub.z>0.){vec2 q=dm-vec2(uCub.x,-uCub.y);float a=atan(q.y,q.x);float r=uCub.z*(1.+.09*sin(a*3.+1.)+.06*sin(a*5.+2.)+.04*sin(a*9.));cub=smoothstep(r,r-.004,length(q));float b=smoothstep(r-.016,r-.006,length(q));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.3,.05)+vec3(.24,.1,.01)*(1.+b),cub);}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.08,cub);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=.035;clearcoatSpecularDirect*=.02;')
      .replace('#include <emissivemap_fragment>', `
 #ifdef USE_EMISSIVEMAP
 vec3 em=texture2D(emissiveMap,vMapUv).rgb;
 if(uFx==1.){vec2 k=floor(vMapUv*vec2(6.,10.));float b=uT*1.9;float h=az(k+floor(b)*.37),h2=az(k+floor(b+1.)*.37);float v=mix(h,h2,smoothstep(.55,1.,fract(b)));em*=.2+1.25*v*v;}
 if(uFx==3.){float d=length(dm);em*=.5+.85*pow(.5+.5*sin(d*26.-uT*3.4),3.);}
 totalEmissiveRadiance*=em*uLuz;
 #endif
 if(uFx==2.){float w=agua(dm*21.+3.);totalEmissiveRadiance+=vec3(.6,1.,.95)*min(w,1.2)*.11*uLuz;}`)
      .replace('#include <opaque_fragment>', `if(uMir>0.){vec2 q=gl_FragCoord.xy/uRes;if(uFx==2.)q+=vec2(sin(dm.y*60.+uT*2.),cos(dm.x*70.+uT*1.7))*.0035;vec2 px=vec2(uRes.y/uRes.x,1.)*.0022;vec4 m=texture2D(uRef,q)*2.;m+=texture2D(uRef,q+px*vec2(1.,.4))+texture2D(uRef,q+px*vec2(-1.,-.4))+texture2D(uRef,q+px*vec2(-.4,1.6))+texture2D(uRef,q+px*vec2(.4,-1.6));m/=6.;
      float fr=.27+.75*pow(1.-saturate(dot(geometryNormal,geometryViewDir)),3.);float mm=max(uMir,cub*.9);outgoingLight=mix(outgoingLight,outgoingLight*.55+m.rgb*.8,clamp(m.a*fr*mm*2.,0.,1.));}
      #include <opaque_fragment>`);
  };
  // Tubos y luces: brillan de verdad y laten con la sala
  const pulsos = [], luz = (c, p, modo) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(p) }); if (modo) pulsos.push({ m, c: m.color.clone(), modo }); return m; };
  const vuM = new THREE.ShaderMaterial({ uniforms: { n: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float n,k;varying vec2 u;void main(){float x=abs(u.x-.5)*2.;float s=floor(x*40.)/40.;float g=step(.16,fract(x*40.))*step(.1,u.y)*step(u.y,.9);vec3 c=mix(vec3(.55,1.,.12),vec3(1.,.75,.1),smoothstep(.45,.65,s));c=mix(c,vec3(1.,.12,.38),step(.78,s));gl_FragColor=vec4(c*g*(s<n?3.2:.12)*k,1.);}' }); fijo.add(vuM);
  const florTex = canvas(256, 256, (g) => flor(g, 128, 128, 120, '#ffffff', 5)), rayas = canvas(64, 64, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#fff' : '#333'; g.fillRect(0, i * 4, 64, 4); } }, false);
  const haces = new THREE.Group(); tab.add(haces); const hazM = (c, a) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { c: { value: new THREE.Color(c) }, a: { value: a } }, vertexShader: 'varying float h;varying vec3 n,v;void main(){h=uv.y;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec3 c;uniform float a;varying float h;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),v)),1.6);gl_FragColor=vec4(c*a*f*h*h,1.);}' });
  const { W, L } = T;
  // Caja de madera con cantos redondeados y la veta siguiendo el lado más largo
  function plank(w, h, d, x, y, z, m, r = 0.006, to = body) {
    const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, D = [w, h, d], long = D.indexOf(Math.max(...D)), o = [rnd(), rnd()];
    for (let i = 0; i < p.count; i++) {
      const N = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], k = N.indexOf(Math.max(...N)), ax = [0, 1, 2].filter((q) => q !== k), v = ax.includes(long) ? long : ax[1], u = ax.find((q) => q !== v), c = [p.getX(i), p.getY(i), p.getZ(i)];
      uv.setXY(i, c[u] * 2.6 + o[0], c[v] * 1.1 + o[1]);
    }
    const b = new THREE.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; to.add(b); return b;
  }
  const field = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, 2 * L), feltM); field.rotation.x = -Math.PI / 2; field.receiveShadow = true; tab.add(field);
  for (const s of [-1, 1]) for (const q of [-1, 1]) { const c = new THREE.BufferGeometry(), a = 0.105, hh = 0.016, v = [[q * W, hh, s * L], [q * (W - a), 0.0008, s * L], [q * W, 0.0008, s * (L - a)]]; c.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); c.computeVertexNormals(); const m = new THREE.Mesh(c, rampM); m.receiveShadow = true; tab.add(m); }
  const beadM = [P({ clearcoat: 1, roughness: 0.35 }), P({ clearcoat: 1, roughness: 0.35 })], beads = [[], []];
  for (const t of [0, 1]) {
    const z = -DIR[t] * (L + 0.068);
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0142, 20, 14).scale(0.86, 1, 1), beadM[t]); b.castShadow = true; b.position.set(0, top + 0.021, z); tab.add(b); beads[t].push(b); }
  }

  const enamel = { vertexColors: true, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.13, envMapIntensity: 1.1 }, figs = P(enamel), lit = P(enamel), hot = M({ color: '#ffd873', metalness: 0.7, roughness: 0.25, emissive: '#ff9d1e', emissiveIntensity: 0.4 }), gripM = P({ map: wt, roughness: 0.4, clearcoat: 0.9, clearcoatRoughness: 0.15 });
  const uRim = { value: 0.8 }; figs.onBeforeCompile = tela; lit.onBeforeCompile = (s) => { tela(s); s.uniforms.uRim = uRim; s.fragmentShader = 'uniform float uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=vec3(1.,.72,.28)*uRim*pow(1.-saturate(dot(geometryNormal,geometryViewDir)),2.2);\n#include <opaque_fragment>'); }; // la barra que llevas: filo dorado, sin perder el color del equipo
  const numM = [0, 1].map(() => P({ transparent: true, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.13, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  // Sombra de contacto bajo cada pie: es lo que los asienta en la mesa
  const feet = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvas(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.8)'); q.addColorStop(0.4, 'rgba(0,0,0,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }) }), 22); feet.frustumCulled = false; feet.renderOrder = 1; tab.add(feet);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(T.R, 32, 24));
  const rods = RODS.map((Q) => {
    const g = new THREE.Group(), side = -DIR[Q.team], len = 2 * W + 0.44;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, len, 18).rotateZ(Math.PI / 2).translate(side * 0.05, 0, 0), steel), men = new THREE.Mesh(new THREE.BufferGeometry(), figs);
    const grip = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.06], [0.011, -0.058], [0.0135, -0.045], [0.0125, -0.02], [0.0145, 0.01], [0.0135, 0.04], [0.0165, 0.052], [0.014, 0.06], [0, 0.061]].map((p) => new THREE.Vector2(...p)), 20).rotateZ(-side * Math.PI / 2).translate(side * (W + 0.245), 0, 0), gripM);
    bar.castShadow = men.castShadow = grip.castShadow = true; men.receiveShadow = true; g.add(bar, men, grip); g.position.set(0, T.H, Q.z); tab.add(g); g.men = men; g.bar = bar; g.num = new THREE.Mesh(new THREE.BufferGeometry(), numM[Q.team]); g.add(g.num); C.reflect(men); C.reflect(bar, '#aab0b6'); return g;
  });
  C.reflect(ball, '#fff1d0'); const dors = [[1], [2, 3, 4], [5, 6, 7, 8], [9, 10, 11]];
  let looks = [];
  function dress(kits) {
    rods.forEach((g, i) => {
      const Q = RODS[i], f = DIR[Q.team], parts = Q.off.map((o, k) => { const m = man(kits[Q.team], looks[Q.team * 2 + (MINE[Q.team].indexOf(i) >= 2 ? 1 : 0)]); if (f < 0) m.rotateY(Math.PI); return m.translate(o, 0, 0); });
      for (const s of [-1, 1]) { const st = paint(new THREE.CylinderGeometry(0.0108, 0.0108, 0.011, 16).rotateZ(Math.PI / 2).translate(s * (Q.off.at(-1) + 0.0265), 0, 0), '#1a1715'); st.deleteAttribute('uv'); parts.push(mergeVertices(st)); }
      g.men.geometry.dispose(); g.men.geometry = mergeGeometries(parts); g.num.geometry.dispose(); g.num.geometry = mergeGeometries(Q.off.map((o, k) => { const d = dorsal(dors[MINE[Q.team].indexOf(i)][k]); if (f < 0) d.rotateY(Math.PI); return d.translate(o, 0, 0); }));
    });
    numM.forEach((m, t) => { const c = new THREE.Color(kits[t].shirt), l = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b; m.map?.dispose(); m.map = dorsales(l > 0.3 ? '#101011' : '#ffffff'); m.needsUpdate = true; });
    beadM[0].color.set(kits[0].shirt); beadM[1].color.set(kits[1].shirt);
  }
  const ballM = P({ emissiveIntensity: 0, roughness: 0.35 }), motas = (c, d, n = 130) => canvas(128, 64, (g) => { g.fillStyle = c; g.fillRect(0, 0, 128, 64); for (let i = 0; i < n; i++) { g.fillStyle = d; g.globalAlpha = rnd() * 0.4; g.fillRect(rnd() * 128, rnd() * 64, 1 + rnd() * 5, 1 + rnd() * 2); } }), gajos = (cs) => canvas(256, 128, (g) => cs.forEach((c, i) => { g.fillStyle = c; g.fillRect((i * 256) / cs.length, 0, 256 / cs.length + 1, 128); }));
  const BOLAS = { // la bola también es de cada sala
    crema: () => ({ map: motas('#fbf1d8', '#8a5a2a'), clearcoat: 0.6 }), lana: () => ({ map: canvas(256, 128, (g) => { g.fillStyle = '#e8402c'; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 260; i++) { g.strokeStyle = rnd() > 0.5 ? '#ff7a5c' : '#a8261a'; g.lineWidth = 1.6; const x = rnd() * 256, y = rnd() * 128, a = (i % 3) * 1.05; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 50, y + Math.sin(a) * 50); g.stroke(); } }), roughness: 1, clearcoat: 0 }),
    hierro: () => ({ map: motas('#ff8a2c', '#3a1a08', 260), roughness: 0.45, metalness: 0.2, clearcoat: 0.3 }), lima: () => ({ map: gajos(['#d9ff6b', '#d9ff6b', '#101011', '#d9ff6b', '#d9ff6b', '#101011']), clearcoat: 1, roughness: 0.25 }), espejo: () => ({ map: canvas(256, 128, (g) => { for (let i = 0; i < 24; i++) for (let j = 0; j < 12; j++) { g.fillStyle = ['#ffffff', '#d8dcea', '#ffc6e6', '#c6ecff', '#f4f4ff'][(rnd() * 5) | 0]; g.fillRect(i * 10.7, j * 10.7, 10, 10); } }), roughness: 0.12, metalness: 0.35, clearcoat: 1 }),
    playa: () => ({ map: gajos(['#ffffff', '#ff789f', '#ffffff', '#ffd83a', '#ffffff', '#3cc4ff']), clearcoat: 1, roughness: 0.2 }), luz: () => ({ map: motas('#ffffff', '#d9ff6b', 40), clearcoat: 1, brillo: 0.45 }),
  };
  ball.material = ballM; ball.castShadow = true; tab.add(ball);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(T.R * 4.4, T.R * 4.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvas(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 10, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(0.55, 'rgba(0,0,0,.45)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }) })); halo.renderOrder = 1; tab.add(halo); ball.scale.setScalar(1.14); // algo mayor que en la física, para verla bien
  const trail = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(T.R * (1 - i * 0.08), 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6da', transparent: true, opacity: 0, depthWrite: false })); m.position.y = 0.004; tab.add(m); return m; });
  // Luz bajo la barra activa y flecha de tiro
  const glow = canvas(8, 64, (g) => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 8, 64); });
  let nBola = 1, nBrillo = 0; const marks = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, 0.12), new THREE.MeshBasicMaterial({ map: glow, color: '#ffd75e', transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.0025; m.renderOrder = 2; tab.add(m); return m; });
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-0.006, 0.03], [0.006, 0.03], [0.006, 0.17], [0.017, 0.17], [0, 0.205], [-0.017, 0.17], [-0.006, 0.17]].map((p) => new THREE.Vector2(...p)))), new THREE.MeshBasicMaterial({ color: '#ffd75e', transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide })); arrow.rotation.order = 'YXZ'; arrow.rotation.x = -Math.PI / 2; arrow.position.y = 0.01; arrow.visible = false; arrow.renderOrder = 5; tab.add(arrow);

  // Chispas y confeti: un solo dibujo para todos
  const NP = 150, bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.011, 0.016), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), NP), pool = Array.from({ length: NP }, () => ({ life: 0 })), mtx = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), sc3 = new THREE.Vector3(), tint = new THREE.Color(); let np = 0; bits.frustumCulled = false; bits.renderOrder = 4; tab.add(bits);
  let flying = 0;
  function burst(x, y, z, n, colors, sp, life, spark) { if (calm) return; flying = 1; for (let i = 0; i < n; i++) { const b = pool[np = (np + 1) % NP], a = Math.random() * 7, u = Math.random(); Object.assign(b, { p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(Math.cos(a) * sp * u, sp * (0.5 + Math.random() * (spark ? 0.5 : 1.3)), Math.sin(a) * sp * u), life: life * (0.6 + Math.random() * 0.6), spin: Math.random() * 12, spark }); bits.setColorAt(np, tint.set(colors[i % colors.length])); } if (bits.instanceColor) bits.instanceColor.needsUpdate = true; }
  function drift(dt, now) { if (!flying) return; flying = pool.some((b) => b.life > 0) ? 1 : 0; pool.forEach((b, i) => { if (b.life > 0) { b.life -= dt; b.v.y -= (b.spark ? 3.2 : 1.5) * dt; if (!b.spark) b.v.multiplyScalar(1 - 1.4 * dt); b.p.addScaledVector(b.v, dt); const s = b.life > 0 ? (b.spark ? 0.35 : 1) * Math.min(1, b.life * 4) : 0; mtx.compose(b.p, qt.setFromEuler(eu.set(now / 180 + b.spin, b.spin, now / 260)), sc3.setScalar(s)); } else mtx.makeScale(0, 0, 0); bits.setMatrixAt(i, mtx); }); bits.instanceMatrix.needsUpdate = true; }

  // Rótulo dorado del bar en los cuatro costados
  const plates = [], goldM = M({ color: '#f3f0e8', roughness: 0.6, emissive: '#d9ff6b', emissiveIntensity: 1.1, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); [[0, L + 0.1195, 0, 2 * W], [0, -L - 0.1195, Math.PI, 2 * W], [W + wall + 0.0035, 0, Math.PI / 2, 1], [-W - wall - 0.0035, 0, -Math.PI / 2, 1]].forEach(([x, z, a, w]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.16), goldM); m.position.set(x, 0.008, z); m.rotation.y = a; tab.add(m); plates.push(m); });
  function letter(name) { goldM.alphaMap?.dispose(); goldM.alphaMap = canvas(1024, 164, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#fff'; g.font = '400 84px "Bowlby One",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, h / 2 + 4, 700); const t = Math.min(700, g.measureText(name).width) / 2 + 34; g.lineWidth = 4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * (t + 58), h / 2); g.lineTo(w / 2 + s * 490, h / 2); g.stroke(); flor(g, w / 2 + s * (t + 24), h / 2, 27, '#fff', 7); } }); goldM.needsUpdate = true; }

  /* ---------- El bar ---------- */
  let theme = null, sign = '';
  const tira = (g) => { for (const o of [...g.children]) { g.remove(o); o.traverse((q) => { q.geometry?.dispose(); for (const m of [q.material].flat()) if (m && !fijo.has(m)) { for (const k of ['map', 'bumpMap']) if (m[k] && ![wt, wn, use, rayas, florTex].includes(m[k])) m[k].dispose(); m.dispose(); } }); } };
  const ponEn = (to) => (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !m.isMeshBasicMaterial && !m.isShaderMaterial; to.add(o); return o; };
  const kit = (to) => ({ THREE, P, M, metal, plank, pon: ponEn(to), luz, vu: vuM, t: theme, room, florTex, sign, negro: black, acero: steel, img: { wood: wt, woodN: wn, uso: use, rayas } });
  const conoG = (r, len) => new THREE.CylinderGeometry(0.03, r, len, 28, 1, true).translate(0, -len / 2, 0);
  // Une en un solo dibujo todo lo que comparte material: la mesa entera sale en una docena
  function funde(g) { const by = new Map(); g.updateMatrixWorld(true); for (const o of g.children) { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); } const inv = g.matrixWorld.clone().invert(); for (const [m, l] of by) { if (l.length < 2) continue; const gs = l.map((o) => { let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q.applyMatrix4(o.matrixWorld).applyMatrix4(inv); }), a = mergeGeometries(gs); gs.forEach((q) => q.dispose()); if (!a) continue; l.forEach((o) => { o.geometry.dispose(); g.remove(o); }); const n = new THREE.Mesh(a, m); n.castShadow = l[0].castShadow; n.receiveShadow = l[0].receiveShadow; g.add(n); } }
  function buildBody() {
    pulsos.length = 0; tira(body); for (const o of [...haces.children]) { haces.remove(o); o.geometry.dispose(); o.material.dispose(); }
    const k = kit(body); k.haz = (x, y, z, c, dx, dz) => { const o = new THREE.Mesh(conoG(0.1, 0.62), hazM(c, 0.5)); o.position.set(x, y, z); o.userData = { dx, dz, c: o.material.uniforms.a }; haces.add(o); };
    const r = cuerpo(theme.tipo, k); funde(body); for (const t of [0, 1]) for (const b of beads[t]) b.geometry = r.geo; gripM.color.set(r.mango.color); gripM.map = r.mango.goma ? null : wt; gripM.roughness = r.mango.goma ? 0.75 : 0.4; gripM.clearcoat = r.mango.goma ? 0.1 : 0.9; gripM.needsUpdate = true;
    const q = BOLAS[r.bola](); ballM.map?.dispose(); Object.assign(ballM, { metalness: 0, clearcoat: 0.6, roughness: 0.35 }, q); nBrillo = q.brillo ?? 0; ballM.emissive.set('#ffffff'); ballM.emissiveMap = q.map; ballM.needsUpdate = true;
  }
  function buildRoom() {
    tira(room); const z = -(portrait ? 1.55 : 1.2), ghost = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 0.86), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); ghost.position.y = -0.1; ghost.castShadow = true; ghost.rotation.y = portrait ? Math.PI / 2 : 0; room.add(ghost); // sombra de la propia mesa en el suelo
    const k = kit(room), n = pulsos.length; k.z = z; k.rayo = (x, y, zz, c, dx, dz, len, a) => { const o = new THREE.Mesh(conoG(len * 0.2, len), hazM(c, a)); o.position.set(x, y, zz); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(dx, -1, dz).normalize()); room.add(o); const l = new THREE.PointLight(c, 1.6, 3.5, 1.8); l.position.set(x + dx, y - 1, zz + dz); room.add(l); };
    sala(theme.sala ?? theme.tipo, k); pulsos.length = n; const ls = []; room.traverse((o) => { if (o.isPointLight) ls.push(o); }); ls.sort((a, b) => b.intensity - a.intensity).slice(8).forEach((l) => l.removeFromParent()); for (let i = ls.length; i < 8; i++) room.add(new THREE.PointLight('#000', 0)); // siempre las mismas luces: así no se vuelven a preparar los materiales
  }
  let bake = null;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, toneMapped: false, uniforms: { t: { value: null }, r: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;uniform vec2 r;varying vec2 u;void main(){vec3 c=vec3(0.);float n=0.;for(int i=0;i<72;i++){float f=float(i);float a=f*2.39996;float d=sqrt(f/72.);vec3 s=min(texture2D(t,clamp(u+vec2(cos(a),sin(a))*d*r,.002,.998)).rgb,vec3(9.));float w=1.+dot(s,vec3(.2));c+=s*w;n+=w;}gl_FragColor=vec4(c/n,1.);}' })), qs = new THREE.Scene().add(quad), qc = new THREE.Camera();
  function bakeRoom(up) { // foto del bar con desenfoque
    room.rotation.y = Math.atan2(-up.x, -up.z); buildRoom(); room.visible = true; tab.visible = false; S.background = new THREE.Color('#07060a');
    const w = Math.max(64, Math.round(vw * 0.75)), h = Math.max(64, Math.round(vh * 0.75)), o = { type: THREE.HalfFloatType };
    const a = new THREE.WebGLRenderTarget(w, h, { ...o, samples: 4 }); bake?.dispose(); bake = new THREE.WebGLRenderTarget(w, h, o);
    lamp.intensity = power; R.setRenderTarget(a); R.render(S, cam);
    const px = (baked?.k.includes('menu') ? 0.0022 : 0.006) * Math.max(w, h); quad.material.uniforms.t.value = a.texture; quad.material.uniforms.r.value.set(px / w, px / h); R.setRenderTarget(bake); R.render(qs, qc); R.setRenderTarget(null); a.dispose();
    // Postal del bar, a la altura de la barra: se usa en la presentación
    tab.visible = true; const pw = R.getPixelRatio(), W2 = portrait ? 420 : 760, H2 = portrait ? 760 : 420; ec.aspect = W2 / H2; ec.fov = portrait ? 62 : 44; ec.position.copy(up).multiplyScalar(portrait ? -1.5 : -1.55).setY(portrait ? 0.62 : 0.52); ec.lookAt(up.x * 0.9, portrait ? 0.12 : 0.1, up.z * 0.9); ec.updateProjectionMatrix(); R.setPixelRatio(1); R.setSize(W2, H2, false); S.backgroundIntensity = 1; C.exposure.value = 0.8; C.render(S, ec); C.exposure.value = 1; api.postcard = el.toDataURL('image/jpeg', 0.82); R.setPixelRatio(pw); R.setSize(vw, vh, false);
    S.background = bake.texture; room.visible = false; C.size();
  }

  const cam = new THREE.PerspectiveCamera(44, 1, 0.1, 14), ec = new THREE.PerspectiveCamera(50, 1, 0.1, 14), api = { postcard: '' }, V = new THREE.Vector3(); let power = 14;
  let nMir = 1, vw = 1, vh = 1, ratio = Math.min(devicePixelRatio || 1, touch ? 1.75 : 2), baked = null, portrait = true, pxWorld = 0.002, last = null, dirty = true, home = new THREE.Vector3(), shake = 0;
  // team: desde qué lado se mira; flat: vista cenital (dos en el mismo móvil); pad: hueco para marcador y mandos
  function view(team, flat, pad) {
    last = [team, flat, pad]; vw = innerWidth; vh = innerHeight; portrait = vh >= vw; R.setPixelRatio(ratio); R.setSize(vw, vh, false);
    plates.forEach((m) => { m.visible = flat !== 'menu'; }); const f = DIR[team], up = portrait ? new THREE.Vector3(0, 0, f) : new THREE.Vector3(f, 0, 0), tilt = flat === 'menu' ? (portrait ? 1.2 : 1.16) : flat ? 0 : portrait ? 0.6 : 0.66;
    cam.fov = 44; cam.up.copy(up); if (flat === 'menu') cam.up.set(0, 1, 0); cam.aspect = vw / vh; cam.clearViewOffset();
    const bw = 2 * (1 - 2 * pad.side / vw), bh = 2 * (1 - (pad.top + pad.bottom) / vh); let x0, x1, y0, y1;
    for (let d = 1; d < 9; d += 0.03) {
      cam.position.copy(up).multiplyScalar(-Math.sin(tilt) * d).setY(Math.cos(tilt) * d); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); x0 = y0 = 9; x1 = y1 = -9;
      for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0, 0.13]) { V.set(x * (W + wall), y, z * (L + 0.11)).project(cam); x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); }
      if (x1 - x0 <= bw && y1 - y0 <= bh) break;
    }
    if (flat === 'menu') { cam.fov = portrait ? 60 : 46; cam.position.copy(up).multiplyScalar(-1.5).setY(portrait ? 0.62 : 0.6); cam.lookAt(up.x * 0.9, 0.12, up.z * 0.9); cam.setViewOffset(vw, vh, portrait ? 0 : -vw * 0.16, portrait ? vh * 0.15 : 0, vw, vh); }
    const want = (pad.bottom - pad.top) / vh; if (flat !== 'menu') cam.setViewOffset(vw, vh, (((x0 + x1) / 2) * vw) / 2, ((want - (y0 + y1) / 2) * vh) / 2, vw, vh);
    { const side = portrait ? new THREE.Vector3(f, 0, 0) : new THREE.Vector3(0, 0, -f); lamp.position.copy(up).multiplyScalar(0.42).addScaledVector(side, portrait ? 0.42 : 0.6).setY(1.85); C.sun.value.copy(lamp.position).normalize(); rim.position.copy(up).multiplyScalar(2).addScaledVector(side, -1.6).setY(0.9); }
    pxWorld = (2 * (W + wall)) / (portrait ? ((x1 - x0) / 2) * vw : ((y1 - y0) / 2) * vh); home.copy(cam.position); view.up = up;
    const b = { k: team + '/' + (flat || '') + '/' + portrait, w: vw, h: vh, t: pad.top, m: pad.bottom }; if (!baked || baked.k !== b.k || Math.abs(baked.w / b.w - 1) > 0.1 || Math.abs(baked.h / b.h - 1) > 0.1 || Math.abs(baked.m - b.m) > 60) { baked = b; dirty = true; } // rehacer el bar es lo más caro: solo si cambia de verdad
  }
  function foto({ w, h, pos, mira, fov, z = 1, antes }) { vw = w; vh = h; portrait = false; R.setPixelRatio(z); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = fov; cam.clearViewOffset(); cam.up.set(0, 1, 0); cam.position.set(...pos); cam.lookAt(...mira); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); baked = { k: 'foto' }; bakeRoom(new THREE.Vector3(-1, 0, 0)); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = false; antes?.(); C.render(S, cam); } // imagen fija desde donde se pida (portada)
  // Retrato de una persona: su muñeco, de cerca
  const pc = new THREE.PerspectiveCamera(24, 1, 0.01, 1), ps = new THREE.Scene(), pk = new THREE.DirectionalLight('#fff1dc', 2.6), pr = new THREE.DirectionalLight('#7fb0ff', 1.6), pics = new Map(); pk.position.set(0.5, 0.7, 1); pr.position.set(-1, 0.4, -0.6); ps.add(pk, pr, new THREE.HemisphereLight('#fff', '#553', 0.7));
  // modo: cara (por defecto), pecho, cuerpo o espalda
  function portrait2(look, shirt, modo = '') {
    const key = JSON.stringify([look, shirt, modo]); if (pics.has(key)) return pics.get(key); const alto = modo === 'cuerpo' || modo === 'espalda', w = alto ? 230 : 160, h = alto ? 380 : 160, m = new THREE.Mesh(man(typeof shirt === 'string' ? { shirt, alt: '#f3f0e8', shorts: '#eee', sock: shirt } : shirt, look, true), figs), col = shirt.shirt ?? shirt; m.rotation.y = modo === 'espalda' ? Math.PI - 0.4 : modo === 'pecho' ? 0 : 0.38; ps.add(m); ps.environment = S.environment; ps.environmentIntensity = 0.5; ps.background = alto ? new THREE.Color('#1d1b26') : new THREE.Color(col).lerp(new THREE.Color('#2a2834'), 0.45).multiplyScalar(0.62);
    pc.aspect = w / h; if (alto) { pc.position.set(0, 0.012, 0.42); pc.lookAt(0, -0.006, 0); } else if (modo) { pc.position.set(0, 0.008, 0.13); pc.lookAt(0, 0.004, 0); } else { pc.position.set(0, 0.041, 0.15); pc.lookAt(0, 0.0375, 0); } pc.updateProjectionMatrix();
    const pr0 = R.getPixelRatio(), sz = R.getSize(new THREE.Vector2()); R.setPixelRatio(1); R.setSize(w * 2, h * 2, false); R.shadowMap.autoUpdate = false; R.render(ps, pc);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(el, 0, 0, w, h); R.shadowMap.autoUpdate = true; R.setPixelRatio(pr0); R.setSize(sz.x, sz.y, false); ps.remove(m); m.geometry.dispose(); const u = c.toDataURL('image/jpeg', 0.9); if (pics.size > 260) pics.clear(); pics.set(key, u); return u;
  }
  let kits = [ROJO, ROJO], clave = '';
  function people(l) { looks = l; dress(kits); } // cabezas de los cuatro puestos
  function visten(a, b) { kits = [a ?? ROJO, b ?? ROJO]; dress(kits); } // equipaciones de los dos equipos
  // t: aspecto de la sala; t.campo cambia el suelo y t.tinte su color (la mesa personalizada)
  function setTheme(t, name) {
    const c = JSON.stringify([t.tipo, t.sala, t.campo, t.tinte, t.a, t.b, name]); if (c === clave) return; clave = c; theme = t; if (sign !== name) letter(name); sign = name; lamp.color.set(t.light); rim.color.set(t.b); goldM.emissive.set(t.a); hemi.color.set(mix(t.light, '#ffffff', 0.4)); hemi.groundColor.set(mix(t.b, '#000000', 0.75));
    const f = campo(t.campo ?? t.tipo, t, wearImg, t.tinte); feltM.map?.dispose(); feltM.emissiveMap?.dispose(); feltM.map = f.map; feltM.emissiveMap = f.luz; feltM.emissive.set(f.luz ? '#ffffff' : '#000000'); feltM.emissiveIntensity = f.s.luz ?? 0; feltM.roughness = f.s.rough; feltM.clearcoat = f.s.coat; feltM.needsUpdate = true; nMir = f.s.mir; uMir.value = C.ok && C.mirror ? nMir : 0; uFx.value = f.s.fx ?? 0; uA.value.set(t.a); rampM.color.set(t.tinte ? mix(f.s.ramp, t.tinte, 0.5) : f.s.ramp); buildBody(); dirty = true;
  }
  el.addEventListener('webglcontextrestored', () => { S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; dirty = true; });
  // Reflejos de un interior real (HDRI CC0 de @pmndrs/assets). Si no carga, sirven los de estudio.
  import('./lib/workshop.exr.js').then((m) => {
    const b = atob(m.default.split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    const d = new EXRLoader().setDataType(THREE.HalfFloatType).parse(u.buffer), x = new THREE.DataTexture(d.data, d.width, d.height, d.format, d.type); x.colorSpace = d.colorSpace ?? THREE.LinearSRGBColorSpace; x.minFilter = x.magFilter = THREE.LinearFilter; x.mapping = THREE.EquirectangularReflectionMapping; x.flipY = false; x.needsUpdate = true;
    S.environment = pm.fromEquirectangular(x).texture; x.dispose(); dirty = true;
  }).catch(() => {});
  S.environmentIntensity = 0.45; R.toneMappingExposure = 1.1; C.exposure.value = 1; C.vig.value = 0.55; C.glow.value = 0.42;

  const rc = new THREE.Vector3(), rl = new THREE.Vector3(); let wasReplay = false, mareado = false; const rv = new THREE.Vector3();
  let slow = 0, lastT = 0, seenGoal = '', fiesta = 0, nivelVu = 0.3, seenHit = 0;
  return Object.assign(api, {
    jolt() { if (!calm) shake = 2.2; }, get portrait() { return portrait; }, get pxWorld() { return pxWorld; },
    view, setTheme, people, visten, burst, face: portrait2, fuera(d) { S.remove(d); }, escena: S, camara: cam, cine: C, tab, room, ball, foto, lamp, haces,
    draw(s, now, { active = [], aim = null, dark = 0, tail = '#fff6da', replay = null, mareo = 0 } = {}) {
      const dt = Math.min(0.4, (now - lastT) / 1000); lastT = now; if (dirty && theme) { dirty = false; bakeRoom(view.up); }
      rods.forEach((g, i) => { g.position.x = s.x[i]; g.rotation.x = -DIR[RODS[i].team] * s.a[i]; });
      const [bx, bz, vx, vz] = s.b, out = Math.max(0, Math.abs(bz) - L), on = s.f !== 'saque' && s.f !== 'fin';
      ball.rotation.x += (bz - ball.position.z) / T.R; ball.rotation.z -= (bx - ball.position.x) / T.R; const fly = (s.l ?? 0) * 0.17; ball.position.set(bx, T.R - Math.min(0.05, out * 1.1) + fly, bz); nBola += ((s.m?.[0] === 'bolon' ? 1.6 : 1) - nBola) * Math.min(1, dt * 8); ball.scale.setScalar((1.14 + fly) * nBola); ball.position.y += T.R * (nBola - 1); halo.scale.setScalar((1 + fly * 5) * nBola); ball.visible = on; halo.visible = on && out === 0; halo.position.set(bx, 0.0032, bz);
      const sp = Math.hypot(vx, vz);
      trail.forEach((m, i) => { const q = (i + 1) * Math.min(0.013, sp * 0.004) / Math.max(sp, 0.01); m.material.color.set(tail); m.visible = on && sp > 0.6; m.position.set(bx - vx * q, 0.003, bz - vz * q); m.material.opacity = Math.min(0.34, (sp - 0.45) * 0.16) * (1 - i / 9); });
      const n = Math.min(9, s.g);
      for (const t of [0, 1]) for (let i = 0; i < 9; i++) { const side = -DIR[t], x = i < s.s[t] ? side * (-(W - 0.05) + i * 0.0262) : side * (W - 0.05 - (n - 1 - i) * 0.0262), b = beads[t][i]; b.visible = i < n; b.position.x += (x - b.position.x) * Math.min(1, dt * 9); }
      marks.forEach((m, i) => { const r = active[i] ?? -1; m.visible = r >= 0; if (r >= 0) { m.material.opacity = 0.26 + 0.07 * Math.sin(now / 220); m.position.z = RODS[r].z; m.material.color.set(i < 1 ? '#ffd75e' : '#8fd0ff'); } });
      arrow.visible = !!aim; if (aim) { arrow.position.set(bx, 0.03, bz); arrow.rotation.y = Math.atan2(-aim.x, -aim.z); arrow.scale.setScalar(0.55 + aim.p * 0.75); }
      uRim.value = 0.42 + 0.16 * Math.sin(now / 220); rods.forEach((g, i) => {
        g.bar.material = active.includes(i) ? hot : steel; g.men.material = active.includes(i) ? lit : figs;
      });
      const on2 = 1 - dark; lamp.intensity = power * (0.03 + 0.97 * on2); S.environmentIntensity = 0.45 * (0.12 + 0.88 * on2); hemi.intensity = 0.35 * (0.1 + 0.9 * on2); S.backgroundIntensity = 0.85 * (0.25 + 0.75 * on2); C.power.value = on2; let fi = 0;
      rods.forEach((g, i) => { const a = s.a[i], k = Math.max(0, 1 - (T.H - T.LEG * Math.cos(a)) / 0.05), w = 0.05 + (1 - k) * 0.03, z = DIR[RODS[i].team] * Math.sin(a) * T.LEG; for (const o of RODS[i].off) { mtx.makeScale(k ? w * 1.15 : 0, 1, k ? w * 0.95 : 0).setPosition(s.x[i] + o, 0.0016, RODS[i].z + z); feet.setMatrixAt(fi++, mtx); } }); feet.instanceMatrix.needsUpdate = true; ballM.emissiveIntensity = Math.max(nBrillo, dark * 1.4);
      // La sala late: tubos, vúmetros, haces y suelo. Con un gol, todo a tope
      const T1 = calm ? 0 : now / 1000; uT.value = calm ? 3 : T1 % 600; fiesta *= Math.exp(-dt * 1.1); if (s.e[0] !== seenHit) { seenHit = s.e[0]; nivelVu = Math.min(1, nivelVu + 0.25 + s.e[3] * 0.6); } nivelVu += (0.32 + 0.16 * Math.sin(T1 * 6.3) * Math.sin(T1 * 2.1) - nivelVu) * Math.min(1, dt * 4); vuM.uniforms.n.value = Math.max(nivelVu, fiesta * (0.7 + 0.3 * Math.sin(T1 * 17)));
      uLuz.value = (1 + fiesta * 1.6) * (1 - 0.25 * dark); for (const p of pulsos) { const q = p.modo === 'corre' ? 0.72 + 0.28 * Math.sin(T1 * 3.4) : p.modo === 'late' ? 0.8 + 0.2 * Math.sin(T1 * 3.9) : 0.8 + 0.2 * Math.cos(T1 * 3.9); p.m.color.copy(p.c).multiplyScalar(q + fiesta * 0.9); }
      for (const h of haces.children) { const u = h.userData, a = 0.5 + 0.28 * Math.sin(T1 * 0.9 + u.dx * 2 + u.dz); h.quaternion.setFromUnitVectors(V.set(0, -1, 0), rv.set(-u.dx * a * 0.9, 1, -u.dz * (0.35 + 0.3 * Math.cos(T1 * 0.7 + u.dx)))); u.c.value = (replay ? 0.1 : 0.22) + fiesta * 0.5; }
      uCub.value.set(s.m?.[0] === 'cubata' ? s.m[2] : 0, s.m?.[0] === 'cubata' ? s.m[3] : 0, uCub.value.z + ((s.m?.[0] === 'cubata' ? 0.115 : 0) - uCub.value.z) * Math.min(1, dt * 6)); if (uCub.value.z < 0.004) uCub.value.z = 0;
      const gk = s.f + s.s; if (s.f === 'gol' && gk !== seenGoal) { fiesta = 1; if (!calm) shake = 1; } seenGoal = gk; shake *= Math.exp(-dt * 6);
      cam.position.copy(home); if (mareo && !calm && !replay) { const q = mareo * 0.16 * Math.sin(now / 620); cam.up.copy(view.up).applyAxisAngle(V.set(0, 1, 0), q); cam.position.x += mareo * 0.05 * Math.sin(now / 480); cam.lookAt(0, 0, 0); mareado = true; } else if (mareado) { mareado = false; cam.up.copy(view.up); cam.lookAt(0, 0, 0); } if (shake > 0.02) cam.position.add(V.set(Math.sin(now / 17), 0, Math.cos(now / 13)).multiplyScalar(shake * 0.012));
      if (replay) { // cámara de repetición: baja, detrás de la bola, mirando a la portería
        const f = replay.f, k = Math.min(1, dt * 7); V.set(bx * 0.4 + 0.16, 0.66, bz - f * 0.42); if (!wasReplay) { rc.copy(V); rl.set(bx, 0, bz); } rc.lerp(V, k); rl.lerp(V.set(bx * 0.8, 0.01, bz * 0.7 + f * L * 0.3), k);
        cam.clearViewOffset(); cam.position.copy(rc); cam.up.set(0, 1, 0); cam.lookAt(rl); wasReplay = true;
      } else if (wasReplay) { wasReplay = false; cam.up.copy(view.up); view(...last); dirty = false; }
      drift(dt, now); C.render(S, cam, now);
      slow = slow * 0.97 + (dt > 0.0195 && dt < 0.4 ? 0.03 : 0); // si el móvil va justo, baja la resolución antes que la fluidez
      if (slow > 0.6 && C.mirror) { C.mirror = false; uMir.value = 0; haces.visible = false; slow = 0.2; } else if (slow > 0.6 && ratio > 0.85) { ratio = Math.max(0.85, ratio - 0.3); slow = 0; R.setPixelRatio(ratio); }
    },
  });
}
