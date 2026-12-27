// Cancha, barrio, público, luces, partículas y cámara.
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
function semilla(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

class Escena {
  constructor(cv) {
    const R = this.R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.S = new THREE.Scene(); this.C = new THREE.PerspectiveCamera(40, 1, .5, 140); this.pos = new THREE.Vector3(0, 12, 22); this.mira = new THREE.Vector3(); this.temblor = 0;
    this.sol = new THREE.DirectionalLight('#fff', 2.5); this.sol.position.set(-9, 20, 9); this.sol.castShadow = true; const c = this.sol.shadow.camera; c.left = -18; c.right = 18; c.top = 13; c.bottom = -13; c.near = 2; c.far = 45; this.sol.shadow.mapSize.set(1536, 1536); this.sol.shadow.bias = -.0012; this.sol.shadow.normalBias = .03;
    this.amb = new THREE.HemisphereLight('#fff', '#8d7bb5', 1.7); this.S.add(this.sol, this.amb);
    this.balon(); this.marcas(); this.particulas();
  }
  balon() {
    const t = lienzo(256, 128, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#17122b'; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { x.beginPath(); x.arc((i + (j % 2) * .5) * w / 5 + 14, (j + .5) * h / 3, 15, 0, 7); x.fill(); } x.fillStyle = '#ff3d6e'; x.fillRect(0, h / 2 - 3, w, 6); });
    this.bola = new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 14), new THREE.MeshToonMaterial({ map: t, gradientMap: TONOS })); this.bola.castShadow = true;
    const o = new THREE.Mesh(this.bola.geometry, BORDE); this.S.add(this.bola); this.bola.add(o);
    // silueta que se ve a través de los jugadores
    this.rx = new THREE.Mesh(this.bola.geometry, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthTest: false, depthWrite: false })); this.rx.renderOrder = 5; this.S.add(this.rx);
    this.nEst = 14; this.estela = new THREE.InstancedMesh(new THREE.SphereGeometry(.2, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false }), this.nEst); this.estela.frustumCulled = false; this.S.add(this.estela); this.hist = [];
  }
  marcas() {
    const an = (a, b, col, op = 1) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .03; m.renderOrder = 2; this.S.add(m); return m; };
    this.anillo = an(.62, .82, '#ffffff'); this.anilloR = an(.58, .74, '#ff3d6e'); this.discos = Array.from({ length: 8 }, (_, i) => an(.4, .5, i < 4 ? '#5fe3ff' : '#ff3d6e', .8)); this.discos.forEach(d => { d.visible = false; });
    this.flecha = new THREE.Mesh(new THREE.ConeGeometry(.2, .34, 4), new THREE.MeshBasicMaterial({ color: '#ffe14a' })); this.flecha.rotation.x = Math.PI; this.S.add(this.flecha);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.22, 0, 0, .22, 0, 0, 0, 0, 1.0], 3)); this.punta = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffe14a', side: THREE.DoubleSide, transparent: true, opacity: .9, depthWrite: false })); this.punta.position.y = .035; this.S.add(this.punta);
  }
  particulas() {
    this.NP = 170; this.ps = []; this.pm = new THREE.InstancedMesh(new THREE.BoxGeometry(.14, .14, .05), new THREE.MeshBasicMaterial(), this.NP); this.pm.frustumCulled = false; this.ip = 0; const c = new THREE.Color();
    for (let i = 0; i < this.NP; i++) { this.ps.push({ v: 0 }); this.pm.setColorAt(i, c.set('#fff')); } this.S.add(this.pm);
  }
  chispas(x, y, z, n, cols, f = 4, vida = .6, g = 9) {
    const c = new THREE.Color(); for (let i = 0; i < n; i++) { const j = this.ip++ % this.NP, a = Math.random() * 6.28, h = Math.random(); this.ps[j] = { x, y, z, vx: Math.cos(a) * f * h, vz: Math.sin(a) * f * h, vy: f * (.4 + Math.random() * .8), v: vida * (.6 + Math.random() * .6), t: vida, g, r: Math.random() * 6 }; this.pm.setColorAt(j, c.set(cols[i % cols.length])); } this.pm.instanceColor.needsUpdate = true;
  }
  cancha(q, a, b) {
    if (this.lugar) { this.S.remove(this.lugar); const vieja = this.lugar, fondo = this.S.background; setTimeout(() => { vieja.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); fondo?.dispose?.(); }, 1500); } // tarde, para reutilizar los programas ya compilados
    const Z = this.lugar = new THREE.Group(), rnd = semilla(q.nombre.length * 977 + 5), tono = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: TONOS, ...o }); this.S.add(Z);
    this.S.background = lienzo(16, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); q.cielo.forEach((c, i) => g.addColorStop([0, .55, 1][i], c)); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    this.S.fog = new THREE.Fog(q.cielo[1], 24, 70); this.sol.color.set(q.sol); this.sol.intensity = q.luz; this.amb.intensity = q.amb;
    const malla = (g, m, x, y, z, p = Z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
    // suelo pintado
    const E = 58, piso = lienzo(2 * L * E, 2 * W * E, (x, w, h) => {
      const [f1, f2, f3] = q.formas, X = v => (v + L) * E, Y = v => (v + W) * E; x.fillStyle = q.piso; x.fillRect(0, 0, w, h);
      const circ = (cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(X(cx), Y(cy), r * E, 0, 7); x.fill(); };
      const pol = (c, ...p) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(X(p[i]), Y(p[i + 1])); x.fill(); };
      pol(f1, -15, -8.5, -6, -8.5, -11, 8.5, -15, 8.5); pol(f3, 15, 8.5, 6, 8.5, 11, -8.5, 15, -8.5);
      circ(0, 0, 5.6, f3); circ(0, 0, 4.1, f2); circ(0, 0, 2.7, q.piso); circ(-15, 0, 4.8, f2); circ(15, 0, 4.8, f1); circ(-6.5, -8.5, 2.6, f2); circ(6.5, 8.5, 2.6, f2);
      x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip(); x.globalAlpha = .9; x.strokeStyle = f1; x.lineWidth = E * .55; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(X(6), Y(-8.5), (2 + i * 1.15) * E, 0, Math.PI); x.stroke(); x.beginPath(); x.arc(X(-6), Y(8.5), (2 + i * 1.15) * E, Math.PI, 7); x.stroke(); } x.restore();
      x.globalAlpha = .3; x.fillStyle = mezcla(q.piso, '#0c0820', .3); x.fillRect(0, 0, w, h); x.globalAlpha = 1; // velo: los dibujos no compiten con los jugadores
      x.strokeStyle = '#fff'; x.lineWidth = E * .11; x.strokeRect(X(-14.7), Y(-8.2), 29.4 * E, 16.4 * E); x.beginPath(); x.moveTo(X(0), Y(-8.2)); x.lineTo(X(0), Y(8.2)); x.stroke(); x.beginPath(); x.arc(X(0), Y(0), 2.4 * E, 0, 7); x.stroke();
      for (const s of [-1, 1]) { x.beginPath(); x.arc(X(s * 14.7), Y(0), 4 * E, s < 0 ? -1.57 : 1.57, s < 0 ? 1.57 : 4.71); x.stroke(); }
      for (let i = 0; i < 2600; i++) { x.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.08)'; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 2 + rnd() * 3); }
      x.strokeStyle = 'rgba(20,10,50,.13)'; x.lineWidth = 2; for (let i = 0; i < 14; i++) { let a = rnd() * w, c = rnd() * h; x.beginPath(); x.moveTo(a, c); for (let j = 0; j < 7; j++) x.lineTo(a += (rnd() - .5) * 60, c += (rnd() - .3) * 40); x.stroke(); }
    });
    const s = malla(new THREE.PlaneGeometry(2 * L, 2 * W), new THREE.MeshLambertMaterial({ map: piso }), 0, 0, 0); s.rotation.x = -Math.PI / 2; s.receiveShadow = true;
    const f = malla(new THREE.PlaneGeometry(200, 200), new THREE.MeshLambertMaterial({ color: q.fuera }), 0, -.06, 0); f.rotation.x = -Math.PI / 2;
    // lados: 0 fondo (-z), 1 cerca (+z), 2 derecha (+x), 3 izquierda (-x)
    const mural = lienzo(2048, 128, (x, w, h) => { x.fillStyle = q.muro; x.fillRect(0, 0, w, h); const cs = [...q.formas, '#fff', '#17122b']; for (let i = 0; i < 26; i++) { x.fillStyle = cs[i % cs.length]; x.beginPath(); if (i % 3) x.arc(rnd() * w, h * (.3 + rnd()), 20 + rnd() * 50, 0, 7); else { const a = rnd() * w; x.moveTo(a, h); x.lineTo(a + 60, 0); x.lineTo(a + 130, 0); x.lineTo(a + 70, h); } x.fill(); } x.font = '84px "Bowlby One",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; [a.corto, 'CAÑO', b.corto, 'BARRIO'].forEach((t, i) => { x.lineWidth = 18; x.strokeStyle = '#17122b'; x.strokeText(t, 256 + i * 512, 70); x.fillStyle = ['#fff', q.formas[1], '#fff', q.formas[0]][i]; x.fillText(t, 256 + i * 512, 70); }); x.fillStyle = '#17122b'; x.fillRect(0, 0, w, 7); });
    const reja = lienzo(64, 64, x => { x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64); x.stroke(); });
    const casas = q.casas.map((c, i) => lienzo(256, 512, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let k = 0; k < 4; k++) { x.fillStyle = rnd() < .6 ? mezcla(q.ventana, c, .45) : 'rgba(20,10,50,.25)'; x.fillRect(20 + k * 58, 18 + r * 62, 36, 40); x.fillStyle = 'rgba(20,10,50,.3)'; x.fillRect(16 + k * 58, 58 + r * 62, 44, 6); if (i % 2 && rnd() < .3) { x.fillStyle = q.formas[k % 3]; x.fillRect(16 + k * 58, 12 + r * 62, 44, 14); } } }));
    this.lados = []; const cuerpoG = new THREE.CapsuleGeometry(.3, .5, 3, 8), cabG = new THREE.SphereGeometry(.26, 10, 8), M4 = new THREE.Matrix4(), col = new THREE.Color();
    const pieles = ['#e8a87c', '#7a4a2e', '#f0bd98', '#5c3624', '#c98a5e'], ropa = [a.color, b.color, ...q.formas, '#ffffff', a.color, b.color];
    [[0, -W, 0, 2 * L], [0, W, Math.PI, 2 * L], [L, 0, -Math.PI / 2, 2 * W], [-L, 0, Math.PI / 2, 2 * W]].forEach(([x, z, ry, largo], i) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; Z.add(g); this.lados.push(g); const fin = i > 1, H = 1.25;
      const muro = (w, cx, h = H, y = h / 2) => { const t = mural.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(w / 30, 1); t.offset.set((cx - w / 2 + largo / 2) / 30 + i * .25, 0); const o = malla(new THREE.BoxGeometry(w, h, .3), new THREE.MeshLambertMaterial({ map: t }), cx, y, -.16, g); o.receiveShadow = true; };
      if (fin) { const w = W - GW; muro(w, -(GW + w / 2)); muro(w, GW + w / 2); } else muro(largo, 0);
      const re = reja.clone(); re.needsUpdate = true; re.wrapS = re.wrapT = THREE.RepeatWrapping; re.repeat.set(largo * 1.7, 5); malla(new THREE.PlaneGeometry(largo, 3), new THREE.MeshBasicMaterial({ map: re, color: '#e9e2ff', transparent: true, opacity: .38, depthWrite: false }), 0, fin ? 3.75 : 2.75, -.16, g);
      const po = tono('#efe9ff'); for (let k = 0; k <= largo / 5; k++) malla(new THREE.CylinderGeometry(.06, .06, 4.3, 6), po, -largo / 2 + k * largo / Math.floor(largo / 5), 2.15, -.2, g); malla(new THREE.BoxGeometry(largo, .1, .1), po, 0, 4.3, -.2, g);
      // público en gradas
      const n = Math.floor(largo * 1.75), A = new THREE.InstancedMesh(cuerpoG, tono('#fff'), n), B = new THREE.InstancedMesh(cabG, tono('#fff'), n), gr = new THREE.Group(); g.add(gr); (this.pub = i ? this.pub : []).push(gr);
      for (let k = 0; k < n; k++) { const fila = k % 2, px = (k + .5) / n * largo - largo / 2 + (rnd() - .5) * .3, py = 1.25 + fila * .8, pz = -1.3 - fila * 1.1; A.setMatrixAt(k, M4.makeTranslation(px, py, pz)); B.setMatrixAt(k, M4.makeTranslation(px, py + .72, pz)); A.setColorAt(k, col.set(ropa[Math.floor(rnd() * ropa.length)])); B.setColorAt(k, col.set(pieles[Math.floor(rnd() * 5)])); }
      gr.add(A, B); malla(new THREE.BoxGeometry(largo, .9, 1.1), tono(q.fuera), 0, .45, -1.3, g); malla(new THREE.BoxGeometry(largo, 1.7, 1.1), tono(q.fuera), 0, .85, -2.4, g);
      // casas en dos filas
      for (let fila = 0; fila < 2; fila++) for (let w = -largo / 2 - 14; w < largo / 2 + 14;) { const an = 4 + rnd() * 4, al = (fila ? 9 : 4.5) + rnd() * (fila ? 9 : 5), pz = -6.5 - fila * 9 - rnd() * 2, c = casas[Math.floor(rnd() * 4)]; const lam = new THREE.MeshLambertMaterial({ map: c }); malla(new THREE.BoxGeometry(an, al, 5), lam, w + an / 2, al / 2 - .1, pz, g); malla(new THREE.BoxGeometry(an + .3, .3, 5.3), tono(q.fuera), w + an / 2, al, pz, g);
        if (!fila && rnd() < .55) { malla(new THREE.CylinderGeometry(.8, .8, 1.3, 10), tono(q.formas[2]), w + an / 2, al + 1.4, pz, g); malla(new THREE.ConeGeometry(.95, .6, 10), tono(q.formas[1]), w + an / 2, al + 2.35, pz, g); malla(new THREE.CylinderGeometry(.5, .5, .9, 6), tono('#5a4a6a'), w + an / 2, al + .5, pz, g); } w += an + rnd() * .8; }
      // guirnalda de bombillas
      const nb = 22, bo = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 8, 6), new THREE.MeshBasicMaterial(), nb); for (let k = 0; k < nb; k++) { const u = k / (nb - 1); bo.setMatrixAt(k, M4.makeTranslation((u - .5) * largo, 5.6 - Math.sin(u * Math.PI * 3 % Math.PI) * .9, -.4)); bo.setColorAt(k, col.set(['#fff3b0', q.formas[1], q.formas[0]][k % 3])); } g.add(bo);
      if (fin) { // portería
        const c = tono('#ffffff'), ci = (l, X, Y, ZZ, rx, rz) => { const o = malla(new THREE.CylinderGeometry(.09, .09, l, 10), c, X, Y, ZZ, g); o.rotation.set(rx || 0, 0, rz || 0); o.castShadow = true; };
        ci(GH, -GW, GH / 2, 0); ci(GH, GW, GH / 2, 0); ci(2 * GW + .18, 0, GH, 0, 0, Math.PI / 2);
        const red = (w, h, X, Y, ZZ, rx, ry2) => { const t = lienzo(32, 32, k => { k.strokeStyle = '#fff'; k.lineWidth = 3; k.strokeRect(0, 0, 32, 32); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w * 4, h * 4); const o = malla(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false }), X, Y, ZZ, g); o.rotation.set(rx || 0, ry2 || 0, 0); };
        malla(new THREE.BoxGeometry(2 * GW, GH, .05), tono('#241a4a'), 0, GH / 2, -1.25, g); red(2 * GW, GH, 0, GH / 2, -1.1); red(1.1, GH, -GW, GH / 2, -.55, 0, Math.PI / 2); red(1.1, GH, GW, GH / 2, -.55, 0, Math.PI / 2); red(2 * GW, 1.1, 0, GH, -.55, Math.PI / 2);
        const p2 = malla(new THREE.PlaneGeometry(2 * GW, 1.3), new THREE.MeshLambertMaterial({ color: q.piso }), 0, -.01, -.6, g); p2.rotation.x = -Math.PI / 2;
      }
    });
    // antes de dibujar: matrices de texturas clonadas comparten imagen, no pesan
  }
  tamano(w, h) { this.w = w; this.h = h; this.vert = w < h; this.R.setPixelRatio(this.dpr); this.R.setSize(w, h, false); this.C.aspect = w / h; }
  bajar() { if (this.dpr > 1.25) { this.dpr = Math.max(1.1, this.dpr - .4); this.tamano(this.w, this.h); } else if (this.sol.castShadow) this.sol.castShadow = false; }
  // modo: 'juego' | 'menu' | 'gol' ; f = punto a seguir
  camara(modo, f, dt, reloj) {
    const v = this.vert, a = this.w / this.h, P = new THREE.Vector3(), M = new THREE.Vector3(); let fov, rap = 4.5;
    if (modo === 'menu') { fov = v ? 42 : 34; const g = Math.sin(reloj * .35) * .22, d = v ? Math.max(5.8, 4.25 / a) : 7.8; P.set(3 + d * Math.cos(g), 1.6, d * Math.sin(g)); M.set(2, v ? -.1 : .9, 0); if (!v) { const k = 2.45; M.x -= Math.sin(g) * k; M.z -= Math.cos(g) * k; } rap = 6; }
    else if (modo === 'ficha') { fov = 26; const al = f.alto || 1, vis = f.cerca ? (v ? f.alta ? 2.7 : 2.05 : 1.12) : (v ? f.alta ? 7.7 : 5.35 : 2.6) * Math.max(1, al), d = vis / .4617, y = f.cerca ? (v ? 1.74 * al - (f.alta ? .82 : .44) : 1.74 * al) : v ? f.alta ? -1.22 * Math.max(1, al) : -.42 : 1.02 * al, z = v ? 0 : -vis * a * .21; P.set(2.5 + d, y + .12, z); M.set(2.5, y, z); rap = 7; }
    else if (modo === 'gol') { fov = v ? 48 : 38; const g = Math.sin(reloj * .5) * .7, q = f.x > 0 ? 1 : -1; P.set(f.x - q * Math.cos(g) * (v ? 7.5 : 7.8), 2.7, lim(f.z + Math.sin(g) * 5, -W + .8, W + 2)); P.x = lim(P.x, -L + 1, L - 1); M.set(f.x, v ? 1 : 1.35, f.z); rap = 3; }
    else if (modo === 'repe') { fov = v ? 58 : 40; const d = f.x > 0 ? 1 : -1, q = f.lado || 1; P.set(lim(f.x - d * (v ? 5.5 : 5), -L + 1, L - 1), 2.3, lim(f.z + q * (v ? 2.6 : 4.6), -W + .7, W - .7)); M.set(f.x + d * 1.6, .9, f.z * .85); rap = 5; }
    else if (v) { fov = 50; const fx = lim(f.x, -11, 11.5), d = lim(.52 / a, .86, 1.12); P.set(fx - 11.4 * d, 12.6 * d, f.z * .55); M.set(fx - .1, 0, f.z * .6); }
    else { fov = a > 1.5 ? 34 : 42; const fx = lim(f.x, -9, 9) * .95; P.set(fx, 10, 16 + f.z * .23); M.set(fx, .2, -.4 + f.z * .32); }
    const k = this.corte ? 1 : Math.min(1, rap * dt); this.corte = false; this.pos.lerp(P, k); this.mira.lerp(M, k); this.fov = (this.fov || fov) + (fov - (this.fov || fov)) * k;
    this.C.position.copy(this.pos); if (this.temblor > .01) { this.C.position.x += (Math.random() - .5) * this.temblor; this.C.position.y += (Math.random() - .5) * this.temblor; this.temblor *= Math.exp(-7 * dt); }
    this.C.fov = this.fov - (this.golpe || 0) * 4; this.golpe = Math.max(0, (this.golpe || 0) - dt * 4); this.C.updateProjectionMatrix(); this.C.lookAt(this.mira);
    if (this.lados) { this.lados[1].visible = modo === 'juego' ? v : modo !== 'gol'; this.lados[3].visible = modo !== 'juego' || !v; this.lados[0].visible = this.lados[2].visible = true; }
  }
  // Lo que dejan en la pista los poderes: el muro impreso y el hilo que cose a un rival.
  poderes(M, dt) {
    if (!this.capas) {
      this.capas = [0, 1].map(e => { const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(.32, .22, 3.1), new THREE.MeshLambertMaterial({ color: i % 2 ? '#ff8a1f' : '#ffb055' })); o.position.y = .13 + i * .24; o.castShadow = true; g.add(o); } g.position.x = (e ? 1 : -1) * 12.8; g.visible = false; this.S.add(g); return g; });
      this.hilos = Array.from({ length: 2 }, () => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.TorusGeometry(.52, .035, 6, 22), new THREE.MeshBasicMaterial({ color: '#8fd9f2' })); o.rotation.x = Math.PI / 2 + (i % 2 ? .22 : -.22); o.position.y = .35 + i * .3; g.add(o); } g.visible = false; this.S.add(g); return g; });
    }
    this.capas.forEach((g, e) => { const t = M ? M.muroX[e] : 0; g.visible = t > 0; if (t > 0) g.children.forEach((o, i) => { o.visible = (5 - t) * 14 > i && t * 14 > i; }); });
    const at = M ? M.js.filter(p => p.hilo > 0 && p.st === 'roto') : []; this.hilos.forEach((g, i) => { const p = at[i]; g.visible = !!p; if (p) { g.position.set(p.x, 0, p.z); g.rotation.y += dt * 2; } });
  }
  efectos(dt, reloj, b, animo) {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    this.ps.forEach((o, i) => { if (o.v > 0) { o.v -= dt; o.vy -= o.g * dt; o.x += o.vx * dt; o.y = Math.max(.05, o.y + o.vy * dt); o.z += o.vz * dt; s.setScalar(Math.max(.001, Math.min(1.2, o.v / o.t * 1.6))); M.compose(p.set(o.x, o.y, o.z), q.setFromEuler(e.set(o.r + reloj * 6, o.r, reloj * 4)), s); } else M.makeScale(0, 0, 0); this.pm.setMatrixAt(i, M); }); this.pm.instanceMatrix.needsUpdate = true;
    this.faseP = (this.faseP || 0) + dt * (3 + animo * 5); if (this.pub) this.pub.forEach((g, i) => { g.position.y = Math.abs(Math.sin(this.faseP + i * .8)) * (.05 + animo * .35); });
    this.estela.visible = this.rx.visible = !!b; this.bola.scale.setScalar(b ? 1.35 : 1);
    if (b) {
      this.bola.position.set(b.x, b.y + .07, b.z); this.rx.position.copy(this.bola.position); this.rx.scale.setScalar(1.35); const v = Math.hypot(b.vx, b.vz); const dx = b.x - (this.ux ?? b.x), dz = b.z - (this.uz ?? b.z); this.ux = b.x; this.uz = b.z; this.bola.rotateOnWorldAxis(p.set(1, 0, 0), dz / .2); this.bola.rotateOnWorldAxis(p.set(0, 0, 1), -dx / .2);
      this.hist.unshift([b.x, b.y, b.z]); this.hist.length = Math.min(this.hist.length, this.nEst); const on = v > 13 ? 1 : 0;
      for (let i = 0; i < this.nEst; i++) { const h = this.hist[i], k = on && h ? (1 - i / this.nEst) * (this.fuego ? 2 : 1) : 0; M.makeScale(k, k, k); if (h) M.setPosition(h[0], h[1], h[2]); this.estela.setMatrixAt(i, M); } this.estela.instanceMatrix.needsUpdate = true; this.estela.material.color.set(this.fuego ? '#ff7a1a' : '#ffffff');
      if (this.fuego && v > 10 && dt) this.chispas(b.x, b.y, b.z, 3, ['#ffe14a', '#ff7a1a', '#ff3d6e'], 2, .4, 1);
    }
  }
  // Plató del creador: fondo de rayos y una tarima, sin público ni portería que distraigan.
  plato(si, ancho, color) {
    if (!this.pl) {
      if (!si) return; const g = this.pl = new THREE.Group(); this.S.add(g); const lisa = (o = {}) => new THREE.MeshBasicMaterial({ fog: false, ...o });
      this.plF = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), lisa()); this.plF.rotation.y = Math.PI / 2; this.plF.position.set(-7, 1.2, 0); g.add(this.plF);
      this.plS = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshLambertMaterial({ fog: false })); this.plS.rotation.x = -Math.PI / 2; this.plS.position.set(2, -.36, 0); this.plS.receiveShadow = true; g.add(this.plS);
      this.plT = []; for (const [r, y, h] of [[1.62, -.27, .2], [1.32, -.085, .17]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 56), new THREE.MeshToonMaterial({ gradientMap: TONOS, fog: false })); m.position.set(2.5, y, 0); m.receiveShadow = true; g.add(m); this.plT.push(m); const o = new THREE.Mesh(new THREE.CylinderGeometry(r + .035, r + .035, h + .05, 56), lisa({ color: '#17122b', side: THREE.BackSide })); o.position.copy(m.position); g.add(o); }
    }
    this.pl.visible = si; this.lugar.visible = !si; if (!si) return; this.pl.children.slice(2).forEach(o => { o.scale.set(ancho ? 1.3 : 1, 1, ancho ? 1.75 : 1); });
    if (color === this.plC) return; this.plC = color; const cl = mezcla(color, '#fff8ec', .42), os = mezcla(color, '#17122b', .28);
    this.plF.material.map?.dispose(); this.plF.material.map = lienzo(1024, 1024, (x, w, h) => {
      const c = w / 2, d = x.createRadialGradient(c, c, 0, c, c, c * .62); d.addColorStop(0, mezcla(color, '#fff8ec', .75)); d.addColorStop(.5, cl); d.addColorStop(1, color); x.fillStyle = d; x.fillRect(0, 0, w, h);
      x.fillStyle = color; x.globalAlpha = .38; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; x.beginPath(); x.moveTo(c, c); x.arc(c, c, w, a, a + Math.PI / 16); x.fill(); }
      x.globalAlpha = .3; x.fillStyle = os; for (let i = 0; i < 64; i++) for (let k = 0; k < 64; k++) { const px = (i + (k % 2) / 2) * 16, py = k * 16, r = (Math.hypot(px - c, py - c) / c - .2) * 7; if (r > .5) { x.beginPath(); x.arc(px, py, Math.min(7, r), 0, 7); x.fill(); } }
    }); this.plF.material.needsUpdate = true; this.plS.material.color.set(os); this.plT[0].material.color.set(color); this.plT[1].material.color.set('#fff8ec');
  }
  pintar() { this.R.render(this.S, this.C); }
}
