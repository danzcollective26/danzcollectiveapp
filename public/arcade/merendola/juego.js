// Merendola Blindada: reglas, máquina rival, controles y pantalla.
'use strict';
{
const $ = i => document.getElementById(i), { clamp, lerp } = T3.MathUtils, rnd = (a = 1, b = 0) => b + Math.random() * (a - b), pick = a => a[Math.random() * a.length | 0];
// Cuánto pega la máquina. En partida libre, el nivel normal pega entero
const pega = () => mis ? LEVEL[mis.lv].dmg : level === 'facil' ? LEVEL.facil.dmg : 1;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), toward = (a, b, m) => a + clamp(wrap(b - a), -m, m);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem('merendola.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('merendola.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const LLENO = 'No queda sitio en este móvil. Borra una foto o una voz de tus personajes y vuelve a probar.';

const TIME = 180, GOAL = 100, KILL = 3, HOLD = .95, DANCE = 3, BEAT = .68, TIMING = .13;
const LEVEL = { facil: { n: 'Fácil', beat: .15, err: .17, wait: 1.1, dmg: .6 }, normal: { n: 'Normal', beat: .35, err: .095, wait: .6, dmg: .85 }, dificil: { n: 'Difícil', beat: .6, err: .045, wait: .25, dmg: 1 } };

// ---------- Escena ----------
const ren = new T3.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
let quality = Math.min(devicePixelRatio || 1, 1.75);
// Sin tarjeta gráfica (o con el navegador dibujando por software) cada fotograma tarda muchísimo: modo ligero
const SINGPU = (() => { try { const gl = ren.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { return false; } })();
ren.setPixelRatio(quality); ren.shadowMap.enabled = true; ren.shadowMap.type = T3.PCFShadowMap;
const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(60, 1, .3, 420);
scene.add(new T3.HemisphereLight('#ffffff', '#f3dcc0', .46));
const sun = new T3.DirectionalLight('#fff3df', .56); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0012; sun.shadow.normalBias = .06;
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 5, far: 120 }); scene.add(sun, sun.target);
let world = buildWorld(scene, 'picnic');
let W = 1, H = 1;
function size() { W = innerWidth; H = innerHeight; ren.setSize(W, H, false); cam.aspect = W / H; cam.fov = clamp(2 * Math.atan(Math.tan(.47) / cam.aspect) * 57.3, 56, 80); cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

// ---------- Sonido ----------
let ac = null, out, noise, eng, engG, mute = mem.get('mute', false);
function audio() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  try {
    ac = new (self.AudioContext || self.webkitAudioContext)(); out = ac.createGain(); out.gain.value = mute ? 0 : .5; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    eng = ac.createOscillator(); eng.type = 'sawtooth'; const f = ac.createBiquadFilter(); f.frequency.value = 260; engG = ac.createGain(); engG.gain.value = 0; eng.connect(f); f.connect(engG); engG.connect(out); eng.start();
  } catch { ac = null; }
}
function tone(f0, f1, t, vol = .2, type = 'triangle', at = 0) { if (!ac) return; const n = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), n + t); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g); g.connect(out); o.start(n); o.stop(n + t + .02); }
function puff(freq, t, vol = .3, at = 0) { if (!ac) return; const n = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, n); f.frequency.exponentialRampToValueAtTime(80, n + t); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + t); s.connect(f); f.connect(g); g.connect(out); s.start(n); s.stop(n + t); }
// Frase grabada por la persona: vive en este móvil
const clips = {}; async function habla(u) { audio(); if (!ac) return; try { const b = clips[u.length + u.slice(-24)] ??= await ac.decodeAudioData(Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer), s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = 1.9; s.connect(g); g.connect(out); s.start(); return b.duration; } catch { return 0; } }
const near = p => me ? clamp(1.1 - Math.hypot(p.x - me.x, p.z - me.z) / 55, .08, 1) : .3;
const snd = {
  shot: (t, v = near(t)) => { tone((120 + 9000 / (t.d.dmg + 14)) * .9, 60, .16, .4 * v); puff(1800, .16, .35 * v); },
  boom: (p, k = 1, v = near(p)) => { puff(900 * k, .45 * k, .6 * v); tone(140, 34, .35 * k, .5 * v, 'sine'); },
  hit: v => tone(520, 180, .12, .3 * v, 'square'), clank: v => { tone(1500, 900, .09, .18 * v, 'square'); tone(2300, 1500, .12, .1 * v); },
  pop: v => tone(300, 1100, .1, .3 * v, 'sine'), heal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .14, .2, 'triangle', i * .07)),
  talk: p => { for (let i = 0; i < 5; i++) { const f = VOZ[p.voz] * rnd(1.35, .8); tone(f, f * rnd(1.3, .7), .075, .13, 'square', i * .085); } },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .2, .26, 'triangle', i * .13)), lose: () => [392, 370, 349, 262].forEach((f, i) => tone(f, f * .97, .32, .24, 'triangle', i * .26))
};
// Cada escenario tiene su base (MUSICA, en locales.js). Sigue el reloj de la partida, cuatro notas por pulso, así el compás es el mismo con o sin sonido
let mstep = 0; const hz = n => 440 * 2 ** ((n - 69) / 12);
function music() {
  if (!ac || state !== 'play') return; const S = BEAT / 4, here = (now - t0) / S, Mu = MUSICA[world.k] || MUSICA.picnic, sube = ev && ev.on ? 2 : 1; if (mstep < here - 2) mstep = Math.ceil(here);
  while (mstep < here + 1.4) {
    const at = Math.max(0, (mstep - here) * S), i = mstep++, m = i % 16, bombo = v => tone(120, 45, .13, v, 'sine', at), caja = v => puff(2600, .11, v, at), plato = v => puff(6200, .05, v, at);
    if (Mu.r === 0) { if (i % 4 === 0) { puff(i % 8 ? 5200 : 700, .09, i % 8 ? .1 : .3, at); if (i % 8 === 0) bombo(.3); } }
    if (Mu.r === 1) { if (m === 0 || m === 7 || m === 10) bombo(m ? .24 : .34); if (m === 4 || m === 12) caja(.22); if (i % 2 === 0) plato(m % 4 ? .05 : .09); }
    if (Mu.r === 2) { if (i % 4 === 0) bombo(.34); if (i % 4 === 2) plato(.13); if (m === 4 || m === 12) caja(.12); }
    if (Mu.r === 3) { if (i % 8 === 0) bombo(.3); if (m === 3 || m === 6 || m === 10 || m === 12) tone(900, 700, .05, .06, 'square', at); if (i % 4 === 0) plato(.09); if (m === 4 || m === 12) caja(.13); }
    const b = i % 2 === 0 && Mu.b[i / 2 % 16], n = Mu.t[i % 32]; if (b) tone(hz(b), hz(b), .2, .13, 'triangle', at); if (n) tone(hz(n) * sube, hz(n) * sube, Mu.r === 2 ? .1 : .14, Mu.v, Mu.o, at);
  }
}
const offBeat = t => { const b = (t - t0) / BEAT; return Math.abs(b - Math.round(b)) * BEAT; };

// ---------- Partículas, manchas y números ----------
const NP = 260, pm = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 1), new T3.MeshBasicMaterial(), NP), ps = [], M = new T3.Matrix4(), CC = new T3.Color(), Z0 = new T3.Matrix4().makeScale(0, 0, 0);
pm.frustumCulled = false; scene.add(pm); let pi = 0;
for (let i = 0; i < NP; i++) { ps.push({ l: 0 }); pm.setMatrixAt(i, Z0); pm.setColorAt(i, CC); }
function bit(x, y, z, vx, vy, vz, s, l, c, g = 14) { const i = pi++ % NP; Object.assign(ps[i], { x, y, z, vx, vy, vz, s, l, m: l, g }); pm.setColorAt(i, CC.set(c)); pm.instanceColor.needsUpdate = true; }
function burst(x, y, z, n, cols, v = 8, s = .3) { for (let i = 0; i < n; i++) { const a = rnd(6.28), u = rnd(v, v * .3); bit(x, y, z, Math.sin(a) * u, rnd(v, v * .2), Math.cos(a) * u, rnd(s * 1.4, s * .6), rnd(.9, .45), pick(cols)); } }
const smoke = (x, y, z, n, s = .7, c = ['#ffffff', '#ffeccb']) => { for (let i = 0; i < n; i++) bit(x + rnd(s, -s), y, z + rnd(s, -s), rnd(2, -2), rnd(3, 1), rnd(2, -2), rnd(s, s * .5), rnd(.7, .35), pick(c), -1); };
const spl = []; { const s = new T3.Shape(); for (let i = 0; i <= 22; i++) { const a = i / 22 * 6.2832, r = i % 2 ? .62 : 1; i ? s.quadraticCurveTo(Math.cos(a - .14) * r, Math.sin(a - .14) * r, Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(1, 0); } const g = new T3.ShapeGeometry(s, 3); for (let i = 0; i < 26; i++) { const m = new T3.Mesh(g, new T3.MeshBasicMaterial({ transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false })); m.visible = false; scene.add(m); spl.push({ m, l: 0 }); } }
let si = 0; const UP = new T3.Vector3(0, 1, 0), FW = new T3.Vector3(0, 0, 1), V = new T3.Vector3(), V2 = new T3.Vector3(), Q = new T3.Quaternion();
const normal = (x, z, o) => o.set(ground(x - .9, z) - ground(x + .9, z), 1.8, ground(x, z - .9) - ground(x, z + .9)).normalize();
function splat(x, z, r, c, l = 9) { const s = spl[si++ % spl.length]; s.l = l; s.m.visible = true; s.m.position.set(x, ground(x, z) + .07, z); s.m.quaternion.setFromUnitVectors(FW, normal(x, z, V)); s.m.rotateZ(rnd(6)); s.m.scale.setScalar(r); s.m.material.color.set(c); return s; }
const nums = []; function num(x, y, z, t, c = '#fff', big = 1, who = null) { if (who) { const o = nums.find(o => o.who === who && o.l > .65); if (o) { o.t += t; o.e.textContent = o.t; o.l = .95; o.b = Math.min(1.7, o.b + .12); if (c !== '#fff') o.e.style.color = c; return; } } if (nums.length > 14) nums.shift().e.remove(); const e = document.createElement('div'); e.className = 'num'; e.textContent = t; e.style.color = c; $('hud').append(e); nums.push({ e, who, t, x: x + rnd(.6, -.6), y, z, l: .95, b: big }); }

// ---------- Colisiones ----------
function solidAt(x, y, z) { if (y < ground(x, z)) return true; for (const c of COL) { if (y > c.h) continue; const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > c.r * c.r) continue; if (c.hw === undefined) return true; if (Math.abs(dx * c.c - dz * c.s) < c.hw && Math.abs(dx * c.s + dz * c.c) < c.hd) return true; } return false; }
function sees(a, b) { const ay = a.y + 2.3, by = b.y + 1.9, d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d); for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(lerp(a.x, b.x, t), lerp(ay, by, t), lerp(a.z, b.z, t))) return false; } return true; }
function pushOut(t, r) {
  let hit = false;
  for (const c of COL) {
    const dx = t.x - c.x, dz = t.z - c.z, R = c.r + r; if (dx * dx + dz * dz > R * R) continue;
    if (c.hw === undefined) { const d = Math.hypot(dx, dz) || 1; t.x = c.x + dx / d * R; t.z = c.z + dz / d * R; hit = true; continue; }
    const u = dx * c.c - dz * c.s, v = dx * c.s + dz * c.c, qu = clamp(u, -c.hw, c.hw), qv = clamp(v, -c.hd, c.hd); let nu = u - qu, nv = v - qv, d = Math.hypot(nu, nv);
    if (d >= r) continue; let U, Vv;
    if (d < 1e-4) { if (c.hw - Math.abs(u) < c.hd - Math.abs(v)) { U = Math.sign(u || 1) * (c.hw + r); Vv = v; } else { U = u; Vv = Math.sign(v || 1) * (c.hd + r); } } else { U = qu + nu / d * r; Vv = qv + nv / d * r; }
    t.x = c.x + U * c.c + Vv * c.s; t.z = c.z - U * c.s + Vv * c.c; hit = true;
  }
  t.x = clamp(t.x, -HALF, HALF); t.z = clamp(t.z, -HALF, HALF); return hit;
}
// Rejilla para que la máquina rodee los obstáculos
const CELL = 2, GN = 48, grid = new Uint8Array(GN * GN), cx = v => clamp(Math.floor((v + 48) / CELL), 0, GN - 1), wx = i => i * CELL - 47;
function remesh() { for (let i = 0; i < GN * GN; i++) { const p = { x: wx(i % GN), z: wx(i / GN | 0) }, x = p.x, z = p.z; grid[i] = Math.abs(x) > 45 || Math.abs(z) > 45 || pushOut(p, 2.1) ? 1 : 0; } }
remesh();
const gs = new Float32Array(GN * GN), from = new Int32Array(GN * GN);
function path(ax, az, bx, bz) {
  let s = cx(az) * GN + cx(ax), e = cx(bz) * GN + cx(bx); if (grid[e]) { let best = 1e9, k = e; for (let i = 0; i < grid.length; i++) if (!grid[i]) { const d = (wx(i % GN) - bx) ** 2 + (wx(i / GN | 0) - bz) ** 2; if (d < best) { best = d; k = i; } } e = k; }
  gs.fill(1e9); from.fill(-1); gs[s] = 0; const open = [[0, s]], ex = e % GN, ez = e / GN | 0; let n = 0;
  while (open.length && n++ < 2400) {
    let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i; const c = open[k][1]; open[k] = open[open.length - 1]; open.pop(); if (c === e) break; const x = c % GN, z = c / GN | 0;
    for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dz) continue; const X = x + dx, Zz = z + dz; if (X < 0 || Zz < 0 || X >= GN || Zz >= GN) continue; const j = Zz * GN + X; if (grid[j] || (dx && dz && (grid[z * GN + X] || grid[Zz * GN + x]))) continue; const g = gs[c] + (dx && dz ? 1.414 : 1); if (g < gs[j]) { gs[j] = g; from[j] = c; open.push([g + Math.hypot(X - ex, Zz - ez), j]); } }
  }
  const r = []; for (let c = e; c !== -1 && c !== s; c = from[c]) r.push([wx(c % GN), wx(c / GN | 0)]); return r.reverse();
}

// ---------- Partida ----------
const FUERA = new Set(['menu', 'edit', 'shop', 'story', 'modes', 'sala']);
const SPOT = [-2, -8.5, 3.5];
let cabezas = [], enlace = '', voces = mem.get('voces', {}), diario = mem.get('diario', {});
let state = 'menu', tanks = [], shells = [], pools = [], flyers = [], me = null, show = null, score = [0, 0], clock = TIME, owner = -1, level = mem.get('level', 'normal'), who = mem.get('who', 'juanfranela'), mis = null, R = null, G = null, cosas = [], cnt = {}, eps = mem.get('eps', {}), trajes = mem.get('trajes', {}), copa = mem.get('copa', null), amigos = [].concat(mem.get('amigos', [])).filter(c => typeof c === 'string').slice(0, 16), imgs = mem.get('imgs', {}), done = mem.get('done', {}), mine = [].concat(mem.get('mine', [])).map(limpia).filter(Boolean).slice(0, 12), draft = null, tab = 'Cara', t0 = 0, ev = null, evN = 24, evLast = -1, dishes = [], shake = 0, hurt = 0, now = 0, lastPlate = -2, msgT = 0;
if (!LEVEL[level]) level = 'normal'; for (const k in imgs) if (typeof imgs[k] !== 'string' || !/^data:image\/(webp|png);base64,/.test(imgs[k])) delete imgs[k];
if (!voces || typeof voces !== 'object') voces = {}; for (const k in voces) if (typeof voces[k] !== 'string' || !/^data:audio\//.test(voces[k])) delete voces[k]; if (!diario || typeof diario !== 'object') diario = {};
const conImg = p => { if (imgs[p.id]) p.img = imgs[p.id]; return p; }; mine.forEach(conImg);
// Piezas ganadas: salen de las misiones superadas, no se guardan aparte
const own = () => { const o = new Set(); for (const t in LIBRES) for (const k of LIBRES[t]) o.add(t + ':' + k); MISIONES.forEach((m, i) => { if (done[i] > 0) m.gana.forEach(g => o.add(g)); if (done[i] === 3) o.add(m.extra); }); return o; };
const all = () => [...mine, ...EQUIPO, ...TODOS, ...NUEVOS, ...CASA, ...(own().has('x:marques') ? [MARQUES] : [])], byId = id => all().find(p => p.id === id) || (id === 'marques' ? MARQUES : undefined); if (!byId(who)) who = 'juanfranela';
// Disfraces: se ganan al acabar el episodio de cada personaje
if (!eps || typeof eps !== 'object') eps = {}; if (!trajes || typeof trajes !== 'object') trajes = {};
const hechas = id => (EPIS[id] ? EPIS[id].m.filter((m, i) => (eps[id] || [])[i] > 0).length : 0), acabado = id => !!EPIS[id] && hechas(id) === EPIS[id].m.length, gala = p => p.traje || ORO(p), viste = p => trajes[p.id] && acabado(p.id) ? gala(p) : p;
let load = mem.get('load', null); { const o = own(); if (!load || typeof load !== 'object') load = serie(byId(who).tank); for (const t in PIEZAS) if (!o.has(t + ':' + load[t])) load[t] = LIBRES[t][0]; }
const kit = x => typeof x === 'string' ? serie(x) : { ...serie('blanca'), ...x };
// En partida libre la máquina también monta tanques variados
const mezcla = id => { const L = serie(id), any = o => pick(Object.keys(o)); if (Math.random() < .6) L.w = any(RUEDA); if (Math.random() < .6) L.a = any(ADORNO); if (Math.random() < .4) L.t = any(TORRE); return L; };
const view = { yaw: 0, pitch: -.15, idle: 9 }, inp = { x: 0, y: 0, fire: false, abl: false, tap: -9 };
const shellGeo = {}, freeShells = {};
function getShell(id) { const f = freeShells[id] || (freeShells[id] = []); if (f.length) { const m = f.pop(); m.visible = true; return m; } const m = solid(shellGeo[id] || (shellGeo[id] = geo('s' + id, MUNI[id][2]))); scene.add(m); return m; }
function dropShell(s) { s.m.visible = false; freeShells[s.id].push(s.m); }

const enRed = () => !!mis && !!mis.gente;
const ESCUDO = new T3.SphereGeometry(3, 18, 12);
class Tank {
  constructor(pilot, L, team, slot, human, boss, o = {}) {
    const d = o.d || statsOf(L), id = d.ab, pk = pilot.vestido ? 1.5 : 1, pod = o.fijo ? '' : pilot.poder;
    if (pod === 'aguanta') d.hp = Math.round(d.hp * (1 + .1 * pk)); if (pod === 'recarga') d.reload *= 1 - .1 * pk; if (pod === 'corre') d.speed *= 1 + .07 * pk; if (pod === 'carga') d.cd *= 1 - .15 * pk; if (boss) { d.hp = boss[1]; d.speed *= .8; d.cd = 7; d.dmg *= 1.05; }
    Object.assign(this, { p: pilot, L, id, team, slot, human, boss, o, pod, pk, fijo: o.fijo, unico: o.unico, hx: 0, hz: 0, golpe: -9, size: boss ? boss[2] : mis && mis.mod === 'mini' && !o.fijo ? .62 : 1, d, m: o.modelo || tankModel(L, team, pilot), combo: 0, danced: 0, beats: 0, kills: 0, deaths: 0, dealt: 0, held: 0, ai: { think: 0, goal: null, path: [], tgt: null, seen: 0, err: 0, ph: rnd(9), still: 0, back: 0 }, t: rnd(9) });
    this.shield = new T3.Mesh(ESCUDO, new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .34, depthWrite: false })); this.shield.position.y = 1.4; this.m.g.add(this.shield);
    scene.add(this.m.g); this.m.g.scale.setScalar(this.size);
    if (!human && !o.mudo) { const l = this.lab = document.createElement('div'); l.className = 'lab t' + team; l.innerHTML = '<div class="bar"><i></i></div>'; l.prepend(carita(pilot)); l.append(pilot.n); this.bar = l.querySelector('i'); $('labs').append(l); }
    this.spawn();
  }
  spawn() { const s = this.team ? 1 : -1, q = this.o.x !== undefined ? this.o : G && R && R.salida && R.salida(G, this); this.x = (this.slot - 1) * 7 * -s + (this.slot > 2 ? -28 * -s : 0); this.z = 39 * s; this.yaw = this.tyaw = s < 0 ? 0 : Math.PI; if (q) { this.x = q.x; this.z = q.z; if (q.yaw !== undefined) this.yaw = this.tyaw = q.yaw; } this.nace = this.t; this.hx = this.hz = 0; this.y = ground(this.x, this.z); Object.assign(this, { hp: this.d.hp, v: 0, dead: 0, cool: .5, acd: Math.min(this.acd ?? 5, 6), inv: this.fijo ? 0 : 2, sh: 0, turbo: 0, mega: false, slow: 0, burn: 0, squash: 1, sv: 0, kick: 0, joy: 0, dizzy: 0, shotT: -9, pitch: 0, roll: 0, ram: 0, dance: 0, dz: null }); this.ai.path = []; this.ai.goal = null; this.ai.tgt = null; this.m.g.visible = true; this.m.crew.visible = true; if (this.human) { view.yaw = this.yaw; view.pitch = -.15; } }
  hidden() { return now - this.shotT > 2 && LETTUCE.some(l => (this.x - l[0]) ** 2 + (this.z - l[1]) ** 2 < l[2] * l[2]); }
  say(t, force, voz) { if (!t || !this.human && !this.lab) return; if (!force && this.sayT > now) return; this.sayT = now + 2.4; if (this.bub) this.bub.remove(); const b = this.bub = document.createElement('div'); b.className = 'say'; b.textContent = t; (this.human ? $('me') : this.lab).append(b); if (voz) habla(voz); else if (this.human || near(this) > .4) snd.talk(this.p); }
  drive(a, mag, dt) {
    let want = 0; if (mag > .12) { let d = wrap(a - this.yaw), rev = Math.abs(d) > 2; if (rev) d = wrap(d + Math.PI); const st = this.d.turn * (this.turbo > 0 ? 1.4 : 1) * dt; this.yaw += clamp(d, -st, st); want = this.d.speed * mag * Math.max(.12, Math.cos(d)) * (rev ? -.7 : 1); }
    if (this.turbo > 0) want *= 1.9; if (this.slow > 0) want *= .5;
    const pv = this.v, hielo = mis && mis.mod === 'hielo', ag = hielo ? .32 : 1; this.v += clamp(want - this.v, -34 * ag * dt, (this.turbo > 0 ? 60 : 24) * ag * dt); this.pitch = lerp(this.pitch, -(this.v - pv) / dt * .006, .15);
    const ga = hielo ? 1 - Math.exp(-1.9 * dt) : 1; this.hx = lerp(this.hx, Math.sin(this.yaw) * this.v, ga); this.hz = lerp(this.hz, Math.cos(this.yaw) * this.v, ga); this.x += this.hx * dt; this.z += this.hz * dt; if (pushOut(this, 1.7 + (this.size - 1) * .6)) this.v *= .93;
  }
  // Dispara hacia un punto con arco, desde donde mira la torreta
  shoot(p, beat) {
    if (this.cool > 0 || this.dead || this.dance > 0 || R && R.sinTiros) return; const c = this.d, y = this.y + this.m.gunY * this.size, sx = Math.sin(this.tyaw), sz = Math.cos(this.tyaw), x = this.x + sx * this.m.muzzle * this.size, z = this.z + sz * this.m.muzzle * this.size;
    const D = clamp(Math.hypot(p.x - x, p.z - z), 3, 95), sp = this.mega ? Math.min(40, c.shell) : c.shell, t = D / sp, m = getShell(this.p.muni); m.scale.setScalar(this.mega ? 3 : 1.15); m.position.set(x, y, z);
    shells.push({ m, id: this.p.muni, beat, by: this, x, y, z, vx: sx * sp, vz: sz * sp, vy: (p.y - y) / t + 7 * t, l: 3, mega: this.mega }); if (!this.o.red && enRed()) RED.tiro(this, p, beat, this.mega);
    this.cool = c.reload; this.kick = beat ? 1.5 : 1; this.sv -= 5; this.shotT = now; this.mega = false; this.v -= .9 * Math.cos(this.tyaw - this.yaw); snd.shot(this); smoke(x, y, z, 5, .45, ['#ffffff', '#ffe27a', '#ffb020']);
    if (this.human) shake = Math.max(shake, .22);
  }
  special() {
    if (this.acd > 0 || this.dead) return; this.acd = this.d.cd; if (!this.o.red && enRed()) RED.especial(this); this.say(this.d.use, true); this.sv += 7;
    if (this.id === 'pura') { this.mega = true; this.cool = Math.min(this.cool, .3); }
    if (this.id === 'kiko') this.turbo = 2.6;
    if (this.id === 'blanca') { this.sh = 2; this.hp = Math.min(this.d.hp, this.hp + 25); if (this.human) num(this.x, this.y + 4, this.z, '+25', '#8df07a'); }
    if (this.id === 'gambin') { const x = this.x - Math.sin(this.yaw) * 2, z = this.z - Math.cos(this.yaw) * 2; const s = splat(x, z, 5.4, '#ff5a1f', 8); s.pool = true; pools.push({ x, z, l: 8, by: this }); }
    const cerca = m => tanks.filter(o => o.team === this.team && !o.dead && Math.hypot(o.x - this.x, o.z - this.z) < m);
    if (this.id === 'pompa') for (const o of cerca(13)) { o.sh = Math.max(o.sh, 2.8); burst(o.x, o.y + 1.5, o.z, 8, ['#ffffff', '#8fd9f2'], 6, .4); }
    if (this.id === 'piezas') for (const o of cerca(99)) { o.hp = Math.min(o.d.hp, o.hp + 35); o.joy = .8; burst(o.x, o.y + 1.5, o.z, 8, ['#e5493a', '#ffc233', '#3cc45b', '#1f8fe0'], 7, .34); if (o.human) num(o.x, o.y + 4, o.z, '+35', '#8df07a'); }
    if (this.id === 'ding') { tone(1760, 1740, .7, .35, 'sine'); shake = Math.max(shake, .5 * near(this)); for (let i = 0; i < 26; i++) { const a = i * .2417; bit(this.x + Math.sin(a) * 2, this.y + .8, this.z + Math.cos(a) * 2, Math.sin(a) * 17, 1.5, Math.cos(a) * 17, .55, .55, pick(['#ffe27a', '#ffb020', '#ffffff']), 0); } for (const o of tanks) if (o.team !== this.team && !o.dead && Math.hypot(o.x - this.x, o.z - this.z) < 9.5 * Math.sqrt(this.size)) { o.damage(this.boss ? 24 : 26, this, 0, ''); o.slow = 1.6; } }
    snd.pop(near(this)); smoke(this.x, this.y + 1, this.z, 8, 1.3);
  }
  damage(n, by, dir, word) {
    if (this.dead || state !== 'play' || R && R.sinDano) return; if (this.inv > 0 || this.sh > 0) { if (this.human || by && by.human) num(this.x, this.y + 3.6, this.z, '¡Clonc!', '#cfe9ff'); snd.clank(near(this) * .6); return; }
    if (enRed()) { const mio = by && !by.o.red; if (this.o.red) { if (!mio) return; n = Math.max(1, Math.round(n)); RED.golpe(this, by, n); this.sv -= 6; this.dizzy = .5; if (by.human) num(this.x, this.y + 3.4, this.z, n, word ? '#ffd23f' : '#fff', word ? 1.25 : 1, this); return; } if (by && !mio && !RED.aplica) return; }
    else if (by && !by.human && this.human) n *= pega(); else if (by && by.team === 1) n *= lerp(pega(), 1, .5);
    // El jefe lo tumbas tú: los golpes de tu equipo le hacen la mitad
    if (this.boss && !(by && by.human)) n *= .5;
    n = Math.max(1, Math.round(n)); this.hp -= n; this.golpe = now; if (by && by.pod === 'frena') this.slow = Math.max(this.slow, .55 * by.pk); if (by) by.dealt += Math.min(n, n + this.hp); this.sv -= 6; this.dizzy = .5;
    if (by && by.human || this.human) { num(this.x, this.y + 3.4, this.z, n, this.human ? '#ff8d85' : word ? '#ffd23f' : '#fff', word ? 1.25 : 1, this); if (word && !this.human) num(this.x, this.y + 5.2, this.z, word, '#ffd23f', .8); }
    if (this.human) { hurt = Math.min(1, hurt + n / 45); shake = Math.max(shake, .5); if (by) { $('from').style.opacity = 1; this.hitBy = by; this.hitT = now; } }
    if (this.hp <= 0) this.boom(by);
  }
  boom(by) {
    this.hp = 0; this.dead = this.boss || this.unico ? 1e9 : this.o.espera || (R && R.tres === 'vidas' ? 2.2 : 4.2); if (this.team) cnt.derribos = (cnt.derribos || 0) + 1; if (this.boss) cnt.jefe = 1; this.deaths++; this.mato = by && by !== this ? by.n : -1; snd.boom(this, 1.5); const cols = [TEAM[this.team], '#ffc233', '#ffffff', '#ff7a1f']; burst(this.x, this.y + 1.5, this.z, 34, cols, 13, .5); smoke(this.x, this.y + 1.4, this.z, 12, 1.7); splat(this.x, this.z, 4, '#fff3d2', 12);
    // El piloto sale volando
    const f = new T3.Group(), src = this.m.crew; if (!this.fijo && !(R && R.sinBichos)) addDish(this); if (R && R.caida) R.caida(G, this, by); src.children.forEach(c => f.add(c.clone())); f.position.set(this.x, this.y + 2.5, this.z); scene.add(f); flyers.push({ f,  vy: 21, vx: rnd(4, -4), vz: rnd(4, -4), r: rnd(9, 5), l: 3 }); this.m.g.visible = false;
    if (by && by !== this) { by.kills++; score[by.team] += KILL; by.joy = 1.4; by.say(by.p.kill, false, by.human && voces[by.p.id]); if (!this.o.mudo) feed(by, this); if (by.human) { if (!this.o.mudo) say('¡Fuera ' + this.p.n + '!', 1.1); shake = .5; } } else if (!by) score[1 - this.team] += KILL;
    if (this.human) { say(this.p.die, 2); inp.fire = false; }
  }
  tick(dt) {
    this.t += dt; if (this.sayT < now && this.bub) { this.bub.remove(); this.bub = null; }
    if (this.dead) { this.dead -= dt; if (this.dead <= 0) { this.dead = 0; this.spawn(); smoke(this.x, this.y + 1, this.z, 10, 1.6); } return; }
    for (const k of ['cool', 'acd', 'inv', 'sh', 'turbo', 'slow', 'joy', 'dizzy', 'ram']) this[k] = Math.max(0, this[k] - dt);
    if (ev && ev.on && ev.k === 2) this.cool = Math.max(0, this.cool - dt);
    if (Math.hypot(this.x, this.z) < PLATE) this.held += dt; if (!this.fijo) groove(this, dt); if (this.pod === 'cura' && now - this.golpe > 4) this.hp = Math.min(this.d.hp, this.hp + 2.2 * this.pk * dt);
    if (ev && ev.on && ev.k === 1) for (const c of world.rain) if (c.on && c.y < 1.2 && (c.x - this.x) ** 2 + (c.z - this.z) ** 2 < 6) { c.on = c.m.visible = false; goloso(this); score[this.team]++; if (!this.team) cnt.magdalenas = (cnt.magdalenas || 0) + 1; burst(c.x, c.m.position.y + .8, c.z, 13, ['#ffb1cf', '#7a5bd8', '#ffffff'], 8, .32); if (near(c) > .3) snd.pop(near(c)); if (this.human) num(c.x, c.m.position.y + 3, c.z, '+1 punto', '#ffd23f', .9); }
    this.y = lerp(this.y, ground(this.x, this.z), .35);
    if (this.turbo > 0) { if (Math.random() < .7) bit(this.x - Math.sin(this.yaw) * 2, this.y + .7, this.z - Math.cos(this.yaw) * 2, rnd(2, -2), 2, rnd(2, -2), .5, .4, pick(['#ffb020', '#ff7a1f', '#ffffff']), -2); for (const o of tanks) if (o.team !== this.team && !o.dead && !this.ram && Math.hypot(o.x - this.x, o.z - this.z) < 4) { this.ram = .8; o.damage(26, this, 0, '¡Pumba!'); burst(o.x, o.y + 1, o.z, 10, ['#ffd23f', '#fff'], 8); snd.boom(o, .7); } }
    else if (Math.abs(this.v) > 5 && Math.random() < .16) bit(this.x - Math.sin(this.yaw) * 2, this.y + .3, this.z - Math.cos(this.yaw) * 2, rnd(1, -1), 1.5, rnd(1, -1), .32, .5, '#fff3d2', -1);
    for (const c of TREATS) if (!c.t && (c.x - this.x) ** 2 + (c.z - this.z) ** 2 < 5.3) squash(c, this);
    for (const b of BERRIES) if (!b.t && this.hp < this.d.hp && (b.x - this.x) ** 2 + (b.z - this.z) ** 2 < 6.5) { b.t = 16; b.m.visible = false; this.hp = Math.min(this.d.hp, this.hp + 45); this.joy = 1; burst(b.x, b.m.position.y + .5, b.z, 12, ['#f0433a', '#46b04a'], 7); if (this.human) { snd.heal(); num(this.x, this.y + 4, this.z, '+45', '#8df07a'); } }
  }
  pose(dt) {
    const { g, body, tur, gun, crew, eyes } = this.m; g.position.set(this.x, this.y, this.z);
    Q.setFromUnitVectors(UP, normal(this.x, this.z, V)); g.quaternion.slerp(Q.multiply(new T3.Quaternion().setFromAxisAngle(UP, this.yaw)), g.userData.on ? .4 : 1); g.userData.on = 1;
    this.sv += ((1 - this.squash) * 190 - this.sv * 11) * Math.min(dt, .03); this.squash = clamp(this.squash + this.sv * Math.min(dt, .03), .72, 1.3);
    const s = this.squash, rum = Math.sin(this.t * 34) * (.006 + Math.abs(this.v) * .0012); body.scale.set(1 / Math.sqrt(s), s + rum, 1 / Math.sqrt(s)); body.rotation.x = this.pitch; body.rotation.z = Math.sin(this.t * 9) * Math.min(.03, Math.abs(this.v) * .003);
    tur.rotation.y = this.tyaw - this.yaw; this.kick = Math.max(0, this.kick - dt * 5); const k = this.kick; gun.scale.set(1 + k * .5, 1 + k * .5, 1 - k * .35); gun.rotation.x = -.04 - k * .14;
    crew.rotation.set(this.pitch * 2.2 - k * .35, this.dizzy ? Math.sin(this.t * 30) * .5 : Math.sin(this.t * 1.3) * .16, Math.sin(this.t * 3.1) * .05 + (this.dizzy ? Math.sin(this.t * 22) * .3 : 0)); crew.position.y = this.m.seat + Math.abs(Math.sin(this.t * 11)) * (this.joy > 0 ? .55 : 0) + Math.sin(this.t * 3) * .03; crew.position.x = 0;
    if (this.dance > 0) { const b = (now - t0) / BEAT * Math.PI, h = Math.abs(Math.sin(b)), k = this.p.baile; body.scale.y *= .9 + h * .2; body.rotation.z += Math.sin(b) * .1; crew.position.y = this.m.seat + h * (k === 0 ? 1 : .3); if (k === 1) crew.rotation.y = b * 2; if (k === 2) crew.rotation.x = h * 1.1 - .3; if (k === 3) { crew.rotation.z = Math.sin(b) * .5; crew.position.x = Math.sin(b) * .45; crew.rotation.y = Math.sin(b / 2) * .8; } }
    eyes.scale.y = this.t % 3.4 < .12 ? .1 : this.dizzy ? 1.3 : 1;
    this.shield.visible = this.sh > 0 || this.inv > 0; this.shield.scale.setScalar(1 + Math.sin(this.t * 8) * .03); this.shield.material.opacity = this.sh > 0 ? .42 : .2;
  }
  remove() { this.gone = true; scene.remove(this.m.g); if (this.lab) this.lab.remove(); if (this.bub) this.bub.remove(); }
}
const goloso = t => { if (t && t.pod === 'dulce') t.hp = Math.min(t.d.hp, t.hp + 10 * t.pk); }, oculto = (o, t) => o.hidden() && t.pod !== 'vista';
// Lo que suma el poder del piloto a cada disparo
const extra = (t, o, beat) => (t.pod === 'compas' && beat ? 1 + .15 * t.pk : 1) * (t.pod === 'cerca' && Math.hypot(o.x - t.x, o.z - t.z) < 14 ? 1 + .13 * t.pk : 1) * (t.pod === 'furia' && t.hp < t.d.hp * .4 ? 1 + .2 * t.pk : 1);
function squash(c, t) { c.t = 22; goloso(t); if (t && !t.team) cnt.magdalenas = (cnt.magdalenas || 0) + 1; c.m.visible = false; burst(c.x, c.m.position.y + .8, c.z, 13, ['#ffb1cf', '#7a5bd8', '#ffd3e4', '#ffffff'], 8, .32); splat(c.x, c.z, 1.7, '#ffb1cf', 8); if (near(c) > .3) snd.pop(near(c)); if (t) t.sv -= 2; }

function impact(s, tank) {
  dropShell(s); if (R && R.impacto) R.impacto(G, s); const c = MUNI[s.id][1], big = s.mega;
  burst(s.x, s.y, s.z, big ? 40 : 11, big ? [...c, '#ff7a1f', '#ffffff'] : c, big ? 15 : 7, big ? .6 : .26); smoke(s.x, s.y, s.z, big ? 12 : 3, big ? 2 : .6); if (s.y - ground(s.x, s.z) < 1.5) splat(s.x, s.z, big ? 5 : 1.3, c[0], big ? 10 : 6);
  snd.boom(s, big ? 1.6 : .5); if (big) shake = Math.max(shake, .7 * near(s));
  if (tank) { // Blindaje: de frente aguanta, por detrás duele
    const a = Math.abs(wrap(Math.atan2(-s.vx, -s.vz) - tank.yaw)), k = a < .7 ? .7 : a > 2.3 ? 1.5 : 1; tank.damage((big ? 45 : s.by.d.dmg) * (s.beat ? 1.25 : 1) * extra(s.by, tank, s.beat) * rnd(1.1, .9) * k, s.by, 0, k > 1 ? '¡Por detrás!' : ''); snd.hit(near(s) * .6);
  }
  const rad = big ? 8 : 2.6; for (const o of tanks) if (o !== tank && o.team !== s.by.team && !o.dead) { const d = Math.hypot(o.x - s.x, o.z - s.z); if (d < rad + 1.2 && Math.abs(o.y - s.y) < 6) o.damage((big ? 58 : s.by.d.dmg * .35) * (1 - .5 * d / (rad + 1.2)), s.by, 0, ''); }
  for (const t of TREATS) if (!t.t && Math.hypot(t.x - s.x, t.z - s.z) < rad) squash(t);
}
function moveShells(dt) {
  for (let i = shells.length; i--;) { const s = shells[i]; let gone = false; for (let k = 0; k < 3 && !gone; k++) { const h = dt / 3; s.x += s.vx * h; s.z += s.vz * h; s.y += s.vy * h - 7 * h * h; s.vy -= 14 * h; for (const o of tanks) if (o.team !== s.by.team && !o.dead && (o.x - s.x) ** 2 + (o.z - s.z) ** 2 < (s.mega ? 6 : 3.7) * o.size * o.size && s.y > o.y - .3 && s.y < o.y + 3.5 * o.size) { impact(s, o); gone = true; break; } if (!gone && solidAt(s.x, s.y, s.z)) { impact(s); gone = true; } } s.l -= dt; if (!gone && s.l < 0) { dropShell(s); gone = true; } if (gone) { shells.splice(i, 1); continue; } s.m.position.set(s.x, s.y, s.z); s.m.rotation.set(-Math.atan2(s.vy, Math.hypot(s.vx, s.vz)), Math.atan2(s.vx, s.vz), now * 9, 'YXZ'); }
}

// ---------- Baile y eventos ----------
// Al caer, un tanque suelta su plato: quien pare encima y baile un poco lo cobra
function addDish(t) { const m = world.dish(); m.position.set(t.x, ground(t.x, t.z), t.z); m.scale.setScalar(1.3); dishes.push({ m, x: t.x, z: t.z, team: t.team, l: 8 }); }
function groove(t, dt) {
  const d = !t.turbo && Math.abs(t.v) < 2.2 && dishes.find(d => d.team !== t.team && (d.x - t.x) ** 2 + (d.z - t.z) ** 2 < 10); if (!d) { t.dance = Math.max(0, t.dance - dt * 4); return; }
  t.dance += dt; d.l = Math.max(d.l, .5); if (Math.random() < .25) bit(t.x + rnd(2, -2), t.y + 1, t.z + rnd(2, -2), 0, 4, 0, .3, .6, pick(['#ff789f', '#d9ff6b', '#8dd8c8', '#ffd23f']), -1);
  if (t.dance > 1.2) { t.dance = 0; d.l = 0; score[t.team] += DANCE; t.danced++; if (!t.team) cnt.bailes = (cnt.bailes || 0) + 1; t.hp = Math.min(t.d.hp, t.hp + 25); t.joy = 1.2; burst(t.x, t.y + 1, t.z, 22, ['#ff789f', '#d9ff6b', '#8dd8c8', '#ffd23f'], 11, .36); const pal = tanks.find(o => o !== t && o.team === t.team && !o.dead && Math.hypot(o.x - t.x, o.z - t.z) < 6); if (pal) { score[t.team] += 2; pal.joy = 1.2; } if (t.human) { snd.heal(); say(pal ? '¡Baile en grupo! +5' : '¡Bailado! +3', 1.1); } else if (near(t) > .5) snd.pop(near(t)); }
}
const EVENT = [{ n: '¡Conga!', d: 'El plato vale doble si sois dos', s: 9 }, { n: '¡Lluvia de magdalenas!', d: 'Aplástalas: un punto cada una', s: 10 }, { n: '¡Sube el DROP!', d: 'Todos recargan el doble de rápido', s: 8 }];
const CLASICO = new Set(['red', 'redeq', 'derribos', 'bailes', 'magdalenas', 'jefe', 'puntos', 'aguanta', 'duelo']);
function events(dt) {
  if (ev && ev.on) { ev.l -= dt; if (ev.k === 1) for (const c of world.rain) if (c.on) { c.y = Math.max(0, c.y - 17 * dt); c.m.position.y = ground(c.x, c.z) + c.y; c.m.rotation.y += dt * 2; } if (ev.l <= 0) { world.rain.forEach(c => c.on = c.m.visible = false); ev = null; evN = mis && mis.k === 'magdalenas' ? 3 : 21; if (evN === 3) evLast = 0; } return; }
  if (R && (!CLASICO.has(mis.k) || enRed())) return; evN -= dt; if (!ev && evN < 3) { let k; do k = Math.random() * 3 | 0; while (k === evLast); if (mis && mis.k === 'magdalenas') k = 1; evLast = k; ev = { k, l: EVENT[k].s, on: false }; say(EVENT[k].n, 2.4); tone(660, 660, .12, .2); tone(880, 880, .2, .2, 'triangle', .15); }
  if (ev && evN <= 0) { ev.on = true; if (ev.k === 1) for (const c of world.rain) { const p = { x: rnd(26, -26), z: rnd(26, -26) }; pushOut(p, 2.5); c.x = p.x; c.z = p.z; c.y = rnd(34, 18); c.on = c.m.visible = true; c.m.position.set(c.x, c.y, c.z); } }
}

// ---------- Máquina ----------
const lead = (a, b) => { const t = Math.hypot(b.x - a.x, b.z - a.z) / a.d.shell; return { x: b.x + Math.sin(b.yaw) * b.v * t * .85, y: b.y + 1.3, z: b.z + Math.cos(b.yaw) * b.v * t * .85 }; };
function brain(t, dt) {
  const a = t.ai, L = t.team === 0 && !t.human ? LEVEL.normal : LEVEL[mis ? mis.lv : level]; a.think -= dt;
  if (a.think <= 0) {
    a.think = .3; let best = null, bs = 1e9; for (const o of tanks) { if (o.team === t.team || o.dead) continue; const d = Math.hypot(o.x - t.x, o.z - t.z); if (d > 48 || (oculto(o, t) && d > 12) || !sees(t, o)) continue; const s = d + Math.min(o.hp, 120) * .1 + (o.inv > 0 ? 30 : 0) - (o === a.tgt ? 6 : 0) - (t.team && R && R.prefiere && R.prefiere(G) === o ? 15 : 0); if (s < bs) { bs = s; best = o; } }
    if (best !== a.tgt) { a.tgt = best; a.seen = now; } a.err = rnd(L.err, -L.err);
    if (!a.goal || a.goal.t < now || Math.hypot(a.goal.x - t.x, a.goal.z - t.z) < 3) {
      const low = t.hp < t.d.hp * .4, b = low && BERRIES.filter(b => !b.t).sort((p, q) => Math.hypot(p.x - t.x, p.z - t.z) - Math.hypot(q.x - t.x, q.z - t.z))[0]; let g;
      const cl = (l, m) => l.map(o => [Math.hypot(o.x - t.x, o.z - t.z), o]).filter(o => o[0] < m).sort((p, q) => p[0] - q[0])[0], ds = cl(dishes.filter(d => d.team !== t.team && d.l > 1.5), a.tgt ? 9 : 17), rn = ev && ev.on && ev.k === 1 && cl(world.rain.filter(c => c.on), 22);
      const ri = R && (R.ir && R.ir(G, t) || t.human && G.guia && { ...G.guia, t: 1 });
      if (ri) g = { x: clamp(ri.x, -43, 43), z: clamp(ri.z, -43, 43), t: now + ri.t, recto: ri.recto }; else if (b) g = { x: b.x, z: b.z, t: now + 7 }; else if (ds) { a.dish = ds[1]; g = { x: ds[1].x, z: ds[1].z, t: now + 4 }; } else if (rn) g = { x: rn[1].x, z: rn[1].z, t: now + 3 };
      else if (a.tgt && Math.random() < (t.slot === 2 ? .75 : .35)) { const an = Math.atan2(t.x - a.tgt.x, t.z - a.tgt.z) + rnd(1.3, -1.3), r = t.id === 'ding' ? 7 : t.d.rng; g = { x: clamp(a.tgt.x + Math.sin(an) * r, -43, 43), z: clamp(a.tgt.z + Math.cos(an) * r, -43, 43), t: now + 3 }; }
      else { const an = rnd(6.28), r = rnd(9.5, 6.4); g = { x: Math.sin(an) * r, z: Math.cos(an) * r, t: now + 5 }; }
      a.goal = g; a.path = g.recto ? [[g.x, g.z]] : path(t.x, t.z, g.x, g.z);
    }
    const E = a.tgt && Math.hypot(a.tgt.x - t.x, a.tgt.z - t.z);
    if (!t.acd && !t.paz && ((t.id === 'pura' && a.tgt && E < 32) || (t.id === 'kiko' && a.tgt && E < 15) || (t.id === 'blanca' && t.hp < t.d.hp * .55) || (t.id === 'gambin' && a.tgt && E < 13) || (t.id === 'pompa' && a.tgt && t.hp < t.d.hp * .75) || (t.id === 'piezas' && tanks.some(o => o.team === t.team && !o.dead && o.hp < o.d.hp * .6)) || (t.id === 'ding' && a.tgt && E < 9))) { t.special(); if (t.id === 'kiko') { a.goal = { x: a.tgt.x, z: a.tgt.z, t: now + 1.5 }; a.path = [[a.tgt.x, a.tgt.z]]; } }
  }
  if (a.dish && (a.dish.l <= 0 || Math.hypot(a.dish.x - t.x, a.dish.z - t.z) > 20)) a.dish = null; if (a.dish && Math.hypot(a.dish.x - t.x, a.dish.z - t.z) < 2.7) { a.path = []; a.goal = { x: 99, z: 99, t: now + .3 }; }
  while (a.path.length && Math.hypot(a.path[0][0] - t.x, a.path[0][1] - t.z) < 2.2) a.path.shift();
  const px = t.x, pz = t.z; if (a.back > 0) { a.back -= dt; t.drive(t.yaw + Math.PI + a.err * 3, 1, dt); } else if (a.path.length) { t.drive(Math.atan2(a.path[0][0] - t.x, a.path[0][1] - t.z), 1, dt); a.still = Math.hypot(t.x - px, t.z - pz) < t.d.speed * dt * (mis && mis.mod === 'hielo' ? .02 : .12) ? a.still + dt : 0; if (a.still > .9) { a.still = 0; a.back = .7; a.goal = null; } } else t.drive(0, 0, dt);
  if (a.tgt && !a.tgt.dead && !t.paz) { const p = lead(t, a.tgt), an = Math.atan2(p.x - t.x, p.z - t.z) + a.err; t.tyaw = toward(t.tyaw, an, 2.6 * dt); if (!t.cool && now - a.seen > L.wait && now - t.shotT > t.d.reload * (1 + L.wait * .4) && Math.abs(wrap(an - t.tyaw)) < .06) t.shoot(p, Math.random() < L.beat); } else t.tyaw = toward(t.tyaw, t.yaw, 1.8 * dt);
}

// ---------- Jugador ----------
const dir = new T3.Vector3(), aim = { x: 0, y: 0, z: 0 }; let lock = null, lockT = 0;
function player(t, dt) {
  const m = Math.min(1, Math.hypot(inp.x, inp.y)); t.drive(view.yaw - Math.atan2(inp.x, inp.y), m, dt); view.idle += dt;
  if (touch && m > .3) view.yaw -= inp.x * .75 * dt * (inp.fire ? .5 : 1);
  // Ayuda de puntería: engancha al rival más cercano a la mira
  const old = lock; lock = null; let bs = touch ? .21 : .06, keep = null, ka = 9; for (const o of tanks) { if (o.team === t.team || o.dead) continue; const d = Math.hypot(o.x - t.x, o.z - t.z), a = Math.abs(wrap(Math.atan2(o.x - t.x, o.z - t.z) - view.yaw)); if (d < 62 && a < bs + 1.2 / d && !(oculto(o, t) && d > 16) && sees(t, o)) { bs = a; lock = o; } if (o === old && d < 62 && a < .3 && sees(t, o)) { keep = o; ka = a; } }
  if (R && R.sinTiros) lock = keep = null; if (keep && lock !== keep && (now - lockT < .5 || bs > ka - .08)) lock = keep; if (lock !== old) lockT = now;
  if (lock) { Object.assign(aim, lead(t, lock)); if (touch && inp.fire && view.idle > .12) view.yaw = toward(view.yaw, Math.atan2(lock.x - t.x, lock.z - t.z), 1.5 * dt); }
  else { cam.getWorldDirection(dir); const o = cam.position; let i = view.dist + 2; for (; i < 95; i += .7) if (solidAt(o.x + dir.x * i, o.y + dir.y * i, o.z + dir.z * i)) break; aim.x = o.x + dir.x * i; aim.y = o.y + dir.y * i; aim.z = o.z + dir.z * i; }
  const an = Math.atan2(aim.x - t.x, aim.z - t.z); t.tyaw = toward(t.tyaw, an, t.d.tt * dt); const tap = now - inp.tap < .3;
  if ((inp.fire || tap) && !t.cool && !t.dance && Math.abs(wrap(an - t.tyaw)) < .12) { const ok = tap && offBeat(inp.tap) < TIMING; t.shoot(aim, ok); if (ok) { t.combo++; t.beats++; cnt.compas = t.beats; tone(1320, 1760, .1, .16); $('bt').classList.remove('hit'); void $('bt').getBoundingClientRect(); $('bt').classList.add('hit'); if (t.combo % 4 === 0) { t.acd = Math.max(0, t.acd - 3); say('¡Compás x' + t.combo + '!', .9); } } else t.combo = 0; inp.tap = -9; } if (inp.abl) { inp.abl = false; t.special(); }
}
function camera(dt) {
  if (FUERA.has(state)) { const p = show, tall = H > W, ed = state === 'edit', sh = state === 'shop', a = SPOT[2] + (ed ? .25 : .3) + Math.sin(now * .35) * (ed ? .4 : sh ? .8 : .28), r = (tall ? 10.5 : 9) * (ed ? .58 : sh ? .92 : 1); V.set(p.x, p.y + (ed ? p.m.top + p.m.seat + (tall ? -.75 : .8) : tall ? sh ? -1.5 : -1 : 1.6), p.z); const sx = Math.cos(a), sz = -Math.sin(a); if (!tall) { V.x += sx * (ed ? 1.7 : 2.7); V.z += sz * (ed ? 1.7 : 2.7); } cam.position.set(p.x + Math.sin(a) * r, p.y + (ed ? p.m.top + p.m.seat + 1.3 : 3.2), p.z + Math.cos(a) * r); cam.lookAt(V); sun.target.position.set(p.x, 0, p.z); }
  else {
    const t = me, c = Math.cos(view.pitch); dir.set(Math.sin(view.yaw) * c, Math.sin(view.pitch), Math.cos(view.yaw) * c); const ox = t.x - Math.cos(view.yaw) * 1.7, oz = t.z + Math.sin(view.yaw) * 1.7, py = t.y + 5.2, full = H > W ? 10.5 : 9.5; let d = 1.5; for (; d < full; d += .5) if (solidAt(ox - dir.x * d, py - dir.y * d, oz - dir.z * d)) break; view.dist = lerp(view.dist || full, Math.min(d, full), d < (view.dist || full) ? .5 : .08);
    const s = calm ? 0 : shake * .35; cam.position.set(ox - dir.x * view.dist + rnd(s, -s), Math.max(py - dir.y * view.dist, ground(t.x, t.z) + 1) + rnd(s, -s), oz - dir.z * view.dist + rnd(s, -s)); cam.lookAt(V.copy(cam.position).add(dir)); sun.target.position.set(t.x + dir.x * 14, 0, t.z + dir.z * 14); for (const o of tanks) o.m.g.visible = !o.dead && Math.hypot(o.x - cam.position.x, o.z - cam.position.z) > (o === t ? 3 : 8);
  }
  sun.position.copy(sun.target.position).add(V.set(-26, 46, -20)); shake = Math.max(0, shake - dt * 2.2);
}

// ---------- Reglas ----------
// Las tres primeras rondas explican lo nuevo sobre la marcha
let tips = 0, quieto = 0;
// Lo que puede hacer una trampa. El daño solo cuenta en los tanques que lleva este móvil
const TG = { get tanks() { return tanks; }, sees, solidAt, pushOut, tone, burst, bit, say, oye: l => Math.max(...l.map(near)), shake(v) { shake = Math.max(shake, v); }, hiere(t, n, p) { t.damage(n, null, 0, ''); if (t.human && !t.dead) num(t.x, t.y + 5, t.z, p, '#ffd23f', .9); }, empuja(t, x, z) { t.x += x * .16; t.z += z * .16; t.sv += 7; t.v *= .3; pushOut(t, 1.7); } };
function coach() { const t = now - t0, hi = me.team === 0 && dishes.find(d => d.team === 1 && Math.hypot(d.x - me.x, d.z - me.z) < 26); if (!(tips & 1) && t > 4) { tips |= 1; say('Dispara al cerrarse el aro', 3); } else if (!(tips & 2) && t > 8 && hi) { tips |= 2; say('Para en su plato y baila', 3); } }
function step(dt) {
  if (aviso1 > 0 && (aviso1 -= dt) <= 0) GB.feed(TRAMPA[world.k].n, 9000);
  now += dt; clock -= dt; if (tips < 3 && !me.dead && msgT <= 0 && (!mis || CLASICO.has(mis.k))) coach();
  // Nadie gana mirando: si en una misión llevas un rato sin tocar nada, tu equipo se para a esperarte
  if (inp.x || inp.y || inp.fire || view.idle < 1 || me.auto || me.dead) quieto = 0; else quieto += dt; const pasmado = mis && !enRed() && quieto > 9; if (pasmado && msgT <= 0) say('Tu equipo te espera', 2);
  for (const t of tanks) { t.tick(dt); if (!t.dead) t.human && !t.auto ? player(t, dt) : t.o.cerebro ? RETOS.cerebros[t.o.cerebro](G, t, dt) : pasmado && !t.team ? t.drive(0, 0, dt) : brain(t, dt); }
  for (let i = 0; i < tanks.length; i++) for (let j = i + 1; j < tanks.length; j++) { const a = tanks[i], b = tanks[j]; if (a.dead || b.dead) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01; const D2 = 1.8 * (a.size + b.size); if (d < D2) { const k = (D2 - d) / 2 / d, ka = a.fijo ? 0 : b.fijo ? 2 * k : k, kb = b.fijo ? 0 : a.fijo ? 2 * k : k; a.x -= dx * ka; a.z -= dz * ka; b.x += dx * kb; b.z += dz * kb; if (a.team !== b.team) for (const [p, q] of [[a, b], [b, a]]) if (p.pod === 'embiste' && Math.abs(p.v) > 7 && !p.ram) { p.ram = 1; q.damage(9 * p.pk, p, 0, '¡Pumba!'); } if (!a.fijo) pushOut(a, 1.7 + (a.size - 1) * .6); if (!b.fijo) pushOut(b, 1.7 + (b.size - 1) * .6); } }
  if (world.trampa && !(R && R.sinTrampa)) { Object.assign(TG, { dt, esp: G && G.esp || 1, yaw: view.yaw }); world.trampa(G && G.T !== undefined ? G.T : now - t0, TG); if (state !== 'play') return; }
  moveShells(dt); events(dt); if (R && R.paso) { R.paso(G, dt); if (state !== 'play') return; }
  for (let i = dishes.length; i--;) { const d = dishes[i]; d.l -= dt; d.m.rotation.y += dt; d.m.scale.setScalar(1.3 * clamp(d.l * 2, .01, 1) * (1 + .05 * Math.sin(now * 9.24))); if (d.l <= 0) { scene.remove(d.m); dishes.splice(i, 1); } }
  for (let i = pools.length; i--;) { const p = pools[i]; p.l -= dt; if (p.l < 0) { pools.splice(i, 1); continue; } if (Math.random() < .3) { const a = rnd(6.28), r = rnd(4.5); bit(p.x + Math.sin(a) * r, ground(p.x, p.z) + .3, p.z + Math.cos(a) * r, 0, 3, 0, .28, .5, pick(['#ff5a1f', '#ffb020']), -1); } for (const t of tanks) if (t.team !== p.by.team && !t.dead && Math.hypot(t.x - p.x, t.z - p.z) < 5.6) { t.slow = .2; t.burn += dt; if (t.burn > .5) { t.burn = 0; t.damage(7, p.by, 0, ''); } } }
  for (const a of [TREATS, BERRIES]) for (const c of a) { if (c.t) { c.t = Math.max(0, c.t - dt); if (!c.t) c.m.visible = true; } }
  for (const b of BERRIES) { b.m.rotation.y = now * 1.6; b.m.position.y = ground(b.x, b.z) + .6 + Math.sin(now * 3) * .2; }
  // El plato: gana puntos quien tenga más tanques encima
  const n = [0, 0]; if (!world.plan) for (const t of tanks) if (!t.dead && !t.fijo && Math.hypot(t.x, t.z) < PLATE) n[t.team]++; owner = n[0] > n[1] ? 0 : n[1] > n[0] ? 1 : -1; if (owner >= 0) score[owner] += HOLD * dt * (ev && ev.on && ev.k === 0 && n[owner] > 1 ? 2 : 1);
  if (owner + (ev && ev.on ? 10 * ev.k + 10 : 0) !== lastPlate) { lastPlate = owner + (ev && ev.on ? 10 * ev.k + 10 : 0); world.ring.material.color.set(owner < 0 ? '#b9c3d6' : TEAM[owner]); const z = $('zone'); z.textContent = owner < 0 ? (n[0] ? 'Plato en disputa' : 'Plato libre') : owner ? 'El plato es del rival' : '¡El plato es vuestro!'; z.style.background = owner < 0 ? INK : TEAMD[owner]; z.style.color = ''; if (R && R.n) { z.style.background = INK; z.textContent = mis.jefe ? 'Jefe: ' + byId(mis.jefe[0]).n : mis.rival ? 'Contra ' + mis.rival.p.n : mis.vs ? 'Contra ' + mis.vs : R.n; } if (ev && ev.on) { z.textContent = EVENT[ev.k].d; z.style.background = '#d9ff6b'; z.style.color = INK; } }
  if (mis) { const v = R.val(G); if (v >= mis.q) finish(true); else if (mis.vidas && me.deaths >= mis.vidas + G.extra) finish(false, 'Te has quedado sin vidas.'); else if (R.contra && R.contra(G) >= mis.q) finish(false, R.pierde); else if (clock <= 0 && !enRed()) finish(R.tiempo ? R.tiempo(G) : false, R.pierde); }
  else if (score[0] >= GOAL || score[1] >= GOAL || clock <= 0) finish();
}
function effects(dt) {
  for (let i = 0; i < NP; i++) { const p = ps[i]; if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) { pm.setMatrixAt(i, Z0); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const f = p.g > 0 && p.y < ground(p.x, p.z) + .1; if (f) { p.y = ground(p.x, p.z) + .1; p.vy *= -.4; p.vx *= .7; p.vz *= .7; } const s = p.s * Math.min(1, p.l / p.m * 1.8); M.makeScale(s, s, s).setPosition(p.x, p.y, p.z); pm.setMatrixAt(i, M); } pm.instanceMatrix.needsUpdate = true;
  for (const s of spl) if (s.l > 0) { s.l -= dt; s.m.material.opacity = clamp(s.l / 2, 0, .92); if (s.l <= 0) s.m.visible = false; }
  for (let i = flyers.length; i--;) { const f = flyers[i]; f.l -= dt; f.vy = Math.max(f.vy - 26 * dt, -7); f.f.position.x += f.vx * dt; f.f.position.y += f.vy * dt; f.f.position.z += f.vz * dt; f.f.rotation.x += f.r * dt; f.f.rotation.z += f.r * .4 * dt; if (f.l < .4) f.f.scale.setScalar(Math.max(.01, f.l / .4)); if (f.l <= 0) { scene.remove(f.f); flyers.splice(i, 1); } }
}

// ---------- Marcadores ----------
const scr = (x, y, z) => { V2.set(x, y, z).project(cam); return V2.z < 1 ? [(V2.x + 1) * W / 2, (1 - V2.y) * H / 2] : null; };
function say(t, s = 1.6) { $('msg').textContent = t; $('msg').style.opacity = 1; msgT = s; }
// Retrato de quien pilota: la cara dibujada, o el avatar propio si es un personaje creado
function carita(p, c = '') { const u = p.img || p.cara; if (!u) return ''; const i = new Image(); i.src = u; i.alt = ''; i.className = 'cara ' + c; i.draggable = false; return i; }
function feed(a, b) { const e = document.createElement('div'); e.className = a.team ? 'e' : 'a'; e.append(carita(a.human ? b.p : a.p), a.human ? 'Derribas a ' + b.p.n : a.p.n + (b.human ? ' te derriba' : ' derriba a ' + b.p.n)); const f = $('feed'); f.append(e); while (f.children.length > 3) f.firstChild.remove(); setTimeout(() => e.remove(), 4500); }
const mc = $('map').getContext('2d'), mapBg = document.createElement('canvas'); mapBg.width = mapBg.height = 220;
function drawMap() { const c = mapBg.getContext('2d'), k = 220 / 96; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = { picnic: '#dccba3', cocina: '#b1c0c2', juguetes: '#8d9fb8' }[world.k] || ESCENA[world.k].suelo; c.fillRect(0, 0, 220, 220); c.translate(110, 110); if (!world.plan) { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, PLATE * k, 0, 7); c.fill(); } c.fillStyle = '#7cc93f'; for (const l of LETTUCE) { c.beginPath(); c.arc(-l[0] * k, -l[1] * k, l[2] * k, 0, 7); c.fill(); } c.fillStyle = '#9a6a3c'; for (const o of COL) { if (o.hw === undefined) { c.beginPath(); c.arc(-o.x * k, -o.z * k, o.r * k, 0, 7); c.fill(); } else { c.save(); c.translate(-o.x * k, -o.z * k); c.rotate(-Math.atan2(o.s, o.c)); c.fillRect(-o.hw * k, -o.hd * k, o.hw * 2 * k, o.hd * 2 * k); c.restore(); } } }
drawMap();
function goTo(k, plan) { if (world.k === k && world.plan === plan) return; world = buildWorld(scene, k, plan); remesh(); drawMap(); }
// Flecha hacia el objetivo: sobre él si se ve, en el borde si no
function guiar() { const e = $('guia'), p = G.guia; e.hidden = !p || !!me.dead; if (e.hidden) return; const dx = p.x - me.x, dz = p.z - me.z, a = wrap(Math.atan2(dx, dz) - view.yaw), s = Math.abs(a) < 1.2 && scr(p.x, ground(p.x, p.z) + 7, p.z); let x, y, g = 0; if (s && s[0] > 34 && s[0] < W - 34) { x = s[0]; y = clamp(s[1], H * .2, H * .6); } else { x = W / 2 - Math.sin(a) * W * .5; x = clamp(Math.abs(a) > 1.57 ? (a > 0 ? 0 : W) : x, 34, W - 34); y = H * .42; g = a > 0 ? 90 : -90; } e.style.transform = `translate(${x}px,${y}px)`; put('gg', g, v => e.firstElementChild.style.transform = `rotate(${v}deg)`); put('gt', (p.n || '') + ' ' + Math.round(Math.hypot(dx, dz) / 5) * 5, () => e.lastElementChild.textContent = p.n ? p.n + ' ' + Math.round(Math.hypot(dx, dz)) + ' m' : ''); }
let mapT = 0, cache2 = {}; const put = (k, v, f) => { if (cache2[k] !== v) { cache2[k] = v; f(v); } };
function hud(dt) {
  if (mis) { const vv = Math.floor(R.val(G)), H = R.hud ? R.hud(G) : [vv, mis.q, Math.min(mis.q, vv) + ' / ' + mis.q], vd = mis.vidas && mis.vidas + G.extra - me.deaths; if (H[3] === undefined) { if (R.contra) { const c = Math.floor(R.contra(G)); H.push(c, mis.q, c); } else if (mis.vidas) H.push(vd, mis.vidas, vd + (vd === 1 ? ' vida' : ' vidas')); }
    put('m0', H[2] + '|' + Math.round(H[0] / H[1] * 50), () => { const e = $('p0').children; e[0].style.transform = `scaleX(${clamp(H[0] / H[1], 0, 1)})`; e[1].textContent = H[2]; e[1].className = String(H[2]).length > 6 ? 'min' : ''; }); put('m1', H[5] + '|' + Math.round(H[3] / H[4] * 50), () => { const e = $('p1').children; $('p1').style.visibility = H[3] === undefined ? 'hidden' : ''; e[0].style.transform = `scaleX(${clamp(H[3] / H[4], 0, 1) || 0})`; e[1].textContent = H[5]; e[1].className = String(H[5]).length > 6 ? 'min' : ''; });
    put('vd', mis.vidas && !/vida/.test(H[5]) ? vd : -1, v => { $('vidas').textContent = v < 0 ? '' : v + (v === 1 ? ' vida' : ' vidas'); }); guiar(); }
  else for (let i = 0; i < 2; i++) { const v = Math.min(GOAL, Math.floor(score[i])); put('s' + i, v, () => { $('p1').style.visibility = ''; $('p' + i).children[0].style.transform = `scaleX(${v / GOAL})`; $('p' + i).children[1].textContent = v; }); }
  put('c', Math.max(0, Math.ceil(clock)), c => $('clock').textContent = c > 999 ? '∞' : (c / 60 | 0) + ':' + String(c % 60).padStart(2, '0'));
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0; } const bt = (now - t0) / BEAT % 1; $('bt').style.transform = `scale(${1.75 - .75 * bt})`; $('bt').style.opacity = me.cool > .3 ? .25 : .3 + bt * .7; $('fire').style.transform = `scale(${1 + .07 * Math.max(0, 1 - bt * 4)})`; put('co', me.combo, v => $('combo').textContent = v > 1 ? 'Compás x' + v : ''); if (me.dance > .1 && msgT < .2) say('¡Baila!', .3); if (me.dead) { $('msg').textContent = 'Vuelves en ' + Math.ceil(me.dead); $('msg').style.opacity = 1; msgT = .3; }
  $('me').querySelector('i').style.width = me.hp / me.d.hp * 100 + '%'; $('ret').classList.toggle('on', !!lock); $('ret').style.opacity = me.dead ? 0 : 1; $('rl').style.strokeDashoffset = me.cool / me.d.reload * 100;
  const q = lock && !me.dead && scr(aim.x, aim.y, aim.z); view.rx = lerp(view.rx || 0, q ? q[0] - W / 2 : 0, .3); view.ry = lerp(view.ry || 0, q ? q[1] - H / 2 : 0, .3); $('ret').style.transform = `translate(${view.rx}px,${view.ry}px)`;
  $('abl').lastElementChild.style.transform = `scaleY(${me.acd / me.d.cd})`; $('hurt').style.opacity = hurt = Math.max(0, hurt - dt * 1.4);
  if (me.hitBy) { const a = view.yaw - Math.atan2(me.hitBy.x - me.x, me.hitBy.z - me.z); $('from').style.transform = `rotate(${a}rad)`; if (now - me.hitT > 1.3) { $('from').style.opacity = 0; me.hitBy = null; } }
  for (const t of tanks) if (t.lab) { const far = Math.hypot(t.x - cam.position.x, t.z - cam.position.z), s = !t.dead && !(t.team && oculto(t, me) && far > 26) && scr(t.x, t.y + 4.6 * t.size, t.z), ok = s && s[0] > -40 && s[0] < W + 40 && (t.team === 0 || t.vis); if (((t.vt = (t.vt || 0) - dt) < 0)) { t.vt = .2; t.vis = t.team === 0 || sees(me, t); } t.lab.style.display = ok ? '' : 'none'; if (ok) { t.lab.style.transform = `translate(${s[0]}px,${s[1]}px) translateY(-50%) scale(${clamp(30 / far, .8, 1.05)})`; t.bar.style.width = t.hp / t.d.hp * 100 + '%'; } }
  for (let i = nums.length; i--;) { const n = nums[i]; n.l -= dt; n.y += dt * 2.6; if (n.l <= 0) { n.e.remove(); nums.splice(i, 1); continue; } const s = scr(n.x, n.y, n.z); n.e.style.display = s ? '' : 'none'; if (s) n.e.style.transform = `translate(${s[0]}px,${s[1]}px) translate(-50%,-50%) scale(${n.b * (n.l > .8 ? 1 + (n.l - .8) * 5 : 1)})`; n.e.style.opacity = Math.min(1, n.l * 3); }
  if ((mapT -= dt) < 0) { mapT = .1; const k = 220 / 96; mc.drawImage(mapBg, 0, 0); if (owner >= 0) { mc.strokeStyle = TEAM[owner]; mc.lineWidth = 7; mc.beginPath(); mc.arc(110, 110, PLATE * k, 0, 7); mc.stroke(); } if (G && G.guia) { mc.fillStyle = '#ffc233'; mc.strokeStyle = INK; mc.lineWidth = 3; mc.beginPath(); mc.arc(110 - G.guia.x * k, 110 - G.guia.z * k, 9, 0, 7); mc.fill(); mc.stroke(); } mc.fillStyle = '#f0433a'; for (const t of tanks) if (!t.dead && (t.team === 0 || t.vis || now - t.shotT < 2)) { mc.save(); mc.translate(110 - t.x * k, 110 - t.z * k); mc.rotate(-t.yaw); mc.fillStyle = TEAM[t.team]; mc.strokeStyle = t.human ? '#fff' : INK; mc.lineWidth = 4; mc.beginPath(); const r = t.human ? 15 : 11; mc.moveTo(0, -r); mc.lineTo(r * .8, r * .8); mc.lineTo(-r * .8, r * .8); mc.closePath(); mc.fill(); mc.stroke(); mc.restore(); } }
}

// ---------- Pantallas ----------
let touch = matchMedia('(pointer: coarse)').matches; const mode = () => document.body.classList.toggle('mouse', !touch); mode();
const screen = n => { for (const k of ['menu', 'edit', 'shop', 'story', 'modes', 'sala', 'hud', 'pause', 'end', 'elige']) $(k).hidden = !(k === n || (k === 'hud' && !FUERA.has(n))); };
function clear() { cosas.forEach(o => { scene.remove(o); o.traverse(q => { if (q.geometry && !Object.values(cache).includes(q.geometry)) q.geometry.dispose(); if (q.material && q.material !== toon && q.material !== flat && q.material !== line) { if (q.material.map) q.material.map.dispose(); q.material.dispose(); } }); }); cosas = []; R = G = null; luz(); $('guia').hidden = true; $('vidas').textContent = ''; tanks.forEach(t => t.remove()); shells.forEach(dropShell); flyers.forEach(f => scene.remove(f.f)); nums.forEach(n => n.e.remove()); spl.forEach(s => { s.l = 0; s.m.visible = false; }); tanks = []; shells = []; pools = []; flyers = []; nums.length = 0; dishes.forEach(d => scene.remove(d.m)); dishes = []; world.rain.forEach(c => c.on = c.m.visible = false); ev = null; $('feed').textContent = ''; for (const c of [...TREATS, ...BERRIES]) { c.t = 0; c.m.visible = true; } }
function luz() { const n = !!(mis && mis.mod === 'noche' && R); $('noche').hidden = !n; }
function menu() { calla(); clear(); mis = null; if (world.plan) goTo(world.k); me = null; draft = null; state = 'menu'; screen('menu'); if (engG) engG.gain.value = 0; chips(); pickCrew(who); }
function model(p, L) { if (show) show.remove(); show = new Tank(p, L, 0, 1, true); Object.assign(show, { x: SPOT[0], z: SPOT[1], yaw: SPOT[2] - .15, tyaw: SPOT[2], inv: 0 }); show.y = ground(show.x, show.z); show.m.g.userData.on = 0; show.sv = 5; show.dance = state === 'edit' && tab === 'Estilo' ? 1 : 0; show.joy = state === 'edit' || state === 'shop' ? 0 : 1.2; }
const barras = (el, d) => { el.innerHTML = [['Vida', d.hp / 200], ['Rapidez', d.speed / 15], ['Golpe', d.dmg / 54], ['Cadencia', .45 / d.reload * .6 + .4 * (1 - Math.min(1, d.reload / 3))]].map(([n, v]) => `<span>${n}</span><div class="bar"><i style="width:${Math.min(1, v) * 100}%"></i></div>`).join(''); };
function chips() { const b = $('pick'); b.textContent = ''; const add = (t, f, c) => { const e = document.createElement('button'); e.textContent = t; if (c) e.className = c; e.onclick = f; b.append(e); return e; }; add('+ Crear', () => { audio(); edit(azar(), true); }, 'new'); for (const p of all()) { const b = add(p.n, () => { audio(); pickCrew(p.id, true); }); b.dataset.id = p.id; b.prepend(carita(p)); } }
function pickCrew(id, talk) {
  const q = byId(id) || EQUIPO[0], p = viste(q); who = q.id; mem.set('who', who); model(p, load); if (talk) snd.talk(p); const d = statsOf(load);
  $('cn').textContent = p.n; $('cd').textContent = '«' + p.go + '»'; $('ca').textContent = 'Tanque: ' + d.ablText + '. ' + p.n + ': ' + PODER[p.poder].t + (p.vestido ? ', y con el disfraz aún más.' : '.'); $('cust').textContent = mine.includes(q) ? 'Editar' : 'Personalizar'; $('traje').hidden = !EPIS[q.id]; $('traje').textContent = p.vestido ? 'Quitar disfraz' : 'Disfraz'; barras($('st'), d);
  const o = own(), tot = Object.keys(donde).filter(k => k[0] !== 'x').length, got = Object.keys(donde).filter(k => k[0] !== 'x' && o.has(k)).length; $('ts').textContent = got + ' de ' + tot + ' piezas ganadas';
  const n = MISIONES.filter((m, i) => done[i]).length; const ne = Object.keys(EPIS).filter(acabado).length; $('hs').textContent = n || ne ? n + ' de 12, ' + ne + (ne === 1 ? ' disfraz' : ' disfraces') : 'Piezas y disfraces';
  for (const b of $('pick').children) { const on = b.dataset.id === who; b.setAttribute('aria-pressed', on); if (on && !talk) $('pick').scrollLeft = b.offsetLeft - $('pick').firstElementChild.offsetLeft - 90; }
  const r = mem.get('rec', { w: 0, n: 0, k: 0 }); $('rec').textContent = r.n ? `Victorias: ${r.w} de ${r.n}. Récord: ${r.k} tanques en una ronda.` : 'Cada episodio que acabes te da un disfraz.';
}

// ---------- Taller ----------
let cat = 'h', aviso = '';
function shop() { state = 'shop'; screen('shop'); aviso = ''; taller(); }
function taller() {
  model(byId(who), load); barras($('ss'), show.d); const o = own(), [, set] = PIEZAS[cat]; for (const b of $('cats').children) b.setAttribute('aria-pressed', b.dataset.k === cat); const h = $('parts'), y = h.scrollTop; h.textContent = '';
  for (const k in set) { const id = cat + ':' + k, ok = o.has(id), b = document.createElement('button'); b.append(set[k].n); if (cat === 'p' && set[k].c) { const i = document.createElement('i'); i.style.background = set[k].c; b.prepend(i); } if (!ok) { const [m, ex] = donde[id], e = document.createElement('small'); e.textContent = 'Misión ' + (m + 1) + (ex ? ', 3 estrellas' : ''); b.append(e); b.className = 'lock'; } b.setAttribute('aria-pressed', load[cat] === k); b.onclick = () => { audio(); if (!ok) { aviso = 'Se gana en la misión ' + (donde[id][0] + 1) + ': ' + MISIONES[donde[id][0]].n + '.'; model(byId(who), { ...load, [cat]: k }); $('sn').textContent = aviso; return; } load[cat] = k; mem.set('load', load); snd.pop(.6); taller(); }; h.append(b); }
  h.scrollTop = y; $('sn').textContent = cat === 'h' ? show.d.abl + ': ' + show.d.ablText + '.' : cat === 'g' ? 'Más golpe es menos cadencia, y lo pesado frena.' : cat === 't' ? 'Cambia la vida y lo rápido que gira el cañón.' : cat === 'w' ? 'Cambian velocidad, giro y vida.' : 'Solo es estética.';
}
$('cats').innerHTML = Object.keys(PIEZAS).map(k => `<button data-k="${k}">${PIEZAS[k][0]}</button>`).join(''); for (const b of $('cats').children) b.onclick = () => { cat = b.dataset.k; $('parts').scrollTop = 0; taller(); };
$('toshop').onclick = () => { audio(); shop(); }; $('sback').onclick = menu; $('srnd').onclick = () => { const o = [...own()]; for (const t in PIEZAS) load[t] = pick(o.filter(k => k[0] === t)).slice(2); mem.set('load', load); snd.pop(.6); taller(); };

// ---------- Historia ----------
let sel = 0, epi = ''; const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.400 4.700 1.700 7.200L12 17.500 5.700 21.500l1.700-7.200L2 9.600 9 9z"/></svg>', stars = n => `<span class="stars" aria-label="${n} de 3 estrellas">${[1, 2, 3].map(i => i <= n ? STAR.replace('<svg', '<svg class="y"') : STAR).join('')}</span>`;
const LOCO = { hielo: 'Suelo helado: cuesta frenar.', mini: 'Todos en miniatura.', noche: 'A oscuras.' };
const lista = e => e ? EPIS[e].m : MISIONES, notas = e => e ? eps[e] || [] : done, sigue = e => { const l = lista(e), d = notas(e), i = l.findIndex((m, i) => !(d[i] > 0)); return i < 0 ? l.length - 1 : i; };
$('traje').onclick = () => { audio(); const q = byId(who); if (acabado(q.id)) { if (trajes[q.id]) delete trajes[q.id]; else trajes[q.id] = 1; mem.set('trajes', trajes); pickCrew(who, true); return; } const g = gala(q); model(g, load); snd.pop(.6); $('cd').textContent = 'Acaba su episodio (' + hechas(q.id) + ' de ' + EPIS[q.id].m.length + ') y te llevas ' + (q.traje ? '«' + g.n + '»' : 'su versión dorada') + '.'; };
function story(i, e = epi) {
  epi = e; if (i === undefined) i = sigue(e); state = 'story'; screen('story'); sel = i; const h = $('mlist'), l = lista(e), nt = notas(e), top = sigue(e); h.textContent = '';
  const tira = $('eps'), x = tira.scrollLeft, first = !tira.children.length; tira.textContent = ''; const chip = (id, t) => { const b = document.createElement('button'); b.textContent = t; if (id) b.prepend(carita(byId(id))); b.setAttribute('aria-pressed', id === e); b.onclick = () => { audio(); story(undefined, id); }; tira.append(b); if (id === e) setTimeout(() => { const o = b.offsetLeft - tira.firstElementChild.offsetLeft; if (first || o < tira.scrollLeft || o + b.offsetWidth > tira.scrollLeft + tira.clientWidth) tira.scrollLeft = o - 60; }); };
  chip('', 'La gran merendola'); for (const p of [...EQUIPO, ...TODOS, ...NUEVOS, ...CASA, ...(own().has('x:marques') ? [MARQUES] : [])]) chip(p.id, p.n + (acabado(p.id) ? ' ✓' : hechas(p.id) ? ' ' + hechas(p.id) + '/' + EPIS[p.id].m.length : '')); tira.scrollLeft = x;
  const fila = (m, j) => { const b = document.createElement('button'), open = j <= top || nt[j]; b.innerHTML = `<b>${j + 1}</b><span></span>${stars(nt[j] || 0)}`; b.children[1].textContent = open ? m.n : 'Por descubrir'; b.disabled = !open; b.className = m.k === 'jefe' || m.final ? 'boss' : ''; b.setAttribute('aria-pressed', j === i); b.onclick = () => { audio(); story(j); }; h.append(b); if (j === i) setTimeout(() => { h.scrollTop = b.offsetTop - h.offsetTop - 30; }); }, tit = t => { const q = document.createElement('h3'); q.textContent = t; h.append(q); };
  if (e) { tit('Episodio: ' + EPIS[e].n); l.forEach(fila); } else CAPS.forEach(([k, t], c) => { tit(ESCENA[k].n + '. ' + t); l.forEach((m, j) => { if (m.c === c) fila(m, j); }); });
  const m = l[i], p = byId(m.by); goTo(m.sitio); if (e) model(viste(p), load); else model(byId(m.jefe ? m.jefe[0] : m.by), m.jefe ? kit(m.jefe[3] || byId(m.jefe[0]).tank) : serie(p.tank));
  $('mt').textContent = m.n; $('mc').replaceChildren(carita(p, 'gr')); $('mb').textContent = p.n + ': «' + m.t + '»'; $('mo').textContent = meta(m) + '.' + (m.mod ? ' ' + LOCO[m.mod] : '');
  if (e) { const g = gala(p), ok = acabado(e); $('mg').textContent = (ok ? 'Episodio completo. Ya tienes ' : 'Premio del episodio: ') + (p.traje ? 'el disfraz «' + g.n + '»' : p.n + ' en versión dorada') + (ok ? '.' : ', con su poder a tope.'); }
  else $('mg').textContent = (nt[i] > 0 ? 'Ya ganaste: ' : 'Ganas: ') + m.gana.map(g => piezaDe(g)[1]).join(' y ') + '. ' + (nt[i] === 3 ? 'También ' : 'Con 3 estrellas: ') + piezaDe(m.extra)[1] + '.';
}
const meta = m => META[m.k](m.q) + (['aguanta', 'defiende', 'dianas'].includes(m.k) || m.s > 999 ? '' : ' en ' + (m.s / 60 | 0) + ':' + String(m.s % 60).padStart(2, '0')) + (m.vidas ? ' con ' + m.vidas + ' vidas' : '');
$('tostory').onclick = () => { audio(); story(undefined, EPIS[who] && hechas(who) && !acabado(who) ? who : ''); }; $('mback').onclick = menu; $('mplay').onclick = () => start(lista(epi)[sel]);

// ---------- Modos ----------
const MODOS = {
  diario: ['Reto del día', 'Cada día una misión distinta y la misma para todo el mundo, con el mismo piloto y el mismo tanque.'],
  batalla: ['Batalla', 'Tres contra tres. Ocupad el plato y sumad 100 puntos.'], duelo: ['Duelo 1 contra 1', 'Elige rival. Gana quien derribe tres veces al otro.'], torneo: ['Torneo', 'Ocho pilotos, tres rondas y una copa. Si pierdes una, fuera.'], oleadas: ['Oleadas', 'Aguanta tandas cada vez más locas. Tras cada una eliges una mejora.'],
  futbol: ['Fútbol', 'Dos contra dos… y un balón enorme. Empújalo o dispárale.'], carrera: ['Carrera', 'Doce aros. Quien los cruce antes, gana.'], patata: ['Patata caliente', 'Pasa la patata chocando. El último en pie gana.'], pintar: ['Guerra de salsas', 'Manchad más suelo que ellos en 80 segundos.'], avanza: ['A cubierto', 'Cruza el pasillo de los cañones de escondite en escondite.'], huida: ['El rodillo', 'Corre: te persigue un rodillo de amasar gigante.'], escolta: ['Escolta', 'Lleva el carro de la merienda hasta la meta.'], roba: ['Roba la tarta', 'Coge su tarta y llévala a tu base.'], defiende: ['Defiende la tarta', 'Que no se la coman en un minuto.'], dianas: ['Dianas', 'Puntería contra el reloj.'], sigilo: ['Sigilo', 'Coge las cucharas sin que te pillen los focos.'], amigos: ['Pilotos de amigos', 'Pasa tu código a tus amigos y pega los suyos: saldrán en tus duelos y torneos con su personaje y su tanque.']
};
// Los modos, en tres grupos: con todos en una tira no se sabía dónde tocar
const GRUPOS = { 'Batallas': ['diario', 'batalla', 'duelo', 'torneo', 'oleadas', 'amigos'], 'Minijuegos': ['futbol', 'carrera', 'patata', 'pintar', 'dianas'], 'Misiones': ['avanza', 'huida', 'escolta', 'roba', 'defiende', 'sigilo'] };
let modo = 'diario', lugar = 'azar', rival = 'azar'; const SITIOS = { azar: 'Al azar', picnic: 'Picnic', cocina: 'Cocina', juguetes: 'Juguetes', estudio: 'Estudio', club: 'Club', furgoneta: 'Furgoneta' };
// Código de piloto con tanque: MT1-…  Lo que llega de fuera se valida entero
const aFicha = (q, L) => 'MT1-' + btoa(JSON.stringify([mine.includes(q) ? aCodigo(limpia(q)) : q.id, viste(q).vestido ? 1 : 0, Object.keys(PIEZAS).map(t => L[t])])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function deFicha(c) { try { const m = /^MT1-([\w-]{8,1200})$/.exec(c); if (!m) return null; const a = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); if (!Array.isArray(a) || typeof a[0] !== 'string' || !Array.isArray(a[2])) return null; let p = a[0].startsWith('MB1-') ? deCodigo(a[0]) : [...EQUIPO, ...TODOS, ...NUEVOS, ...CASA, MARQUES].find(q => q.id === a[0]); if (!p) return null; if (a[1] === 1 && EPIS[p.id]) p = gala(p); const L = serie('pura'); Object.keys(PIEZAS).forEach((t, i) => { if (typeof a[2][i] === 'string' && Object.prototype.hasOwnProperty.call(PIEZAS[t][1], a[2][i])) L[t] = a[2][i]; }); return { p, L }; } catch { return null; } }
amigos = amigos.filter(deFicha); const quien = c => deFicha(c) || (p => p && { p, L: serie(p.tank) })(byId(c)), RONDAS = ['Cuartos', 'Semifinal', 'Final'];
function sorteo() { const l = all().filter(p => p.id !== who).map(p => p.id).sort(() => Math.random() - .5), a = amigos.slice().sort(() => Math.random() - .5).slice(0, 7); copa = { r: 0, yo: who, l: [['yo', ...[...a, ...l].slice(0, 7).sort(() => Math.random() - .5)]] }; mem.set('copa', copa); }
const copaVale = c => !c || Array.isArray(c.l) && c.l.length === c.r + 1 && c.r < 3 && c.l.every((x, i) => Array.isArray(x) && x.length === 8 >> i && x[0] === 'yo' && x.every(c => c === 'yo' || quien(c))); if (!copaVale(copa)) copa = null;
function modes() {
  state = 'modes'; screen('modes'); if (world.plan) goTo(world.k); const h = $('mopt'), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }; h.textContent = ''; pestanas(); for (const b of $('mk').children) b.setAttribute('aria-pressed', b.dataset.k === modo);
  const tira = (n, l, v, f) => { const w = el('div', 'strip'); for (const [k, t] of l) { const b = el('button', '', t); b.setAttribute('aria-pressed', k === v); b.onclick = () => { audio(); const x = w.scrollLeft; f(k); modes(); const q = h.querySelectorAll('.strip')[[...h.querySelectorAll('.strip')].length > 1 && n ? 1 : 0]; if (q) q.scrollLeft = x; }; w.append(b); } h.append(w); };
  $('mn').textContent = MODOS[modo][0]; $('md').textContent = MODOS[modo][1]; $('mgo').textContent = modo === 'amigos' ? 'Añadir' : modo === 'torneo' ? copa ? 'Jugar ' + RONDAS[copa.r].toLowerCase() : 'Empezar' : 'Jugar ahora'; let foto = { p: viste(byId(who)), L: load };
  if (modo === 'duelo') { if (rival !== 'azar' && !quien(rival)) rival = 'azar'; tira(0, [['azar', 'Al azar'], ...amigos.map(c => [c, deFicha(c).p.n + ' (amigo)']), ...all().filter(p => p.id !== who).map(p => [p.id, p.n])], rival, k => rival = k); if (rival !== 'azar') foto = quien(rival); }
  if (modo === 'diario') { const m = delDia(hoy()), p = byId(m.pil), d = diario.d === m.dia ? diario : null; foto = { p, L: serie(m.tanque) }; goTo(m.sitio); h.append(el('b', '', m.n + ': ' + ESCENA[m.sitio].n), el('p', '', meta(m) + '. Piloto: ' + p.n + '.' + (m.mod ? ' ' + LOCO[m.mod] : '')), el('p', '', (d ? 'Tu marca de hoy: ' + d.m + ' puntos en ' + d.i + (d.i === 1 ? ' intento.' : ' intentos.') : 'Hoy aún no lo has jugado.') + (racha() ? ' Racha: ' + racha() + (racha() === 1 ? ' día.' : ' días.') : ''))); if (d) { const b = el('button', 'liso', 'Compartir mi marca'); b.onclick = () => comparte(b); h.append(b); } }
  if (!['amigos', 'diario'].includes(modo)) tira(1, Object.entries(SITIOS), lugar, k => lugar = k);
  if (modo === 'oleadas') h.append(el('p', '', 'Tu récord: ' + mem.get('olas', 0) + ' oleadas.'));
  if (modo === 'torneo') { const n = mem.get('copas', 0); if (copa) { const t = el('div', 'cuadro'), l = copa.l[copa.r]; for (let i = 0; i < l.length; i += 2) { const f = el('div', i ? '' : 'yo'); f.append(el('span', '', l[i] === 'yo' ? byId(copa.yo)?.n || 'Tú' : quien(l[i]).p.n), el('i', '', 'contra'), el('span', '', quien(l[i + 1]).p.n)); t.append(f); } h.append(el('b', '', RONDAS[copa.r]), t); const b = el('button', 'liso', 'Sortear otro torneo'); b.onclick = () => { copa = null; mem.set('copa', null); modes(); }; h.append(b); } else h.append(el('p', '', 'Copas ganadas: ' + n + (amigos.length ? '. Entran tus ' + amigos.length + ' amigos guardados.' : '. Añade amigos en Pilotos de amigos y entrarán en el sorteo.'))); }
  if (modo === 'amigos') { const mio = el('textarea'), pega = el('textarea'), cp = el('button', 'liso', 'Copiar mi código'); mio.readOnly = true; mio.rows = 2; mio.value = aFicha(byId(who), load); mio.id = 'mio'; mio.setAttribute('aria-label', 'Tu código'); pega.id = 'pega'; pega.rows = 2; pega.placeholder = 'Pega aquí uno o varios códigos MT1'; pega.setAttribute('aria-label', 'Códigos de amigos'); cp.onclick = async () => { try { await navigator.clipboard.writeText(mio.value); cp.textContent = 'Copiado'; } catch { mio.select(); cp.textContent = 'Cópialo a mano'; } }; h.append(mio, cp, pega); const w = el('p', '', avisoA || (amigos.length ? 'Toca un amigo para quitarlo.' : 'Aún no tienes amigos guardados.')); w.setAttribute('role', 'status'); h.append(w); avisoA = ''; if (amigos.length) { const t = el('div', 'strip'); amigos.forEach((c, i) => { const b = el('button', '', deFicha(c).p.n + ' ✕'); b.onclick = () => { amigos.splice(i, 1); mem.set('amigos', amigos); modes(); }; t.append(b); }); h.append(t); } }
  model(foto.p, foto.L);
}
let avisoA = '';
// Marca del día: ganar da 1000, más el tiempo que sobra y menos 100 por caída; si no, lo que se haya avanzado
const racha = () => diario.u && dias(hoy()) - dias(diario.u) < 2 ? diario.r || 0 : 0;
function apunta(ok) {
  const v = clamp(R.val(G) / mis.q || 0, 0, 1), n = Math.max(ok ? 100 : 0, Math.round(ok ? 1000 + 1000 * clamp(clock / mis.s, 0, 1) - 100 * me.deaths : 700 * v)), d = diario.d === mis.dia ? diario : { d: mis.dia, m: 0, i: 0, u: diario.u, r: diario.r }, antes = d.m;
  d.i++; d.m = Math.max(d.m, n); if (ok && d.u !== mis.dia) { d.r = d.u && dias(mis.dia) - dias(d.u) === 1 ? (d.r || 0) + 1 : 1; d.u = mis.dia; } diario = d; mem.set('diario', d); return n + ' puntos. ' + (n > antes && antes ? '¡Mejoras tu marca! ' : antes > n ? 'Tu marca de hoy: ' + antes + '. ' : '');
}
async function comparte(b) {
  const m = delDia(diario.d), x = `Merendola Blindada, ${m.n.toLowerCase()}: ${diario.m} puntos en ${diario.i} ${diario.i === 1 ? 'intento' : 'intentos'}. ${meta(m)} (${ESCENA[m.sitio].n}). ¿Me ganas?` + (enlace ? ' ' + enlace : '');
  try { if (navigator.share) await navigator.share({ text: x }); else { await navigator.clipboard.writeText(x); b.textContent = 'Copiado'; } } catch (e) { if (e && e.name !== 'AbortError') b.textContent = 'No se ha podido compartir'; }
}
// ---------- En directo ----------
// La invitación la manda la app, con el compartir del móvil: el enlace abre el juego ya dentro de la sala
let manda = null, copiada = '', avisa = null;
async function invita() { const c = RED.sala && RED.sala.cod, r = c && manda ? await manda(c) : ''; if (r === 'copied') { copiada = c; if (state === 'sala') sala(); } else if (r === 'failed' && RED.sala) { RED.sala.estado = 'Pásale el código ' + c + '.'; if (state === 'sala') sala(); } }
function sala() {
  state = 'sala'; screen('sala'); if (world.plan) goTo(world.k); model(viste(byId(who)), load); const h = $('sbox'), s = RED.sala, m = s && s.m; h.textContent = '';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, bot = (t, f, c = 'liso') => { const b = el('button', c, t); b.onclick = () => { audio(); f(b); }; return b; }; $('rdgo').hidden = true; $('rdvolver').textContent = s ? 'Salir de la sala' : 'Menú';
  if (!s) {
    $('rdn').textContent = 'Jugar con un amigo'; if (RED.aviso) { const a = el('p', '', RED.aviso); a.setAttribute('role', 'status'); h.append(a); RED.aviso = ''; } h.append(bot('Invitar a un amigo', () => { RED.crea('duelo'); invita(); }, 'go'), bot('Invitar a varios, hasta 4', () => { RED.crea('equipos'); invita(); }), el('p', '', 'Eliges a quién mandar el enlace. Quien lo toque entra directo a tu sala.'), el('p', '', '¿Te han pasado un código?'));
    const g = el('div', 'two'), i = el('input'); i.id = 'scod'; i.maxLength = 7; i.placeholder = 'Código'; i.autocomplete = 'off'; i.autocapitalize = 'characters'; i.setAttribute('aria-label', 'Código de la sala'); i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') RED.une(i.value); }; g.append(i, bot('Entrar', () => RED.une(i.value))); h.append(g, el('p', '', 'Juegas con ' + viste(byId(who)).n + ' y el tanque que tienes montado.')); return;
  }
  if (s.muerta) { RED.deja(); RED.aviso = 'Quien creó la sala la ha cerrado.'; return sala(); }
  const D = m && RED.MODO[m.modo]; $('rdn').textContent = 'Sala ' + s.cod; if (!m) { h.append(el('p', '', s.estado || 'Un momento…')); return; }
  const nm = i => deFicha(m.jug[i].f).p.n, nom = i => m.jug[i] ? nm(i) + (n => n ? ' ' + (n + 1) : '')(m.jug.slice(0, i).filter((_, j) => nm(j) === nm(i)).length) + (m.jug[i].id === RED.yo ? ' (tú)' : m.jug[i].bot ? ' (máquina)' : '') : '', st = el('p', '', ''); st.setAttribute('role', 'status');
  if (m.fase === 'sala') {
    st.textContent = s.estado || (m.cola && avisa ? avisa(m.cola) : m.jug.length < m.tam ? (s.host ? 'Manda la invitación. ' : '') + (m.tam - m.jug.length === 1 ? 'Falta 1' : 'Faltan ' + (m.tam - m.jug.length)) + '.' + (m.tam === 4 && m.jug.length > 1 ? ' Si no llega más gente, los huecos los lleva la máquina.' : '') : s.host ? '¡Estáis todos!' : 'Esperando a que empiece quien creó la sala.'); h.append(st);
    const tira = (l, v, f) => { const w = el('div', 'strip'); for (const [k, x] of l) { const b = bot(x, () => { const y = w.scrollLeft; f(k); const q = [...h.querySelectorAll('.strip')].find(e => e.dataset.t === l[0][0]); if (q) q.scrollLeft = y; }, ''); b.setAttribute('aria-pressed', k === v); w.append(b); } w.dataset.t = l[0][0]; h.append(w); };
    if (m.tam === 4) s.host ? tira(Object.entries(RED.MODO).filter(([, d]) => d.tam === 4).map(([k, d]) => [k, d.n]), m.modo, k => RED.modo(k)) : h.append(el('p', '', D.n + (D.eq ? ', dos contra dos.' : '.')));
    const t = el('div', 'cuadro'); if (D.eq) { const e = [[0, m.par], [1, 2, 3].filter(i => i !== m.par)], u = i => nom(i) || 'Hueco', d = el('div', e[0].concat(e[1]).some(i => m.jug[i] && m.jug[i].id === RED.yo) ? 'yo' : ''); d.append(el('span', '', e[0].map(u).join(' y ')), el('i', '', 'contra'), el('span', '', e[1].map(u).join(' y '))); t.append(d); } else for (let i = 0; i < m.tam; i++) { const d = el('div', 'uno' + (m.jug[i] && m.jug[i].id === RED.yo ? ' yo' : '')); const q = el('span', '', nom(i) || 'Hueco libre'); if (m.jug[i]) q.prepend(carita(deFicha(m.jug[i].f).p)); d.append(q); t.append(d); } h.append(t); if (D.eq && s.host) h.append(bot('Cambiar parejas', () => RED.pareja()));
    if (s.host) { h.append(bot(copiada === s.cod ? 'Enlace copiado' : 'Invitar', () => invita(), m.jug.length < m.tam ? 'sol' : 'liso')); if (m.modo !== 'futbol') tira(Object.entries(SITIOS).filter(([k]) => k !== 'azar'), m.sitio, k => RED.pon(k)); $('rdgo').hidden = m.jug.length < 2; $('rdgo').textContent = m.cola ? 'Salir de la cola' : 'Empezar'; $('rdgo').onclick = () => { audio(); if (m.cola) RED.nocola(); else RED.arranca(); }; }
    else if (m.modo !== 'futbol') h.append(el('p', '', 'Escenario: ' + SITIOS[m.sitio] + '.')); return;
  }
  const fin = m.fase === 'fin', eq = i => m.eq ? m.eq[i].map(nom).join(' y ') : nom(i); st.textContent = fin ? (m.eq ? '¡Ganan ' : '¡Gana ') + eq(m.g[0]) + '!' : s.estado || (m.modo === 'torneo' ? m.cr.length > 1 ? 'Semifinales' : 'Final' : D.n) + (m.g.some(g => g === null) ? '. Se está jugando…' : '. La siguiente empieza enseguida.'); h.append(st);
  const t = el('div', 'cuadro'); m.cr.forEach((c, i) => { const d = el('div', m.eq || c.some(j => m.jug[j].id === RED.yo) ? 'yo' : ''); d.append(el('span', '', eq(c[0]) + (m.g[i] === c[0] ? ' ★' : '')), el('i', '', 'contra'), el('span', '', eq(c[1]) + (m.g[i] === c[1] ? ' ★' : ''))); t.append(d); }); h.append(t); if (fin && s.host) { $('rdgo').hidden = false; $('rdgo').textContent = 'Otra vez'; $('rdgo').onclick = () => { audio(); RED.otra(); }; }
}
$('rdvolver').onclick = () => { audio(); if (RED.sala) { RED.deja(); sala(); } else menu(); };
RED.u = { pinta() { if (state === 'sala') sala(); }, sitios: Object.keys(ESCENA), mia: () => aFicha(byId(who), load), ficha: deFicha, jugando: () => ['play', 'pause', 'elige', 'end'].includes(state), empieza(k, o) { audio(); clear(); start(reto(k, o)); }, bots: n => [...TODOS, ...NUEVOS].sort(() => Math.random() - .5).slice(0, n).map(p => aFicha(p, serie(p.tank))) };
const pestanas = () => { const suyo = Object.keys(GRUPOS).find(g => GRUPOS[g].includes(modo)), x = $('mk').dataset.g === suyo ? $('mk').scrollLeft : 0; $('gru').innerHTML = Object.keys(GRUPOS).map(g => `<button aria-pressed="${g === suyo}">${g}</button>`).join(''); for (const b of $('gru').children) b.onclick = () => { audio(); modo = GRUPOS[b.textContent][0]; modes(); $('mopt').scrollTop = 0; }; $('mk').dataset.g = suyo; $('mk').innerHTML = GRUPOS[suyo].map(k => `<button data-k="${k}">${MODOS[k][0]}</button>`).join(''); for (const b of $('mk').children) b.onclick = () => { audio(); modo = b.dataset.k; modes(); $('mopt').scrollTop = 0; }; $('mk').scrollLeft = x; };
$('toamigo').onclick = () => { audio(); sala(); }; $('tomodes').onclick = () => { audio(); modes(); }; $('moback').onclick = menu;
const sitio = () => lugar === 'azar' ? pick(Object.keys(ESCENA)) : lugar;
$('mgo').onclick = () => {
  audio(); if (modo === 'amigos') { const l = ($('pega').value.match(/MT1-[\w-]+/g) || []).filter(c => deFicha(c) && !amigos.includes(c)); amigos = [...amigos, ...l].slice(0, 16); mem.set('amigos', amigos); avisoA = l.length ? (l.length === 1 ? 'Añadido: ' : 'Añadidos: ') + l.map(c => deFicha(c).p.n).join(', ') + '.' : 'No hay ningún código nuevo válido. Cópialo entero, desde MT1.'; return modes(); }
  if (modo === 'batalla') return start(); if (modo === 'torneo') { if (!copa) { sorteo(); return modes(); } const f = quien(copa.l[copa.r][1]); return start(reto('duelo', { tipo: 'copa', sitio: sitio(), q: copa.r === 2 ? 3 : 2, rival: f, lv: { facil: ['facil', 'facil', 'normal'], normal: ['facil', 'normal', 'dificil'], dificil: ['normal', 'dificil', 'dificil'] }[level][copa.r] })); }
  if (modo === 'diario') return start(delDia(hoy())); const otros = all().filter(p => p.id !== who).sort(() => Math.random() - .5).map(p => p.id), o = { sitio: sitio(), lv: level, foes: otros.slice(0, RETOS[modo].foes ?? 3) }; if (modo === 'duelo') o.rival = rival === 'azar' ? quien(amigos.length && Math.random() < .4 ? pick(amigos) : otros[0]) : quien(rival); if (modo === 'oleadas') Object.assign(o, { q: 999, s: 9999 }); if (modo === 'carrera') o.q = 12; if (modo === 'dianas') o.q = 12; start(reto(modo, o));
};
$('cust').onclick = () => { audio(); const p = byId(who); if (mine.includes(p)) return edit({ ...p }, false); const q = limpia({ ...p, id: '', cabeza: p.id }); edit(q, true); };

// ---------- Creador de personajes ----------
const TABS = { Cara: [['base', 'Tipo'], ['piel', 'Piel'], ['barba', 'Barba'], ['gafas', 'Gafas']], Pelo: [['pelo', 'Peinado'], ['cpelo', 'Color'], ['gorro', 'Gorro'], ['cgorro', 'Su color']], Ropa: [['ropa', 'Ropa'], ['c1', 'Color 1'], ['c2', 'Color 2'], ['extra', 'Detalle']], Estilo: [['baile', 'Baile'], ['voz', 'Voz'], ['muni', 'Dispara']], Frases: [], Código: [] };
const COLOR = ['piel', 'cpelo', 'cgorro', 'c1', 'c2'], pal = k => k === 'piel' || k === 'cpelo' ? OPC[k] : TELA;
let traza = '', avisado = ''; const huella = () => JSON.stringify(draft);
// Con cambios sin guardar, la primera vez avisa y la segunda sale
function dejaEditor() { const h = huella(); if (h === traza || h === avisado) return menu(); avisado = h; $('warn').textContent = 'Hay cambios sin guardar. Vuelve a pulsar para salir sin ellos.'; }
function edit(p, isNew) { draft = p; if (voces[p.id]) p.clip = voces[p.id]; traza = huella(); avisado = ''; state = 'edit'; tab = 'Cara'; screen('edit'); $('en').value = p.n; $('del').hidden = isNew; $('warn').textContent = ''; model(p, load); editor(); }
const redo = () => { model(draft, load); editor(); };
function editor() {
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.textContent === tab); const h = $('opts'); h.textContent = ''; const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  // Con la cabeza de un miembro, la cara, el pelo y la ropa son los suyos
  const suya = !!draft.cabeza && !draft.img;
  if (suya && ['Cara', 'Pelo', 'Ropa'].includes(tab)) { const b = el('button', '', 'Hacer una cara desde cero'); b.onclick = () => { delete draft.cabeza; delete draft.cara; redo(); }; h.append(el('p', '', 'Lleva la cabeza y la ropa de ' + byId(draft.cabeza).n + '. Cámbiale el nombre, el baile, la voz, el poder y las frases.'), b); }
  else for (const [k, label] of TABS[tab]) {
    const row = el('div', 'row'); row.append(el('span', '', label));
    if (COLOR.includes(k)) { const w = el('div', 'sw'); pal(k).forEach((c, i) => { const b = el('button'); b.style.background = c; b.setAttribute('aria-label', label + ' ' + (i + 1)); b.setAttribute('aria-pressed', draft[k] === i); b.onclick = () => { const x = w.scrollLeft; draft[k] = i; redo(); const n = $('opts').querySelector(`[data-sw=${k}]`); if (n) n.scrollLeft = x; }; w.append(b); }); w.dataset.sw = k; row.append(w); }
    else { const step = d => { draft[k] = (draft[k] + d + OPC[k].length) % OPC[k].length; redo(); if (k === 'voz') snd.talk(draft); }, a = el('button', 'st', '‹'), z = el('button', 'st', '›'); a.setAttribute('aria-label', label + ' anterior'); z.setAttribute('aria-label', label + ' siguiente'); a.onclick = () => step(-1); z.onclick = () => step(1); row.append(a, el('b', '', OPC[k][draft[k]]), z); }
    h.append(row);
  }
  if (tab === 'Estilo') { const ks = Object.keys(PODER), row = el('div', 'row'), a = el('button', 'st', '‹'), z = el('button', 'st', '›'), pone = d => { draft.poder = ks[(Math.max(0, ks.indexOf(draft.poder)) + d + ks.length) % ks.length]; redo(); }; a.setAttribute('aria-label', 'Poder anterior'); z.setAttribute('aria-label', 'Poder siguiente'); a.onclick = () => pone(-1); z.onclick = () => pone(1); row.append(el('span', '', 'Poder'), a, el('b', '', PODER[draft.poder]?.n || 'Duro de roer'), z); h.append(row, el('p', '', 'Poder: ' + (PODER[draft.poder] || PODER.aguanta).t + '.')); }
  if (tab === 'Cara') {   // Avatar propio: se queda en este móvil
    const row = el('div', 'row'), w = el('div', 'sw t'), f = el('input'); row.append(el('span', '', 'Avatar')); f.type = 'file'; f.accept = 'image/*'; f.hidden = true; f.id = 'avf'; const b = el('button', '', draft.img ? 'Cambiar imagen' : 'Poner mi imagen'); b.onclick = () => f.click();
    f.onchange = async () => { const d = draft; try { const u = await pegatina(f.files[0]); if (draft !== d) return; d.img = u; d.base = 0; redo(); $('warn').textContent = ''; } catch { $('warn').textContent = 'No he podido leer esa imagen. Prueba con un JPG o PNG.'; } }; w.append(b); if (draft.img) { const q = el('button', '', 'Quitar'); q.onclick = () => { delete draft.img; redo(); }; w.append(q); } row.append(w, f); h.prepend(row);
    if (cabezas.length) { const row = el('div', 'row'), w = el('div', 'sw caras'); row.append(el('span', '', 'Cabezón')); for (const c of cabezas) { const b = el('button', 't'), i = el('img'); i.src = c.png; i.alt = ''; b.setAttribute('aria-label', 'Usar el cabezón ' + c.name); b.append(i); b.onclick = async () => { const d = draft; try { const u = await pegatina(await deDatos(c.png)); if (draft !== d) return; d.img = u; d.base = 0; if (!$('en').value || $('en').value === d.n && !mine.some(p => p.id === d.id)) { d.n = c.name.slice(0, 12); $('en').value = d.n; } redo(); $('warn').textContent = ''; } catch { $('warn').textContent = 'No he podido leer ese cabezón.'; } }; w.append(b); } row.append(w); h.prepend(row); }
    h.append(el('p', '', draft.img ? 'Tu imagen solo se guarda en este móvil y no viaja en el código.' : suya ? 'También puedes ponerle una imagen tuya.' : draft.base ? 'Pelo, ropa y detalles solo se ven en el tipo Persona.' : cabezas.length ? 'Toca un cabezón de DANZPORTER o pon otra imagen.' : 'Puedes usar tu cabezón de DANZPORTER o cualquier dibujo.')); }
  if (tab === 'Frases') for (const [k, l] of [['go', 'Al salir'], ['kill', 'Al derribar'], ['die', 'Al caer']]) { const row = el('label', 'row'); row.append(el('span', '', l)); const i = el('input'); i.id = 'f-' + k; i.maxLength = 30; i.value = draft[k]; i.oninput = () => draft[k] = i.value; row.append(i); h.append(row); }
  if (tab === 'Frases') grabadora(h, el);
  if (tab === 'Código') { h.append(el('p', '', 'Copia este código para pasar tu personaje, o pega aquí el de otra persona.')); const c = el('textarea'); c.id = 'code'; c.rows = 3; c.value = aCodigo(limpia({ ...draft, n: $('en').value })); const two = el('div', 'two'), cp = el('button', '', 'Copiar'), ad = el('button', '', 'Usar este código'); cp.onclick = async () => { try { await navigator.clipboard.writeText(c.value); cp.textContent = 'Copiado'; } catch { c.select(); cp.textContent = 'Cópialo a mano'; } }; ad.onclick = () => { const p = deCodigo(c.value); if (!p) { $('warn').textContent = 'Ese código no es válido. Cópialo entero, desde MB1.'; return; } edit(p, true); $('warn').textContent = 'Es ' + p.n + '. Pulsa Guardar para quedártelo.'; }; two.append(cp, ad); h.append(c, two); }
}
const deDatos = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); c.toBlob(b => b ? ok(b) : no(), 'image/png'); }; i.onerror = no; i.src = u; });
// Graba la frase de derribar: tres segundos como mucho. Se guarda aquí al dar a Guardar
let graba = null; const calla = () => { if (graba) { const g = graba; graba = null; clearTimeout(g.t); if (g.m.state !== 'inactive') g.m.stop(); g.s.getTracks().forEach(t => t.stop()); } };
function grabadora(h, el) {
  const row = el('div', 'row'), w = el('div', 'sw t'), b = el('button', 'rec', draft.clip ? 'Grabar otra vez' : 'Grabar con mi voz'), d = draft; row.append(el('span', '', 'Tu voz'), w); w.append(b); h.append(row, el('p', '', 'Suena cuando derribas a alguien. Tres segundos como mucho. Solo se guarda en este móvil.'));
  if (draft.clip) { const o = el('button', '', 'Oír'), q = el('button', '', 'Quitar'); o.onclick = () => habla(d.clip); q.onclick = () => { delete d.clip; redo(); }; w.append(o, q); }
  b.onclick = async () => {
    if (graba) return calla(); $('warn').textContent = ''; let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { $('warn').textContent = 'No hay permiso para usar el micrófono en esta página.'; return; }
    if (draft !== d || state !== 'edit' || typeof MediaRecorder === 'undefined') { s.getTracks().forEach(t => t.stop()); return; } const m = new MediaRecorder(s, { audioBitsPerSecond: 32000 }), l = [];
    m.ondataavailable = e => l.push(e.data); m.onstop = () => { s.getTracks().forEach(t => t.stop()); const f = new FileReader(); f.onload = () => { if (draft !== d) return; const u = String(f.result).replace(/^data:(audio|video)\/(\w+)[^,]*,/, 'data:audio/$2;base64,'); if (/^data:audio\//.test(u) && u.length > 400 && u.length < 90000) { d.clip = u; redo(); habla(u); } else { redo(); $('warn').textContent = 'No se ha grabado nada. Prueba otra vez.'; } }; f.readAsDataURL(new Blob(l, { type: m.mimeType })); };
    m.start(); graba = { m, s, t: setTimeout(calla, 3000) }; b.textContent = 'Parar'; b.classList.add('on');
  };
}
$('tabs').innerHTML = Object.keys(TABS).map(k => `<button>${k}</button>`).join(''); for (const b of $('tabs').children) b.onclick = () => { tab = b.textContent; redo(); };
$('en').oninput = () => draft.n = $('en').value; $('rnd').onclick = () => { const o = azar(); draft = { ...o, id: draft.id, n: $('en').value || o.n, ...(draft.img ? { img: draft.img, base: 0 } : {}), ...(draft.clip ? { clip: draft.clip } : {}) }; $('en').value = draft.n; redo(); }; $('back').onclick = dejaEditor;
$('save').onclick = () => {
  const p = limpia(draft), i = mine.findIndex(q => q.id === p.id); if (i < 0 && mine.length >= 12) { $('warn').textContent = 'Ya tienes 12. Borra uno para guardar otro.'; return; }
  const antes = [mine.slice(), { ...imgs }, { ...voces }]; if (draft.img) imgs[p.id] = draft.img; else delete imgs[p.id]; if (draft.clip) voces[p.id] = draft.clip; else delete voces[p.id]; conImg(p); i < 0 ? mine.unshift(p) : mine[i] = p;
  if (!guardaMios()) { [mine, imgs, voces] = antes; guardaMios(); $('warn').textContent = LLENO; return; } who = p.id; menu();
};
const guardaMios = () => [mem.set('mine', mine.map(({ img, ...q }) => q)), mem.set('voces', voces), mem.set('imgs', imgs)].every(Boolean);
$('del').onclick = () => { if ($('del').dataset.sure !== draft.id) { $('del').dataset.sure = draft.id; $('warn').textContent = 'Pulsa Borrar otra vez para confirmar.'; return; } mine = mine.filter(p => p.id !== draft.id); delete imgs[draft.id]; delete voces[draft.id]; mem.set('voces', voces); mem.set('imgs', imgs); mem.set('mine', mine.map(({ img, ...q }) => q)); if (!copaVale(copa)) { copa = null; mem.set('copa', copa); } who = 'juanfranela'; menu(); };
$('dif').innerHTML = Object.keys(LEVEL).map(k => `<button data-k="${k}">${LEVEL[k].n}</button>`).join(''); const dif = () => { for (const b of $('dif').children) b.setAttribute('aria-pressed', b.dataset.k === level); }; for (const b of $('dif').children) b.onclick = () => { level = b.dataset.k; mem.set('level', level); dif(); }; dif();
// Lo que ve cada reto: la partida y sus herramientas
const GB = {
  get tanks() { return tanks; }, get me() { return me; }, get now() { return now; }, get t() { return now - t0; }, get cnt() { return cnt; }, get mis() { return mis; }, get score() { return score; }, get shells() { return shells; }, get view() { return view; },
  S: 0, CP: 0, extra: 0, guia: null, rnd, pick, pushOut, ground, sees, say, num, burst, bit, tone, snd, mix: a => a.slice().sort(() => Math.random() - .5), shake(v) { shake = Math.max(shake, v); },
  pon(...l) { for (const o of l) { scene.add(o); cosas.push(o); } }, quita(o) { scene.remove(o); }, fin(ok, por) { if (state === 'play') finish(ok, por); }, impacta(i) { const s = shells[i]; shells.splice(i, 1); impact(s); },
  feed(t, ms = 4500) { const e = document.createElement('div'); e.className = 'a'; e.textContent = t; $('feed').append(e); while ($('feed').children.length > 3) $('feed').firstChild.remove(); setTimeout(() => e.remove(), ms); },
  crea(p, L, team, o) { const t = new Tank(p, L || (o.fijo ? null : serie(p.tank)), team, o.slot ?? tanks.length, false, o.jefe || null, o); tanks.push(t); return t; }, barre() { tanks = tanks.filter(t => { if (t.unico && t.dead) { t.remove(); return false; } return true; }); },
  elige() { if (mis.tipo === 'libre') { this.olas0 ??= mem.get('olas', 0); mem.set('olas', Math.max(this.olas0, cnt.oleadas || 0)); } const l = RETOS.oleadas.MEJORA.slice().sort(() => Math.random() - .5).slice(0, 3), h = $('elb'); h.textContent = ''; $('elt').textContent = 'Oleada ' + this.ola + ' superada'; for (const [n, d, f] of l) { const b = document.createElement('button'), e = document.createElement('span'); e.textContent = d; b.append(n, e); b.onclick = () => { f(me, G); me.hp = Math.min(me.hp, me.d.hp); snd.heal(); resume(); }; h.append(b); } state = 'elige'; Object.assign(inp, { x: 0, y: 0, fire: false }); joyEnd(); looks.clear(); if (engG) engG.gain.value = 0; if (document.pointerLockElement) document.exitPointerLock(); screen('elige'); }
};
function start(m) {
  const otra = state === 'end' && !m; aviso1 = quieto = 0; clear(); mis = m && m.k ? m : null; cnt = {}; const plan = mis ? RETOS[mis.k].plan : undefined; goTo(mis ? mis.sitio : otra ? world.k : sitio(), plan); R = mis ? RETOS[mis.k] : null; G = mis ? Object.create(GB) : null; luz();
  if (show) { show.remove(); show = null; } audio(); cache2 = {}; score = [0, 0]; clock = mis ? mis.s + (mis.k === 'aguanta' ? 20 : mis.k === 'defiende' ? 5 : 0) : TIME; owner = -1; lastPlate = -2; hurt = 0; view.dist = 0; Object.assign(inp, { x: 0, y: 0, fire: false, abl: false });
  // Reparto sin repetir piloto: los tuyos y los del colectivo van en tu equipo; enfrente, cualquiera
  const p = viste(byId(mis && (mis.pil || mis.ep) || who)), mix = GB.mix, gente = mix([...mine, ...EQUIPO]).filter(q => q.id !== p.id), T = (q, team, slot, L) => new Tank(q, L || mezcla(q.tank), team, slot), fiesta = q => Math.random() < .25 && EPIS[q.id] ? gala(q) : q;
  tips = mem.get('rec', { n: 0 }).n < 3 ? 0 : 3; t0 = now; mstep = 0; evN = 20; evLast = -1; lock = null; inp.tap = -9; me = null; me = new Tank(p, mis && mis.tanque ? serie(mis.tanque) : load, 0, 1, true); tanks = [me]; $('yo').replaceChildren(carita(p));
  if (mis) {
    const ene = mis.rival ? [] : mis.foes.filter(f => f !== p.id).map(byId).filter(Boolean), malos = new Set([...ene.map(q => q.id), mis.jefe && mis.jefe[0]]), am = [...(mis.by && mis.by !== p.id ? [byId(mis.by)] : []), ...gente].filter((q, i, a) => a.indexOf(q) === i && !malos.has(q.id));
    for (let i = 0; i < mis.pals && am[i]; i++) tanks.push(T(am[i], 0, i * 2, serie(am[i].tank))); ene.forEach((q, i) => tanks.push(T(q, 1, mis.jefe ? i * 2 : mis.k === 'duelo' ? 1 : i, serie(q.tank)))); if (mis.rival) tanks.push(new Tank(mis.rival.p, mis.rival.L, 1, 1, false, null)); if (mis.jefe) { const q = byId(mis.jefe[0]); tanks.push(new Tank(q, kit(mis.jefe[3] || q.tank), 1, 1, false, mis.jefe)); }
    if (mis.gente) for (const q of mis.gente) { if (q.yo) { me.slot = q.slot; me.n = q.n; me.spawn(); } else tanks.push(Object.assign(new Tank(q.p, q.L, q.team, q.slot, false, null, { due: q.due, ...(q.red ? { red: 1, cerebro: 'red', espera: 1e9 } : {}) }), { n: q.n })); }
    if (mis.mod === 'mini') for (const t of tanks) if (!t.fijo) t.d.speed *= 1.12; if (R.ini) R.ini(G); if (G.reloj) clock = G.reloj;
  } else { const am = gente.slice(0, 2), re = mix(all()).filter(q => q.id !== p.id && !am.includes(q)); tanks.push(T(fiesta(am[0]), 0, 0), T(fiesta(am[1]), 0, 2), T(fiesta(re[0]), 1, 0), T(fiesta(re[1]), 1, 1), T(fiesta(re[2]), 1, 2)); }
  state = 'play'; screen('play'); $('hud').hidden = false; $('fire').style.visibility = R && R.sinTiros ? 'hidden' : ''; $('ret').style.visibility = R && R.sinTiros ? 'hidden' : ''; say(R ? R.grito : '¡Al plato!', 2); me.say(p.go, true); if (world.trampa && !(R && R.sinTrampa) && !(vistas & 1 << Object.keys(ESCENA).indexOf(world.k))) { vistas |= 1 << Object.keys(ESCENA).indexOf(world.k); mem.set('trampas', vistas); aviso1 = 2.6; } if (!touch) grab();
}
// Estrellas: una por ganar y dos según el tipo de reto. Devuelve cuántas y lo que falta
function puntua() {
  const d = me.deaths, k = R.tres || (mis.k === 'duelo' ? 'duelo' : ''), pc = G.pc ? G.pc[0] / (G.pc[0] + G.pc[1] || 1) : 0, L = { vidas: [[d < 2, 'cae una vez como mucho'], [d < 1, 'no caigas ni una vez']], caidas: [[d < 2, 'cae una vez como mucho'], [d < 1, 'no caigas']], pct: [[pc > .55, 'pasa del 55 % de lo pintado'], [pc > .65, 'pasa del 65 %']], goles: [[G.go && G.go[1] < 2, 'recibe un gol como mucho'], [G.go && !G.go[1], 'deja tu portería a cero']], duelo: [[d < 2, 'cae una vez como mucho'], [me.beats > 3, 'acierta 4 disparos a compás']], '': [[d < 3, 'cae dos veces como mucho'], [me.beats > 3, 'acierta 4 disparos a compás']] }[k];
  return [1 + L.filter(x => x[0]).length, L.filter(x => !x[0]).map(x => x[1])];
}
let destino = menu, vistas = mem.get('trampas', 0) | 0, aviso1 = 0;
function finish(ok, por) {
  state = 'end'; if (document.pointerLockElement) document.exitPointerLock(); if (engG) engG.gain.value = 0; const a = Math.floor(score[0]), b = Math.floor(score[1]), w = mis ? ok : score[0] > score[1], tipo = mis ? mis.tipo : 'batalla', cap = tipo === 'camp' || tipo === 'ep', r = mem.get('rec', { w: 0, n: 0, k: 0 }), rec = me.kills > r.k, gana = []; let nota = 0, falta = [], cabe = true;
  if (!mis) mem.set('rec', { w: r.w + (w ? 1 : 0), n: r.n + 1, k: Math.max(r.k, me.kills) });
  $('ef').replaceChildren(carita(me.p, 'xl' + (w ? '' : ' ko'))); $('et').textContent = w ? mis ? cap ? '¡Misión cumplida!' : '¡Has ganado!' : '¡Os coméis la tarta!' : 'PARTY OVER';
  let txt = mis ? w ? '' : por || 'Se acabó el tiempo. ' + META[mis.k](mis.q) + '.' : `${Math.min(a, 100)} a ${Math.min(b, 100)}. ` + (rec && me.kills ? `Récord tuyo: ${me.kills} tanques.` : w ? 'El plato es vuestro.' : 'La revancha se sirve caliente.') + (me.beats ? ` Disparos a compás: ${me.beats}.` : '');
  if (cap && ok) {
    [nota, falta] = puntua(); const antes = own(), listo = mis.ep && acabado(mis.ep); if (mis.ep) { const e = eps[mis.ep] = Array.isArray(eps[mis.ep]) ? eps[mis.ep].slice() : []; for (let j = 0; j < mis.i; j++) e[j] = e[j] || 0; e[mis.i] = Math.max(e[mis.i] || 0, nota); cabe = mem.set('eps', eps); } else { done[mis.i] = Math.max(done[mis.i] || 0, nota); cabe = mem.set('done', done); }
    for (const g of own()) if (!antes.has(g)) { const [t, k] = piezaDe(g); gana.push(t + ': ' + k); } if (mis.ep && !listo && acabado(mis.ep)) { const q = byId(mis.ep); trajes[mis.ep] = 1; mem.set('trajes', trajes); gana.push('Disfraz: ' + (q.traje ? q.traje.n : q.n + ' dorado')); txt = '¡Episodio completo! El disfraz ya está puesto. '; } if (falta.length) txt += 'Más estrellas: ' + falta.join(' y ') + '.'; if (!cabe) txt = 'No se ha podido guardar. ' + LLENO;
  }
  if (tipo === 'libre' && mis.k === 'oleadas') { const n = cnt.oleadas || 0, m = G.olas0 ?? mem.get('olas', 0); $('et').textContent = n > m && n ? '¡Récord!' : 'PARTY OVER'; txt = 'Has superado ' + n + (n === 1 ? ' oleada.' : ' oleadas.') + (n > m ? '' : ' Tu récord: ' + m + '.'); if (n > m) mem.set('olas', n); }
  if (tipo === 'red') { RED.acaba(ok); if (ok) txt = mis.gente && !mis.vs ? '¡Victoria de tu equipo!' : 'Duelo ganado a ' + (mis.vs || mis.rival.p.n) + '.'; }
  if (tipo === 'diario') txt = apunta(ok) + txt;
  if (tipo === 'copa' && copa) { if (ok) { const l = copa.l[copa.r], s = ['yo']; for (let i = 2; i < l.length; i += 2) s.push(l[i + (Math.random() < .5 ? 0 : 1)]); if (copa.r === 2) { const n = mem.get('copas', 0) + 1; mem.set('copas', n); copa = null; $('et').textContent = '¡CAMPEÓN!'; txt = 'La copa es tuya. Ya tienes ' + n + '.'; gana.push('Copa Merendola'); } else { copa = { ...copa, r: copa.r + 1, l: [...copa.l, s] }; txt = 'Pasas a ' + ['', 'la semifinal', 'la final'][copa.r] + '.'; } } else { copa = null; txt = 'Eliminado del torneo.'; } mem.set('copa', copa); }
  $('es').textContent = txt; const eg = $('eg'); eg.hidden = !(cap && ok) && !gana.length; eg.innerHTML = (nota ? stars(nota) : '') + '<div></div>'; for (const g of gana) { const e = document.createElement('b'); e.textContent = g; eg.lastChild.append(e); }
  const sig = cap && ok && lista(mis.ep)[mis.i + 1]; $('en2').hidden = !sig && !(tipo === 'copa' && copa); $('en2').textContent = tipo === 'copa' ? 'Siguiente ronda' : 'Siguiente misión'; $('ec').hidden = tipo !== 'diario'; $('ea').hidden = tipo === 'copa' || tipo === 'red'; $('ea').textContent = !mis ? 'Otra ronda' : ok ? 'Repetir' : 'Reintentar'; $('ea').className = $('en2').hidden ? 'go' : ''; $('em').textContent = cap ? mis.ep ? 'Episodio' : 'Misiones' : tipo === 'red' ? 'Volver a la sala' : mis ? 'Modos' : 'Menú';
  const ep = mis && mis.ep || '', i = mis ? mis.i : 0; destino = tipo === 'red' ? () => { clear(); me = null; mis = null; RED.sala ? sala() : modes(); } : cap ? sg => { clear(); me = null; mis = null; story(sg ? i + 1 : i, ep); } : mis ? () => { clear(); me = null; mis = null; modes(); } : menu;
  const fila = tanks.filter(t => !t.fijo && !(t.unico && t.team)).slice(0, 7); $('etb').innerHTML = '<tr><th>Piloto</th><th>Tanques</th><th>Bailes</th><th>Plato</th></tr>'; for (const t of fila.sort((p, q) => p.team - q.team || q.kills - p.kills)) { const tr = $('etb').insertRow(); tr.className = 't' + t.team + (t.human ? ' y' : ''); for (const v of [t.p.n, t.kills, t.danced, Math.round(t.held) + ' s']) tr.insertCell().textContent = v; tr.cells[0].prepend(carita(t.p)); } $('etb').hidden = !!mis && !CLASICO.has(mis.k);
  $('msg').style.opacity = $('hurt').style.opacity = $('from').style.opacity = 0; $('guia').hidden = true; nums.forEach(n => n.e.remove()); nums.length = 0; setTimeout(() => { if (state === 'end') screen('end'); }, 700); w ? snd.win() : snd.lose();
}
function pause() { if (state !== 'play') return; if (!enRed() || document.hidden) state = 'pause'; inp.fire = false; screen('pause'); if (engG) engG.gain.value = 0; if (document.pointerLockElement) document.exitPointerLock(); $('how').textContent = (mis ? meta(mis) + '. ' + (mis.mod ? LOCO[mis.mod] + ' ' : '') : '') + (touch ? 'Izquierda: conducir. Derecha: arrastra para apuntar y pulsa la mira roja para disparar. Pulsa justo cuando el aro se cierra sobre la mira y pegas un 25 % más; cuatro seguidos adelantan tu especial. Para el tanque sobre el plato de un rival caído y baila: 3 puntos y vida. La estrella es tu especial. Por detrás haces más daño, y la lechuga te esconde.' : 'WASD para conducir, ratón para apuntar, clic para disparar y E para el especial. Dispara justo cuando el aro se cierra sobre la mira y pegas un 25 % más. Para sobre el plato de un rival caído y baila: 3 puntos y vida. Por detrás haces más daño, y la lechuga te esconde.'); }
const resume = () => { if (!['play', 'pause', 'elige'].includes(state)) return; audio(); state = 'play'; screen('play'); $('hud').hidden = false; last = performance.now(); if (!touch) grab(); };
let gfx = mem.get('gfx', 'auto'); const GFX = { auto: 'automático', fluido: 'fluido', bonito: 'bonito' }; function setGfx() { $('gfx').textContent = 'Gráficos: ' + GFX[gfx]; const pobre = SINGPU && gfx === 'auto'; quality = pobre ? .5 : Math.min(devicePixelRatio || 1, gfx === 'fluido' ? 1 : 1.75); sun.castShadow = gfx !== 'fluido' && !pobre; ren.setPixelRatio(quality); size(); } if (!GFX[gfx]) gfx = 'auto'; setGfx(); $('gfx').onclick = () => { const k = Object.keys(GFX); gfx = k[(k.indexOf(gfx) + 1) % 3]; mem.set('gfx', gfx); setGfx(); };
const sndText = () => $('snd').textContent = mute ? 'Poner sonido' : 'Quitar sonido'; sndText();
$('ec').onclick = () => comparte($('ec')); $('ea').onclick = () => start(mis); $('en2').onclick = () => destino(true); $('em').onclick = () => destino(false); $('quit').onclick = () => { if (mis && mis.tipo === 'red') { RED.abandona(); clear(); me = null; mis = null; sala(); } else menu(); }; $('bp').onclick = pause; $('res').onclick = resume; $('snd').onclick = () => { mute = !mute; mem.set('mute', mute); if (out) out.gain.value = mute ? 0 : .5; sndText(); };
$('fs').onclick = async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch { $('fs').textContent = 'No disponible aquí'; } };
// En directo la partida no espera: al volver a la app se sigue sin tocar nada
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (state === 'pause' && enRed()) resume(); });

// ---------- Controles ----------
function grab() { try { const p = $('stage').requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch {} }
let locked = false; document.addEventListener('pointerlockchange', () => { const l = !!document.pointerLockElement; if (locked && !l) pause(); locked = l; });
const look = (dx, dy, k) => { view.yaw -= dx * k; view.pitch = clamp(view.pitch - dy * k * .7, -.55, .2); view.idle = 0; }, LK = () => 3.6 / Math.max(420, Math.min(W, 900));
let joy = null; const looks = new Map(), J = $('joy'), stick = J.firstElementChild;
function joyMove(e) { const dx = e.clientX - joy.x, dy = e.clientY - joy.y, d = Math.hypot(dx, dy), k = Math.min(d, 46) / (d || 1); stick.style.transform = `translate(${dx * k}px,${dy * k}px)`; inp.x = dx * k / 46; inp.y = -dy * k / 46; }
function joyEnd() { joy = null; inp.x = inp.y = 0; stick.style.transform = ''; J.style.left = J.style.top = ''; }
$('stage').addEventListener('pointerdown', e => {
  if (state !== 'play') return; const t = e.pointerType !== 'mouse'; if (t !== touch) { touch = t; mode(); }
  if (!t) { if (!document.pointerLockElement) grab(); if (e.button === 0) { inp.fire = true; inp.tap = now; } if (e.button === 2) inp.abl = true; return; }
  if (e.clientX < W * .45 && !joy) { joy = { id: e.pointerId, x: e.clientX, y: e.clientY }; J.style.left = e.clientX + 'px'; J.style.top = e.clientY + 'px'; } else looks.set(e.pointerId, [e.clientX, e.clientY]);
});
$('fire').addEventListener('pointerdown', e => { if (state !== 'play') return; inp.fire = true; inp.tap = now; inp.fid = e.pointerId; looks.set(e.pointerId, [e.clientX, e.clientY]); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); });
$('abl').addEventListener('pointerdown', () => { if (me && !me.dead) inp.abl = true; });
addEventListener('pointermove', e => { if (state !== 'play') return; if (joy && e.pointerId === joy.id) return joyMove(e); const l = looks.get(e.pointerId); if (l) { look(e.clientX - l[0], e.clientY - l[1], LK()); l[0] = e.clientX; l[1] = e.clientY; } else if (e.pointerType === 'mouse') look(e.movementX, e.movementY, .0024); });
const up = e => { if (joy && e.pointerId === joy.id) joyEnd(); looks.delete(e.pointerId); if (e.pointerId === inp.fid || e.pointerType === 'mouse') { inp.fire = false; inp.fid = null; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { keys.clear(); joyEnd(); looks.clear(); Object.assign(inp, { x: 0, y: 0, fire: false }); });
const keys = new Set(), has = (...k) => k.some(x => keys.has(x)) ? 1 : 0;
addEventListener('keydown', e => { if (e.code === 'KeyP' || e.code === 'Escape') { if (state === 'play') pause(); else if (state === 'pause' && e.code === 'KeyP') resume(); return; } if (state !== 'play') return; if (/^(Key[WASDEQ]|Arrow|Space)/.test(e.code)) { e.preventDefault(); if (touch) { touch = false; mode(); } } keys.add(e.code); if (e.code === 'KeyE' && !e.repeat && !me.dead) inp.abl = true; if (e.code === 'Space' && !e.repeat) { inp.fire = true; inp.tap = now; } move(); });
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') inp.fire = false; if (state === 'play' && !joy) move(); });
function move() { inp.x = has('KeyD') - has('KeyA'); inp.y = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'); }

// ---------- Bucle ----------
let last = performance.now(), slow = 0, frames = 0, pesado = SINGPU;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000;
  // Si dibujar cuesta mucho, en los menús se dibuja solo dos veces por segundo para que los botones respondan
  if (pesado && gfx === 'auto' && state !== 'play' && raw < .5) return;
  const dt = clamp(raw, .001, .05); last = t; draw(dt);
  // En automático, baja la calidad si el móvil va justo. Los parones sueltos (cambiar de app) no cuentan
  if (gfx !== 'auto' || state !== 'play' || raw > 2) return;
  slow += raw;
  if (++frames < 90 && slow < 6) return;
  const media = slow / frames, suelo = media > .1 ? .5 : .8; slow = frames = 0; pesado = SINGPU || media > .1;
  if (media > .024) { if (quality > suelo) { quality = Math.max(suelo, quality * .78); ren.setPixelRatio(quality); size(); } else if (sun.castShadow) sun.castShadow = false; }
}
let tickN = 0; ren.shadowMap.autoUpdate = false;
function draw(dt) {
  if (state === 'play') { const k = has('ArrowLeft') - has('ArrowRight'); if (k) { view.yaw += k * 1.9 * dt; view.idle = 0; } step(dt); if (engG) { eng.frequency.value = 42 + Math.abs(me.v) * 5; engG.gain.value = me.dead ? 0 : .05 + Math.abs(me.v) * .004; } music(); }
  if (FUERA.has(state)) { now += dt; show.t += dt; show.joy = Math.max(0, show.joy - dt); show.pose(dt); }
  if (state !== 'pause') { effects(dt); if (!FUERA.has(state)) for (const t of tanks) if (!t.dead) t.pose(dt); }
  camera(dt); if (!FUERA.has(state) && state !== 'pause') hud(dt); if (sun.castShadow) ren.shadowMap.needsUpdate = ++tickN % 2 === 0 || state !== 'play'; ren.render(scene, cam);
}
self.merendola = { RED, sala, conecta(abre, salir, mas = {}) { RED.abre = abre; if (Array.isArray(mas.cabezas)) cabezas = mas.cabezas.filter(c => c && typeof c.png === 'string' && c.png.startsWith('data:image/png') && typeof c.name === 'string').slice(-24).reverse(); if (typeof mas.enlace === 'string') enlace = mas.enlace; if (state === 'edit') editor(); if (typeof mas.invita === 'function') manda = mas.invita; if (mas.turno) { RED.turno = mas.turno; avisa = mas.aviso; } $('toamigo').hidden = !abre; if (salir) { $('casa').hidden = false; $('casa').onclick = salir; } if (state === 'modes') modes(); if (abre && mas.codigo) { RED.une(mas.codigo, true); sala(); } }, para() { if (RED.sala) RED.deja(); pause(); },
  // Atrás del móvil, un paso cada vez. Devuelve false si ya no queda nada que cerrar
  atras() { if (!$('pause').hidden) $('quit').click(); else if (state === 'play') pause(); else if (state === 'end') destino(false); else if (state === 'sala') $('rdvolver').click(); else if (state === 'elige') return true; else if (state === 'menu') return false; else if (state === 'edit') dejaEditor(); else menu(); return true; },
  delDia, hoy, music, get diario() { return diario; }, set diario(v) { diario = v; }, get cabezas() { return cabezas; },  get G() { return G; }, get R() { return R; }, modes, setModo(k) { modo = k; modes(); }, get copa() { return copa; }, get eps() { return eps; }, set eps(v) { eps = v; }, aFicha, deFicha, byId,  edit, get ev() { return { ev, evN, dishes, lock, t0, now, mine }; }, setEv(k) { evLast = -1; evN = 0; ev = { k, l: EVENT[k].s, on: false }; }, BEAT, step, draw, view, inp, ren, get s() { return { state, tanks, score, clock, me, shells, owner }; }, start(m) { clear(); start(m); }, menu, story, shop, goTo, own, get mis() { return mis; }, get cnt() { return cnt; }, set done(v) { done = v; }, get done() { return done; }, get load() { return load; }, get world() { return world; }, stop() { requestAnimationFrame = () => {}; }, level(l) { level = l; } };
menu(); draw(.016); $('load').hidden = true; requestAnimationFrame(frame);
}
