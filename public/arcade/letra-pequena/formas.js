// Letra pequeña: piezas básicas de modelado (formas simples, color por vértice, contorno de tebeo).
'use strict';
const T3 = THREE, INK = '#2b1a2e';
const grad = new T3.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, T3.LuminanceFormat);
grad.magFilter = grad.minFilter = T3.NearestFilter; grad.needsUpdate = true;
const toon = new T3.MeshToonMaterial({ vertexColors: true, gradientMap: grad });
const flat = new T3.MeshBasicMaterial({ vertexColors: true });
const line = new T3.ShaderMaterial({
  side: T3.BackSide,
  vertexShader: 'attribute vec3 on;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*on);p.xyz+=n*min(.008+.0021*-p.z,.09);gl_Position=projectionMatrix*p;}',
  fragmentShader: 'void main(){gl_FragColor=vec4(.17,.10,.18,1.);}'
});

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
  constructor(soft) { this.soft = soft; this.p = []; this.n = []; this.c = []; this.o = []; }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    g = g.index ? g.toNonIndexed() : g.clone();
    g.applyMatrix4(new T3.Matrix4().compose(new T3.Vector3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, ry, rz)), new T3.Vector3(sx, sy, sz)));
    const p = g.attributes.position.array, n = g.attributes.normal.array, col = this.soft ? calma(color) : new T3.Color(color), m = new Map(), k = i => Math.round(p[i] * 200) + ',' + Math.round(p[i + 1] * 200) + ',' + Math.round(p[i + 2] * 200);
    for (let i = 0; i < p.length; i += 3) { const q = k(i), a = m.get(q) || [0, 0, 0]; a[0] += n[i]; a[1] += n[i + 1]; a[2] += n[i + 2]; m.set(q, a); }
    for (let i = 0; i < p.length; i += 3) { const a = m.get(k(i)), l = Math.hypot(...a) || 1; this.p.push(p[i], p[i + 1], p[i + 2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(col.r, col.g, col.b); this.o.push(a[0] / l, a[1] / l, a[2] / l); }
    return this;
  }
  geo() {
    const g = new T3.BufferGeometry(), f = (k, a) => g.setAttribute(k, new T3.Float32BufferAttribute(a, 3));
    f('position', this.p); f('normal', this.n); f('color', this.c); f('on', this.o); g.computeBoundingSphere(); return g;
  }
}
function solid(geo, o = {}) {
  const m = new T3.Mesh(geo, o.flat ? flat : toon); m.castShadow = o.cast !== false && !o.flat; m.receiveShadow = !!o.recv;
  if (!o.flat && o.line !== false) m.add(new T3.Mesh(geo, line));
  return m;
}

