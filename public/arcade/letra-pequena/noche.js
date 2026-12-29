// Letra pequeña: la tarde se vuelve fiesta según pasan las rondas. Solo es luz y decorado: no toca las reglas.
'use strict';
const HORAS = [ // tarde, atardecer y noche: cielo abajo y arriba, luz del cielo y del suelo, sol, nubes
  { a: '#9eedf2', b: '#1a9ed1', c: '#dfe4ff', s: '#ffd9a8', ci: .54, l: '#ffe2a6', li: .6, n: '#ffffff' },
  { a: '#ff9d6e', b: '#6a3f9c', c: '#ffd3cf', s: '#ff9a86', ci: .54, l: '#ffb277', li: .56, n: '#ffc4b0' },
  { a: '#5a2b8c', b: '#0c0b2c', c: '#b9b0ff', s: '#7a55b8', ci: .74, l: '#ffa9d8', li: .4, n: '#4b3a86' }
].map(h => { const o = {}; for (const k in h) o[k] = typeof h[k] === 'string' ? new T3.Color(h[k]) : h[k]; return o; });
const CARA = new T3.Color('#e6dcff'), PIEL = new T3.Color('#e08a86'), CALIDA = new T3.Color('#ffdcae'); // en los careos, un foco cálido: los gestos se tienen que ver igual de bien a cualquier hora
const NOCHE = { value: 0 }; // las ventanas y farolas comparten un amarillo: de noche ese color no depende de la luz
toon.onBeforeCompile = s => {
  s.uniforms.noche = NOCHE;
  s.fragmentShader = 'uniform float noche;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n float arde = noche * step(min(distance(vColor, vec3(1.,.886,.541)), distance(vColor, vec3(1.,.914,.627))), .02);\n gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.,.87,.5), arde);');
};
const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); })();
const brillo = (o = {}) => ({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: 0, ...o });
const NEON = ['#d8ff5a', '#ff5fa8', '#5fd8ff', '#ffb13d'];

Object.assign(Escena.prototype, {
  montaNoche() {
    const S = this.S; this.hora = 0; this.horaA = 0; this.pulso = () => this.t * 124 / 60 % 1;
    this.hemi = S.children.find(o => o.isHemisphereLight);
    const u = this.cieloU = { a: { value: new T3.Color() }, b: { value: new T3.Color() }, e: { value: 0 } };
    this.cielo.material = new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 a;uniform vec3 b;uniform float e;varying vec3 p;float z(vec2 c){return fract(sin(dot(c,vec2(12.98,78.23)))*43758.5);}void main(){vec3 d=normalize(p);float k=smoothstep(-.55,.45,d.y);vec3 c=mix(a,b,k);vec2 q=vec2(atan(d.x,d.z)*22.,d.y*26.),i=floor(q);float h=z(i);vec2 o=vec2(z(i+7.),z(i+3.))*.6+.2;c+=e*step(.8,h)*smoothstep(.1,.03,length(fract(q)-o))*(h-.6)*2.;gl_FragColor=vec4(c,1.);}' });
    this.nubeM = new T3.MeshBasicMaterial({ vertexColors: true }); this.nubes.forEach(n => n.material = this.nubeM);
    // torres de altavoces alrededor del reloj
    const b = new Build(), conos = []; for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; for (let j = 0; j < 3; j++) { const p = en(a, 2.15), w = 1.5 - j * .12, y = 1 + j * 1.22; b.add(rbox(w, 1.16, 1, .08), j % 2 ? '#3b2f52' : '#2a2140', p.x, y, p.z, 0, a, 0); conos.push([a, y, j]); } }
    S.add(solid(b.geo()));
    const c = new Build().add(tor(.4, .07), '#d8ff5a').add(cyl(.38, .1, .3), '#17101f', 0, 0, 0, Math.PI / 2).add(sph(.16, 12, 8), '#8f7fb8', 0, 0, .06, 0, 0, 0, 1, 1, .6).geo();
    this.conos = conos.map(([a, y, j]) => { const m = solid(c, { cast: false, line: false }), p = en(a, 2.15 + .53); m.position.set(p.x, y, p.z); m.rotation.y = a; m.userData.e = 1.12 - j * .1; S.add(m); return m; });
    // guirnaldas del reloj a las farolas y halos: todos los puntos de luz en una sola malla
    const pos = [], col = [], hilo = [], C = new T3.Color(); const luz = (p, h) => { C.set(h); pos.push(p.x, p.y, p.z); col.push(C.r, C.g, C.b); };
    for (let k = 0; k < NC; k++) { luz(en(ang(k + .5), 13.45, 1.6), '#ffd27a'); if (k % 2) continue; const a = ang(k); let v = null; for (let j = 0; j <= 12; j++) { const t = j / 12, p = en(a, 1.2 + t * 7.3, 6.7 - t * 3.6 - Math.sin(t * Math.PI) * .8); if (v) hilo.push(v.x, v.y, v.z, p.x, p.y, p.z); v = p; if (j && j < 12) luz(p, NEON[(j + k / 2) % 4]); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(col, 3));
    this.luces = new T3.Points(g, new T3.PointsMaterial(brillo({ size: 1.5, map: halo, vertexColors: true }))); const h = new T3.BufferGeometry(); h.setAttribute('position', new T3.Float32BufferAttribute(hilo, 3)); this.hilos = new T3.LineSegments(h, new T3.LineBasicMaterial({ color: '#2b1a2e' }));
    // charco de luz al pie de cada farola
    const ch = new T3.InstancedMesh(new T3.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), this.charcoM = new T3.MeshBasicMaterial(brillo({ map: halo, color: '#ff9d4a' })), NC), m4 = new T3.Matrix4(); for (let k = 0; k < NC; k++) { const p = en(ang(k + .5), 12.6, .2); ch.setMatrixAt(k, m4.makeTranslation(p.x, p.y, p.z)); } ch.frustumCulled = false; this.charcos = ch; S.add(ch);
    // focos que barren el cielo
    this.focos = new T3.Group(); this.focos.position.y = 7.6; const cono = new T3.CylinderGeometry(1.5, .07, 17, 28, 1, true); cono.translate(0, 8.5, 0); { const p = cono.attributes.position, q = []; for (let i = 0; i < p.count; i++) { const f = 1 - p.getY(i) / 17; q.push(f, f, f); } cono.setAttribute('color', new T3.Float32BufferAttribute(q, 3)); }
    for (let k = 0; k < 4; k++) { const e = new T3.Group(), m = new T3.Mesh(cono, new T3.MeshBasicMaterial(brillo({ color: NEON[k], vertexColors: true, side: T3.DoubleSide }))); e.rotation.y = k * Math.PI / 2; e.add(m); this.focos.add(e); }
    // letrero de neón sobre la torre
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 200; const T = this.neonT = new T3.CanvasTexture(cv), pinta = () => { const x = cv.getContext('2d'); x.clearRect(0, 0, 512, 200); x.font = '150px "Titan One",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 26; x.strokeStyle = '#1d1230'; x.strokeText('DANZ', 256, 108); x.fillStyle = '#d8ff5a'; x.fillText('DANZ', 256, 108); T.needsUpdate = true; };
    pinta(); document.fonts?.load('40px "Titan One"').then(pinta, () => {});
    this.neon = new T3.Sprite(new T3.SpriteMaterial({ map: T, transparent: true })); this.neon.scale.set(4.4, 1.72, 1); this.neon.position.y = 9.7;
    S.add(this.luces, this.hilos, this.focos, this.neon); this.pintaHora();
  },
  ponHora(h, ya) { this.horaA = Math.max(0, Math.min(1, h)); if (ya) { this.hora = this.horaA; this.pintaHora(); } },
  pintaHora() {
    const h = this.hora * 2, i = Math.min(1, Math.floor(h)), k = h - i, A = HORAS[i], B = HORAS[i + 1], mez = (d, q) => d.copy(A[q]).lerp(B[q], k), num = q => A[q] + (B[q] - A[q]) * k, u = this.cieloU;
    mez(u.a.value, 'a'); mez(u.b.value, 'b'); u.e.value = Math.max(0, this.hora * 2.2 - 1.2); mez(this.hemi.color, 'c'); mez(this.hemi.groundColor, 's'); this.hemi.intensity = num('ci'); mez(this.sol.color, 'l'); this.sol.intensity = num('li'); const z = (this.cara ?? 0) * Math.min(1, this.hora * 1.4); this.hemi.color.lerp(CARA, z * .85); this.hemi.groundColor.lerp(PIEL, z * .8); this.sol.color.lerp(CALIDA, z * .9); this.sol.intensity += (.62 - this.sol.intensity) * z; mez(this.nubeM.color, 'n'); NOCHE.value = Math.min(1, this.hora * 1.8);
  },
  vivirNoche(dt) {
    const cara = this.modo === 'duelo' || this.modo === 'cara' ? 1 : 0; if (Math.abs((this.cara ??= 0) - cara) > .002) { this.cara += (cara - this.cara) * Math.min(1, dt * 5); this.pintaHora(); }
    if (this.hora !== this.horaA) { const d = this.horaA - this.hora, p = dt * .06; this.hora = Math.abs(d) <= p ? this.horaA : this.hora + Math.sign(d) * p; this.pintaHora(); }
    const f = this.pulso(), on = f != null, g = on ? Math.pow(1 - f, 3) : 0, fiesta = Math.max(0, Math.min(1, this.hora * 2 - .8)), q = 1 - Math.exp(-dt * 14), v = this.golpe = (this.golpe ?? 0) + (g - (this.golpe ?? 0)) * (CALMO ? 0 : q * 1.6 > 1 ? 1 : q * 1.6); // con «¡Mentira!» no hay música: todo se queda quieto y a oscuras
    this.conos.forEach(m => m.scale.setScalar(m.userData.e * (1 + v * .13)));
    this.apagon = (this.apagon ?? 1) + ((on ? 1 : .12) - (this.apagon ?? 1)) * q; const A = this.apagon;
    this.luces.material.opacity = Math.min(1, this.hora * 1.7) * (.72 + v * .28) * A; this.luces.visible = this.charcos.visible = this.hora > .03; this.charcoM.opacity = Math.max(0, this.hora - .2) * .75;
    this.focos.visible = fiesta > .01; if (this.focos.visible) this.focos.children.forEach((e, k) => { const m = e.children[0], t = CALMO ? k : this.t; e.rotation.y = k * Math.PI / 2 + t * .22; m.rotation.z = .5 + Math.sin(t * .8 + k * 1.7) * .32; m.material.opacity = fiesta * .5 * (.65 + v * .35) * A; });
    this.neon.material.color.setScalar(.62 + .38 * Math.min(1, this.hora * 1.6) * (.85 + v * .15) * (.4 + A * .6)); this.neon.visible = this.modo !== 'duelo' && this.modo !== 'cara';
  }
});
