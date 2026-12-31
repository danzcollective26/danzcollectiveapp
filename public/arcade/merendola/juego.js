// Merendola Blindada: reglas, máquina rival, controles y pantalla.
'use strict';
{
const $ = i => document.getElementById(i), { clamp, lerp } = T3.MathUtils, rnd = (a = 1, b = 0) => b + Math.random() * (a - b), pick = a => a[Math.random() * a.length | 0];
// Cuánto pega la máquina. En partida libre, desde Picante pega entero
const pega = () => mis ? LEVEL[mis.lv].dmg : { facil: .6, medio: .85 }[level] || 1;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), toward = (a, b, m) => a + clamp(wrap(b - a), -m, m);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem('merendola.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('merendola.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const LLENO = 'No queda sitio en este móvil. Borra una foto o una voz de tus personajes y vuelve a probar.';

const TIME = 180, GOAL = 100, KILL = 3, HOLD = .95, DANCE = 3, BEAT = .68;
// La Batalla tiene sus puntos: bailar sobre el plato de un caído es lo que más vale. Las misiones guardan los de siempre
let nueva = true, tope = GOAL;
const PTS = { kill: 1, dance: 3, hold: 1.2 }, AGUANTE = 5, TURNO = 17, CERCO = { facil: 1, medio: 2, normal: 2, fuerte: 2, dificil: 3 };
// Adónde se va el plato en cada sitio, a la misma distancia de las dos bases (y al otro lado, en espejo)
const ZONAS = { picnic: [33, 0, 9], cocina: [26, 0, 9], juguetes: [29, -1, 9], estudio: [17, -14, 8.5], club: [0, 23, 9], furgoneta: [19, 0, 7] };
const LEVEL = { facil: { n: 'Fácil', compas: .13, beat: .15, err: .17, wait: 1.1, dmg: .6 }, medio: { n: 'Normal', compas: .115, beat: .33, err: .11, wait: .66, dmg: .82 }, normal: { n: 'Picante', compas: .1, beat: .35, err: .095, wait: .6, dmg: .85 }, fuerte: { n: 'Muy picante', compas: .09, beat: .52, err: .06, wait: .34, dmg: .94 }, dificil: { n: 'Difícil', compas: .08, beat: .6, err: .045, wait: .25, dmg: 1 } };

// «Difícil» es solo para el torneo: no se elige
const NIVELES = Object.keys(LEVEL).filter(k => k !== 'dificil');
// ---------- Escena ----------
const ren = new T3.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
let quality = Math.min(devicePixelRatio || 1, 1.75);
// Sin tarjeta gráfica (o con el navegador dibujando por software) cada fotograma tarda muchísimo: modo ligero
const SINGPU = (() => { try { const gl = ren.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { return false; } })();
ren.setPixelRatio(quality); ren.shadowMap.enabled = true; ren.shadowMap.type = T3.PCFShadowMap;
const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(60, 1, .3, 420);
const cielo = new T3.HemisphereLight('#ffffff', '#f3dcc0', .46), SOL = new T3.Vector3(-26, 46, -20); scene.add(cielo);
const sun = new T3.DirectionalLight('#fff3df', .56); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0012; sun.shadow.normalBias = .16;
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 5, far: 120 }); scene.add(sun, sun.target);
let world = buildWorld(scene, 'picnic'); const alumbra = () => { const [c, s, i, d, k, p] = LUZ[world.k]; cielo.color.set(c); cielo.groundColor.set(s); cielo.intensity = i; sun.color.set(d); sun.intensity = k; SOL.set(...p); }; alumbra();
let W = 1, H = 1;
let baja2 = 0; // píxeles que sube el horizonte en vertical: se ve más suelo sin tocar la puntería
function encuadra(p) { if (p === baja2) return; baja2 = p; if (p) cam.setViewOffset(W, H, 0, p, W, H); else cam.clearViewOffset(); }
function size() { encuadra(0); W = innerWidth; H = innerHeight; ren.setSize(W, H, false); cam.aspect = W / H; cam.fov = clamp(2 * Math.atan(Math.tan(.47) / cam.aspect) * 57.3, 56, 80); cam.updateProjectionMatrix(); parada = false; }
let parada = false; addEventListener('resize', size); size();

// ---------- Sonido ----------
// Tres mandos: música, efectos y motor. Un compresor al final para que un momento con mucho ruido no sature
let ac = null, out, noise, eng, engG, canal = 'fx', sinMusica = mem.get('sinmusica', mem.get('mute', false)), sinEfectos = mem.get('sinefectos', mem.get('mute', false)); const bus = {}, NIVEL = { mus: 1.05, fx: .6, voz: 1 };
const volumen = () => { if (!ac) return; bus.mus.gain.value = sinMusica ? 0 : NIVEL.mus; bus.fx.gain.value = sinEfectos ? 0 : NIVEL.fx; bus.voz.gain.value = sinEfectos ? 0 : NIVEL.voz; };
function audio() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  try {
    ac = new (self.AudioContext || self.webkitAudioContext)(); out = ac.createDynamicsCompressor(); Object.entries({ threshold: -18, knee: 6, ratio: 12, attack: .002, release: .12 }).forEach(([k, v]) => out[k].value = v); const fin = ac.createGain(); fin.gain.value = .8; out.connect(fin); fin.connect(ac.destination);
    for (const k in NIVEL) { bus[k] = ac.createGain(); bus[k].connect(out); } volumen();
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    eng = ac.createOscillator(); eng.type = 'sawtooth'; const f = ac.createBiquadFilter(); f.frequency.value = 260; engG = ac.createGain(); engG.gain.value = 0; eng.connect(f); f.connect(engG); engG.connect(bus.fx); eng.start();
  } catch { ac = null; }
}
// De qué lado llega cada ruido, según hacia dónde se mira. Solo se nota con auriculares
let pan = 0; const lado = p => state !== 'play' || !me || p === me ? 0 : -Math.sin(wrap(Math.atan2(p.x - cam.position.x, p.z - cam.position.z) - view.yaw)) * .7, desde = (p, f) => { pan = p && p.x !== undefined ? lado(p) : 0; f(); pan = 0; };
const sale = g => { if (Math.abs(pan) > .06 && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -.7, .7); g.connect(p); p.connect(bus[canal]); } else g.connect(bus[canal]); };
function tone(f0, f1, t, vol = .2, type = 'triangle', at = 0) { if (!ac) return; const n = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), n + t); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g); sale(g); o.start(n); o.stop(n + t + .02); }
function puff(freq, t, vol = .3, at = 0) { if (!ac) return; const n = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, n); f.frequency.exponentialRampToValueAtTime(80, n + t); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + t); s.connect(f); f.connect(g); sale(g); s.start(n, Math.random() * .9); s.stop(n + t); }
// Ruido por encima de una frecuencia (platos), dentro de una franja (chasquidos) o que sube (antes del DROP)
function soplo(tipo, f0, f1, t, vol, at = 0, crece) { if (!ac) return; const n = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = tipo; f.Q.value = tipo === 'bandpass' ? .8 : .5; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + t); g.gain.setValueAtTime(crece ? .001 : vol, n); g.gain.exponentialRampToValueAtTime(crece ? vol : .001, n + t); s.connect(f); f.connect(g); sale(g); s.start(n, Math.random() * .9); s.stop(n + t); }
// Mientras suena una voz, la música baja
const baja = s => { if (sinMusica) return; const g = bus.mus.gain, n = ac.currentTime; g.cancelScheduledValues(n); g.setTargetAtTime(NIVEL.mus * .4, n, .04); g.setTargetAtTime(NIVEL.mus, n + s, .2); };
// Frase grabada por la persona: vive en este móvil
const clips = {}; async function habla(u) { audio(); if (!ac) return; try { const b = clips[u.length + u.slice(-24)] ??= await ac.decodeAudioData(Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer), s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = 1.3; s.connect(g); g.connect(bus.voz); s.start(); baja(b.duration); return b.duration; } catch { return 0; } }
const near = p => me ? clamp(1.1 - Math.hypot(p.x - me.x, p.z - me.z) / 55, .08, 1) : .3;
const snd = {
  // Cada disparo y cada golpe suenan un poco distintos; el acierto a compás, siempre igual
  shot: (t, v = near(t)) => desde(t, () => { const k = rnd(1.06, .94), gordo = t.d.dmg > 40; v *= rnd(1.1, .9); tone((120 + 9000 / (t.d.dmg + 14)) * .9 * k, 60, .16, .4 * v); puff(1800 * k, .16, .35 * v); if (gordo) { soplo('bandpass', 2200, 900, .07, .5 * v); tone(400 * k, 150, .25, .22 * v); } }),
  boom: (p, k = 1, v = near(p)) => desde(p, () => { const q = rnd(1.06, .94); v *= rnd(1.1, .9); puff(900 * k * q, .45 * k, .6 * v); tone(140 * q, 34, .35 * k, .5 * v, 'sine'); soplo('bandpass', 2500, 800, .08, .6 * v); tone(420 * q, 180, .16, .22 * v); }),
  hit: v => tone(520, 180, .12, .3 * v, 'square'), acierto: ok => { const k = ok > 1 ? 1.5 : 1; tone(ok ? 1320 * k : 880, ok ? 1760 * k : 620, .07, .42, 'square'); if (ok) tone(1980 * k, 2640 * k, .12, .3, 'triangle', .05); }, clank: v => { const k = rnd(1.06, .94); tone(1500 * k, 900, .09, .18 * v, 'square'); tone(2300, 1500, .12, .1 * v); },
  pop: v => tone(300, 1100, .1, .3 * v, 'sine'), heal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .14, .2, 'triangle', i * .07)),
  // Murmullo propio: cuántas sílabas, a qué velocidad y con qué dibujo sale del nombre. Sube al entrar, acaba en nota larga al rematar y se desinfla al caer
  talk: (p, tipo) => { let h = 7; for (const c of p.id || 'x') h = h * 31 + c.charCodeAt(0) >>> 0; const Mu = MUSICA[world.k] || MUSICA.picnic, raiz = Mu.b.find(n => n) % 12, g0 = Math.round((69 + 12 * Math.log2(VOZ[p.voz] / 440) - raiz) / 4), nota = g => hz(raiz + 12 * Math.floor(g / 3) + [0, 4, 7][(g % 3 + 3) % 3]), vel = .06 + (h >>> 4) % 7 * .01, forma = (h >>> 8) % 4;
    if (tipo === 'cae') { const f = nota(g0 + 1); tone(f, f / 2, .5, .26, 'square'); tone(f * 1.01, f / 2, .5, .12, 'sawtooth'); return; }
    const n = tipo === 'remata' ? 4 : 3 + h % 5; for (let i = 0; i < n; i++) { const g = tipo === 'remata' ? [0, 1, 0, 2][i] : tipo === 'entra' ? i : [i, n - i, i % 2 * 2, pick([0, 1, 2])][forma], f = nota(g0 + g), larga = tipo === 'remata' && i === 3; tone(f, f * (larga ? 1 : rnd(1.05, .95)), larga ? .28 : vel * .92, .26, 'square', i * vel); } },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .2, .26, 'triangle', i * .13)), lose: () => [392, 370, 349, 262].forEach((f, i) => tone(f, f * .97, .32, .24, 'triangle', i * .26))
};
// Cada escenario tiene su base (MUSICA, en locales.js). Sigue el reloj de la partida, cuatro notas por pulso, así el compás es el mismo con o sin sonido.
// Forma A A B A: la tercera vuelta sube una cuarta. Con el compás encadenado entran más capas; en los menús solo queda el fondo
// Ocho vueltas de 32 notas: A A B A corte B B A. El último pulso de cada cuatro vueltas lleva relleno de caja
let mstep = 0, ultT = -1; const hz = n => 440 * 2 ** ((n - 69) / 12), VUELTA = 'AABACBBA';
function music() {
  const fuera = FUERA.has(state); if (!ac || sinMusica || state !== 'play' && !fuera && !(state === 'end' && fiesta && fiesta.w)) return; const S = BEAT / 4, here = (now - t0) / S, Mu = MUSICA[world.k] || MUSICA.picnic, capa = fuera ? 0 : baile || me.combo > 3 ? 3 : me.combo > 1 ? 2 : 1; if (mstep < here - 2) mstep = Math.ceil(here); if (!fuera) fondo();
  // El último baile: un compás solo de redoble y después todo dos semitonos arriba. El DROP: la base se quita, sube el ruido y cae
  if (!baile || state !== 'play') ultT = -1; else if (ultT < 0 || ultT > here + 40) ultT = Math.ceil(Math.max(mstep, here) / 4) * 4; const drop = ev && ev.k === 2 && ev.a !== undefined && state === 'play' ? ev.a / S : 0;
  canal = 'mus';
  while (mstep < here + 3) {
    const at = Math.max(0, (mstep - here) * S), i = mstep++, m = i % 16, fr = VUELTA[(i / 32 | 0) % 8], B = fr === 'B' && Mu.b2, corte = fr === 'C' && capa < 3, bombo = v => { tone(120, 45, .13, v, 'sine', at); tone(1100, 220, .03, v * .8, 'triangle', at); }, caja = v => { puff(2600, .11, v, at); soplo('bandpass', 1900, 1500, .06, v * .5, at); }, plato = (v, largo) => soplo('highpass', 7200, 7600, largo ? .13 : .04, v * 1.15, at);
    if (ultT >= 0 && i >= ultT && i < ultT + 16) { const q = i - ultT; caja(.1 + q * .016); if (q > 7) puff(2600, .08, .12 + q * .01, at + S / 2); continue; }
    if (drop && i >= drop - 17 && i < drop) { const q = i - (drop - 17); if (!q) soplo('bandpass', 400, 8000, 17 * S, .13, at, true); if (q % 2 === 0 || q > 8) caja(.03 + q * .009); if (m % 4 === 0) plato(.07); continue; }
    const cae = drop && i >= drop && i < drop + 8 / S, ult = ultT >= 0 && i >= ultT + 16; if (drop && i === Math.round(drop)) { tone(90, 30, .5, .6, 'sine', at); puff(3000, .5, .35, at); }
    if (capa) {
      if (Mu.r === 0) { if (i % 4 === 0) { if (i % 8) caja(.17); else bombo(.32); } if (i % 4 === 2) plato(.05); }
      if (Mu.r === 1) { if (m === 0 || m === 7 || m === 10) bombo(m ? .24 : .34); if (m === 4 || m === 12) caja(.22); if (i % 2 === 0) plato(m % 4 ? .05 : .08); }
      if (Mu.r === 2) { if (i % 4 === 0) bombo(.34); if (i % 4 === 2) plato(.12, true); if (m === 4 || m === 12) caja(.12); }
      if (Mu.r === 3) { if (i % 8 === 0) bombo(.3); if (m === 3 || m === 6 || m === 10 || m === 12) tone(900, 700, .05, .06, 'square', at); if (i % 4 === 2) plato(.08, m === 14); if (m === 4 || m === 12) caja(.13); }
      if ((cae || ult) && i % 4 === 0 && Mu.r !== 2) bombo(.32); if (capa > 1 && i % 2) plato(.05); if (capa > 2) { if (m % 4 === 0 && Mu.r !== 2 && !cae && !ult) bombo(.2); if (m === 3 || m === 6 || m === 11 || m === 14) caja(.17); }
      if (i % 128 > 123) caja(.1 + i % 4 * .04);
    } else if (i % 8 === 4) plato(.05);
    const mas = ult ? 2 : 0, b = i % 2 === 0 && (B ? Mu.b2 : Mu.b)[i / 2 % 16], n = corte ? 0 : (B ? Mu.t2 : Mu.t)[i % 32]; if (b) { const f = hz(b + mas); tone(f, f, .2, .13, 'triangle', at); tone(f * 2, f * 2, .12, .08, 'square', at); tone(f * 4, f * 4, .09, .035, 'triangle', at); if (cae) { tone(f / 2, f / 2, .32, .34, 'triangle', at); tone(f, f, .3, .07, 'sawtooth', at); } } if (n && (capa || i % 64 < 32)) { const f = hz(n + mas) * (cae ? 2 : 1), v = Mu.v * (capa ? 1 : .6); tone(f, f, Mu.r === 2 ? .1 : .14, v, Mu.o, at); if (capa > 2) tone(f * 2, f * 2, .1, v * .5, Mu.o, at); }
  }
  canal = 'fx';
}
// Un detalle suave de cada sitio, cada pocos segundos: un pájaro, una gota, una cuerda, el murmullo
let fonT = 0;
function fondo() {
  if (now < fonT && fonT - now < 10 || state !== 'play') return; fonT = now + rnd(9, 4); pan = rnd(.6, -.6); const k = world.k, v = .035;
  if (k === 'picnic') for (let i = 0; i < 3; i++) tone(2300 + i * 260, 3000 - i * 200, .07, v, 'sine', i * .11); else if (k === 'cocina') tone(900, 1900, .06, v * 1.3, 'sine'); else if (k === 'juguetes') { for (let i = 0; i < 6; i++) soplo('bandpass', 2600, 2400, .02, v * 1.4, i * .06); tone(1568, 1568, .4, v * .7, 'sine', .42); }
  else if (k === 'estudio') { tone(100, 100, .9, v * .8, 'sawtooth'); } else if (k === 'club') soplo('bandpass', 700, 500, 1.4, v * 1.6); else { puff(300, .16, v * 4); tone(80, 50, .12, v * 2, 'triangle', .02); } pan = 0;
}
// Cada móvil tarda lo suyo entre que se toca y suena: el retraso se aprende de los últimos toques, y se puede ajustar en Pausa
let aprendido = !!mem.get('afinado', false), desfase = aprendido ? clamp(+mem.get('desfase', 0) || 0, -.05, .45) : 0; const toques = [], fallo = t => { const b = (t - t0) / BEAT; return (b - Math.round(b)) * BEAT; }, yerro = t => fallo(t - desfase), medio = l => l.slice().sort((a, b) => a - b)[l.length >> 1];
// El compás no se mueve solo: perseguía a quien toca siempre un poco tarde. Si se repite el mismo despiste, al acabar se ofrece ajustarlo
let adestiempo = false;
function aprende(d) { toques.push(d); if (toques.length > 12) toques.shift(); if (toques.length < 12) return; const m = medio(toques), junto = toques.filter(x => Math.abs(x - m) < .09).length; toques.length = 0; if (junto > 7 && Math.abs(m) > .1) adestiempo = true; }
// A compás sale un 25 % más de daño por segundo con cualquier cañón: cuánto se espera al pulso marca cuánto pega
const pulsos = r => Math.max(1, Math.ceil(r * .9 / BEAT)), premio = r => clamp(1.4 * pulsos(r) * BEAT / r, 1.4, 2.2);
let vibra = mem.get('vibra', true), autotiro = mem.get('autotiro', false), punteria = mem.get('punteria', 'normal'); const APUNTA = { mucha: .21, normal: .15, poca: .08 }; if (!APUNTA[punteria]) punteria = 'normal'; const tiembla = ms => { if (vibra && touch && navigator.vibrate) try { navigator.vibrate(ms); } catch {} };

// ---------- Partículas, manchas y números ----------
const NP = 260, pm = new T3.InstancedMesh((() => { const g = new T3.IcosahedronGeometry(1, 1), p = g.attributes.position, c = [], a = new T3.Color('#d9c7dd'), b = new T3.Color('#ffffff'), k = new T3.Color(); for (let i = 0; i < p.count; i++) { k.copy(a).lerp(b, clamp(p.getY(i) + .7, 0, 1)); c.push(k.r, k.g, k.b); } g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); return g; })(), new T3.MeshBasicMaterial({ vertexColors: true }), NP), ps = [], M = new T3.Matrix4(), CC = new T3.Color();
// Contorno de tinta: la misma bola un poco mayor y vista por dentro, con las mismas posiciones
const pt = new T3.InstancedMesh(new T3.IcosahedronGeometry(1.2, 1), new T3.MeshBasicMaterial({ color: INK, side: T3.BackSide }), NP); pt.instanceMatrix = pm.instanceMatrix; pt.frustumCulled = false; scene.add(pt);
// Destello de estrella en los golpes
const estrellas = Array.from({ length: 5 }, () => { const s = new T3.Shape(); for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.2832, r = i % 2 ? .42 : 1; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(1, 0); } const g = new T3.ShapeGeometry(s), m = new T3.Mesh(g, new T3.MeshBasicMaterial({ color: '#fff7cf', side: T3.DoubleSide })), b = new T3.Mesh(g, new T3.MeshBasicMaterial({ color: '#ff9f1c', side: T3.DoubleSide })); b.scale.setScalar(1.3); b.position.z = -.06; m.add(b); m.visible = false; scene.add(m); return { m, l: 0 }; }); let ei = 0;
function destello(x, y, z, r) { if (calm) return; const e = estrellas[ei++ % 5]; e.l = .09; e.m.visible = true; e.m.position.set(x, y, z); e.m.scale.setScalar(r); e.m.userData.g = rnd(6); }
pm.frustumCulled = false; scene.add(pm); let pi = 0;
for (let i = 0; i < NP; i++) { ps.push({ l: 0, c: new T3.Color() }); pm.setColorAt(i, CC); } pm.count = pt.count = 0;
function bit(x, y, z, vx, vy, vz, s, l, c, g = 14) { const i = pi++ % NP; Object.assign(ps[i], { x, y, z, vx, vy, vz, s, l, m: l, g }); ps[i].c.set(c); }
function burst(x, y, z, n, cols, v = 8, s = .3) { for (let i = 0; i < n; i++) { const a = rnd(6.28), u = rnd(v, v * .3); bit(x, y, z, Math.sin(a) * u, rnd(v, v * .2), Math.cos(a) * u, rnd(s * 1.4, s * .6), rnd(.9, .45), pick(cols)); } }
const smoke = (x, y, z, n, s = .7, c = ['#ffffff', '#ffeccb']) => { if (me && Math.hypot(x - me.x, z - me.z) < 6) s *= .7; for (let i = 0; i < n; i++) bit(x + rnd(s, -s), y, z + rnd(s, -s), rnd(2, -2), rnd(3, 1), rnd(2, -2), rnd(s, s * .5), rnd(.7, .35), pick(c), -1); };
const spl = []; { const s = new T3.Shape(); for (let i = 0; i <= 22; i++) { const a = i / 22 * 6.2832, r = i % 2 ? .62 : 1; i ? s.quadraticCurveTo(Math.cos(a - .14) * r, Math.sin(a - .14) * r, Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(1, 0); } const g = new T3.ShapeGeometry(s, 3); for (let i = 0; i < 26; i++) { const m = new T3.Mesh(g, new T3.MeshBasicMaterial({ transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false })); m.visible = false; scene.add(m); spl.push({ m, l: 0 }); } }
let si = 0; const UP = new T3.Vector3(0, 1, 0), FW = new T3.Vector3(0, 0, 1), V = new T3.Vector3(), V2 = new T3.Vector3(), V3 = new T3.Vector3(), Q = new T3.Quaternion();
const normal = (x, z, o) => o.set(ground(x - .9, z) - ground(x + .9, z), 1.8, ground(x, z - .9) - ground(x, z + .9)).normalize();
function splat(x, z, r, c, l = 9) { const s = spl[si++ % spl.length]; s.l = l; s.m.visible = true; s.m.position.set(x, ground(x, z) + .07, z); s.m.quaternion.setFromUnitVectors(FW, normal(x, z, V)); s.m.rotateZ(rnd(6)); s.m.scale.setScalar(r); s.m.material.color.set(c); return s; }
const nums = []; function num(x, y, z, t, c = '#fff', big = 1, who = null) { if (who) { const o = nums.find(o => o.who === who && o.l > .65); if (o) { o.t += t; o.e.textContent = o.t; o.l = .95; o.b = Math.min(1.7, o.b + .12); if (c !== '#fff') o.e.style.color = c; return; } } if (nums.length > 7) nums.shift().e.remove(); const e = document.createElement('div'); e.className = 'num'; e.textContent = t; e.style.color = c; $('hud').append(e); nums.push({ e, who, t, x: x + rnd(.6, -.6), y, z, l: .95, b: big }); }

// ---------- Colisiones ----------
// gordo: para la cámara, que atraviesa lo fino (ya se deshace en puntos) en vez de dar un tirón
function solidAt(x, y, z, gordo) { if (y < ground(x, z)) return true; for (const c of COL) { if (y > c.h || gordo && c.hw === undefined && c.r < 1.3) continue; const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > c.r * c.r) continue; if (c.hw === undefined) return true; if (Math.abs(dx * c.c - dz * c.s) < c.hw && Math.abs(dx * c.s + dz * c.c) < c.hd) return true; } return false; }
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
const mojado = (x, z) => !world.plan && ESCENA[world.k].agua ? ESCENA[world.k].agua(x, z) > .2 : false, orilla = (x, z) => mojado(x, z) ? Math.max(ground(x, z), -.34) : ground(x, z);
const CELL = 2, GN = 48, moja = new Uint8Array(GN * GN), grid = new Uint8Array(GN * GN), cx = v => clamp(Math.floor((v + 48) / CELL), 0, GN - 1), wx = i => i * CELL - 47;
function remesh() { for (let i = 0; i < GN * GN; i++) { const p = { x: wx(i % GN), z: wx(i / GN | 0) }, x = p.x, z = p.z; grid[i] = Math.abs(x) > 45 || Math.abs(z) > 45 || pushOut(p, 2.1) ? 1 : 0; moja[i] = mojado(x, z) ? 1 : 0; } }
remesh();
const gs = new Float32Array(GN * GN), from = new Int32Array(GN * GN);
function path(ax, az, bx, bz) {
  let s = cx(az) * GN + cx(ax), e = cx(bz) * GN + cx(bx); if (grid[e]) { let best = 1e9, k = e; for (let i = 0; i < grid.length; i++) if (!grid[i]) { const d = (wx(i % GN) - bx) ** 2 + (wx(i / GN | 0) - bz) ** 2; if (d < best) { best = d; k = i; } } e = k; }
  gs.fill(1e9); from.fill(-1); gs[s] = 0; const open = [[0, s]], ex = e % GN, ez = e / GN | 0; let n = 0;
  while (open.length && n++ < 2400) {
    let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i; const c = open[k][1]; open[k] = open[open.length - 1]; open.pop(); if (c === e) break; const x = c % GN, z = c / GN | 0;
    for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dz) continue; const X = x + dx, Zz = z + dz; if (X < 0 || Zz < 0 || X >= GN || Zz >= GN) continue; const j = Zz * GN + X; if (grid[j] || (dx && dz && (grid[z * GN + X] || grid[Zz * GN + x]))) continue; const g = gs[c] + (dx && dz ? 1.414 : 1) * (moja[j] ? 2.2 : 1); if (g < gs[j]) { gs[j] = g; from[j] = c; open.push([g + Math.hypot(X - ex, Zz - ez), j]); } }
  }
  const r = []; for (let c = e; c !== -1 && c !== s; c = from[c]) r.push([wx(c % GN), wx(c / GN | 0)]); return r.reverse();
}

// ---------- Partida ----------
const FUERA = new Set(['menu', 'garaje', 'vit', 'edit', 'shop', 'story', 'gal', 'modes', 'sala']);
const SPOT = [-2, -8.5, 3.5];
let cabezas = [], enlace = '', voces = mem.get('voces', {}), diario = mem.get('diario', {});
let state = 'menu', tanks = [], shells = [], pools = [], flyers = [], me = null, show = null, score = [0, 0], clock = TIME, owner = -1, level = mem.get('level', '').replace('dificil', 'fuerte'), who = mem.get('who', 'juanfranela'), mis = null, R = null, G = null, cosas = [], cnt = {}, eps = mem.get('eps', {}), trajes = mem.get('trajes', {}), copa = mem.get('copa', null), amigos = [].concat(mem.get('amigos', [])).filter(c => typeof c === 'string').slice(0, 16), imgs = mem.get('imgs', {}), done = mem.get('done', {}), mine = [].concat(mem.get('mine', [])).map(limpia).filter(Boolean).slice(0, 12), draft = null, tab = 'Cara', t0 = 0, ev = null, evN = 24, evLast = -1, dishes = [], shake = 0, hurt = 0, now = 0, lastPlate = -2, msgT = 0;
if (!LEVEL[level]) level = done && done[2] >= 1 ? 'normal' : 'medio'; for (const k in imgs) if (typeof imgs[k] !== 'string' || !/^data:image\/(webp|png);base64,/.test(imgs[k])) delete imgs[k];
if (!voces || typeof voces !== 'object') voces = {}; for (const k in voces) if (typeof voces[k] !== 'string' || !/^data:audio\//.test(voces[k])) delete voces[k]; if (!diario || typeof diario !== 'object') diario = {}; if (diario.s === undefined && diario.d) { diario.s = Math.max(1, diario.r | 0); diario.ds = diario.d; }
const conImg = p => { if (imgs[p.id]) p.img = imgs[p.id]; return p; }; mine.forEach(conImg);
// Piezas ganadas: salen de las misiones superadas, no se guardan aparte
if (!eps || typeof eps !== 'object') eps = {};
let migas = mem.get('migas', null); migas = migas && migas.m >= 0 && migas.n >= 0 ? { m: migas.m | 0, n: migas.n | 0 } : { m: 0, n: 0 };
// Con el juego abierto en dos ventanas, cada una suma sobre lo que haya guardado la otra
function junta() {
  const d = mem.get('done', {}), e = mem.get('eps', {}), g = mem.get('migas', null), s = mem.get('diario', null); for (const k in d) if (!(done[k] >= d[k])) done[k] = d[k];
  for (const k in e) if (Array.isArray(e[k])) { const y = Array.isArray(eps[k]) ? eps[k] : []; eps[k] = Array.from({ length: Math.max(y.length, e[k].length) }, (_, i) => Math.max(y[i] || 0, e[k][i] || 0)); }
  if (g) migas = { m: Math.max(migas.m, g.m | 0), n: Math.max(migas.n, g.n | 0) }; if (s && s.d) { if (s.d > (diario.d || '')) diario = s; else if (s.d === diario.d) { diario.m = Math.max(diario.m | 0, s.m | 0); diario.i = Math.max(diario.i | 0, s.i | 0); if (s.ds === s.d) diario.ds = s.ds; } diario.s = Math.max(diario.s | 0, s.s | 0); } trajes = mem.get('trajes', {});
}
addEventListener('storage', e => { if (/^merendola\.(done|eps|migas|diario|trajes)$/.test(e.key || '')) junta(); });
const own = () => { const o = new Set(); for (const t in LIBRES) for (const k of LIBRES[t]) o.add(t + ':' + k); MISIONES.forEach((m, i) => { if (done[i] >= 1) m.gana.forEach(g => o.add(g)); if (done[i] === 3) o.add(m.extra); }); for (const k in VITRINA) for (const [n, id] of VITRINA[k]) if (cuenta(k) >= n) o.add(id); if (o.has('n:nombre')) for (const k in PLACA) o.add('n:' + k); return o; };
// Lo que abre la vitrina: estrellas de los episodios y días jugados (los sellos no se pierden por faltar un día)
const cuenta = k => { if (k === 'migas') return migas.m; if (k === 'sellos') return diario.s | 0; let s = 0; for (const e of [...Object.keys(EPIS), ...Object.keys(JUBILADOS)]) for (const n of (Array.isArray(eps[e]) ? eps[e] : []).slice(0, EPIS[e] ? EPIS[e].m.length : 3)) if (n >= 1) s += k === 'misiones' ? 1 : Math.min(3, n); return s; };
// Los famosos entran en el equipo al acabar su episodio (Zanahorios, también con la última misión de la historia); byId los encuentra siempre porque salen de rivales
const fichado = p => !p.famoso || acabado(p.id) || own().has('x:' + p.id);
const all = () => [...mine, ...EQUIPO, ...FAMOSOS.filter(fichado), ...TODOS], byId = id => all().find(p => p.id === id) || FAMOSOS.find(p => p.id === id);
// Disfraces: se ganan al acabar el episodio de cada personaje
if (!eps || typeof eps !== 'object') eps = {}; if (!trajes || typeof trajes !== 'object') trajes = {};
const hechas = id => (EPIS[id] ? EPIS[id].m.filter((m, i) => (eps[id] || [])[i] >= 1).length : 0), acabado = id => !!EPIS[id] && hechas(id) === EPIS[id].m.length, gala = p => p.traje || ORO(p), logro = p => acabado(p.id) && (!p.famoso || EPIS[p.id].m.every((m, i) => eps[p.id][i] === 3)), viste = p => trajes[p.id] && logro(p) ? gala(p) : p;
// Quién sale al azar de rival
const elenco = () => [...mine, ...EQUIPO, ...FAMOSOS, ...TODOS];
if (JUBILADOS[who]) who = JUBILADOS[who]; if (!all().some(p => p.id === who)) who = 'juanfranela';
let load = mem.get('load', null); { const o = own(); if (!load || typeof load !== 'object') load = serie(byId(who).tank); for (const t in PIEZAS) if (!o.has(t + ':' + load[t])) load[t] = LIBRES[t][0]; }
const kit = x => typeof x === 'string' ? serie(x) : { ...serie('blanca'), ...x };
// En partida libre la máquina también monta tanques variados
const mezcla = id => { const L = serie(id), any = o => pick(Object.keys(o)); if (Math.random() < .6) L.w = any(RUEDA); if (Math.random() < .6) L.a = any(ADORNO); if (Math.random() < .4) L.t = any(TORRE); if (Math.random() < .35) L.d = any(DIBUJO); if (Math.random() < .3) L.n = 'n' + (Math.random() * 100 | 0); return L; };
const view = { yaw: 0, pitch: -.15, idle: 9 }, inp = { x: 0, y: 0, fire: false, abl: false, tap: -9 };
const shellGeo = {}, freeShells = {};
function getShell(id) { const f = freeShells[id] || (freeShells[id] = []); if (f.length) { const m = f.pop(); m.visible = true; return m; } const m = solid(shellGeo[id] || (shellGeo[id] = geo('s' + id, MUNI[id][2]))); scene.add(m); return m; }
function dropShell(s) { s.m.visible = false; freeShells[s.id].push(s.m); }

const enRed = () => !!mis && !!mis.gente;
const ESCUDO = new T3.SphereGeometry(3, 18, 12);
class Tank {
  constructor(pilot, L, team, slot, human, boss, o = {}) {
    const d = o.d || statsOf(L), id = d.ab, pk = pilot.vestido && !(mis && (mis.tipo === 'diario' || mis.tipo === 'red')) ? 1.5 : 1, pod = o.fijo ? '' : pilot.poder;
    if (pod === 'aguanta') d.hp = Math.round(d.hp * (1 + .1 * pk)); if (pod === 'recarga') d.reload *= 1 - .1 * pk; if (pod === 'corre') d.speed *= 1 + .07 * pk; if (pod === 'carga') d.cd *= 1 - .15 * pk; if (boss) { d.hp = boss[1]; d.speed *= .8; d.cd = 7; d.dmg *= 1.05; }
    if (o.modelo && !o.modelo.mt) Object.assign(o.modelo, { mt: pinturas(), lineas: [], manos: [{}] }); Object.assign(this, { p: pilot, L, id, team, slot, human, boss, o, pod, pk, fijo: o.fijo, unico: o.unico, hx: 0, hz: 0, golpe: -9, size: boss ? boss[2] : mis && mis.mod === 'mini' && !o.fijo ? .62 : 1, d, m: o.modelo || tankModel(L, team, pilot), combo: 0, danced: 0, beats: 0, kills: 0, deaths: 0, dealt: 0, held: 0, ai: { think: 0, goal: null, path: [], tgt: null, seen: 0, err: 0, ph: rnd(9), still: 0, back: 0 }, t: rnd(9) });
    this.shield = new T3.Mesh(ESCUDO, new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .34, depthWrite: false })); this.shield.position.y = 1.4; this.m.g.add(this.shield);
    scene.add(this.m.g); this.m.g.scale.setScalar(this.size);
    if (!human && !o.mudo) { const l = this.lab = document.createElement('div'); l.className = 'lab t' + team; l.innerHTML = '<div class="bar"><i></i></div>'; l.prepend(carita(pilot)); { const s = document.createElement('span'); s.textContent = pilot.n; l.append(s); } this.bar = l.querySelector('i'); $('labs').append(l); }
    this.spawn();
  }
  spawn() { const s = this.team ? 1 : -1, q = this.o.x !== undefined ? this.o : G && R && R.salida && R.salida(G, this); this.x = (this.slot - 1) * 7 * -s + (this.slot > 2 ? -28 * -s : 0); this.z = 39 * s; this.yaw = this.tyaw = s < 0 ? 0 : Math.PI; if (world.salida) { const [x, z, a] = world.salida(this.slot); this.x = x * -s; this.z = z * -s; this.yaw = this.tyaw = wrap(a + (s < 0 ? 0 : Math.PI)); } this.verdugo = null; if (q) { this.x = q.x; this.z = q.z; if (q.yaw !== undefined) this.yaw = this.tyaw = q.yaw; } this.nace = this.t; this.hx = this.hz = 0; this.y = ground(this.x, this.z); Object.assign(this, { hist: [], hp: this.d.hp, v: 0, dead: 0, cool: .5, acd: Math.min(this.acd ?? 5, 6), inv: this.fijo ? 0 : 2, sh: 0, turbo: 0, mega: false, slow: 0, burn: 0, prisa: 0, pasos: 0, pulso: -1, cobrado: false, squash: 1, sv: 0, kick: 0, joy: 0, dizzy: 0, tumba: 0, gx: 0, gz: 0, rx: 0, rz: 0, shotT: -9, pitch: 0, roll: 0, ram: 0, dance: 0, dz: null }); this.ai.path = []; this.ai.goal = null; this.ai.tgt = null; this.m.g.visible = true; this.m.crew.visible = true; if (this.human) { view.yaw = this.yaw; view.pitch = -.15; } }
  hidden() { return now - this.shotT > 2 && LETTUCE.some(l => (this.x - l[0]) ** 2 + (this.z - l[1]) ** 2 < l[2] * l[2]); }
  say(t, force, voz) { if (!t || !this.human && !this.lab) return; if (!force && this.sayT > now) return; this.sayT = now + 2.4; if (this.bub) this.bub.remove(); const b = this.bub = document.createElement('div'); b.className = 'say'; b.textContent = t; (this.human ? $('me') : this.lab).append(b); if (voz) habla(voz); else if (voz !== 0 && (this.human || this.remata)) snd.talk(this.p, this.remata ? 'remata' : force ? 'entra' : ''); this.remata = false; }
  drive(a, mag, dt) {
    let want = 0; if (mag > .12) { let d = wrap(a - this.yaw), rev = Math.abs(d) > 2; if (rev) d = wrap(d + Math.PI); const st = this.d.turn * (this.turbo > 0 ? 1.4 : 1) * dt; this.yaw += clamp(d, -st, st); want = this.d.speed * mag * Math.max(.12, Math.cos(d)) * (rev ? -.7 : 1); }
    if (this.turbo > 0) want *= 1.9; if (this.slow > 0) want *= .5;
    const pv = this.v, hielo = resbala(), ag = hielo ? .32 : 1; this.v += clamp(want - this.v, -this.d.fre * ag * dt, (this.turbo > 0 ? 60 : this.d.acc) * ag * dt); this.pitch = lerp(this.pitch, -(this.v - pv) / dt * .006, .15);
    const ga = hielo ? 1 - Math.exp(-1.9 * dt) : 1; this.hx = lerp(this.hx, Math.sin(this.yaw) * this.v, ga); this.hz = lerp(this.hz, Math.cos(this.yaw) * this.v, ga); this.x += this.hx * dt; this.z += this.hz * dt; if (pushOut(this, 1.7 + (this.size - 1) * .6)) this.v *= .93;
  }
  // Dispara hacia un punto con arco, desde donde mira la torreta
  shoot(p, beat, pulso) {
    if (this.cool > 0 || this.dead || this.dance > 0 || R && R.sinTiros) return; const c = this.d, y = this.y + this.m.gunY * this.size, sx = Math.sin(this.tyaw), sz = Math.cos(this.tyaw), boca = this.m.muzzle * this.size;
    // Con el morro pegado a una pared fina, el tiro sale por delante de la pared y no por detrás
    let q = .6; while (q < boca && !solidAt(this.x + sx * q, y, this.z + sz * q)) q += .3; const largo = q < boca ? Math.max(0, q - .3) : boca, x = this.x + sx * largo, z = this.z + sz * largo;
    const D = clamp(Math.hypot(p.x - x, p.z - z), 3, 95), sp = this.mega ? Math.min(40, c.shell) : vuela(this), t = D / sp, m = getShell(this.p.muni); m.scale.setScalar(this.mega ? 3 : beat && this.human ? 1.55 : 1.15); m.position.set(x, y, z);
    shells.push({ m, id: this.p.muni, beat, by: this, x, y, z, vx: sx * sp, vz: sz * sp, vy: (p.y - y) / t + 7 * t, l: 3, mega: this.mega, prem: beat ? this.human ? premio(c.reload) * (beat > 1 ? 1.1 : 1) : 1.25 : pulso ? premio(c.reload) / 1.25 : 1 }); if (!this.o.red && enRed()) RED.tiro(this, p, beat, this.mega);
    if (beat && this.human) { destello(x, y, z, beat > 1 ? 2 : 1.3); burst(x, y, z, beat > 1 ? 11 : 5, ['#ffd23f', '#fff3b0'], 7, .24); } this.cool = (beat || pulso) && this.human ? Math.min(c.reload, (Math.round((now - t0 - desfase) / BEAT) + pulsos(c.reload)) * BEAT + t0 + desfase - now - .04) : c.reload; this.kick = beat ? 1.5 : 1; this.sv -= 5; this.shotT = now; this.mega = false; this.v -= .9 * Math.cos(this.tyaw - this.yaw); snd.shot(this); smoke(x, y, z, 5, .45, ['#ffffff', '#ffe27a', '#ffb020']);
    { const g = c.dmg / 54; if (!this.fijo && !this.boss && !this.o.red) { this.rx -= sx * g * .4; this.rz -= sz * g * .4; } if (this.human) { shake = Math.max(shake, .1 + c.dmg / 200); if (!calm) view.culata = .007 + g * .019; } }
  }
  // Prepara el Numerito: la estrella se pone dorada. En directo no, porque el otro móvil no sabría qué ha pasado
  sube(n) { if (!this.human || this.auto || this.num || enRed()) return; this.carga = Math.min(1, (this.carga || 0) + n); if (this.carga >= 1) this.arma(); }
  arma() { if (!this.human || this.auto || this.num || enRed() || !NUMERO[this.pod]) return; this.num = true; this.carga = 1; $('abl').classList.add('oro'); say(touch ? '¡Estrella dorada! Tócala' : '¡Estrella dorada! Pulsa E', 2.4); snd.win(); }
  numerito() {
    if (this.dead) return; const p = this.pod, [grito] = NUMERO[p]; this.num = false; this.carga = 0; this.combo = 0; $('abl').classList.remove('oro'); say(grito, 1.6); this.say(ESP[this.p.cabeza || this.p.id] || this.p.go, true); this.joy = 2; this.sv += 9; shake = Math.max(shake, .45); tiembla(60); snd.win(); burst(this.x, this.y + 2, this.z, 44, ['#ffd23f', '#fff3b0', '#ffffff', '#d9ff6b'], 15, .46);
    const rivales = m => tanks.filter(o => o.team !== this.team && !o.dead && Math.hypot(o.x - this.x, o.z - this.z) < m), nuestros = tanks.filter(o => o.team === this.team && !o.dead && !o.fijo), vida = (o, n) => { o.hp = Math.min(o.d.hp, o.hp + n); o.joy = 1; burst(o.x, o.y + 1.5, o.z, 8, ['#8df07a', '#ffffff'], 7, .34); if (o.human) num(o.x, o.y + 4, o.z, '+' + n, '#8df07a', 1.2); };
    if (p === 'frena') for (const o of rivales(14)) { o.slow = 2.5; splat(o.x, o.z, 3, '#ffc233', 4); num(o.x, o.y + 5, o.z, '¡Pegado!', '#ffd23f', .9); }
    if (p === 'compas') for (const o of nuestros) o.prisa = 4; if (p === 'recarga') this.prisa = 7; if (p === 'corre') this.turbo = 3.5; if (p === 'dulce') vida(this, 60); if (p === 'aguanta') this.sh = 3.5;
    if (p === 'carga') { this.acd = 0; this.special(); this.acd = 0; } if (p === 'cerca') this.onda(26); if (p === 'embiste') { this.turbo = this.sh = 2.6; } if (p === 'cura') for (const o of nuestros) vida(o, 35); if (p === 'furia') { this.mega = true; this.cool = 0; } if (p === 'vista') { this.ve = now + 6; for (const o of tanks) if (o.team !== this.team) o.marca = now + 6; }
  }
  onda(n) { tone(1760, 1740, .7, .35, 'sine'); shake = Math.max(shake, .5 * near(this)); for (let i = 0; i < 26; i++) { const a = i * .2417; bit(this.x + Math.sin(a) * 2, this.y + .8, this.z + Math.cos(a) * 2, Math.sin(a) * 17, 1.5, Math.cos(a) * 17, .55, .55, pick(['#ffe27a', '#ffb020', '#ffffff']), 0); } for (const o of tanks) if (o.team !== this.team && !o.dead && Math.hypot(o.x - this.x, o.z - this.z) < 9.5 * Math.sqrt(this.size)) { o.damage(n, this, 0, ''); o.slow = 1.6; } }
  special() {
    if (this.acd > 0 || this.dead) return; this.acd = this.d.cd; if (!this.o.red && enRed()) RED.especial(this); if (this.human || Math.random() < .34) this.say((q => ESP2[q] && (this.nesp = !this.nesp) === false ? ESP2[q][0] : ESP[q])(this.p.cabeza || this.p.id) || this.d.use, true); if (this.human && !this.auto) aprendio(4); this.sv += 7;
    if (this.id === 'pura') { this.mega = true; this.cool = Math.min(this.cool, .3); }
    if (this.id === 'kiko') this.turbo = 2.6;
    if (this.id === 'blanca') { this.sh = 2; this.hp = Math.min(this.d.hp, this.hp + 25); if (this.human) num(this.x, this.y + 4, this.z, '+25', '#8df07a'); }
    if (this.id === 'gambin') { const x = this.x - Math.sin(this.yaw) * 2, z = this.z - Math.cos(this.yaw) * 2; const s = splat(x, z, 5.4, '#ff5a1f', 8); s.pool = true; pools.push({ x, z, l: 8, by: this }); }
    const cerca = m => tanks.filter(o => o.team === this.team && !o.dead && Math.hypot(o.x - this.x, o.z - this.z) < m);
    if (this.id === 'pompa') for (const o of cerca(13)) { o.sh = Math.max(o.sh, 2.8); burst(o.x, o.y + 1.5, o.z, 8, ['#ffffff', '#8fd9f2'], 6, .4); }
    if (this.id === 'piezas') for (const o of cerca(99)) { o.hp = Math.min(o.d.hp, o.hp + 35); o.joy = .8; burst(o.x, o.y + 1.5, o.z, 8, ['#e5493a', '#ffc233', '#3cc45b', '#1f8fe0'], 7, .34); if (o.human) num(o.x, o.y + 4, o.z, '+35', '#8df07a'); }
    if (this.id === 'ding') this.onda(this.boss ? 24 : 26);
    snd.pop(near(this)); smoke(this.x, this.y + 1, this.z, 8, 1.3);
  }
  damage(n, by, dir, word) {
    if (this.dead || state !== 'play' || R && R.sinDano) return; if (this.inv > 0 || this.sh > 0) { if ((this.human || by && by.human) && !(this.clonc > now)) { this.clonc = now + .6; num(this.x, this.y + 3.6, this.z, '¡Clonc!', '#cfe9ff'); } snd.clank(near(this) * .6); return; }
    if (enRed()) { const mio = by && !by.o.red; if (this.o.red) { if (!mio) return; n = Math.max(1, Math.round(n)); RED.golpe(this, by, n); this.sv -= 6; this.dizzy = .5; if (by.human) num(this.x, this.y + 3.4, this.z, n, word ? '#ffd23f' : '#fff', word ? 1.25 : 1, this); return; } if (by && !mio && !RED.aplica) return; }
    else if (by && !by.human && this.human) n *= pega(); else if (by && by.team === 1) n *= lerp(pega(), 1, .5);
    // El jefe lo tumbas tú: los golpes de tu equipo le hacen la mitad
    if (this.boss && !(by && by.human)) n *= .5; if (this.doble > now) n *= 2;
    n = Math.max(1, Math.round(n)); this.hp -= n; this.golpe = now; if (by && by !== this) this.ult = { by, t: now }; if (by && by !== this) { const a = Math.atan2(this.x - by.x, this.z - by.z) - this.yaw; this.gx = Math.cos(a); this.gz = -Math.sin(a); this.tumba = .3; this.fuerza = Math.min(.4, .08 + n / 200); if (!enRed() && !this.boss && !this.fijo) { const e = Math.min(1.2, n / 40); this.rx += Math.sin(a + this.yaw) * e; this.rz += Math.cos(a + this.yaw) * e; } for (let i = 0; i < 3; i++) bit(this.x + rnd(1, -1), this.y + 4 * this.size, this.z + rnd(1, -1), rnd(3, -3), rnd(6, 3), rnd(3, -3), .24, .6, '#ffd23f', 6); } if (by && by.pod === 'frena') this.slow = Math.max(this.slow, .55 * by.pk); if (by) { const q = Math.min(n, n + this.hp); by.dealt += q; if (by.human) by.sube(q / 1500); } this.sv -= 6; this.dizzy = .5;
    if (by && by.human) { shake = Math.max(shake, .05 + n / 260); if (word && n >= 40) frena(.045); }
    if (by && by.human || this.human) { num(this.x, this.y + 3.4, this.z, n, this.human ? '#ff8d85' : word ? '#ffd23f' : '#fff', word ? 1.25 : 1, this); if (word && !this.human) num(this.x, this.y + 5.2, this.z, word, '#ffd23f', .8); }
    if (this.human) { hurt = Math.min(1, hurt + n / 45); shake = Math.max(shake, clamp(n / 60, .12, .6)); tiembla(40); if (by) flecha(by); }
    if (this.hp <= 0) this.boom(by);
  }
  boom(by) {
    // Si le diste hace nada y lo remata la trampa del sitio, el derribo es tuyo
    const tr = !by && !enRed() && this.ult && now - this.ult.t < 3 && this.ult.by.team !== this.team && world.trampa; if (tr) by = this.ult.by;
    this.hp = 0; this.dead = this.boss || this.unico ? 1e9 : this.o.espera || (R && R.tres === 'vidas' ? 2.2 : 3); if (this.team) cnt.derribos = (cnt.derribos || 0) + 1; if (this.boss) cnt.jefe = 1; this.deaths++; this.mato = by && by !== this ? by.n : -1; snd.boom(this, 1.5); if (this.human && !me.auto) snd.talk(this.p, 'cae'); const cols = [TEAM[this.team], '#ffc233', '#ffffff', '#ff7a1f'], S = this.size; burst(this.x, this.y + 1.5, this.z, 34, cols, 13 * S, .5 * S); smoke(this.x, this.y + 1.4, this.z, 7, 1.1 * S); destello(this.x, this.y + 2, this.z, 3.4 * S); splat(this.x, this.z, 4 * S, '#fff3d2', 12);
    if (this.boss) { if (!enRed()) lento = .6; for (const t of [.12, .4]) luego.push({ t: now + t, f: () => { burst(this.x + rnd(2, -2), this.y + 3, this.z + rnd(2, -2), 26, cols, 15, .7); snd.boom(this, 1.6); shake = Math.max(shake, .6); } }); }
    // El piloto sale volando
    const f = new T3.Group(), src = this.m.crew; if (!this.fijo && !(R && R.sinBichos)) addDish(this); if (R && R.caida) R.caida(G, this, by); src.children.forEach(c => f.add(c.clone())); f.position.set(this.x, this.y + 2.5, this.z); f.scale.setScalar(S); f.userData.s = S; scene.add(f); flyers.push({ f,  vy: 21, vx: rnd(4, -4), vz: rnd(4, -4), r: rnd(9, 5), l: 3 }); this.m.g.visible = false;
    const corta = by && by.team !== this.team && this.dance > .1 && !this.cobrado; if (corta && llevaPuntos()) score[by.team]++; if (by && by !== this) { by.kills++; if (llevaPuntos()) score[by.team] += nueva ? PTS.kill : KILL; by.joy = 1.4; const voz = by.human && vozT < now && voces[by.p.id]; if (voz) vozT = now + 3; by.remata = this.human; by.say(remate(by.p), !!voz || this.human, voz); if (!this.o.mudo) feed(by, this); if (by.human) { if (corta) say('¡Le has cortado el baile!', 1.3); else if (tr) say(REMATA[world.k] || '¡Trampa!', 1.6); else if (!this.o.mudo) say(!this.p.vestido && ESP2[this.p.id] && Math.random() < .5 ? ESP2[this.p.id][1] : this.p.die, 1.4, this.p); shake = .5; frena(.08); } } else if (!by && llevaPuntos()) score[1 - this.team] += nueva ? PTS.kill : KILL;
    if (this.human) { this.combo >>= 1; this.verdugo = by && by !== this ? by : null; this.say(this.p.die, true, 0); tiembla(120); }
  }
  tick(dt) {
    this.t += dt; if (this.sayT < now && this.bub) { this.bub.remove(); this.bub = null; }
    if (this.dead) { this.dead -= dt; if (this.dead <= 0) { this.dead = 0; this.spawn(); smoke(this.x, this.y + 1, this.z, 10, 1.6); } return; }
    for (const k of ['cool', 'acd', 'inv', 'sh', 'turbo', 'slow', 'joy', 'dizzy', 'ram', 'prisa']) this[k] = Math.max(0, this[k] - dt);
    if (ev && ev.on && ev.k === 2 || this.prisa > 0) this.cool = Math.max(0, this.cool - dt);
    if (mis ? Math.hypot(this.x, this.z) < PLATE : enPlato(this)) this.held += dt; if (!this.fijo) groove(this, dt); if (this.pod === 'cura' && now - this.golpe > 4) this.hp = Math.min(this.d.hp, this.hp + 2.2 * this.pk * dt);
    if (ev && ev.on && ev.k === 1) for (const c of world.rain) if (c.on && c.y < 1.2 && (c.x - this.x) ** 2 + (c.z - this.z) ** 2 < 6) { c.on = c.m.visible = false; goloso(this); this.dulces = (this.dulces | 0) + 1; score[this.team]++; if (!this.team) cnt.magdalenas = (cnt.magdalenas || 0) + 1; burst(c.x, c.m.position.y + .8, c.z, 13, ['#ffb1cf', '#7a5bd8', '#ffffff'], 8, .32); if (near(c) > .3) snd.pop(near(c)); if (this.human) num(c.x, c.m.position.y + 3, c.z, '+1 punto', '#ffd23f', .9); }
    if (Math.abs(this.rx) + Math.abs(this.rz) > .01) { const k = 1 - Math.exp(-22 * dt); this.x += this.rx * k; this.z += this.rz * k; this.rx *= 1 - k; this.rz *= 1 - k; pushOut(this, 1.7 + (this.size - 1) * .6); }
    this.hist.push([now, this.v, this.yaw]); if (this.hist.length > 40) this.hist.shift();
    this.y = lerp(this.y, ground(this.x, this.z), .35);
    if (this.turbo > 0) { if (Math.random() < .7) bit(this.x - Math.sin(this.yaw) * 2, this.y + .7, this.z - Math.cos(this.yaw) * 2, rnd(2, -2), 2, rnd(2, -2), .5, .4, pick(['#ffb020', '#ff7a1f', '#ffffff']), -2); for (const o of tanks) if (o.team !== this.team && !o.dead && !this.ram && Math.hypot(o.x - this.x, o.z - this.z) < 4) { this.ram = .8; o.damage(26, this, 0, '¡Pumba!'); burst(o.x, o.y + 1, o.z, 10, ['#ffd23f', '#fff'], 8); snd.boom(o, .7); } if (!this.o.red && !this.choca) { const o = MUEBLES.find(o => !o.t && Math.hypot(o.x - this.x, o.z - this.z) < o.col.r + 2.1); if (o) { this.choca = 8; golpea(o, 60, this, this.x + Math.sin(this.yaw) * 2, this.y + 1.5, this.z + Math.cos(this.yaw) * 2); this.v *= .5; if (this.human) shake = Math.max(shake, .35); } } else if (this.choca) this.choca--; }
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
    this.m.mt.giro.value = (this.m.mt.giro.value + this.v * dt / .55) % 6.2832; const lejos = Math.hypot(this.x - cam.position.x, this.z - cam.position.z) > 35; if (lejos !== this.m.lejos) { this.m.lejos = lejos; for (const o of this.m.lineas) o.visible = !lejos; }
    if (this.tumba > 0) { this.tumba = Math.max(0, this.tumba - dt); const q = this.tumba / .3 * (this.fuerza || .2); body.rotation.x += this.gx * q; body.rotation.z += this.gz * q; } this.m.mt.M.emissive.setScalar(this.tumba > .23 ? .5 : 0);
    if (this.vencido) { body.rotation.z += .34; body.rotation.x += .12; crew.rotation.x += .5; }
    const br = this.m.mt.brazo.value, suave = Math.min(1, dt * 14); let b0 = 0, b1 = 0, a0 = 0, a1 = 0;
    if (this.dance > 0) {
      // Una frase de ocho pulsos: tres de paso, uno parado, tres al otro lado y pose. Sobre un plato, lo corto: paso, paso y pose
      const k = this.p.baile, fie = state === 'end', n = (now - t0) / BEAT - (this.cadena || 0), p = fie ? Math.max(0, n - (this.ini ?? 0)) : n, q = fie ? p % 8 : p % 4, f = q % 1, lado = q >= 4 ? -1 : 1, para = q >= 3 && q < 4 || q >= 7, b = p * Math.PI, h = para ? 0 : Math.abs(Math.sin(b)), v = para ? 0 : Math.sin(b), e = para ? Math.min(1, f * 5) : 0, golpe = para ? Math.max(0, 1 - f * 4) : 0;
      body.scale.y *= para ? 1 - golpe * .12 : .92 + h * .16; body.rotation.z += v * .09; crew.position.y = this.m.seat + .34 + h * .26 - golpe * .16; crew.rotation.set(0, 0, 0);
      if (para) { crew.rotation.z = -lado * .2 * e; crew.rotation.x = -.12 * e; [b0, b1, a0, a1] = [[1.7, 1.7, .95, .95], [1.6, 1.6, 1.2, 1.2], lado > 0 ? [1.7, .2, .9, .5] : [.2, 1.7, .5, .9], lado > 0 ? [1.4, .9, 1.3, .1] : [.9, 1.4, .1, 1.3]][k]; }
      else if (k === 0) { b0 = b1 = 1 + h * .8; a0 = a1 = .6 + h * .25; crew.rotation.z = lado * v * .16; }
      else if (k === 1) { b0 = b1 = 1.4 + v * .3; a0 = a1 = 1; crew.rotation.y = lado * p * Math.PI; }
      else if (k === 2) { crew.rotation.x = h * .7 - .25; b0 = 1 + v * .9; b1 = 1 - v * .9; a0 = a1 = .6; crew.rotation.y = lado * .25; }
      else { crew.rotation.z = v * .4; crew.position.x = v * .4; crew.rotation.y = lado * v * .5; b0 = b1 = 1.2; a0 = .7 + v * .55; a1 = .7 - v * .55; }
      this.m.manos.forEach((q, i) => { const s = i ? 1 : -1, u = i ? b1 : b0, o = i ? a1 : a0; q.visible = true; q.position.set(s * (.8 + o * .4), .3 + u * .55, .45 - u * .15); q.rotation.z = -s * o * .8; });
    } else { if (this.m.manos[0]?.visible) this.m.manos.forEach(q => q.visible = false); if (this.joy > 0) { b0 = b1 = 1.7 + Math.sin(this.t * 22) * .35; a0 = a1 = .85; } else if (this.dizzy > 0) { b0 = 1 + Math.sin(this.t * 20) * .7; b1 = 1 - Math.sin(this.t * 20) * .7; a0 = a1 = .6; } }
    br.x += (b0 - br.x) * suave; br.y += (b1 - br.y) * suave; br.z += (a0 - br.z) * suave; br.w += (a1 - br.w) * suave;
    if (this.m.pie) this.m.pie.visible = !sun.castShadow; eyes.scale.y = this.t % 3.4 < .12 ? .1 : this.dizzy ? 1.3 : 1;
    this.shield.visible = this.sh > 0 || this.inv > 0; this.shield.scale.setScalar(1 + Math.sin(this.t * 8) * .03); this.shield.material.opacity = this.sh > 0 ? .42 : .2;
  }
  remove() { this.gone = true; scene.remove(this.m.g); this.m.mt.M.dispose(); this.m.mt.L.dispose(); if (this.lab) this.lab.remove(); if (this.bub) this.bub.remove(); }
}
const REMATA = { cocina: '¡Al horno!', juguetes: '¡Le pilló el tren!', estudio: '¡Bombazo!', club: '¡Láser!', furgoneta: '¡Pumba!' }, FRASE = { picnic: 'Hoy la merienda se defiende', cocina: 'Alguien ha dejado el fuego puesto', juguetes: 'El tren no tiene frenos', estudio: 'Si suena el bombo, corre', club: 'La bola tiene muy mala luz', furgoneta: 'Conduce el becario' };
const goloso = t => { if (t && t.pod === 'dulce') t.hp = Math.min(t.d.hp, t.hp + 10 * t.pk); }, oculto = (o, t) => o.hidden() && t.pod !== 'vista' && !(t.ve > now);
// Lo que suma el poder del piloto a cada disparo
const extra = (t, o, beat) => (o.marca > now ? 1.25 : 1) * (t.pod === 'compas' && beat ? 1 + .15 * t.pk : 1) * (t.pod === 'cerca' && Math.hypot(o.x - t.x, o.z - t.z) < 14 ? 1 + .13 * t.pk : 1) * (t.pod === 'furia' && t.hp < t.d.hp * .4 ? 1 + .2 * t.pk : 1);
function squash(c, t) { c.t = 22; goloso(t); if (t) t.dulces = (t.dulces | 0) + 1; if (t && !t.team) cnt.magdalenas = (cnt.magdalenas || 0) + 1; c.m.visible = false; burst(c.x, c.m.position.y + .8, c.z, 13, ['#ffb1cf', '#7a5bd8', '#ffd3e4', '#ffffff'], 8, .32); splat(c.x, c.z, 1.7, '#ffb1cf', 8); if (near(c) > .3) snd.pop(near(c)); if (t) t.sv -= 2; }

// En un golpe gordo o un derribo tuyo, tanques y balas casi se paran un instante. El reloj y la música siguen
let para = 0, paraT = -9, DT = .016; const frena = s => { if (calm || enRed() || now - paraT < .5) return; para = s; paraT = now; };
let lento = 0, luego = [], vozT = -9, frenteT = -9, habla2 = null, clase = null, fiesta = null, platoOro = false; const fallos = {};
// En directo, el marcador lo lleva un solo móvil. Lo que gana cada tanque bailando lo apunta quien lo conduce (t.pts) y viaja con él
const llevaPuntos = () => !enRed() || RED.manda();
function suma(t, n) { if (enRed()) { if (t.o.red) return; t.pts = (t.pts || 0) + n; } if (llevaPuntos()) score[t.team] += n; }
// ---------- El plato que se mueve y el último baile (solo en Batalla) ----------
const foco = { x: 0, z: 0, r: PLATE, t: 0, i: 0, lado: 1, sig: null }; let baile = null;
const enPlato = t => Math.hypot(t.x - foco.x, t.z - foco.z) < foco.r;
const faro = (() => {
  const g = new T3.Group(), aro = new T3.RingGeometry(.9, 1, 64, 1), disco = new T3.CircleGeometry(.9, 48), c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'), d = x.createLinearGradient(0, 0, 0, 64); d.addColorStop(0, '#fff0'); d.addColorStop(1, '#fff'); x.fillStyle = d; x.fillRect(0, 0, 4, 64);
  const mat = o => new T3.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T3.DoubleSide, ...o }), luzT = new T3.CanvasTexture(c);
  const A = new T3.Mesh(aro, mat({ opacity: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), D = new T3.Mesh(disco, mat({ opacity: .16, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), H2 = new T3.Mesh(new T3.CylinderGeometry(1, 1, 1, 48, 1, true), mat({ map: luzT, opacity: .4 }));
  for (const m of [A, D]) { m.geometry.rotateX(-Math.PI / 2); m.frustumCulled = false; } g.add(D, A, H2); g.visible = false; scene.add(g);
  const base = [A, D].map(m => m.geometry.attributes.position.array.slice());
  return { g, A, D, H2, pon() { const { x, z, r } = foco; [A, D].forEach((m, k) => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const X = base[k][i * 3] * r, Z = base[k][i * 3 + 2] * r; p.setXYZ(i, X, orilla(x + X, z + Z) + (Math.hypot(x + X, z + Z) < 12.5 ? .24 : .1), Z); } p.needsUpdate = true; }); H2.scale.set(r, 2.4, r); H2.position.y = orilla(x, z) + 1.2; g.position.set(x, 0, z); } };
})();
function lleva(x, z, r) { foco.x = x; foco.z = z; foco.r = r; foco.sig = null; faro.pon(); for (const t of tanks) if (t.ai && !t.ai.dish) t.ai.goal = null; }
const turnoDe = i => { const [x, z, r] = ZONAS[world.k], n = i % 3; return n ? { x: x * foco.lado * (n === 1 ? 1 : -1), z: z * foco.lado * (n === 1 ? 1 : -1), r } : { x: 0, z: 0, r: PLATE }; };
function abrePlato() { baile = null; pasoB = 0; Object.assign(foco, { t: TURNO, i: 0, lado: Math.random() < .5 ? 1 : -1 }); lleva(0, 0, PLATE); faro.g.visible = nueva; world.ring.visible = !world.plan && !nueva; }
function avisaPlato() { foco.sig = turnoDe(foco.i + 1); say('¡El plato se mueve!', 1.6); tone(520, 780, .16, .22); tone(780, 1040, .2, .2, 'triangle', .17); for (const t of tanks) if (!t.human && !t.ai.dish && t.slot !== 1) t.ai.goal = null; }
function muevePlato() { const s = foco.sig || turnoDe(foco.i + 1); foco.i++; foco.t = TURNO; burst(foco.x, 2, foco.z, 18, ['#ffffff', '#ffd23f'], 9, .4); lleva(s.x, s.z, s.r); burst(s.x, 2, s.z, 26, ['#ffffff', '#ffd23f', '#d9ff6b'], 12, .45); snd.pop(.9); }
function ultimoBaile(k, meta) { baile = { p: [0, 0], q: k, n: 9, meta }; clock = clamp(clock, 20, enRed() ? 45 : TIME); if (ev) { world.rain.forEach(c => c.on = c.m.visible = false); ev = null; } lleva(0, 0, PLATE); say('¡El último baile!', 2.6); snd.win(); shake = .4; burst(0, 4, 0, 50, ['#ffd23f', '#ff789f', '#d9ff6b', '#8dd8c8'], 16, .5); }
// En directo decide quien lleva la partida; los demás la siguen con lo que cuenta su móvil (sigueBatalla)
function platos(dt) {
  const mando = llevaPuntos(), cierra = () => enRed() ? RED.canta(score[0] > score[1]) : finish();
  if (!baile) {
    foco.t -= dt; if (!mando) return; if (foco.t < 3.4 && !foco.sig) avisaPlato(); if (foco.t <= 0) muevePlato();
    const fin = clock <= 0, k = score[0] >= tope ? 0 : score[1] >= tope ? 1 : fin ? score[1] > score[0] ? 1 : 0 : -1;
    // Si se acaba el tiempo sin llegar a 100, la meta pasa a ser lo que lleva quien va ganando
    if (k >= 0) ultimoBaile(k, Math.min(tope, Math.floor(score[k])));
  } else {
    for (const k of [0, 1]) baile.p[k] = score[k] >= baile.meta && owner === k ? baile.p[k] + dt : Math.max(0, baile.p[k] - dt * .8);
    const k = baile.p[0] >= baile.p[1] ? 0 : 1, n = Math.ceil(AGUANTE - baile.p[k]); if (n < baile.n && baile.p[k] > 0) tone(k ? 330 : 660 + 90 * (5 - n), k ? 300 : 660 + 90 * (5 - n), .16, .3); baile.n = n;
    if (owner >= 0) for (const t of tanks) if (t.team === owner && !t.dead && enPlato(t)) { t.joy = Math.max(t.joy, .3); if (Math.random() < .2) bit(t.x + rnd(2, -2), t.y + 2, t.z + rnd(2, -2), 0, 5, 0, .32, .7, pick(['#ff789f', '#d9ff6b', '#8dd8c8', '#ffd23f']), -1); }
    if (mando && baile.p[k] >= AGUANTE) { baile.gana = k; score[k] = Math.max(...score) + 1; return cierra(); }
  }
  // El último baile dura al menos 20 s, y el reloj espera a que alguien lo cierre o lo rompa
  if (mando && clock <= 0 && !(Math.max(...baile.p) > 0 && clock > -12)) cierra();
}
// Cómo va la batalla, para contarlo a los demás móviles. Siempre visto desde el lado 0: esp y lado le dan la vuelta
const cuentaBatalla = p => { const v = a => (p.lado ? [a[1], a[0]] : a).map(x => Math.round(x * 100) / 100); return [foco.i, foco.lado * p.esp, foco.sig ? 1 : 0, Math.round(foco.t * 10) / 10, Math.round(clock * 10) / 10, ...v(score), ...(baile ? [baile.meta, ...v(baile.p)] : [-1, 0, 0])]; };
function sigueBatalla(f, p) {
  if (!Array.isArray(f) || f.length !== 10 || !f.every(Number.isFinite)) return; const [i, lado, sig, t, c, a, b, m, x, y] = f, v = (q, r) => p.lado ? [r, q] : [q, r], l = (lado < 0 ? -1 : 1) * p.esp;
  if (Math.abs(c - clock) > .4) clock = clamp(c, -20, TIME); score = v(clamp(a, 0, 999), clamp(b, 0, 999));
  if (m >= 0) { if (!baile) ultimoBaile(score[1] > score[0] ? 1 : 0, clamp(m, 0, tope)); baile.p = v(clamp(x, 0, 9), clamp(y, 0, 9)); return; }
  if (foco.i !== i || foco.lado !== l) { foco.lado = l; foco.i = clamp(i | 0, 0, 99) - 1; foco.sig = null; if (i > 0) muevePlato(); else { foco.i = 0; lleva(0, 0, PLATE); } } else if (sig && !foco.sig) avisaPlato(); foco.t = clamp(t, 0, TURNO);
}
const remate = p => { const id = p.mio ? '' : p.cabeza || p.id, l = !p.vestido && (REMATE[id] && EQUIPO.includes(p) ? REMATE[id] : REMATE2[id] && [p.kill, ...REMATE2[id]]); if (!l) return p.kill; let n; do n = Math.random() * 3 | 0; while (n === p.ult); p.ult = n; return l[n]; };
// Un disparo mío que da: marca en la mira, y si iba a compás suma. Fallar el tiro no rompe la cadena, disparar a destiempo sí
function acierto(s, t, k) {
  const e = $('marca'); e.className.baseVal = ''; void e.getBoundingClientRect(); e.className.baseVal = s.beat ? 'oro' : 'da'; snd.acierto(s.beat); tiembla(15);
  if (k < 1 && frenteT < now) { frenteT = now + 4; num(t.x, t.y + 5.2, t.z, 'De frente aguanta', '#cfe9ff', .7); }
  if (!s.beat) return; if (!me.auto) aprendio(1); me.combo++; me.beats++; cnt.compas = me.beats; me.sube(.025 * pulsos(me.d.reload)); if (me.combo % 4 === 0) { me.acd = Math.max(0, me.acd - 3); if (msgT < 1) say(me.combo === 4 && !(sabe & 8) && !enRed() ? '¡Compás x4! Así se carga la estrella' : '¡Compás x' + me.combo + '!', me.combo === 4 && !(sabe & 8) ? 2.2 : .9); } else if (msgT <= 0 && (me.combo < 4 || s.beat > 1)) say(s.beat > 1 ? '¡CLAVADO!' : '¡A compás!', .6);
}
function impact(s, tank) {
  dropShell(s); if (R && R.impacto) R.impacto(G, s); const c = MUNI[s.id][1], big = s.mega;
  burst(s.x, s.y, s.z, big ? 40 : 11, big ? [...c, '#ff7a1f', '#ffffff'] : c, big ? 15 : 7, big ? .6 : .26); smoke(s.x, s.y, s.z, big ? 12 : 3, big ? 2 : .6); if (s.y - ground(s.x, s.z) < 1.5) splat(s.x, s.z, big ? 5 : 1.3, c[0], big ? 10 : 6);
  snd.boom(s, big ? 1.6 : .5); if (big) shake = Math.max(shake, .7 * near(s));
  if (tank) { destello(s.x, s.y, s.z, big ? 2.6 : 1.2); // Blindaje: de frente aguanta, por detrás duele
    const a = Math.abs(wrap(Math.atan2(-s.vx, -s.vz) - tank.yaw)), k = a < .7 ? .7 : a > 2.3 ? 1.5 : 1; if (s.by === me) acierto(s, tank, k); tank.damage((big ? 45 : s.by.d.dmg) * s.prem * extra(s.by, tank, s.beat) * rnd(1.1, .9) * k, s.by, 0, k > 1 ? '¡Por detrás!' : ''); snd.hit(near(s) * .6);
  }
  if (!tank) { const o = cualEs(s.x, s.y, s.z); if (o) golpea(o, (big ? 90 : s.by.d.dmg) * (s.by.human ? s.prem : .6), s.by, s.x, s.y, s.z); } if (big) for (const o of [...MUEBLES]) if (!o.t && Math.hypot(o.x - s.x, o.z - s.z) < 7) golpea(o, 60, s.by, o.x, s.y, o.z);
  const rad = big ? 8 : 2.6; for (const o of tanks) if (o !== tank && o.team !== s.by.team && !o.dead) { const d = Math.hypot(o.x - s.x, o.z - s.z); if (d < rad + 1.2 && Math.abs(o.y - s.y) < 6) o.damage((big ? 58 : s.by.d.dmg * .35) * (1 - .5 * d / (rad + 1.2)), s.by, 0, ''); }
  for (const t of TREATS) if (!t.t && Math.hypot(t.x - s.x, t.z - s.z) < rad) squash(t);
}
// ---------- Muebles que se rompen ----------
// Aguantan unos cuatro disparos: a la mitad se tuercen, al final saltan en trozos y sueltan una magdalena. Vuelven solos
const VUELVE = 28, sueltas = [];
function trozo(o, e) {
  const p = o.g.attributes.position, c = o.g.attributes.color, A = p.array, C = c.array, n = o.fin - o.ini; if (!o.p0) { o.p0 = A.slice(o.ini, o.fin); o.c0 = C.slice(o.ini, o.fin); } o.e = e;
  if (e === 2) for (let i = 0; i < n; i += 3) { A[o.ini + i] = o.x; A[o.ini + i + 1] = -40; A[o.ini + i + 2] = o.z; }
  else { const y0 = ground(o.x, o.z), a = e ? .11 : 0, s = Math.sin(a), k = Math.cos(a); for (let i = 0; i < n; i += 3) { const x = o.p0[i] - o.x, y = o.p0[i + 1] - y0; A[o.ini + i] = o.x + x * k + y * s; A[o.ini + i + 1] = y0 + y * k - x * s; A[o.ini + i + 2] = o.p0[i + 2]; for (let h = 0; h < 3; h++) C[o.ini + i + h] = o.c0[i + h] * (e ? .78 : 1); } }
  for (const q of e === 2 ? [p] : [p, c]) { const u = q.updateRange; if (u.count < 0) { u.offset = o.ini; u.count = n; } else { const f = Math.max(u.offset + u.count, o.fin); u.offset = Math.min(u.offset, o.ini); u.count = f - u.offset; } q.needsUpdate = true; }
}
// Rehace los caminos solo alrededor del mueble, y su hueco en el mapa pequeño
function rehace(o) {
  const r = o.col.r + 5; for (let i = Math.max(0, cx(o.x - r)); i <= cx(o.x + r); i++) for (let j = Math.max(0, cx(o.z - r)); j <= cx(o.z + r); j++) { const p = { x: wx(i), z: wx(j) }; grid[j * GN + i] = Math.abs(p.x) > 45 || Math.abs(p.z) > 45 || pushOut(p, 2.1) ? 1 : 0; }
  for (const t of tanks) if (t.ai && t.ai.path.length) t.ai.goal = null; mapaCol();
}
const colores = o => { const l = [], c = o.c0 || o.g.attributes.color.array.slice(o.ini, o.fin); for (let i = 0; i < 5; i++) { const k = (Math.random() * c.length / 3 | 0) * 3; l.push('#' + new T3.Color(c[k], c[k + 1], c[k + 2]).getHexString()); } return l; };
function golpea(o, n, by, x, y, z) {
  if (o.t || !n) return; o.hp -= n; o.pal = colores(o); burst(x, y, z, 6, o.pal, 7, .3); if (o.hp > 0) { if (o.hp < 60 && !o.e) { trozo(o, 1); smoke(o.x, ground(o.x, o.z) + 1, o.z, 3, .8); } return; }
  destroza(o); if (enRed()) RED.mueble(o.col.m);
}
function destroza(o) {
  if (o.t) return; o.t = VUELVE; const y = ground(o.x, o.z), R = o.col.r, alto = Math.min(5, o.col.h - y), p = o.pal || colores(o); trozo(o, 2); COL.splice(COL.indexOf(o.col), 1); rehace(o);
  for (let i = 0; i < 3; i++) burst(o.x + rnd(R * .5, -R * .5), y + alto * (.25 + i * .25), o.z + rnd(R * .5, -R * .5), 8, p, 11, .55); smoke(o.x, y + 1.5, o.z, 6, 1.3); snd.boom(o, 1.1); shake = Math.max(shake, .3 * near(o));
  if (!mis || !RETOS[mis.k].sinBichos) { const c = sueltas.find(c => c.t) || (sueltas.length < 6 && TREATS[0] ? (() => { const m = TREATS[0].m.clone(); world.W.add(m); const c = { m, t: 1, una: true }; sueltas.push(c); TREATS.push(c); return c; })() : null); if (c) { Object.assign(c, { x: o.x, z: o.z, t: 0 }); c.m.position.set(o.x, y, o.z); c.m.visible = true; } }
}
function muebles(dt) { for (const o of MUEBLES) if (o.t) { o.t = Math.max(.01, o.t - dt); if (o.t > .01 || tanks.some(t => !t.dead && Math.hypot(t.x - o.x, t.z - o.z) < o.col.r + 2.4)) continue; repone(o); smoke(o.x, ground(o.x, o.z) + 1, o.z, 7, 1.2); if (near(o) > .4) snd.pop(near(o) * .6); } }
function repone(o) { if (o.t) COL.push(o.col); const antes = o.t; o.t = 0; o.hp = 110; if (o.e) trozo(o, 0); if (antes) rehace(o); }
const arregla = () => { for (const o of MUEBLES) if (o.t || o.e || o.hp < 110) repone(o); for (const c of sueltas) { c.t = 1; c.m.visible = false; } };
const cualEs = (x, y, z) => { for (const c of COL) { if (c.m === undefined || y > c.h + .3) continue; const dx = x - c.x, dz = z - c.z; if (c.hw === undefined ? dx * dx + dz * dz < (c.r + .2) ** 2 : Math.abs(dx * c.c - dz * c.s) < c.hw + .2 && Math.abs(dx * c.s + dz * c.c) < c.hd + .2) return MUEBLES[c.m]; } return null; };
function moveShells(dt) {
  for (let i = shells.length; i--;) { const s = shells[i]; let gone = false; for (let k = 0; k < 3 && !gone; k++) { const h = dt / 3; s.x += s.vx * h; s.z += s.vz * h; s.y += s.vy * h - 7 * h * h; s.vy -= 14 * h; for (const o of tanks) if (o.team !== s.by.team && !o.dead && (o.x - s.x) ** 2 + (o.z - s.z) ** 2 < (s.mega ? 6 : 3.7) * o.size * o.size && s.y > o.y - .3 && s.y < o.y + 3.5 * o.size) { impact(s, o); gone = true; break; } if (!gone && solidAt(s.x, s.y, s.z)) { impact(s); gone = true; } } s.l -= dt; if (!gone && s.l < 0) { dropShell(s); gone = true; } if (gone) { shells.splice(i, 1); continue; } s.m.position.set(s.x, s.y, s.z); s.m.rotation.set(-Math.atan2(s.vy, Math.hypot(s.vx, s.vz)), Math.atan2(s.vx, s.vz), now * 9, 'YXZ'); }
}

// ---------- El regalo de las esquinas ----------
// En Batalla cae un regalo cada medio minuto en una de dos esquinas opuestas, con cuatro segundos de aviso. Llena la estrella
const obseq = { puesta: null, m: null, sitios: [], n: 0, t: 26 };
function regalito() {
  obseq.puesta = null; obseq.t = 24; obseq.n = Math.random() * 2 | 0; obseq.sitios = []; if (!['picnic', 'cocina', 'juguetes'].includes(world.k) || world.plan) { if (obseq.m) obseq.m.visible = false; return; }
  if (!obseq.m) { obseq.m = new T3.Group(); obseq.g = solid(geo('regalo', b => { b.add(rbox(2.6, 2.1, 2.6, .2), '#ff789f', 0, 1.05, 0).add(rbox(2.9, .6, 2.9, .15), '#d9ff6b', 0, 2.2, 0).add(rbox(.6, 2.8, 2.95, .08), '#ffffff', 0, 1.25, 0).add(rbox(2.95, 2.8, .6, .08), '#ffffff', 0, 1.25, 0); for (const s of [-1, 1]) b.add(tor(.55, .2, PI * 2, 14), '#ffd23f', s * .6, 3, 0, 0, 0, s * .5); })); obseq.h = new T3.Mesh(faro.H2.geometry, faro.H2.material.clone()); obseq.h.material.color.set('#ff789f'); obseq.m.add(obseq.g, obseq.h); obseq.h.scale.set(2.6, 22, 2.6); obseq.h.position.y = 11; scene.add(obseq.m); }
  obseq.m.visible = false; let mejor = null, md = 0; for (const q of [1, -1]) for (let x = 34; x < 44; x += 2) for (let z = 30; z < 44; z += 2) if (cabe(x * q, z, 2.8) && cabe(-x * q, -z, 2.8) && x + z > md && path(0, 14, x * q, z).length) { md = x + z; mejor = [x * q, z]; } if (mejor) obseq.sitios = [mejor, [-mejor[0], -mejor[1]]];
}
function regalo(dt) {
  if (!nueva || enRed() || !obseq.sitios.length || baile) { if (obseq.puesta && baile) { obseq.puesta = null; obseq.m.visible = false; } return; } const p = obseq.puesta;
  if (!p) { if ((obseq.t -= dt) > 0) return; const [x, z] = obseq.sitios[obseq.n++ % 2]; obseq.puesta = { x, z, t: 4 }; obseq.m.position.set(x, ground(x, z), z); obseq.m.visible = true; obseq.g.position.y = 40; if (msgT < .8) say('Cae un regalo en la esquina', 1.8); tone(900, 1300, .2, .18); return; }
  if (p.t > 0) { p.t -= dt; obseq.g.position.y = Math.max(0, p.t * 14); if (p.t <= 0) { smoke(p.x, obseq.m.position.y + .5, p.z, 7, 1); snd.boom(p, .5); } return; }
  obseq.g.rotation.y += dt; obseq.h.material.opacity = .28 + .1 * Math.sin(now * 4);
  const t = tanks.find(t => !t.dead && !t.fijo && Math.hypot(t.x - p.x, t.z - p.z) < 3.4); if (!t) return; obseq.puesta = null; obseq.t = 30; obseq.m.visible = false; burst(p.x, t.y + 2, p.z, 34, ['#ff789f', '#d9ff6b', '#ffd23f', '#ffffff'], 13, .42); t.joy = 1.5; t.acd = 0; t.hp = Math.min(t.d.hp, t.hp + 40);
  if (t.human) { snd.win(); if (!t.num) { t.carga = 1; t.arma(); } } else { snd.pop(near(t)); t.prisa = 4; feedTxt(t, 'coge el regalo'); }
}

// ---------- Baile y eventos ----------
// Al caer, un tanque suelta su plato: quien pare encima y baile un poco lo cobra
function addDish(t) { const m = world.dish(); m.position.set(t.x, orilla(t.x, t.z), t.z); m.scale.setScalar(1.3); dishes.push({ m, x: t.x, z: t.z, team: t.team, l: 8 }); }
// Quedándose tres pulsos, cada toque a compás suma uno más; tres de tres es un bailazo y todo el equipo recarga al doble
function groove(t, dt) {
  // En Batalla, tu equipo puede recoger su propio plato antes de que se lo bailen
  if (!mis) { const i = dishes.findIndex(d => d.team === t.team && d.l < 7.2 && (d.x - t.x) ** 2 + (d.z - t.z) ** 2 < 9); if (i >= 0) { const d = dishes[i]; scene.remove(d.m); dishes.splice(i, 1); burst(d.x, t.y + 1, d.z, 10, ['#ffffff', '#8fd9f2'], 7, .3); if (t.human) { t.sube(.12); num(t.x, t.y + 4, t.z, '¡Plato salvado!', '#8fd9f2', 1); snd.pop(1); } } }
  const d = !t.turbo && Math.abs(t.v) < 2.2 && dishes.find(d => d.team !== t.team && (d.x - t.x) ** 2 + (d.z - t.z) ** 2 < 10); if (!d) { t.dance = Math.max(0, t.dance - dt * 4); return; }
  if (!t.dance) { t.cobrado = false; t.pasos = 0; t.pulso = -1; }
  { const n = Math.floor((now - t0) / BEAT); if (n !== t.nota && t.dance > .1) { t.nota = n; if (near(t) > .35) num(t.x + rnd(1.2, -1.2), t.y + 5, t.z, n % 2 ? '♪' : '♫', '#d9ff6b', 1.1); } }
  t.dance += dt; d.l = Math.max(d.l, .5); if (Math.random() < .25) bit(t.x + rnd(2, -2), t.y + 1, t.z + rnd(2, -2), 0, 4, 0, .3, .6, pick(['#ff789f', '#d9ff6b', '#8dd8c8', '#ffd23f']), -1);
  if (t.dance > 1.2 && !t.cobrado) { t.cobrado = true; suma(t, nueva ? PTS.dance : DANCE); if (t.human) t.sube(.12); t.danced++; t.acd = Math.max(0, t.acd - 5); if (!t.team) cnt.bailes = (cnt.bailes || 0) + 1; t.hp = Math.min(t.d.hp, t.hp + 25); t.joy = 1.2; burst(t.x, t.y + 1, t.z, 22, ['#ff789f', '#d9ff6b', '#8dd8c8', '#ffd23f'], 11, .36); const pal = tanks.find(o => o !== t && o.team === t.team && !o.dead && Math.hypot(o.x - t.x, o.z - t.z) < 6); if (pal) { suma(t, 2); pal.joy = 1.2; } if (t.human) { snd.heal(); if (!t.auto) aprendio(2); num(t.x, t.y + 4, t.z, pal ? 'En grupo +5' : '+3', '#d9ff6b', 1.2); } else if (near(t) > .5) snd.pop(near(t)); }
  if (t.cobrado && (t.dance > (t.human && !t.auto ? 3 * BEAT + .2 : 1.2) || t.pasos > 2)) { t.dance = 0; d.l = 0; if (d.oro && G) G.oroT = 0; }
}
// Un toque mientras se baila: vale uno por pulso
function paso(t) {
  const n = Math.round((inp.tap - t0 - desfase) / BEAT), ok = Math.abs(yerro(inp.tap)) < LEVEL[mis ? mis.lv : level].compas + .03 && n !== t.pulso; inp.tap = -9; if (!ok) { tone(160, 110, .1, .3, 'square'); return; }
  t.pulso = n; t.pasos++; suma(t, 1); t.sv += 5; t.joy = .6; snd.acierto(true); tiembla(15); num(t.x, t.y + 4.6, t.z, '+1', '#ffd23f', 1); burst(t.x, t.y + 2, t.z, 10, ['#d9ff6b', '#ff789f', '#ffd23f'], 8, .3);
  if (t.pasos > 2) { t.acd = 0; for (const o of tanks) if (o.team === t.team) o.prisa = 4; say('¡BAILAZO!', 1.6); t.sube(.25); snd.win(); shake = .4; burst(t.x, t.y + 1, t.z, 40, ['#d9ff6b', '#ff789f', '#ffd23f', '#8dd8c8'], 15, .5); }
}
const EVENT = [{ n: '¡Conga!', d: 'El plato vale doble si sois dos', s: 9 }, { n: '¡Lluvia de magdalenas!', d: 'Aplástalas: un punto cada una', s: 10 }, { n: '¡Sube el DROP!', d: 'Todos recargan el doble de rápido', s: 8 }];
const CLASICO = new Set(['red', 'redeq', 'derribos', 'bailes', 'magdalenas', 'jefe', 'puntos', 'aguanta', 'duelo']);
function events(dt) {
  if (ev && ev.on) { ev.l -= dt; if (ev.k === 1) for (const c of world.rain) if (c.on) { c.y = Math.max(0, c.y - 17 * dt); c.m.position.y = ground(c.x, c.z) + c.y; c.m.rotation.y += dt * 2; } if (ev.l <= 0) { world.rain.forEach(c => c.on = c.m.visible = false); ev = null; evN = mis && mis.k === 'magdalenas' ? 3 : 21; if (evN === 3) evLast = 0; } return; }
  if (baile || R && (!CLASICO.has(mis.k) || enRed())) return; if (mis && (mis.tipo === 'primera' || mis.tipo === 'camp' && !mis.i)) return; evN -= dt; if (!ev && evN < 3) { let k; do k = Math.random() * 3 | 0; while (k === evLast); if (mis && mis.k === 'magdalenas') k = 1; else if (!nueva && mis.k !== 'puntos') k = 2; // la lluvia y la conga dan puntos, y solo aquí sirven
    evLast = k; ev = { k, l: EVENT[k].s, on: false }; if (k === 2) ev.a = Math.ceil((now - t0 + 3) / (4 * BEAT)) * 4 * BEAT; say(EVENT[k].n, 2.4); tone(660, 660, .12, .2); tone(880, 880, .2, .2, 'triangle', .15); }
  if (ev && evN <= 0 && (ev.a === undefined || now - t0 >= ev.a)) { ev.on = true; if (ev.k === 2) shake = Math.max(shake, .35); if (ev.k === 1) for (const c of world.rain) { const p = { x: rnd(26, -26), z: rnd(26, -26) }; pushOut(p, 2.5); c.x = p.x; c.z = p.z; c.y = rnd(34, 18); c.on = c.m.visible = true; c.m.position.set(c.x, c.y, c.z); } }
}

// ---------- Máquina ----------
// Buen ojo: sus tiros vuelan más rápido
const vuela = t => t.d.shell * (t.pod === 'vista' ? 1.2 : 1);
// Se apunta con el rumbo que llevaba el blanco hace un instante: quien va recto recibe y quien cambia de rumbo se libra
const RETRASO = .15, lead = (a, b) => { const t = Math.hypot(b.x - a.x, b.z - a.z) / vuela(a), q = !enRed() && !b.boss && !b.fijo && b.hist && b.hist.find(h => h[0] >= now - RETRASO - .001) || [0, b.v, b.yaw]; return { x: b.x + Math.sin(q[2]) * q[1] * t * .85, y: b.y + 1.3, z: b.z + Math.cos(q[2]) * q[1] * t * .85 }; };
// En Batalla no te disparan todos a la vez: los dos más cercanos en normal, uno en fácil
const cola = t => { const q = t.ai.tgt; if (!nueva || !q.human || enRed()) return false; let n = 0; const d = Math.hypot(t.x - q.x, t.z - q.z); for (const o of tanks) if (o !== t && o.team === t.team && !o.dead && o.ai.tgt === q && Math.hypot(o.x - q.x, o.z - q.z) < d) n++; return n >= CERCO[mis ? mis.lv : level]; };
// Quien te apunta desde fuera de tu vista asoma primero su flecha y espera: así se puede reaccionar
const AVISO = { facil: 1.2, medio: 1, normal: 1, fuerte: .8, dificil: .5 };
function acecha(t) {
  const a = t.ai; if (!nueva || a.tgt !== me || me.auto || enRed()) return false;
  if (Math.abs(wrap(Math.atan2(t.x - me.x, t.z - me.z) - view.yaw)) < (H > W ? .42 : .8)) { a.av = -9; a.avT = now; return false; }
  if (now - (a.avT ?? -9) > 3) { a.av = now; flecha(t); } a.avT = now; return now - a.av < AVISO[mis ? mis.lv : level];
}
const resbala = () => mis && mis.mod === 'hielo' || !!(G && G.J && G.J.hielo > now);
function brain(t, dt) {
  if (t.paron > now) { t.drive(0, 0, dt); return; }
  const a = t.ai, nv = mis ? mis.lv : level, L = t.team === 0 && !t.human && (!nueva || nv === 'facil' || enRed()) ? LEVEL.normal : LEVEL[nv]; a.think -= dt;
  if (a.think <= 0) {
    a.think = .3; let best = null, bs = 1e9; for (const o of tanks) { if (o.team === t.team || o.dead) continue; const d = Math.hypot(o.x - t.x, o.z - t.z); if (d > 48 || (oculto(o, t) && d > 12) || !sees(t, o)) continue; const s = d + Math.min(o.hp, 120) * .1 + (o.inv > 0 ? 30 : 0) - (o === a.tgt ? 6 : 0) - (t.team && R && R.prefiere && R.prefiere(G) === o ? 15 : 0); if (s < bs) { bs = s; best = o; } }
    if (best !== a.tgt) { a.tgt = best; a.seen = now; } a.err = rnd(L.err, -L.err) * (a.tgt && !t.boss ? (.7 + .6 * Math.min(1, Math.abs(a.tgt.v) / 10)) * (now - a.seen < 1.4 ? 1.35 : 1) : 1);
    if (!a.goal || a.goal.t < now || Math.hypot(a.goal.x - t.x, a.goal.z - t.z) < 3) {
      const low = t.hp < t.d.hp * .4, b = low && BERRIES.filter(b => !b.t).sort((p, q) => Math.hypot(p.x - t.x, p.z - t.z) - Math.hypot(q.x - t.x, q.z - t.z))[0]; let g;
      const cl = (l, m) => l.map(o => [Math.hypot(o.x - t.x, o.z - t.z), o]).filter(o => o[0] < m).sort((p, q) => p[0] - q[0])[0], ds = cl(dishes.filter(d => d.team !== t.team && d.l > 1.5), a.tgt ? 9 : 17), rn = ev && ev.on && ev.k === 1 && cl(world.rain.filter(c => c.on), 22);
      const ri = R && (R.ir && R.ir(G, t) || t.human && G.guia && { ...G.guia, t: 1 });
      if (ri) g = { x: clamp(ri.x, -43, 43), z: clamp(ri.z, -43, 43), t: now + ri.t, recto: ri.recto }; else if (b) g = { x: b.x, z: b.z, t: now + 7 }; else if (ds) { a.dish = ds[1]; g = { x: ds[1].x, z: ds[1].z, t: now + 4 }; } else if (rn) g = { x: rn[1].x, z: rn[1].z, t: now + 3 }; else if (obseq.puesta && nueva && t.slot === 2 && Math.hypot(obseq.puesta.x - t.x, obseq.puesta.z - t.z) < 30) g = { x: obseq.puesta.x, z: obseq.puesta.z, t: now + 5 };
      else if (a.tgt && Math.random() < (baile ? .12 : t.slot === 2 ? .75 : .35)) { const an = Math.atan2(t.x - a.tgt.x, t.z - a.tgt.z) + rnd(1.3, -1.3), r = t.id === 'ding' ? 7 : t.d.rng; g = { x: clamp(a.tgt.x + Math.sin(an) * r, -43, 43), z: clamp(a.tgt.z + Math.cos(an) * r, -43, 43), t: now + 3 }; }
      else { const q = !nueva ? { x: 0, z: 0, r: PLATE } : foco.sig && t.slot !== 1 ? foco.sig : foco, an = rnd(6.28), r = q.x || q.z ? rnd(q.r * .8) : rnd(9.5, 6.4); g = { x: q.x + Math.sin(an) * r, z: q.z + Math.cos(an) * r, t: now + 5 }; }
      a.goal = g; a.path = g.recto ? [[g.x, g.z]] : path(t.x, t.z, g.x, g.z);
    }
    const E = a.tgt && Math.hypot(a.tgt.x - t.x, a.tgt.z - t.z);
    if (!t.acd && !t.paz && ((t.id === 'pura' && a.tgt && E < 32) || (t.id === 'kiko' && a.tgt && E < 15) || (t.id === 'blanca' && t.hp < t.d.hp * .55) || (t.id === 'gambin' && a.tgt && E < 7) || (t.id === 'pompa' && a.tgt && t.hp < t.d.hp * .75) || (t.id === 'piezas' && tanks.some(o => o.team === t.team && !o.dead && o.hp < o.d.hp * .6)) || (t.id === 'ding' && a.tgt && E < 9))) { t.special(); if (t.id === 'kiko') { a.goal = { x: a.tgt.x, z: a.tgt.z, t: now + 1.5 }; a.path = [[a.tgt.x, a.tgt.z]]; } }
  }
  if (a.dish && (a.dish.l <= 0 || Math.hypot(a.dish.x - t.x, a.dish.z - t.z) > 20)) a.dish = null; if (a.dish && Math.hypot(a.dish.x - t.x, a.dish.z - t.z) < 2.7) { a.path = []; a.goal = { x: 99, z: 99, t: now + .3 }; }
  while (a.path.length && Math.hypot(a.path[0][0] - t.x, a.path[0][1] - t.z) < 2.2) a.path.shift();
  const px = t.x, pz = t.z; if (a.back > 0) { a.back -= dt; t.drive(t.yaw + Math.PI + a.err * 3, 1, dt); } else if (a.path.length) {
    // Desde Picante, quien está en tu mira cambia de rumbo
    if (t === lock && t.team && !t.boss && !enRed() && !['facil', 'medio'].includes(nv)) { if (!(a.zt > now)) { a.zt = now + rnd(1.4, .8); a.zig = (a.zig > 0 ? -1 : 1) * rnd(.85, .5); } } else a.zig = 0;
    t.drive(Math.atan2(a.path[0][0] - t.x, a.path[0][1] - t.z) + (a.zig || 0), 1, dt); a.still = Math.hypot(t.x - px, t.z - pz) < t.d.speed * dt * (resbala() ? .02 : .12) ? a.still + dt : 0; if (a.still > .9) { a.still = 0; a.back = .7; a.goal = null; } } else { t.drive(0, 0, dt); { const g = t.boss || nv === 'dificil' || nv === 'fuerte' ? .7 : nv === 'normal' ? .4 : 0; if (a.tgt && g && (t.team || nueva)) t.yaw = toward(t.yaw, Math.atan2(a.tgt.x - t.x, a.tgt.z - t.z), t.d.turn * g * dt); } }
  if (a.tgt && !a.tgt.dead && !t.paz) { const p = lead(t, a.tgt), an = Math.atan2(p.x - t.x, p.z - t.z) + a.err; t.tyaw = toward(t.tyaw, an, 2.6 * dt); if (!t.cool && now - a.seen > L.wait && now - t.shotT > t.d.reload * (1 + L.wait * .4) && Math.abs(wrap(an - t.tyaw)) < .06 && !cola(t) && !acecha(t)) t.shoot(p, Math.random() < L.beat); } else t.tyaw = toward(t.tyaw, t.yaw, 1.8 * dt);
}

// ---------- Jugador ----------
const dir = new T3.Vector3(), aim = { x: 0, y: 0, z: 0 }; let lock = null, lockT = 0;
function player(t, dt) {
  const m = Math.min(1, Math.hypot(inp.x, inp.y)); t.drive(view.yaw - Math.atan2(inp.x, inp.y), m, dt); view.idle += dt;
  if (view.giro !== undefined) { view.yaw = toward(view.yaw, view.giro, 9 * dt); if (Math.abs(wrap(view.giro - view.yaw)) < .02) view.giro = undefined; }
  if (touch && m > .3) view.yaw -= inp.x * .75 * dt * (inp.fire ? .5 : 1);
  // Ayuda de puntería: engancha al rival más cercano a la mira
  const old = lock; lock = null; const lim = touch ? APUNTA[punteria] : .06; let bs = lim, mejor = 9, keep = null, ka = 9; for (const o of tanks) { if (o.team === t.team || o.dead) continue; const d = Math.hypot(o.x - t.x, o.z - t.z), a = Math.abs(wrap(Math.atan2(o.x - t.x, o.z - t.z) - view.yaw)); const v = a - (o.hp < o.d.hp * .35 || o.dance > .1 ? .05 : 0); if (d < 62 && a < lim + 1.2 / d && v < mejor && !(oculto(o, t) && d > 16) && sees(t, o)) { mejor = v; bs = a; lock = o; } if (o === old && d < 62 && a < .3 && sees(t, o)) { keep = o; ka = a; } }
  if (R && R.sinTiros) lock = keep = null; if (keep && lock !== keep && (now - lockT < .5 || bs > ka - .08)) lock = keep; if (lock !== old) lockT = now;
  // Disparo automático: solo contra la máquina
  const fuego = inp.fire || autotiro && lock && !enRed();
  if (lock) { Object.assign(aim, lead(t, lock)); if (touch && fuego && view.idle > .12) view.yaw = toward(view.yaw, Math.atan2(lock.x - t.x, lock.z - t.z), 1.5 * dt); }
  else { { const c = Math.cos(view.pitch); dir.set(Math.sin(view.yaw) * c, Math.sin(view.pitch), Math.cos(view.yaw) * c); } const o = cam.position; let i = view.dist + 2; for (; i < 95; i += .7) if (solidAt(o.x + dir.x * i, o.y + dir.y * i, o.z + dir.z * i)) break; aim.x = o.x + dir.x * i; aim.y = o.y + dir.y * i; aim.z = o.z + dir.z * i; }
  const an = Math.atan2(aim.x - t.x, aim.z - t.z); t.tyaw = toward(t.tyaw, an, t.d.tt * dt); const tap = now - inp.tap < .3;
  if (t.dance > .1 && tap && t.pasos < 3) paso(t);
  // Con el botón mantenido, el primer tiro sale ya y los demás caen en el pulso; un toque a tiempo pega más
  const q = ev && ev.on && ev.k === 2 || t.prisa > 0 ? BEAT / 2 : BEAT, nota = n => Math.floor((n - t0 - desfase) / q), suelta = now - t.shotT > (pulsos(t.d.reload) + .6) * BEAT, cae = fuego && (suelta || nota(now) !== nota(now - DT));
  if ((cae || tap) && !t.cool && !t.dance && Math.abs(wrap(an - t.tyaw)) < .12) { const d = fallo(inp.tap), ok = tap && Math.abs(yerro(inp.tap)) < LEVEL[mis ? mis.lv : level].compas; if (tap) aprende(yerro(inp.tap)); t.shoot(aim, ok && Math.abs(yerro(inp.tap)) < .045 ? 2 : ok, !tap); if (ok) { $('bt').classList.remove('hit'); void $('bt').getBoundingClientRect(); $('bt').classList.add('hit'); } else if (tap) t.combo = 0; inp.tap = -9; } if (inp.abl) { inp.abl = false; if (t.num) { aprendio(8); t.numerito(); } else t.special(); }
}
const BUF = new T3.Vector2(); function enfoca(t, y) { ren.getDrawingBufferSize(BUF); cam.updateMatrixWorld(); const d = Math.hypot(t.x - cam.position.x, t.y + y - cam.position.y, t.z - cam.position.z); V3.set(t.x, t.y + y, t.z).project(cam); FOCO.value.set((V3.x + 1) * BUF.x / 2, (V3.y + 1) * BUF.y / 2, .28 * Math.min(BUF.y, BUF.x * 1.3), Math.max(0, d - 2)); }
function camera(dt) {
  encuadra(H > W && state !== 'end' && !FUERA.has(state) ? Math.round(H * .11) : 0);
  if (state === 'end' && fiesta) { const f = fiesta, tall = f.foto || H > W, a = f.a + Math.sin(f.t * .5) * .35; let r = tall ? 14 : 9.5; for (; r > 8; r -= 1) if (!solidAt(f.x + Math.sin(a) * r, ground(f.x, f.z) + 5, f.z + Math.cos(a) * r)) break; const y = ground(f.x, f.z); FOCO.value.w = 0; cam.position.set(f.x + Math.sin(a) * r, y + (tall ? 5.2 : 3.4), f.z + Math.cos(a) * r); V.set(f.x, y + (tall ? f.panel && !f.foto ? -2.2 : 1.6 : 2.4), f.z); if (f.panel && !tall) { V.x += Math.cos(a) * 4; V.z -= Math.sin(a) * 4; } cam.lookAt(V); sun.target.position.set(f.x, 0, f.z); sun.position.copy(sun.target.position).add(SOL); return; }
  if (FUERA.has(state)) { const p = show, tall = H > W, ed = state === 'edit', sh = state === 'shop', a = SPOT[2] + (ed ? .25 : sh && cat === 'a' ? 1.5 : .3) + Math.sin(now * .35) * (ed || sh && cat === 'a' ? .4 : sh ? .8 : .28), r = (tall ? 10.5 : 9) * (ed ? .58 : sh ? .92 : 1); V.set(p.x, p.y + (ed ? p.m.top + p.m.seat + (tall ? -.75 : .8) : tall ? sh ? -1.5 : -1 : 1.6), p.z); const sx = Math.cos(a), sz = -Math.sin(a); if (!tall) { V.x += sx * (ed ? 1.7 : 2.7); V.z += sz * (ed ? 1.7 : 2.7); } cam.position.set(p.x + Math.sin(a) * r, p.y + (ed ? p.m.top + p.m.seat + 1.3 : 3.2), p.z + Math.cos(a) * r); cam.lookAt(V); enfoca(p, 2); sun.target.position.set(p.x, 0, p.z); }
  else {
    const t = me, c = Math.cos(view.pitch); if (t.dead && t.verdugo && !t.verdugo.dead && !calm) view.yaw = toward(view.yaw, Math.atan2(t.verdugo.x - t.x, t.verdugo.z - t.z), 3 * dt); dir.set(Math.sin(view.yaw) * c, Math.sin(view.pitch), Math.cos(view.yaw) * c); const ox = t.x - Math.cos(view.yaw) * 1.7, oz = t.z + Math.sin(view.yaw) * 1.7, py = t.y + (H > W ? 7.4 : 5.6), full = H > W ? 15 : 10.5; let d = 1.5; for (; d < full; d += .5) if (solidAt(ox - dir.x * d, py - dir.y * d, oz - dir.z * d, true)) break; { const v0 = view.dist || full, D = Math.min(d, full); view.dist = D < v0 ? v0 - Math.min((v0 - D) * (1 - Math.exp(-20 * dt)), 30 * dt) : v0 + Math.min((D - v0) * (1 - Math.exp(-5 * dt)), 9 * dt); }
    const s = calm ? 0 : shake * .35; cam.position.set(ox - dir.x * view.dist + rnd(s, -s), Math.max(py - dir.y * view.dist, ground(t.x, t.z) + 1) + rnd(s, -s), oz - dir.z * view.dist + rnd(s, -s)); cam.lookAt(V.copy(cam.position).add(dir)); if (view.culata > 0) { cam.rotateX(view.culata); view.culata = Math.max(0, view.culata - dt * .17); } sun.target.position.set(t.x + dir.x * 14, 0, t.z + dir.z * 14); enfoca(t, 1.5); for (const o of tanks) { const lejos = Math.hypot(o.x - cam.position.x, o.z - cam.position.z) > (o === t ? 3 : 5); o.cerca = o === t ? +lejos : clamp((o.cerca ?? 1) + (lejos ? dt : -dt) / .12, 0, 1); o.m.g.visible = !o.dead && o.cerca > .02; o.m.g.scale.setScalar(o.size * Math.max(.02, o.cerca)); }
  }
  sun.position.copy(sun.target.position).add(SOL); shake = Math.max(0, shake - dt * 2.2);
}

// ---------- Reglas ----------
// Cada consejo sale una vez por partida hasta que lo haces una vez; entonces no vuelve
let tips = 0, quieto = 0, sabe = mem.get('sabe', 0) | 0; const aprendio = b => { if (sabe & b) return; sabe |= b; mem.set('sabe', sabe); };
// Primera partida con el dedo: conducir, girar y disparar, cada cosa señalada en su sitio
const CLASE = [['joy', () => zurdo ? 'der' : 'izq', 'Arrastra aquí para conducir'], ['', () => zurdo ? 'izq' : 'der', 'Arrastra aquí para girar'], ['fire', () => (zurdo ? 'izq' : 'der') + ' rojo', 'Pulsa el botón rojo: dispara']];
function cierraClase() { clase = null; $('clase').hidden = true; for (const k of ['joy', 'fire']) $(k).classList.remove('aqui'); $('hud').classList.remove('aprende'); }
function leccion(dt) {
  const c = clase, [id, lado, txt] = CLASE[c.n]; if (!c.puesta) { c.puesta = true; if (!c.h) { c.h = [0, 0, 0]; c.k = 0; view.gira = 0; c.tiro = me.shotT; } $('hud').classList.add('aprende'); $('clase').hidden = false; $('clase').className = lado(); $('clase').textContent = txt; for (const k of ['joy', 'fire']) $(k).classList.toggle('aqui', k === id); }
  if (!enRed()) me.inv = Math.max(me.inv, .3); c.total += dt; if (Math.hypot(inp.x, inp.y) > .3) c.k += dt; c.h[0] ||= c.k > .7; c.h[1] ||= view.gira > .5; c.h[2] ||= me.shotT > c.tiro;
  // Valen en cualquier orden: lo que ya has hecho no se vuelve a pedir
  if (c.h[c.n]) { snd.pop(1); c.puesta = false; while (c.h[c.n]) c.n++; } if (c.n > (R && R.sinTiros ? 1 : 2)) { mem.set('mandos', true); cierraClase(); say('¡Listo!', 1); } else if (c.total > (enRed() ? 25 : 90)) cierraClase();
}
// Lo que puede hacer una trampa. El daño solo cuenta en los tanques que lleva este móvil
const TG = { get tanks() { return tanks; }, sees, solidAt, pushOut, tone, burst, bit, say, oye: l => Math.max(...l.map(near)), shake(v) { shake = Math.max(shake, v); }, hiere(t, n, p) { t.damage(n, null, 0, ''); if (t.human && !t.dead) num(t.x, t.y + 5, t.z, p, '#ffd23f', .9); }, empuja(t, x, z) { t.x += x * .16; t.z += z * .16; t.sv += 7; t.v *= .3; pushOut(t, 1.7); } };
let pasoB = 0;
function coach() {
  if (nueva && !(sabe & 256)) { const n = !foco.sig && !foco.i ? 0 : baile ? 2 : 1; if (pasoB < n + 1 && now - t0 > 1.5) { pasoB = n + 1; say(['Entra en el aro: ahí se ganan los puntos', 'El plato cambia de sitio: sigue la flecha', 'Aguanta 5 segundos en el plato y ganas'][n], 3.4); if (n === 2) aprendio(256); return; } }
  const t = now - t0, da = (b, x) => { tips |= b; say(x, 3); }, falta = b => !((tips | sabe) & b) && !(mis && mis.tipo === 'camp' && !mis.i && b > 1);
  if (falta(1) && t > 4) da(1, 'Pulsa cuando el aro se cierra'); else if (falta(2) && t > 8 && dishes.some(d => d.team === 1 && Math.hypot(d.x - me.x, d.z - me.z) < 26)) da(2, 'Para en su plato y baila'); else if (falta(4) && t > 14 && !me.acd) da(4, touch ? 'La estrella es tu especial' : 'Pulsa E: tu especial');
}
// Lo que pone bajo el marcador: el reto, el plato o el suceso en marcha
function letrero(n = [0, 0]) {
  if (baile) { const k = owner >= 0 && score[owner] >= baile.meta ? owner : -1, s = k < 0 ? owner < 0 ? 0 : Math.ceil(baile.meta - score[owner]) : Math.ceil(AGUANTE - baile.p[k]), v = 'b' + k + owner + s; if (v !== lastPlate) { lastPlate = v; const z = $('zone'); z.textContent = k < 0 ? s ? (owner ? 'Aún les faltan ' : 'Primero os faltan ') + s + (s > 1 ? ' puntos' : ' punto') : 'Último baile: ¡todos al plato!' : k ? '¡Echadlos! Ganan en ' + s : '¡Aguantad! ' + s; z.style.background = k < 0 ? '#ffd23f' : TEAMD[k]; z.style.color = k < 0 ? INK : ''; world.ring.material.color.set(k < 0 ? '#ffd23f' : TEAM[k]); } return; }
  if (owner + (ev && ev.on ? 10 * ev.k + 10 : 0) !== lastPlate) { lastPlate = owner + (ev && ev.on ? 10 * ev.k + 10 : 0); world.ring.material.color.set(owner < 0 ? platoOro ? '#ffd23f' : '#b9c3d6' : TEAM[owner]); const z = $('zone'); z.textContent = owner < 0 ? (n[0] ? 'Plato en disputa' : platoOro ? 'Plato de oro: vale doble' : 'Plato libre') : owner ? 'El plato es del rival' : '¡El plato es vuestro!'; z.style.background = owner < 0 ? INK : TEAMD[owner]; z.style.color = ''; if (R && R.n) { z.style.background = INK; z.textContent = mis.jefe ? 'Jefe: ' + byId(mis.jefe[0]).n : mis.rival ? 'Contra ' + mis.rival.p.n : mis.vs ? 'Contra ' + mis.vs : R.n; } if (ev && ev.on) { z.textContent = EVENT[ev.k].d; z.style.background = '#d9ff6b'; z.style.color = INK; } }
}
function step(dt) { DT = dt; if (inp.x || inp.y || inp.fire || inp.abl) jugado = true;
  // Mientras se enseñan los mandos no corre el reloj ni se mueve nadie más
  if (clase && !enRed()) { const c = clase; now += dt; c.par = (c.par || 0) + dt; leccion(dt); if (!me.dead) { me.tick(dt); player(me, dt); } moveShells(dt); letrero(); if (!clase) { const n = Math.floor(c.par / BEAT); t0 += n * BEAT; mstep -= n * 4; } return; }
  if (aviso1 > 0 && (aviso1 -= dt) <= 0) GB.feed(TRAMPA[world.k].n, 9000);
  now += dt; clock -= dt; for (let i = luego.length; i--;) if (luego[i].t < now) luego.splice(i, 1)[0].f(); if (habla2 && habla2.t < now) { const { q } = habla2; habla2 = null; if (!q.dead) { q.remata = true; q.say(q.p.go, true); } } if (clase) leccion(dt); else if (!me.auto && !me.dead && msgT <= 0 && (nueva || CLASICO.has(mis.k))) coach();
  // Nadie gana mirando: si en una misión llevas un rato sin tocar nada, tu equipo se para a esperarte
  if (inp.x || inp.y || inp.fire || view.idle < 1 || me.auto || me.dead) quieto = 0; else quieto += dt; const pasmado = mis && !enRed() && quieto > 9; if (pasmado && msgT <= 0) say('Tu equipo te espera', 2);
  const mt = para > 0 ? dt * .12 : dt; if (para > 0) para -= dt;
  for (const t of tanks) { t.tick(mt); if (!t.dead) t.human && !t.auto ? player(t, mt) : t.o.cerebro ? RETOS.cerebros[t.o.cerebro](G, t, mt) : pasmado && !t.team ? t.drive(0, 0, mt) : brain(t, mt); }
  for (let i = 0; i < tanks.length; i++) for (let j = i + 1; j < tanks.length; j++) { const a = tanks[i], b = tanks[j]; if (a.dead || b.dead) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01; const D2 = 1.8 * (a.size + b.size); if (d < D2) { const k = (D2 - d) / 2 / d, pa = enRed() ? 1 : (a.d.hp * a.size) ** 4, pb = enRed() ? 1 : (b.d.hp * b.size) ** 4, ka = a.fijo ? 0 : b.fijo ? 2 * k : 2 * k * pb / (pa + pb), kb = b.fijo ? 0 : 2 * k - ka; if (!(a.toque > now) && Math.hypot(a.hx - b.hx, a.hz - b.hz) > 7) { a.toque = now + .6; a.sv -= 4; b.sv -= 4; snd.clank(near(a)); if (a.human || b.human) { shake = Math.max(shake, .22); tiembla(20); } } a.x -= dx * ka; a.z -= dz * ka; b.x += dx * kb; b.z += dz * kb; if (a.team !== b.team) for (const [p, q] of [[a, b], [b, a]]) if (p.pod === 'embiste' && Math.abs(p.v) > 7 && !p.ram) { p.ram = 1; q.damage(9 * p.pk, p, 0, '¡Pumba!'); } if (!a.fijo) pushOut(a, 1.7 + (a.size - 1) * .6); if (!b.fijo) pushOut(b, 1.7 + (b.size - 1) * .6); } }
  if (world.trampa && !(R && R.sinTrampa)) { Object.assign(TG, { dt, esp: G && G.esp || 1, yaw: view.yaw }); world.trampa(G && G.T !== undefined ? G.T : now - t0, TG); if (state !== 'play') return; }
  moveShells(mt); muebles(dt); regalo(dt); events(dt); if (R && R.paso) { R.paso(G, dt); if (state !== 'play') return; }
  for (let i = dishes.length; i--;) { const d = dishes[i]; d.l -= dt; d.m.rotation.y += dt; d.m.scale.setScalar(1.3 * clamp(d.l * 2, .01, 1) * (1 + .05 * Math.sin(now * 9.24))); if (d.l <= 0) { scene.remove(d.m); dishes.splice(i, 1); } }
  for (let i = pools.length; i--;) { const p = pools[i]; p.l -= dt; if (p.l < 0) { pools.splice(i, 1); continue; } if (Math.random() < .3) { const a = rnd(6.28), r = rnd(4.5); bit(p.x + Math.sin(a) * r, ground(p.x, p.z) + .3, p.z + Math.cos(a) * r, 0, 3, 0, .28, .5, pick(['#ff5a1f', '#ffb020']), -1); } for (const t of tanks) if (t.team !== p.by.team && !t.dead && Math.hypot(t.x - p.x, t.z - p.z) < 5.6) { t.slow = .2; t.burn += dt; if (t.burn > .5) { t.burn = 0; t.damage(12, p.by, 0, ''); } } }
  for (const a of [TREATS, BERRIES]) for (const c of a) { if (c.t && !c.una) { c.t = Math.max(0, c.t - dt); if (!c.t) c.m.visible = true; } }
  for (const b of BERRIES) { b.m.rotation.y = now * 1.6; b.m.position.y = ground(b.x, b.z) + .6 + Math.sin(now * 3) * .2; }
  // El plato: gana puntos quien tenga más tanques encima
  const n = [0, 0]; if (!world.plan) for (const t of tanks) if (!t.dead && !t.fijo && (nueva ? enPlato(t) : Math.hypot(t.x, t.z) < PLATE)) n[t.team]++; owner = n[0] > n[1] ? 0 : n[1] > n[0] ? 1 : -1; if (owner >= 0 && llevaPuntos()) score[owner] += (nueva ? PTS.hold : HOLD) * dt * (ev && ev.on && ev.k === 0 && n[owner] > 1 ? 2 : 1) * (platoOro ? 2 : 1);
  if (nueva && !platoOro && !baile && clock < 30) { platoOro = true; lastPlate = -2; say('¡Plato de oro! Vale doble', 2.4); snd.win(); }
  letrero(n);
  if (!nueva) { const v = R.val(G); if (v >= mis.q && mis.k === 'jefe' && !me.auto) { G.caeT ??= now + 1.4; me.inv = 1; if (now > G.caeT) finish(true); } else if (v >= mis.q) remata(dt); else if (mis.vidas && me.deaths >= mis.vidas + G.extra) finish(false, 'Te has quedado sin vidas.'); else if (R.contra && R.contra(G) >= mis.q) finish(false, R.pierde); else if (clock <= 0 && !enRed()) finish(R.tiempo ? R.tiempo(G) : false, R.pierde); }
  else platos(dt);
}
// Final de episodio: el último derribo deja un plato dorado. Bailar encima cierra la fiesta; a los cinco segundos se gana igual
function remata(dt) {
  const cae = !me.auto && !enRed() && ['duelo', 'derribos'].includes(mis.k);
  if (!mis.final || !cae || me.dead) {
    // Se deja ver el golpe que gana antes de celebrarlo
    if (!cae || G.oroT !== undefined) return finish(true); if (!G.caeT) { G.caeT = now + 1.1; lento = Math.max(lento, .35); } me.inv = 1; clock = Math.max(clock, 1); if (now > G.caeT) finish(true); return;
  }
  if (G.oroT === undefined) { const d = dishes.filter(d => d.team === 1).pop(); if (!d) return finish(true); d.oro = true; d.m.traverse(o => { if (o.material && o.material !== line) o.material = new T3.MeshBasicMaterial({ color: '#ffd23f' }); }); d.l = 9; G.oroT = 5; G.guia = { x: d.x, z: d.z, n: 'Plato' }; for (const t of tanks) if (t.team) { if (t.dead) t.dead = 1e9; t.paz = true; } clock = Math.max(clock, 9); say('¡Plato dorado! Baila y acaba', 3); snd.win(); }
  me.inv = 1; if (!(me.dance > 0)) G.oroT -= dt; if (G.oroT <= 0) finish(true);
}
function effects(dt) {
  let viva = 0; for (let i = 0; i < NP; i++) { const p = ps[i]; if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) continue; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const f = p.g > 0 && p.y < ground(p.x, p.z) + .1; if (f) { p.y = ground(p.x, p.z) + .1; p.vy *= -.4; p.vx *= .7; p.vz *= .7; } const s = p.s * Math.min(1, p.l / p.m * 1.8); const v = Math.hypot(p.vx, p.vy, p.vz); if (v > 3 && p.g > 0) { const k = 1 + Math.min(1.1, v * .09), q = s / Math.sqrt(k); M.compose(V.set(p.x, p.y, p.z), Q.setFromUnitVectors(UP, V2.set(p.vx / v, p.vy / v, p.vz / v)), V3.set(q, s * k, q)); } else M.makeScale(s, s, s).setPosition(p.x, p.y, p.z); pm.setMatrixAt(viva, M); pm.setColorAt(viva++, p.c); } if (viva || pm.count) pm.instanceMatrix.needsUpdate = pm.instanceColor.needsUpdate = true; pm.count = pt.count = viva;
  for (const e of estrellas) if (e.m.visible) { e.l -= dt; if (e.l <= 0) e.m.visible = false; else { e.m.quaternion.copy(cam.quaternion); e.m.rotateZ(e.m.userData.g); } }
  for (const s of spl) if (s.l > 0) { s.l -= dt; s.m.material.opacity = clamp(s.l / 2, 0, .92); if (s.l <= 0) s.m.visible = false; }
  for (let i = flyers.length; i--;) { const f = flyers[i]; f.l -= dt; f.vy = Math.max(f.vy - 26 * dt, -7); f.f.position.x += f.vx * dt; f.f.position.y += f.vy * dt; f.f.position.z += f.vz * dt; f.f.rotation.x += f.r * dt; f.f.rotation.z += f.r * .4 * dt; if (f.l < .4) f.f.scale.setScalar(Math.max(.01, f.l / .4) * (f.f.userData.s || 1)); if (f.l <= 0) { scene.remove(f.f); flyers.splice(i, 1); } }
}

// ---------- Marcadores ----------
const scr = (x, y, z) => { V2.set(x, y, z).project(cam); return V2.z < 1 ? [(V2.x + 1) * W / 2, (1 - V2.y) * H / 2] : null; };
function say(t, s = 1.6, p = null) { $('msg').textContent = p ? '«' + t + '»' : t; $('msg').className = p ? 'dice' : ''; if (p) $('msg').prepend(carita(p)); $('msg').style.opacity = 1; msgT = s; }
// Miniaturas: se dibuja una vez cada pieza o cada cara con el propio motor y se guarda como imagen
const mini = { rt: null, s: new T3.Scene(), c: new T3.PerspectiveCamera(26, 1, .1, 80), l: {}, cola: [], t: 0 }; mini.s.add(new T3.HemisphereLight('#ffffff', '#f3dcc0', .5)); { const s = new T3.DirectionalLight('#fff3df', .56); s.position.set(-3, 5, 6); mini.s.add(s); }
function dibuja(k, hace, dir = [.55, .4, 1], cara) {
  if (mini.l[k]) return mini.l[k]; const N = 192, g = hace(), b = new T3.Box3().setFromObject(g), c = b.getCenter(new T3.Vector3()), r = cara || b.getSize(new T3.Vector3()).length() / 2; if (cara) c.y = 1.02; mini.rt = mini.rt || new T3.WebGLRenderTarget(N, N); mini.c.position.set(...dir).normalize().multiplyScalar(r / .225).add(c); mini.c.lookAt(c); mini.s.add(g);
  const px = new Uint8Array(N * N * 4), e = document.createElement('canvas'), f = document.createElement('canvas'); ren.setRenderTarget(mini.rt); ren.setClearAlpha(0); ren.clear(); ren.render(mini.s, mini.c); ren.readRenderTargetPixels(mini.rt, 0, 0, N, N, px); ren.setRenderTarget(null); ren.setClearAlpha(1); mini.s.remove(g);
  e.width = e.height = N; f.width = f.height = N / 2; const x = e.getContext('2d'), d = x.createImageData(N, N); for (let y = 0; y < N; y++) d.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); x.putImageData(d, 0, 0); f.getContext('2d').drawImage(e, 0, 0, N / 2, N / 2); return mini.l[k] = f.toDataURL();
}
// Van a una cola, de una en una, para no parar el juego
function encola(k, i, ...a) { if (mini.l[k]) { i.src = mini.l[k]; return; } mini.cola.push(() => { i.src = dibuja(k, ...a); }); if (!mini.t) mini.t = setInterval(() => { const f = mini.cola.shift(); if (f) f(); else { clearInterval(mini.t); mini.t = 0; } }, 24); }
const retrata3d = (p, i) => encola('p' + (p.oro ? 'o' : '') + (p.base || [...CAMPOS.slice(1, 12), 'boca'].map(f => p[f] || 0).join('.')), i, () => { const [g, o, y] = pilotGeo(p), q = new T3.Group(); q.add(solid(g)); if (o) { const e = solid(o, { flat: true }); e.position.y = y; q.add(e); } return q; }, [.22, .1, 1], 1.02);
// Retrato de quien pilota: la cara dibujada, o el avatar propio si es un personaje creado
function carita(p, c = '') { const i = new Image(), u = p.img || p.cara; if (u) i.src = u; else retrata3d(p, i); i.alt = ''; i.className = 'cara ' + c; i.draggable = false; return i; }
function feed(a, b) { const e = document.createElement('div'); e.className = a.team ? 'e' : 'a'; e.append(carita(a.human ? b.p : a.p), a.human ? 'Derribas a ' + b.p.n : a.p.n + (b.human ? ' te derriba' : ' derriba a ' + b.p.n)); const f = $('feed'); f.append(e); while (f.children.length > 3) f.firstChild.remove(); setTimeout(() => e.remove(), 4500); }
function feedTxt(t, txt) { const e = document.createElement('div'); e.className = t.team ? 'e' : 'a'; e.append(carita(t.p), t.p.n + ' ' + txt); const f = $('feed'); f.append(e); while (f.children.length > 3) f.firstChild.remove(); setTimeout(() => e.remove(), 4500); }
const mc = $('map').getContext('2d'), mapBg = document.createElement('canvas'), mapSuelo = document.createElement('canvas'); mapBg.width = mapBg.height = mapSuelo.width = mapSuelo.height = 220;
function drawMap() { const c = mapSuelo.getContext('2d'), k = 220 / 96; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = ESCENA[world.k].suelo; c.fillRect(0, 0, 220, 220); const rio = !world.plan && ESCENA[world.k].agua; if (rio) { c.fillStyle = '#4fb4dc'; for (let i = 0; i < 110; i++) for (let j = 0; j < 110; j++) if (rio((55 - i) * 2 / k, (55 - j) * 2 / k) > .5) c.fillRect(i * 2, j * 2, 2, 2); } c.translate(110, 110); if (!world.plan) { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, PLATE * k, 0, 7); c.fill(); } c.fillStyle = '#7cc93f'; for (const l of LETTUCE) { c.beginPath(); c.arc(-l[0] * k, -l[1] * k, l[2] * k, 0, 7); c.fill(); } mapaCol(); }
function mapaCol() { const c = mapBg.getContext('2d'), k = 220 / 96; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(mapSuelo, 0, 0); c.translate(110, 110); c.fillStyle = '#9a6a3c'; for (const o of COL) { if (o.hw === undefined) { c.beginPath(); c.arc(-o.x * k, -o.z * k, o.r * k, 0, 7); c.fill(); } else { c.save(); c.translate(-o.x * k, -o.z * k); c.rotate(-Math.atan2(o.s, o.c)); c.fillRect(-o.hw * k, -o.hd * k, o.hw * 2 * k, o.hd * 2 * k); c.restore(); } } }
drawMap();
function goTo(k, plan, lado = 1) { if (world.k === k && world.plan === plan && (!plan || lado === ESPEJO)) return; espeja(plan ? lado : 1); sueltas.length = 0; obseq.puesta = null; world = buildWorld(scene, k, plan); alumbra(); remesh(); drawMap(); }
// Flecha hacia el objetivo: sobre él si se ve, en el borde si no
let guiaW = 0, sin3d = false;
function guiar() { if (!$('noche').hidden) { const q = scr(me.x, me.y + 2, me.z); if (q) put('no', Math.round(q[1] / H * 50) * 2, v => $('noche').style.setProperty('--ny', v + '%')); } const e = $('guia'), p = !nueva ? G.guia : !foco.sig && Math.hypot(me.x - foco.x, me.z - foco.z) < foco.r + 9 ? null : { ...(foco.sig || foco), n: baile ? 'Último baile' : foco.sig ? 'Se va aquí' : 'Plato' }; e.hidden = !p || !!me.dead || nueva && now - t0 < 1.9; if (e.hidden) return; const lat = touch && W > H ? 172 : 34, iz = zurdo ? lat : 34, de = W - (zurdo ? 34 : lat); const dx = p.x - me.x, dz = p.z - me.z, a = wrap(Math.atan2(dx, dz) - view.yaw), s = Math.abs(a) < 1.2 && scr(p.x, ground(p.x, p.z) + 7, p.z); let x, y, g = 0; if (s && s[0] > iz && s[0] < de) { x = s[0]; y = clamp(s[1], H * .2, H * .6); } else { x = W / 2 - Math.sin(a) * W * .5; x = clamp(Math.abs(a) > 1.57 ? (a > 0 ? 0 : W) : x, iz, de); y = H * .42; g = a > 0 ? 90 : -90; } e.style.transform = `translate(${x}px,${y}px)`; { const l = guiaW / 2 + 8, dx = Math.round(clamp(x, l, Math.max(l, W - l)) - x); put('gx', dx, v => e.lastElementChild.style.marginLeft = v + 'px'); } put('gg', g, v => e.firstElementChild.style.transform = `rotate(${v}deg)`); put('gt', (p.n || '') + ' ' + Math.round(Math.hypot(dx, dz) / 5) * 5, () => { e.lastElementChild.textContent = p.n ? p.n + ' ' + Math.round(Math.hypot(dx, dz)) + ' m' : ''; guiaW = e.lastElementChild.offsetWidth; }); }
// De dónde vienen los golpes: hasta tres flechas con la cara de quien dispara. Tocar una gira la cámara hacia allí
const FL = [0, 1, 2].map(() => { const e = document.createElement('div'), i = document.createElement('i'), b = document.createElement('button'); e.className = 'fl'; e.hidden = true; e.append(i, b); $('from').append(e); const f = { e, b, by: null, t: -9 }; b.setAttribute('aria-label', 'Girar hacia quien te dispara'); b.onpointerdown = ev => { ev.stopPropagation(); if (f.by) view.giro = Math.atan2(f.by.x - me.x, f.by.z - me.z); }; return f; });
function flecha(by) { const f = FL.find(f => f.by === by) || FL.reduce((a, b) => b.t < a.t ? b : a); if (f.by !== by) { f.by = by; f.b.replaceChildren(carita(by.p)); } f.t = now; }
function flechas() { for (const f of FL) { const on = f.by && now - f.t < 1.6 && !me.dead; f.e.hidden = !on; if (!on) { f.by = null; continue; } const a = view.yaw - Math.atan2(f.by.x - me.x, f.by.z - me.z); f.e.style.transform = `rotate(${a}rad)`; f.b.style.transform = `rotate(${-a}rad)`; f.e.style.opacity = Math.min(1, (1.6 - now + f.t) * 3); } }
// Rivales cerca que quedan fuera de la pantalla: un pico rojo en el borde
const BO = [0, 1, 2].map(() => { const e = document.createElement('i'); e.className = 'borde'; e.hidden = true; $('hud').append(e); return e; });
function bordes() { let n = 0; if (!me.dead) for (const t of tanks) { if (n > 2) break; if (!t.team || t.dead || t.fijo || !(t.vis || now - t.shotT < 2)) continue; const d = Math.hypot(t.x - me.x, t.z - me.z); if (d > 34) continue; const a = wrap(Math.atan2(t.x - me.x, t.z - me.z) - view.yaw), s = Math.abs(a) < 1.2 && scr(t.x, t.y + 1.5, t.z); if (s && s[0] > 8 && s[0] < W - 8) continue; const e = BO[n++], x = a > 0 ? 3 : W - 3; e.hidden = false; e.style.transform = `translate(${x}px,${H * (Math.abs(a) > 2.2 ? .66 : .5)}px) rotate(${a > 0 ? -90 : 90}deg)`; e.style.opacity = clamp(1.3 - d / 34, .35, 1); } for (; n < 3; n++) BO[n].hidden = true; }
let mapT = 0, cache2 = {}; const put = (k, v, f) => { if (cache2[k] !== v) { cache2[k] = v; f(v); } };
function hud(dt) {
  if (!nueva) { const vv = Math.floor(R.val(G)), H = R.hud ? R.hud(G) : [vv, mis.q, Math.min(mis.q, vv) + ' / ' + mis.q], vd = mis.vidas && mis.vidas + G.extra - me.deaths; if (H[3] === undefined) { if (R.contra) { const c = Math.floor(R.contra(G)); H.push(c, mis.q, c); } else if (mis.vidas) H.push(vd, mis.vidas, vd + (vd === 1 ? ' vida' : ' vidas')); }
    put('m0', H[2] + '|' + Math.round(H[0] / H[1] * 50), () => { const e = $('p0').children; e[0].style.transform = `scaleX(${clamp(H[0] / H[1], 0, 1)})`; e[1].textContent = H[2]; e[1].className = String(H[2]).length > 6 ? 'min' : ''; }); put('m1', H[5] + '|' + Math.round(H[3] / H[4] * 50), () => { const e = $('p1').children; $('p1').style.visibility = H[3] === undefined ? 'hidden' : ''; e[0].style.transform = `scaleX(${clamp(H[3] / H[4], 0, 1) || 0})`; e[1].textContent = H[5]; e[1].className = String(H[5]).length > 6 ? 'min' : ''; });
    put('vd', mis.vidas && !/vida/.test(H[5]) ? vd : -1, v => { $('vidas').textContent = v < 0 ? '' : v + (v === 1 ? ' vida' : ' vidas'); }); guiar(); }
  else for (let i = 0; i < 2; i++) { const v = Math.min(tope, Math.floor(score[i])); put('s' + i, v, () => { $('p1').style.visibility = ''; $('p' + i).children[0].style.transform = `scaleX(${v / tope})`; $('p' + i).children[1].textContent = v; }); if (i) { guiar(); faro.A.material.color.copy(world.ring.material.color); faro.D.material.color.copy(world.ring.material.color); faro.H2.material.color.copy(world.ring.material.color); faro.A.material.opacity = foco.sig ? .45 + .5 * Math.abs(Math.sin(now * 9)) : 1; } }
  put('c', Math.max(0, Math.ceil(clock)), c => $('clock').textContent = c > 999 ? '∞' : (c / 60 | 0) + ':' + String(c % 60).padStart(2, '0'));
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0; } $('hud').classList.toggle('habla', msgT > 0); const bt = Math.max(0, now - t0 - desfase) / BEAT % 1; $('bt').style.transform = `scale(${1.75 - .75 * bt})`; $('bt').style.opacity = me.cool > .3 ? .25 : .3 + bt * .7; $('fire').style.transform = `scale(${1 + .07 * Math.max(0, 1 - bt * 4)})`; put('cg', Math.round((me.carga || 0) * 40), v => $('abl').style.setProperty('--c', v / 40)); put('co', me.combo, v => $('combo').textContent = v > 1 ? 'Compás x' + v : ''); put('ba', me.dance > .1 && !me.dead, v => $('fire').classList.toggle('baila', v)); if (me.dance > .1 && msgT < .2 && !me.dead) say(touch ? '¡Baila a compás!' : '¡Baila! Clic a compás', .3); if (me.dead) { put('mu', Math.ceil(me.dead) + (me.verdugo ? me.verdugo.p.n : ''), () => { const m = $('msg'); m.className = ''; m.textContent = me.verdugo ? 'Te ha dado ' + me.verdugo.p.n : me.p.die; const e = document.createElement('small'); e.textContent = me.dead > 99 ? '' : 'Vuelves en ' + Math.ceil(me.dead); m.append(e); }); $('msg').style.opacity = 1; msgT = .3; }
  $('me').querySelector('i').style.width = me.hp / me.d.hp * 100 + '%'; { const a = lock && !lock.fijo ? Math.abs(wrap(Math.atan2(me.x - lock.x, me.z - lock.z) - lock.yaw)) : 1.5; put('lado', !lock ? '' : a > 2.3 ? 'on cola' : a < .7 ? 'on frente' : 'on', v => $('ret').className.baseVal = v); if (a > 2.3 && !(sabe & 512) && msgT <= 0 && state === 'play' && !clase) { aprendio(512); say('¡Está de espaldas! Dale ahora', 1.6); } } $('ret').style.opacity = me.dead ? 0 : 1; $('rl').style.strokeDashoffset = me.cool / me.d.reload * 100;
  const q = lock && !me.dead && scr(aim.x, aim.y, aim.z); view.rx = lerp(view.rx || 0, q ? q[0] - W / 2 : 0, .3); view.ry = lerp(view.ry || 0, q ? q[1] - H / 2 : -baja2, .3); $('ret').style.transform = `translate(${view.rx}px,${view.ry}px)`;
  $('abl').lastElementChild.style.transform = `scaleY(${me.acd / me.d.cd})`; $('hurt').style.opacity = hurt = Math.max(0, hurt - dt * 1.4);
  flechas(); bordes();
  for (const t of tanks) if (t.lab) { const far = Math.hypot(t.x - cam.position.x, t.z - cam.position.z), s = !t.dead && !(t.team && oculto(t, me) && far > 26) && scr(t.x, t.y + 4.6 * t.size, t.z), ok = s && s[0] > -40 && s[0] < W + 40 && (t.team === 0 || t.vis); if (((t.vt = (t.vt || 0) - dt) < 0)) { t.vt = .2; t.vis = t.team === 0 || me.ve > now || sees(me, t); } t.lab.style.display = ok ? '' : 'none'; const mira = t === lock; if (t.mira !== mira) { t.mira = mira; t.lab.classList.toggle('mira', mira); } if (ok) { t.lab.style.transform = `translate(${s[0]}px,${s[1]}px) translateY(-50%) scale(${clamp(30 / far, .8, 1.05)})`; t.bar.style.width = t.hp / t.d.hp * 100 + '%'; } }
  for (let i = nums.length; i--;) { const n = nums[i]; n.l -= dt; n.y += dt * 2.6; if (n.l <= 0) { n.e.remove(); nums.splice(i, 1); continue; } const s = scr(n.x, n.y, n.z); n.e.style.display = s ? '' : 'none'; if (s) n.e.style.transform = `translate(${clamp(s[0], 40, W - 40)}px,${clamp(s[1], 90, H - 40)}px) translate(-50%,-50%) scale(${n.b * (n.l > .8 ? 1 + (n.l - .8) * 5 : 1)})`; n.e.style.opacity = Math.min(1, n.l * 3); }
  if ((mapT -= dt) < 0) { mapT = .1; const k = 220 / 96; mc.drawImage(mapBg, 0, 0); if (world.mapa && !(R && R.sinTrampa)) world.mapa(mc, k, G && G.T !== undefined ? G.T : now - t0, G && G.esp || 1); if (obseq.puesta && obseq.puesta.t < 4) { mc.fillStyle = '#ff789f'; mc.strokeStyle = '#fff'; mc.lineWidth = 3; mc.beginPath(); mc.arc(110 - obseq.puesta.x * k, 110 - obseq.puesta.z * k, 9 + Math.sin(now * 8), 0, 7); mc.fill(); mc.stroke(); } if (nueva) { const c = (o, s) => { mc.strokeStyle = s; mc.lineWidth = 7; mc.beginPath(); mc.arc(110 - o.x * k, 110 - o.z * k, o.r * k, 0, 7); mc.stroke(); }; c(foco, owner < 0 ? '#ffd23f' : TEAM[owner]); if (foco.sig) { mc.setLineDash([9, 7]); c(foco.sig, '#ffffff'); mc.setLineDash([]); } } else if (owner >= 0) { mc.strokeStyle = TEAM[owner]; mc.lineWidth = 7; mc.beginPath(); mc.arc(110, 110, PLATE * k, 0, 7); mc.stroke(); } if (G && G.guia) { mc.fillStyle = '#ffc233'; mc.strokeStyle = INK; mc.lineWidth = 3; mc.beginPath(); mc.arc(110 - G.guia.x * k, 110 - G.guia.z * k, 9, 0, 7); mc.fill(); mc.stroke(); } mc.fillStyle = '#f0433a'; for (const t of tanks) if (!t.dead && (t.team === 0 || t.vis || now - t.shotT < 2)) { mc.save(); mc.translate(110 - t.x * k, 110 - t.z * k); mc.rotate(-t.yaw); mc.fillStyle = TEAM[t.team]; mc.strokeStyle = t.human ? '#fff' : INK; mc.lineWidth = 4; mc.beginPath(); const r = t.human ? 15 : 11; if (t.team) { mc.moveTo(0, -r * 1.15); mc.lineTo(r * .85, 0); mc.lineTo(0, r * 1.15); mc.lineTo(-r * .85, 0); } else { mc.moveTo(0, -r); mc.lineTo(r * .8, r * .8); mc.lineTo(-r * .8, r * .8); } mc.closePath(); mc.fill(); mc.stroke(); mc.restore(); } }
}

// ---------- Pantallas ----------
let touch = matchMedia('(pointer: coarse)').matches; const mode = () => document.body.classList.toggle('mouse', !touch); mode();
const screen = n => { for (const k of ['garaje', 'vit', 'edit', 'shop', 'story', 'gal', 'modes', 'sala', 'hud', 'pause', 'end', 'elige']) $(k).hidden = !(k === n || (k === 'hud' && !FUERA.has(n))); if (n === 'menu') P.abre(); else P.cierra(); };
function clear() { jugado = false; nueva = true; fiesta = null; baile = null; faro.g.visible = false; if (!world.plan) world.ring.visible = true; $('gran').hidden = true; cosas.forEach(o => { scene.remove(o); o.traverse(q => { if (q.geometry && !Object.values(cache).includes(q.geometry)) q.geometry.dispose(); if (q.material && q.material !== toon && q.material !== flat && q.material !== line) { if (q.material.map) q.material.map.dispose(); q.material.dispose(); } }); }); cosas = []; R = G = null; luz(); $('guia').hidden = true; $('vidas').textContent = ''; tanks.forEach(t => t.remove()); shells.forEach(dropShell); flyers.forEach(f => scene.remove(f.f)); nums.forEach(n => n.e.remove()); spl.forEach(s => { s.l = 0; s.m.visible = false; }); tanks = []; shells = []; pools = []; flyers = []; nums.length = 0; dishes.forEach(d => scene.remove(d.m)); dishes = []; world.rain.forEach(c => c.on = c.m.visible = false); ev = null; $('feed').textContent = ''; for (const c of [...TREATS, ...BERRIES]) { c.t = 0; c.m.visible = true; } }
function luz() { const n = !!(mis && mis.mod === 'noche' && R); $('noche').hidden = !n; }
let fuera = null;
const dato = k => { if (k === 'historia') { const n = MISIONES.filter((m, i) => done[i] >= 1).length, e = Object.keys(EPIS).filter(acabado).length; return n || e ? n + ' de 12 misiones' + (e ? ' y ' + e + (e === 1 ? ' episodio' : ' episodios') : '') : ''; } if (k === 'oleadas') { const n = mem.get('olas', 0); return n ? 'Récord: ' + n : ''; } if (k === 'torneo') return copa ? RONDAS[copa.r] : ''; if (k !== 'diario') return ''; const v = deAyer(); if (v) return v.n + ' te retó ' + (hace(v.d) === 1 ? 'ayer' : 'hace ' + hace(v.d) + ' días') + ': ' + v.m; const r = aBatir(); if (r && !(diario.d === r.d && diario.m > r.m)) return 'Supera a ' + r.n + ': ' + r.m; return (diario.d === delDia(hoy()).dia ? 'Tu marca: ' + diario.m + '. ' : '') + 'Sellos: ' + cuenta('sellos'); };
/** Tocar un cartel: empieza, o abre su pantalla si antes hay algo que elegir. */
const faltaPrimera = () => done[0] >= 1 && !mem.get('primera', 0) && !(mem.get('rec', { n: 0 }).n > 0) && !(done[1] >= 1);
const pocas = () => migas.n < 3 && !mem.get('mas', 0) && !(done[2] >= 1) && !Object.keys(eps).length && ['historia', 'batalla', 'diario'].includes(modo);
const entra = k => { audio(); modo = k; mem.set('modo', k); if (k === 'historia') aHistoria(); else if (PREGUNTA.has(k)) modes(); else $('mgo').onclick(); };
const P = Portada({
  titulo: 'Merendola Blindada', arte: 'portada-v7.webp', acento: '#d9ff6b', actual: () => modo, salir: () => fuera,
  carteles() { const uno = k => ({ id: k, n: MODOS[k][0], q: MODOS[k][1], dato: dato(k), hoy: k === 'diario', img: '/arcade/modos/merendola-' + k + '.webp', ir: () => entra(k) }); if (pocas()) return [uno('historia'), uno('batalla'), uno('diario'), { id: 'mas', n: 'MÁS MODOS', q: 'Duelos, fútbol, carreras…', img: '/arcade/modos/merendola-futbol.webp', ir: () => { mem.set('mas', 1); P.modos(); } }]; return [uno('historia'), ...Object.entries(GRUPOS).map(([g, [n, q, l]]) => ({ id: g, n, q, img: '/arcade/modos/merendola-' + l[0] + '.webp', hijos: l.map(uno) })), uno('diario')]; },
  jugar() { if (modo === 'batalla' && faltaPrimera()) { audio(); return empieza(PRIMERA); } entra(modo); if (modo === 'historia') $('mplay').onclick(); }, amigo: () => RED.abre ? () => { audio(); sala(); } : null, lado: () => [{ id: 'togaraje', t: 'MI TANQUE', f: () => { audio(); garaje(); } }],
  mas: () => [{ t: 'Dificultad', v: level, l: NIVELES.map(k => [k, LEVEL[k].n]), f: k => { level = k; mem.set('level', k); } }, { t: 'Sitio', v: lugar, l: Object.entries(SITIOS), f: k => lugar = k }, { t: 'Música: ' + (sinMusica ? 'no' : 'sí'), sigue: true, f: () => $('snd').onclick() }, { t: 'Efectos: ' + (sinEfectos ? 'no' : 'sí'), sigue: true, f: () => $('sfx').onclick() }, { t: 'Texto: ' + (grande ? 'grande' : 'normal'), sigue: true, f: () => $('tgr').onclick() }, ...(touch ? [{ t: zurdo ? 'Mandos: zurdo' : 'Mandos: diestro', sigue: true, f: () => $('zur').onclick() }] : []), { t: 'Pantalla completa', f: () => $('fs').onclick() }]
});
function menu() { calla(); clear(); mis = null; if (world.plan) goTo(world.k); me = null; draft = null; state = 'menu'; if (engG) engG.gain.value = 0; pickCrew(who); screen('menu'); }
// El garaje: quién conduce, su tanque y el taller
function garaje() { menu(); state = 'garaje'; screen('garaje'); chips(); pickCrew(who); }
function model(p, L) { if (show) show.remove(); show = new Tank(p, L, 0, 1, true); Object.assign(show, { x: SPOT[0], z: SPOT[1], yaw: SPOT[2] - .15, tyaw: SPOT[2], inv: 0 }); show.y = ground(show.x, show.z); show.m.g.userData.on = 0; show.sv = 5; show.dance = state === 'edit' && tab === 'Estilo' ? 1 : 0; show.joy = state === 'edit' || state === 'shop' ? 0 : 1.2; }
const barras = (el, d) => { el.innerHTML = [['Vida', d.hp / 200], ['Rapidez', d.speed / 15], ['Golpe', d.dmg / 54], ['Cadencia', .45 / d.reload * .6 + .4 * (1 - Math.min(1, d.reload / 3))], ['Puntería', d.tt / 7], ['Alcance', d.shell / 72]].map(([n, v]) => `<span>${n}</span><div class="bar"><i style="width:${Math.min(1, v) * 100}%"></i></div>`).join(''); };
function chips() { const b = $('pick'); b.textContent = ''; const add = (t, f, c) => { const e = document.createElement('button'); e.textContent = t; if (c) e.className = c; e.onclick = f; b.append(e); return e; }; add('+ Crear', () => { audio(); edit(azar(), true); }, 'new'); b.append(ver40('garaje')); for (const p of all()) { const b = add(p.n, () => { audio(); pickCrew(p.id, true); }); b.dataset.id = p.id; b.prepend(carita(p)); } for (const p of FAMOSOS) if (!fichado(p)) { const b = add(p.n, () => { audio(); story(undefined, p.id); }, 'cerrado'), e = document.createElement('small'); e.textContent = hechas(p.id) + '/' + EPIS[p.id].m.length; b.append(e); b.prepend(carita(p)); b.setAttribute('aria-label', p.n + ', se gana con su episodio'); } }
function pickCrew(id, talk) {
  const q = all().find(p => p.id === id) || EQUIPO[0], p = viste(q); who = q.id; mem.set('who', who); model(p, load); if (talk) snd.talk(p); const d = statsOf(load);
  $('cn').textContent = p.n; $('cd').textContent = '«' + p.go + '»'; $('ca').textContent = 'Tanque: ' + d.ablText + '. ' + p.n + ': ' + PODER[p.poder].t + (p.vestido ? p.oro ? ', y en dorado aún más.' : ', y con el disfraz aún más.' : '.') + ' Estrella dorada: ' + NUMERO[p.poder][1] + '.'; $('cust').textContent = mine.includes(q) ? 'Editar' : 'Personalizar'; $('traje').hidden = !EPIS[q.id]; $('traje').textContent = p.vestido ? p.oro ? 'Quitar dorado' : 'Quitar disfraz' : q.traje ? 'Disfraz' : 'Dorado'; barras($('st'), d);
  const o = own(), tot = Object.keys(donde).filter(k => k[0] !== 'x').length, got = Object.keys(donde).filter(k => k[0] !== 'x' && o.has(k)).length; $('ts').textContent = got + ' de ' + tot + ' piezas'; { const l = Object.values(VITRINA).flat(); $('vs').textContent = l.filter(([, id]) => o.has(id)).length + ' de ' + l.length + ' premios'; }
  for (const b of $('pick').children) { const on = b.dataset.id === who; b.setAttribute('aria-pressed', on); if (on && !talk) $('pick').scrollLeft = b.offsetLeft - $('pick').firstElementChild.offsetLeft - 90; }
  const r = mem.get('rec', { w: 0, n: 0, k: 0 }); $('rec').textContent = r.n ? `Victorias: ${r.w} de ${r.n}. Récord: ${r.k} tanques en una ronda.` : 'Cada episodio que acabes te da un disfraz o un fichaje.';
}

// ---------- Taller ----------
let cat = 'h', aviso = '';
function shop() { state = 'shop'; screen('shop'); aviso = ''; taller(); }
// Dibujo de una pieza suelta (las pinturas van en un cuadro de su color)
function retrataPieza(id, i) {
  const [c, k] = id.split(':'); if (c === 'd') i.className = 'dib'; encola(id, i, () => { if (c === 'd') { const q = new T3.Group(), m = pinturas(DIBUJO[k].d); q.add(solid(geo('muestra', b => { wheels(b, 'galletas', 0, ...BASE.micro.dim); b.tinta = '#ff8a1f'; b.add(rbox(2.6, 1.7, 3.6, .3), '#ff8a1f', 0, 1.6, 0); }), { mat: m.M, lin: m.L })); return q; } if (c === 'n') { const q = new T3.Group(); q.add(placa(k === 'nombre' ? 'ABC' : '7', [0, 0])[2]); return q; } const B = new Build(); if (c === 'h') { wheels(B, 'galletas', 0, ...BASE[k].dim); HULL[k](B, 0, BASE[k].col); } if (c === 't') TUR[k](B, 0); if (c === 'g') GUN[k].f(B); if (c === 'w') wheels(B, k, 0, 1.25, 3.7); if (c === 'a') ADORNO[k].f(B); const q = new T3.Group(); q.add(solid(B.geo())); return q; }, c === 'g' ? [1, .35, .5] : c === 'w' ? [1, .25, .55] : c === 'a' ? [.6, .2, -1] : c === 'n' ? [.25, .15, -1] : undefined);
}
const muestra = id => { const [c, k] = id.split(':'), e = document.createElement(c === 'p' ? 'i' : 'img'); if (c === 'p') e.style.background = PINTURA[k].c; else { e.alt = ''; retrataPieza(id, e); } return e; };
const deVitrina = id => { for (const k in VITRINA) for (const [n, x] of VITRINA[k]) if (x === id) return k === 'migas' ? n + ' migas: cada partida acabada da una, y ganar, otra' : k === 'sellos' ? n + ' días jugados' : k === 'misiones' ? n + (n > 1 ? ' misiones' : ' misión') + ' de episodios' : n + ' estrellas de episodios'; return ''; };
function taller() {
  model(byId(who), load); barras($('ss'), show.d); const o = own(), [, set] = PIEZAS[cat]; for (const b of $('cats').children) { b.setAttribute('aria-pressed', b.dataset.k === cat); if (b.dataset.k === cat) $('cats').scrollLeft = b.offsetLeft - $('cats').firstElementChild.offsetLeft - 90; } const h = $('parts'), y = h.scrollTop; h.textContent = '';
  for (const k in set) { if (/^n\d+$/.test(k)) continue; const id = cat + ':' + k, ok = o.has(id), b = document.createElement('button'); b.append(set[k].n); if (cat !== 'p' && k !== 'nada' && k !== 'liso') { const i = new Image(); i.alt = ''; retrataPieza(id, i); b.prepend(i); } if (cat === 'p' && set[k].c) { const i = document.createElement('i'); i.style.background = set[k].c; b.prepend(i); } if (!ok) { const e = document.createElement('small'); e.textContent = donde[id] ? 'Misión ' + (donde[id][0] + 1) + (donde[id][1] ? ', 3 estrellas' : '') : 'Vitrina'; b.append(e); b.className = 'lock'; } b.setAttribute('aria-pressed', load[cat] === k); b.onclick = () => { audio(); if (!ok) { aviso = donde[id] ? 'Se gana en la misión ' + (donde[id][0] + 1) + ': ' + MISIONES[donde[id][0]].n + '.' : 'Premio de la vitrina: ' + deVitrina(id) + '.'; model(byId(who), { ...load, [cat]: k }); $('sn').textContent = aviso; return; } load[cat] = k; mem.set('load', load); snd.pop(.6); taller(); }; h.append(b); }
  if (cat === 'n' && o.has('n:nombre')) { const num = /^n\d+$/.test(load.n) ? +load.n.slice(1) : -1, d = document.createElement('label'), e = document.createElement('input'); d.className = 'dorsal'; e.type = 'number'; e.min = 0; e.max = 99; e.inputMode = 'numeric'; e.placeholder = '0 a 99'; if (num >= 0) e.value = num; e.onchange = () => { const v = Math.round(+e.value); if (e.value === '' || !(v >= 0 && v <= 99)) { $('sn').textContent = 'Pon un número del 0 al 99.'; return; } load.n = 'n' + v; mem.set('load', load); snd.pop(.6); taller(); }; d.append('Mi número', e); h.append(d); }
  h.scrollTop = y; $('sn').textContent = cat === 'n' ? 'Se ve a los lados y detrás del tanque.' : cat === 'h' ? show.d.abl + ': ' + show.d.ablText + '.' : cat === 'g' ? 'Más golpe es menos cadencia, y lo pesado frena.' : cat === 't' ? 'Cambia la vida y lo rápido que gira el cañón.' : cat === 'w' ? 'Cambian velocidad, giro y vida.' : 'Solo es estética.';
}
$('cats').innerHTML = Object.keys(PIEZAS).map(k => `<button data-k="${k}">${PIEZAS[k][0]}</button>`).join(''); for (const b of $('cats').children) b.onclick = () => { cat = b.dataset.k; $('parts').scrollTop = 0; taller(); };
$('toshop').onclick = () => { audio(); shop(); }; $('sback').onclick = garaje; $('srnd').onclick = () => { const o = [...own()]; for (const t in PIEZAS) if (t !== 'n') load[t] = pick(o.filter(k => k[0] === t)).slice(2); mem.set('load', load); snd.pop(.6); taller(); };

// ---------- Vitrina ----------
function pintaMigas(mas) {
  const e = $('mig'), l = VITRINA.migas, s = l.find(([n]) => n > migas.m), a = s ? (l[l.indexOf(s) - 1] || [0])[0] : 0; e.hidden = !s && !(mas && migas.m - mas < l[l.length - 1][0]); if (e.hidden) return; e.replaceChildren(); const d = document.createElement('div'), t = document.createElement('span'), b = document.createElement('div'), i = document.createElement('i'), f = s ? s[0] - migas.m : 0;
  t.textContent = (mas ? '+' + mas + (mas > 1 ? ' migas. ' : ' miga. ') : '') + (s ? (f > 1 ? 'Te faltan ' : 'Te falta ') + f + ' para «' + piezaDe(s[1])[1] + '»' : 'Ya tienes todos los premios de migas'); b.className = 'bar'; b.append(i); i.style.width = (s ? (migas.m - a) / (s[0] - a) : 1) * 100 + '%'; d.append(t, b); if (s) e.append(muestra(s[1])); e.append(d);
}
function vitrina(av = '') {
  state = 'vit'; screen('vit'); model(viste(byId(who)), load); const h = $('vbox'), y = h.scrollTop, o = own(), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }; h.textContent = '';
  for (const [k, tit, uno, que] of [['migas', 'Migas', ' migas', 'Cada partida que acabes deja una miga, y ganarla deja otra. Vale cualquier modo.'], ['misiones', 'Misiones de episodios', ' misiones', 'Cada misión de un episodio que pases cuenta una.'], ['estrellas', 'Estrellas de episodios', ' estrellas', 'Cada misión de un episodio da hasta 3.'], ['sellos', 'Sellos del reto de hoy', ' días', 'Un sello por día que juegues, ganes o no. Si faltas un día no pierdes nada.']]) {
    const n = cuenta(k), sig = VITRINA[k].find(([q]) => q > n), g = el('div', 'grid vg'), b = el('div', 'bar'), i = el('i'); h.append(el('h3', '', tit + ': ' + n), el('p', '', sig ? que + (sig[0] - n === 1 ? ' Te falta ' : ' Te faltan ') + (sig[0] - n) + ' para «' + piezaDe(sig[1])[1] + '».' : '¡Los tienes todos!')); i.style.width = (sig ? Math.min(1, n / sig[0]) : 1) * 100 + '%'; b.append(i); h.append(b);
    for (const [q, id] of VITRINA[k]) { const [c, p] = id.split(':'), ok = o.has(id), e = el('button', ok ? '' : 'lock'); e.append(muestra(id), piezaDe(id)[1], el('small', '', ok ? load[c] === p ? 'Puesto' : 'Ponérmelo' : q + (q === 1 ? uno.replace(/ones$/, 'ón').replace(/s$/, '') : uno))); e.setAttribute('aria-pressed', load[c] === p); e.onclick = () => { audio(); if (!ok) { model(viste(byId(who)), { ...load, [c]: p }); $('vn').textContent = 'Se consigue con ' + deVitrina(id) + '.'; return; } load[c] = p; mem.set('load', load); snd.pop(.6); vitrina(); }; g.append(e); } h.append(g);
  }
  h.append(el('h3', '', 'Pasar mi progreso a otro móvil'), el('p', '', 'Copia este código y pégalo en el otro móvil, en este mismo sitio. No lleva tus fotos ni tus voces.')); const cp = el('button', 'liso', 'Copiar mi progreso'), t = el('textarea'), us = el('button', 'liso', 'Usar el código pegado'); t.id = 'prog'; t.rows = 2; t.placeholder = 'Pega aquí un código MP1'; t.setAttribute('aria-label', 'Código de progreso');
  cp.onclick = async () => { const c = aProgreso(); try { await navigator.clipboard.writeText(c); cp.textContent = 'Copiado'; } catch { t.value = c; t.select(); cp.textContent = 'Cópialo a mano'; } }; us.onclick = () => { const r = deProgreso(t.value); vitrina(r || 'Progreso añadido. Se queda lo mejor de cada móvil.'); }; h.append(cp, t, us); $('vn').textContent = av; h.scrollTop = y;
}
$('tovit').onclick = () => { audio(); vitrina(); $('vbox').scrollTop = 0; }; $('vback').onclick = garaje;
// Código de progreso: solo suma. Se valida entero y se queda la mejor nota de cada misión
const aProgreso = () => 'MP1-' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([MISIONES.map((m, i) => done[i] || 0), Object.fromEntries(Object.keys(eps).filter(k => (EPIS[k] || JUBILADOS[k]) && Array.isArray(eps[k])).map(k => [k, eps[k].map(n => n || 0)])), diario.s | 0, mem.get('copas', 0) | 0, mem.get('olas', 0) | 0, mine.map(p => aCodigo(limpia(p))), [migas.m, migas.n]])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function deProgreso(s) {
  let a; try { a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(/MP1-([\w-]{8,24000})/.exec(s)[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch { a = null; }
  if (!Array.isArray(a) || !Array.isArray(a[0]) || !a[1] || typeof a[1] !== 'object') return 'Ese código no es válido. Cópialo entero, desde MP1.';
  const nota = n => n === .5 || n === 1 || n === 2 || n === 3 ? n : 0, ent = (n, m) => Number.isInteger(n) && n > 0 ? Math.min(n, m) : 0;
  MISIONES.forEach((m, i) => { const n = Math.max(nota(done[i]), nota(a[0][i])); if (n) done[i] = n; }); for (const k of [...Object.keys(EPIS), ...Object.keys(JUBILADOS)]) if (Array.isArray(a[1][k])) { const y = Array.isArray(eps[k]) ? eps[k] : []; eps[k] = (EPIS[k] ? EPIS[k].m : [0, 0, 0]).map((m, i) => Math.max(nota(y[i]), nota(a[1][k][i]))); }
  if (Array.isArray(a[6])) { migas = { m: Math.max(migas.m, ent(a[6][0], 99999)), n: Math.max(migas.n, ent(a[6][1], 99999)) }; mem.set('migas', migas); } diario.s = Math.max(diario.s | 0, ent(a[2], 9999)); mem.set('copas', Math.max(mem.get('copas', 0) | 0, ent(a[3], 9999))); mem.set('olas', Math.max(mem.get('olas', 0) | 0, ent(a[4], 999)));
  const ya = new Set(mine.map(p => aCodigo(limpia(p)))); for (const c of Array.isArray(a[5]) ? a[5].slice(0, 12) : []) { const p = typeof c === 'string' && !ya.has(c) && mine.length < 12 ? deCodigo(c) : null; if (p) mine.push(p); }
  return mem.set('done', done) && mem.set('eps', eps) && mem.set('diario', diario) && mem.set('mine', mine.map(({ img, ...q }) => q)) ? '' : 'No se ha podido guardar. ' + LLENO;
}

// ---------- Historia ----------
// Los 40 de un vistazo, en tres pestañas. Desde la historia abre su episodio; desde «Mi tanque», además, lo pone a conducir
let galT = 0, galDe = 'story'; const GRUPO40 = [['Colectivo', EQUIPO], ['Fichajes', FAMOSOS], ['De siempre', TODOS]];
function galeria(de = galDe) {
  galDe = de; state = 'gal'; screen('gal'); $('galt').textContent = ''; $('galb').textContent = '';
  GRUPO40.forEach(([n, l], i) => { const b = document.createElement('button'); b.textContent = n + ' ' + l.length; b.setAttribute('aria-pressed', i === galT); b.onclick = () => { audio(); galT = i; galeria(); }; $('galt').append(b); });
  for (const p of GRUPO40[galT][1]) { const b = document.createElement('button'), s = document.createElement('span'), e = document.createElement('small'), ok = acabado(p.id); s.textContent = p.n; e.textContent = ok ? 'Hecho ✓' : hechas(p.id) + ' de ' + EPIS[p.id].m.length; b.append(carita(p), s, e); if (!fichado(p)) b.className = 'cerrado'; b.onclick = () => { audio(); if (galDe === 'garaje' && fichado(p)) { who = p.id; mem.set('who', who); garaje(); snd.talk(p); } else story(undefined, p.id); }; $('galb').append(b); }
}
$('galv').onclick = () => { audio(); galDe === 'garaje' ? garaje() : story(); };
const ver40 = de => { const b = document.createElement('button'); b.textContent = 'Ver los 40'; b.className = 'new'; b.onclick = () => { audio(); galeria(de); }; return b; };
let sel = 0, epi = ''; const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.400 4.700 1.700 7.200L12 17.500 5.700 21.500l1.700-7.200L2 9.600 9 9z"/></svg>', stars = n => `<span class="stars" aria-label="${n} de 3 estrellas">${[1, 2, 3].map(i => i <= n ? STAR.replace('<svg', '<svg class="y"') : STAR).join('')}</span>`;
const LOCO = { hielo: 'Suelo helado: cuesta frenar.', mini: 'Todos en miniatura.', noche: 'A oscuras.' };
const lista = e => e ? EPIS[e].m : MISIONES, notas = e => e ? eps[e] || [] : done, sigue = e => { const l = lista(e), d = notas(e), i = l.findIndex((m, i) => !(d[i] > 0)); return i < 0 ? l.length - 1 : i; };
$('traje').onclick = () => { audio(); junta(); const q = byId(who); if (logro(q)) { if (trajes[q.id]) delete trajes[q.id]; else trajes[q.id] = 1; mem.set('trajes', trajes); pickCrew(who, true); return; } const g = gala(q); model(g, load); snd.pop(.6); $('cd').textContent = q.famoso ? 'Saca las 3 estrellas en sus ' + EPIS[q.id].m.length + ' misiones y te llevas su versión dorada.' : 'Acaba su episodio (' + hechas(q.id) + ' de ' + EPIS[q.id].m.length + ') y te llevas ' + (q.traje ? '«' + g.n + '»' : 'su versión dorada') + '.'; };
function story(i, e = epi) {
  epi = e; if (i === undefined) i = sigue(e); state = 'story'; screen('story'); sel = i; const h = $('mlist'), l = lista(e), nt = notas(e), top = sigue(e); h.textContent = '';
  const tira = $('eps'), x = tira.scrollLeft, first = !tira.children.length; tira.textContent = ''; const chip = (id, t) => { const b = document.createElement('button'); b.textContent = t; if (id) b.prepend(carita(byId(id))); b.setAttribute('aria-pressed', id === e); b.onclick = () => { audio(); story(undefined, id); }; tira.append(b); if (id === e) setTimeout(() => { const o = b.offsetLeft - tira.firstElementChild.offsetLeft; if (first || o < tira.scrollLeft || o + b.offsetWidth > tira.scrollLeft + tira.clientWidth) tira.scrollLeft = o - 60; }); };
  chip('', 'La gran merendola'); tira.append(ver40('story')); for (const p of [...EQUIPO, ...FAMOSOS, ...TODOS]) chip(p.id, p.n + (acabado(p.id) ? ' ✓' : hechas(p.id) ? ' ' + hechas(p.id) + '/' + EPIS[p.id].m.length : '')); tira.scrollLeft = x;
  const fila = (m, j) => { const b = document.createElement('button'), open = j <= top || nt[j]; b.innerHTML = `<b>${j + 1}</b><span></span>${stars(nt[j] || 0)}`; b.children[1].textContent = open ? m.n : 'Por descubrir'; b.disabled = !open; b.className = m.k === 'jefe' || m.final ? 'boss' : ''; b.setAttribute('aria-pressed', j === i); b.onclick = () => { audio(); story(j); }; h.append(b); if (j === i) setTimeout(() => { h.scrollTop = b.offsetTop - h.offsetTop - 30; }); }, tit = t => { const q = document.createElement('h3'); q.textContent = t; h.append(q); };
  if (e) { tit('Episodio: ' + EPIS[e].n); l.forEach(fila); } else CAPS.forEach(([k, t], c) => { tit(ESCENA[k].n + '. ' + t); l.forEach((m, j) => { if (m.c === c) fila(m, j); }); });
  const m = l[i], p = byId(m.by); goTo(m.sitio); if (e) model(viste(p), load); else model(byId(m.jefe ? m.jefe[0] : m.by), m.jefe ? kit(m.jefe[3] || byId(m.jefe[0]).tank) : serie(p.tank));
  $('mt').textContent = m.n; $('mc').replaceChildren(carita(p, 'gr')); $('mb').textContent = p.n + ': «' + m.t + '»'; $('mo').textContent = meta(m) + '.' + (mania(m) ? ' ' + mania(m).t : m.mod ? ' ' + LOCO[m.mod] : '');
  if (e && p.famoso) $('mg').textContent = logro(p) ? 'Ya es de tu equipo, y en dorado.' : fichado(p) ? 'Ya es de tu equipo. Con 3 estrellas en todas te llevas su versión dorada.' : 'Acaba sus ' + l.length + ' misiones y ' + p.n + ' entra en tu equipo.'; else if (e) { const g = gala(p), ok = acabado(e); $('mg').textContent = (ok ? 'Episodio completo. Ya tienes ' : 'Premio del episodio: ') + (p.traje ? 'el disfraz «' + g.n + '»' : p.n + ' en versión dorada') + (ok ? '.' : ', con su poder a tope.'); }
  else $('mg').textContent = (nt[i] >= 1 ? 'Ya ganaste: ' : 'Ganas: ') + m.gana.map(g => piezaDe(g)[1]).join(' y ') + '. ' + (nt[i] === 3 ? 'También ' : 'Con 3 estrellas: ') + piezaDe(m.extra)[1] + '.';
}
const meta = m => META[m.k](m.q) + (['aguanta', 'defiende', 'dianas'].includes(m.k) || m.s > 999 ? '' : ' en ' + (m.s / 60 | 0) + ':' + String(m.s % 60).padStart(2, '0')) + (m.vidas ? ' con ' + m.vidas + ' vidas' : '');
const aHistoria = () => story(undefined, EPIS[who] && hechas(who) && !acabado(who) ? who : ''); $('mback').onclick = menu; $('mplay').onclick = () => empieza(lista(epi)[sel]);

// ---------- Modos ----------
// Cada cartel: nombre, de dos a cuatro palabras y una escena suya en /arcade/modos/merendola-*.webp
const MODOS = {
  historia: ['HISTORIA', '12 misiones y 40 episodios'], diario: ['EL DE HOY', 'Igual para todos'],
  batalla: ['BATALLA', 'Tres contra tres'], duelo: ['DUELO', 'Uno contra uno'], torneo: ['TORNEO', 'Ocho pilotos, una copa'], oleadas: ['OLEADAS', 'Aguanta todo lo que puedas'], amigos: ['PILOTOS DE AMIGOS', 'Pega su código'],
  futbol: ['FÚTBOL', 'Mete el balón gigante'], carrera: ['CARRERA', 'Cruza los doce aros'], patata: ['PATATA CALIENTE', 'Pásala antes de que explote'], pintar: ['GUERRA DE SALSAS', 'Mancha más suelo'], dianas: ['DIANAS', 'Puntería contra el reloj'],
  avanza: ['A CUBIERTO', 'De escondite en escondite'], huida: ['EL RODILLO', 'Corre, que te aplasta'], escolta: ['ESCOLTA', 'Protege el carro'], roba: ['ROBA LA TARTA', 'Llévala a tu base'], defiende: ['DEFIENDE LA TARTA', 'Que no se la coman'], sigilo: ['SIGILO', 'Que no te vean']
};
const GRUPOS = { batallas: ['BATALLAS', 'Tanques contra tanques', ['batalla', 'duelo', 'torneo', 'oleadas', 'amigos']], minijuegos: ['MINIJUEGOS', 'Fútbol, carreras y más', ['futbol', 'carrera', 'patata', 'pintar', 'dianas']], misiones: ['RETOS', 'Roba, huye o defiende', ['avanza', 'huida', 'escolta', 'roba', 'defiende', 'sigilo']] };
// Estos preguntan algo antes de empezar; los demás empiezan al tocar su cartel
const PREGUNTA = new Set(['duelo', 'torneo', 'amigos']);
let modo = mem.get('modo', '') || (done[0] >= 1 ? 'batalla' : 'historia'), lugar = 'azar', rival = 'azar'; if (!Object.hasOwn(MODOS, modo)) modo = 'historia'; const SITIOS = { azar: 'Al azar', picnic: 'Picnic', cocina: 'Cocina', juguetes: 'Juguetes', estudio: 'Estudio', club: 'Club', furgoneta: 'Furgoneta' };
// Quien trae un piloto que aquí aún no existe (una versión más nueva) sale con este
const P0 = { ...limpia({ n: 'Fichaje nuevo', tank: 'pura', go: '¡A merendar!', kill: '¡Toma!', die: '¡Ay!', poder: 'aguanta' }), n: 'Fichaje nuevo' };
// Código de piloto con tanque: MT1-…  Lo que llega de fuera se valida entero
// En las salas la ficha lleva además un número al azar de este móvil, el apodo y la versión del juego, para reconocer a cada amigo
const VERSION = 36, apoda = s => String(s || '').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/[^\x20-\xff]/g, '').trim().slice(0, 12); let apodo = apoda(mem.get('apodo', '')), movil = mem.get('movil', ''); if (!/^[a-z0-9]{12}$/.test(movil)) { movil = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => (v % 36).toString(36)).join(''); mem.set('movil', movil); }
const aFicha = (q, L, enSala) => 'MT1-' + btoa(JSON.stringify([mine.includes(q) ? aCodigo(limpia(q)) : q.id, viste(q).vestido ? 1 : 0, Object.keys(PIEZAS).map(t => L[t]), ...(enSala ? [[movil, apodo, VERSION]] : [])])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function deFicha(c, flojo) { try { const m = /^MT1-([\w-]{8,1200})$/.exec(c); if (!m) return null; const a = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); if (!Array.isArray(a) || typeof a[0] !== 'string' || !Array.isArray(a[2])) return null; let p = a[0].startsWith('MB1-') ? deCodigo(a[0]) : [...EQUIPO, ...FAMOSOS, ...TODOS].find(q => q.id === (JUBILADOS[a[0]] || a[0])); if (!p && flojo === true) p = { ...P0, id: 'nuevo' }; if (!p) return null; if (a[1] === 1 && EPIS[p.id]) p = gala(p); const L = serie('pura'); Object.keys(PIEZAS).forEach((t, i) => { if (typeof a[2][i] === 'string' && Object.prototype.hasOwnProperty.call(PIEZAS[t][1], a[2][i])) L[t] = a[2][i]; }); const u = Array.isArray(a[3]) && typeof a[3][0] === 'string' && /^[a-z0-9]{12}$/.test(a[3][0]) ? { movil: a[3][0], apodo: apoda(a[3][1]), v: a[3][2] | 0 } : undefined; return u ? { p, L, u } : { p, L }; } catch { return null; } }
amigos = amigos.filter(deFicha); const quien = c => deFicha(c) || (p => p && { p, L: serie(p.tank) })(byId(c)), RONDAS = ['Cuartos', 'Semifinal', 'Final'];
function sorteo() { const l = elenco().filter(p => p.id !== who).map(p => p.id).sort(() => Math.random() - .5), a = amigos.slice().sort(() => Math.random() - .5).slice(0, 7); copa = { r: 0, yo: who, l: [['yo', ...[...a, ...l].slice(0, 7).sort(() => Math.random() - .5)]] }; mem.set('copa', copa); }
const copaVale = c => !c || Array.isArray(c.l) && c.l.length === c.r + 1 && c.r < 3 && c.l.every((x, i) => Array.isArray(x) && x.length === 8 >> i && x[0] === 'yo' && x.every(c => c === 'yo' || quien(c))); if (!copaVale(copa)) copa = null;
function modes() {
  state = 'modes'; screen('modes'); if (world.plan) goTo(world.k); const h = $('mopt'), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }; h.textContent = ''; $('mon').textContent = MODOS[modo][0];
  const tira = (n, l, v, f) => { const w = el('div', 'strip'); for (const [k, t] of l) { const b = el('button', '', t); b.setAttribute('aria-pressed', k === v); b.onclick = () => { audio(); const x = w.scrollLeft; f(k); modes(); const q = h.querySelectorAll('.strip')[[...h.querySelectorAll('.strip')].length > 1 && n ? 1 : 0]; if (q) q.scrollLeft = x; }; w.append(b); } h.append(w); };
  $('mgo').textContent = modo === 'amigos' ? 'Añadir' : modo === 'torneo' ? copa ? 'Jugar ' + RONDAS[copa.r].toLowerCase() : 'Empezar' : 'Jugar ahora'; let foto = { p: viste(byId(who)), L: load };
  if (modo === 'duelo') { if (rival !== 'azar' && !quien(rival)) rival = 'azar'; tira(0, [['azar', 'Al azar'], ...amigos.map(c => [c, deFicha(c).p.n + ' (amigo)']), ...[...new Set([...elenco(), ...all()])].filter(p => p.id !== who).map(p => [p.id, p.n])], rival, k => rival = k); if (rival !== 'azar') { foto = quien(rival); if (MANIA[foto.p.id]) h.append(el('p', '', MANIA[foto.p.id].t)); } }
  if (modo !== 'amigos') tira(1, Object.entries(SITIOS), lugar, k => lugar = k);
  if (modo === 'torneo') { const n = mem.get('copas', 0); if (copa) { const t = el('div', 'cuadro'), l = copa.l[copa.r]; for (let i = 0; i < l.length; i += 2) { const f = el('div', i ? '' : 'yo'); f.append(el('span', '', l[i] === 'yo' ? byId(copa.yo)?.n || 'Tú' : quien(l[i]).p.n), el('i', '', 'contra'), el('span', '', quien(l[i + 1]).p.n)); t.append(f); } h.append(el('b', '', RONDAS[copa.r]), t); const b = el('button', 'liso', 'Sortear otro torneo'); b.onclick = () => { copa = null; mem.set('copa', null); modes(); }; h.append(b); } else h.append(el('p', '', 'Copas ganadas: ' + n + (amigos.length ? '. Entran tus ' + amigos.length + ' amigos guardados.' : '. Añade amigos en Pilotos de amigos y entrarán en el sorteo.'))); }
  if (modo === 'amigos') { const mio = el('textarea'), pega = el('textarea'), cp = el('button', 'liso', 'Copiar mi código'); mio.readOnly = true; mio.rows = 2; mio.value = aFicha(byId(who), load); mio.id = 'mio'; mio.setAttribute('aria-label', 'Tu código'); pega.id = 'pega'; pega.rows = 2; pega.placeholder = 'Pega aquí uno o varios códigos MT1'; pega.setAttribute('aria-label', 'Códigos de amigos'); cp.onclick = async () => { try { await navigator.clipboard.writeText(mio.value); cp.textContent = 'Copiado'; } catch { mio.select(); cp.textContent = 'Cópialo a mano'; } }; h.append(pega, el('p', '', 'Y este es el tuyo, para que lo peguen ellos:'), mio, cp); const w = el('p', '', avisoA || (amigos.length ? 'Toca un amigo para quitarlo.' : 'Aún no tienes amigos guardados.')); w.setAttribute('role', 'status'); h.append(w); avisoA = ''; if (amigos.length) { const t = el('div', 'strip'); amigos.forEach((c, i) => { const b = el('button', '', deFicha(c).p.n + ' ✕'); b.onclick = () => { amigos.splice(i, 1); mem.set('amigos', amigos); modes(); }; t.append(b); }); h.append(t); } }
  model(foto.p, foto.L);
}
let avisoA = '';
// Marca del día: ganar da 1000, más hasta 1000 por el tiempo que sobra (o la tarta que queda) y menos 50 por caída, y nunca baja de 750. Perder no pasa de 700
const sellos = () => { const n = cuenta('sellos'), s = VITRINA.sellos.find(([q]) => q > n); return 'Sellos: ' + n + '.' + (s ? ' Con ' + s[0] + ' te llevas «' + piezaDe(s[1])[1] + '».' : ''); };
function apunta(ok) {
  const v = clamp(R.val(G) / mis.q || 0, 0, 1), sobra = mis.k === 'defiende' ? G.obj.hp / G.obj.d.hp : clock / mis.s, n = Math.max(ok ? 750 : 0, Math.round(ok ? 1000 + 1000 * clamp(sobra, 0, 1) - 50 * me.deaths : 700 * v)), d = diario.d === mis.dia ? diario : { d: mis.dia, m: 0, i: 0, s: diario.s | 0, ds: diario.ds }, antes = d.m, nuevo = d.ds !== mis.dia;
  if (mis.viejo) { const r = mis.viejo; if (retado && retado.d === r.d) { retado.hecho = 1; mem.set('retado', retado); } return n + ' puntos. ' + (n > r.m ? '¡Superas a ' + r.n + ' (' + r.m + ')! ' : 'Te faltan ' + (r.m - n + 1) + ' para superar a ' + r.n + '. '); }
  d.i++; d.m = Math.max(d.m, n); if (nuevo) { d.s = (d.s | 0) + 1; d.ds = mis.dia; } diario = d; mem.set('diario', d); return n + ' puntos. ' + compara() + (nuevo ? 'Sello del día: ya tienes ' + d.s + '. ' : '') + (n > antes && antes ? '¡Mejoras tu marca! ' : antes > n ? 'Tu marca de hoy: ' + antes + '. ' : '');
}
// Reto de un amigo: el enlace trae la fecha, los puntos y su apodo. Todo se valida y no da premios
let retado = mem.get('retado', null); const deReto = s => { const m = /^(\d{4}-\d\d-\d\d)_(\d{1,4})(?:_(.{1,40}))?$/.exec(String(s || '')); if (!m || +m[2] < 1 || +m[2] > 2000) return null; const n = apoda(m[3]); return { d: m[1], m: +m[2], n: n && !feo(n) ? n : 'tu amigo' }; };
const hace = d => Math.round((Date.parse(hoy()) - Date.parse(d)) / 864e5), vigente = r => { const n = r ? hace(r.d) : -1; return n >= 0 && n < 7; };
// El reto de un amigo de estos días se juega tal como era aquel día: sin sello y sin tocar tu marca de hoy
const deAyer = () => retado && retado.d !== hoy() && !retado.hecho && vigente(retado) && Number.isFinite(retado.m) ? retado : null;
const aBatir = () => retado && retado.d === hoy() && Number.isFinite(retado.m) ? retado : null, compara = () => { const r = aBatir(); return !r ? '' : diario.m > r.m ? '¡Superas a ' + r.n + ' (' + r.m + ')! ' : 'Te faltan ' + (r.m - diario.m + 1) + ' para superar a ' + r.n + '. '; };
async function comparte(b) {
  const m = delDia(diario.d), x = `Merendola Blindada, ${m.n.toLowerCase()}: ${diario.m} puntos en ${diario.i} ${diario.i === 1 ? 'intento' : 'intentos'}. ${meta(m)} (${ESCENA[m.sitio].n}). ¿Me ganas?` + (enlace ? ' ' + enlace + '?reto=' + encodeURIComponent(diario.d + '_' + diario.m + (apodo ? '_' + apodo : '')) : '');
  try { if (navigator.share) await navigator.share({ text: x }); else { await navigator.clipboard.writeText(x); b.textContent = 'Copiado'; } } catch (e) { if (e && e.name !== 'AbortError') b.textContent = 'No se ha podido compartir'; }
}
// ---------- En directo ----------
// La invitación la manda la app, con el compartir del móvil: el enlace abre el juego ya dentro de la sala
let manda = null, copiada = '', avisa = null;
async function invita() { const c = RED.sala && RED.sala.cod, r = c && manda ? await manda(c) : ''; if (r === 'copied') { copiada = c; if (state === 'sala') sala(); } else if (r === 'failed' && RED.sala) { RED.sala.estado = 'Pásale el código ' + c + '.'; if (state === 'sala') sala(); } }
// Apodo para que tus amigos sepan quién eres. Mientras se escribe, la sala no se repinta
let malApodo = '';
function cajaApodo(el) { const l = el('label', 'gente'), i = el('input'); i.id = 'apodo'; i.maxLength = 12; i.value = apodo; i.placeholder = 'Sin apodo'; i.autocomplete = 'off'; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); }; i.onblur = () => { const n = apoda(i.value); if (n !== apodo) { apodo = feo(n) ? '' : n; if (n && !apodo) malApodo = 'Ese apodo no se puede usar. Prueba con otro.'; mem.set('apodo', apodo); RED.cambia(); } setTimeout(() => { if (state === 'sala') sala(); }); }; l.append(el('span', '', 'Mi apodo'), i); if (!malApodo) return l; const w = el('div'), a = el('p', '', malApodo); a.setAttribute('role', 'alert'); malApodo = ''; w.append(l, a); return w; }
function sala() {
  if (state === 'sala' && document.activeElement && document.activeElement.id === 'apodo' && RED.sala && RED.sala.m && RED.sala.m.fase === 'sala') return;
  state = 'sala'; screen('sala'); if (world.plan) goTo(world.k); model(viste(byId(who)), load); const h = $('sbox'), s = RED.sala, m = s && s.m; h.textContent = '';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, bot = (t, f, c = 'liso') => { const b = el('button', c, t); b.onclick = () => { audio(); f(b); }; return b; }; $('rdgo').hidden = true; $('rdgo').disabled = false; $('rdvolver').textContent = s ? 'Salir de la sala' : 'Menú';
  if (!s) {
    $('rdn').textContent = 'Jugar con un amigo'; if (RED.aviso) { const a = el('p', '', RED.aviso); a.setAttribute('role', 'status'); h.append(a); RED.aviso = ''; } if (RED.vieja) { RED.vieja = false; h.append(bot('Actualizar', () => { try { top.location.reload(); } catch { location.reload(); } }, 'go')); } h.append(bot('Invitar a un amigo', () => { RED.crea('duelo'); invita(); }, 'go'), bot('Invitar a varios, hasta 4', () => { RED.crea('batalla'); invita(); }), el('p', '', 'Eliges a quién mandar el enlace. Quien lo toque entra directo a tu sala.'), el('p', '', '¿Te han pasado un código?'));
    const g = el('div', 'two'), i = el('input'); i.id = 'scod'; i.maxLength = 7; i.placeholder = 'Código'; i.autocomplete = 'off'; i.autocapitalize = 'characters'; i.setAttribute('aria-label', 'Código de la sala'); i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') RED.une(i.value); }; g.append(i, bot('Entrar', () => RED.une(i.value))); h.append(g, cajaApodo(el), el('p', '', 'Juegas con ' + viste(byId(who)).n + ' y el tanque que tienes montado.')); return;
  }
  if (m) for (let i = 0; i < m.jug.length; i++) { const p = enSala(m, i).p; if (p.cara && !p.img) { pideCabeza(p.cabeza || p.id); if (p.vestido && !p.oro) pideCabeza(p.cabeza || p.id, true); } }
  const D = m && RED.MODO[m.modo]; $('rdn').textContent = 'Sala ' + s.cod; if (!m) { const w = el('p', '', s.estado || 'Un momento…'); w.setAttribute('role', 'status'); h.append(w); if (s.nadie) h.append(bot('Jugar mientras', () => { s.mientras = true; s.paciencia = 900000; modo = 'batalla'; empieza(); }, 'go'), el('p', '', 'Si aparece, te llevamos a su sala.'), bot('Crear sala e invitarle', () => { RED.crea('duelo'); invita(); })); return; }
  const nm = i => quienEs(m, i), nom = i => m.jug[i] ? nm(i) + (nm(i) !== enSala(m, i).p.n ? ', con ' + enSala(m, i).p.n : '') + (n => n ? ' ' + (n + 1) : '')(m.jug.slice(0, i).filter((_, j) => nm(j) === nm(i)).length) + (m.jug[i].id === RED.yo ? ' (tú)' : m.jug[i].bot ? ' (máquina)' : '') : '', st = el('p', '', ''); st.setAttribute('role', 'status');
  const poderes = j => [bot(ocultos.has(j.id) ? 'Ver nombre' : 'Ocultar nombre', () => { ocultos.has(j.id) ? ocultos.delete(j.id) : ocultos.add(j.id); sala(); }), ...(s.host ? [bot('Echar', () => RED.echa(j.id))] : [])];
  if (m.fase === 'sala') {
    st.textContent = s.estado || (m.cola && avisa ? avisa(m.cola) : m.jug.length < m.tam ? (s.host ? 'Manda la invitación. ' : '') + (m.tam - m.jug.length === 1 ? 'Falta 1' : 'Faltan ' + (m.tam - m.jug.length)) + '.' + (m.tam === 4 && m.jug.length > 1 ? ' Si no llega más gente, los huecos los lleva la máquina.' : '') : s.host ? '¡Estáis todos!' : 'Esperando a que empiece quien creó la sala.'); h.append(st);
    const tira = (l, v, f) => { const w = el('div', 'strip'); for (const [k, x] of l) { const b = bot(x, () => { const y = w.scrollLeft; f(k); const q = [...h.querySelectorAll('.strip')].find(e => e.dataset.t === l[0][0]); if (q) q.scrollLeft = y; }, ''); b.setAttribute('aria-pressed', k === v); w.append(b); } w.dataset.t = l[0][0]; h.append(w); };
    if (m.tam === 4) s.host ? tira(Object.entries(RED.MODO).filter(([, d]) => d.tam === 4).map(([k, d]) => [k, d.n]), m.modo, k => RED.modo(k)) : h.append(el('p', '', D.n + (D.eq ? ', dos contra dos.' : '.')));
    const t = el('div', 'cuadro'); if (D.eq) { const e = [[0, m.par], [1, 2, 3].filter(i => i !== m.par)], u = i => nom(i) || 'Hueco', d = el('div', e[0].concat(e[1]).some(i => m.jug[i] && m.jug[i].id === RED.yo) ? 'yo' : ''); d.append(el('span', '', e[0].map(u).join(' y ')), el('i', '', 'contra'), el('span', '', e[1].map(u).join(' y '))); t.append(d); } else for (let i = 0; i < m.tam; i++) { const d = el('div', 'uno' + (m.jug[i] && m.jug[i].id === RED.yo ? ' yo' : '')); const q = el('span', '', nom(i) || 'Hueco libre'); if (m.jug[i]) q.prepend(carita(enSala(m, i).p)); d.append(q); if (m.jug[i] && m.jug[i].id !== RED.yo) d.append(...poderes(m.jug[i])); t.append(d); } h.append(t); if (D.eq && s.host) h.append(bot('Cambiar parejas', () => RED.pareja()));
    // Quien entra por primera vez y lleva el piloto de otro, estrena uno libre
    const yoJ = m.jug.findIndex(j => j.id === RED.yo), usados = new Set(m.jug.filter(j => j.id !== RED.yo).map(j => fichaAjena(j.f)?.p.id)); if (!s.host && yoJ >= 0 && !s.estreno) { s.estreno = true; if (novato() && usados.has(who)) { who = pick(EQUIPO.filter(p => !usados.has(p.id))).id; mem.set('who', who); RED.cambia(); return; } }
    if (yoJ >= 0) { const w = el('div', 'strip'); w.dataset.t = 'yo'; for (const p of all()) { const b = bot(p.n, () => { const x = w.scrollLeft; who = p.id; mem.set('who', who); RED.cambia(); const q = [...h.querySelectorAll('.strip')].find(e => e.dataset.t === 'yo'); if (q) q.scrollLeft = x; }, ''); b.prepend(carita(p)); b.setAttribute('aria-pressed', p.id === who); w.append(b); } h.append(el('p', '', 'Tu piloto:'), w); if (!s.vistoYo) { s.vistoYo = 1; setTimeout(() => { const b = w.querySelector('[aria-pressed=true]'); if (b) w.scrollLeft = b.offsetLeft - w.firstElementChild.offsetLeft - 60; }); } }
    if (D.eq) m.jug.forEach((j, i) => { if (j.id === RED.yo || j.bot) return; const d = el('div', 'gente'); d.append(el('span', '', nom(i)), ...poderes(j)); h.append(d); });
    if (touch && novato()) h.append(el('p', '', 'Los mandos: a la ' + (zurdo ? 'derecha' : 'izquierda') + ' conduces. A la ' + (zurdo ? 'izquierda' : 'derecha') + ' arrastras para apuntar y pulsas la mira para disparar.'));
    if (s.host) { h.append(bot(copiada === s.cod ? 'Enlace copiado' : 'Invitar', () => invita(), m.jug.length < m.tam ? 'sol' : 'liso')); if (m.modo !== 'futbol') tira(Object.entries(SITIOS).filter(([k]) => k !== 'azar'), m.sitio, k => RED.pon(k)); $('rdgo').hidden = m.jug.length < 2; $('rdgo').textContent = m.cola ? 'Salir de la cola' : 'Empezar'; $('rdgo').onclick = () => { audio(); if (m.cola) RED.nocola(); else RED.arranca(); }; }
    else if (m.modo !== 'futbol') h.append(el('p', '', 'Escenario: ' + SITIOS[m.sitio] + '.')); if (m.jug.some((_, i) => (enSala(m, i).u?.v || 0) > VERSION)) h.append(el('p', '', 'Alguien de la sala tiene una versión más nueva. Cierra y abre la app para actualizar la tuya.')); h.append(cajaApodo(el), el('p', 'aviso', 'Los demás ven tu piloto y tu apodo. No pongas tu nombre real ni tu teléfono.')); return;
  }
  const fin = m.fase === 'fin', eq = i => m.eq ? m.eq[i].map(nom).join(' y ') : nom(i); st.textContent = fin ? (m.eq ? '¡Ganan ' : '¡Gana ') + eq(m.g[0]) + '!' : s.estado || (m.modo === 'torneo' ? m.cr.length > 1 ? 'Semifinales' : 'Final' : D.n) + (m.g.some(g => g === null) ? '. Se está jugando…' : '. La siguiente empieza enseguida.'); h.append(st);
  const t = el('div', 'cuadro'); m.cr.forEach((c, i) => { const d = el('div', m.eq || c.some(j => m.jug[j].id === RED.yo) ? 'yo' : ''); d.append(el('span', '', eq(c[0]) + (m.g[i] === c[0] ? ' ★' : '')), el('i', '', 'contra'), el('span', '', eq(c[1]) + (m.g[i] === c[1] ? ' ★' : ''))); t.append(d); }); h.append(t); if (fin && s.tanteo && m.tam === 2) { const o = m.jug.findIndex(j => j.id !== RED.yo); if (o >= 0) h.append(el('b', '', 'Tú ' + s.tanteo[0] + ', ' + nm(o) + ' ' + s.tanteo[1])); } if (fin) { const idos = m.jug.filter(j => Array.isArray(m.ido) && m.ido.includes(j.id)).map(j => nm(m.jug.indexOf(j))); if (idos.length) h.append(el('p', '', idos.join(' y ') + (idos.length > 1 ? ' se han ido.' : ' se ha ido.'))); const q = m.q || [], ya = q.includes(RED.yo) || s.quiero === m.n, otros = m.jug.filter(j => !j.bot && j.id !== RED.yo && q.includes(j.id)).map(j => nm(m.jug.indexOf(j))); if (otros.length) h.append(el('p', '', otros.join(' y ') + (otros.length > 1 ? ' quieren' : ' quiere') + ' la revancha.')); $('rdgo').hidden = false; $('rdgo').disabled = ya; $('rdgo').textContent = ya ? 'Esperando…' : 'Revancha'; $('rdgo').onclick = () => { audio(); RED.quiere(); }; if (s.host) h.append(bot('Cambiar de juego o de sitio', () => RED.otra())); }
}
$('rdvolver').onclick = () => { audio(); if (RED.sala) { RED.deja(); sala(); } else menu(); };
// Lo que llega de otro móvil: el nombre pasa un filtro y las frases salen de una lista cerrada
const FEO = /\d{6,}|@|https?|www|\.(com|es|net|org|io|me|gg)\b|(?<![a-záéíóúñ])put[aoi]|hijop|pvt|mierd|cabr[oó]n|gilip|subnorm|maric|zorra|polla(?!st)|(?<![a-z])coño|foll(?:ad|ar|am|o\b|a\b)|nazi|hitler|retras|mong[oó]l|negrat|violad|suicid|fuck|shit|bitch|nigg|porn|sex|sudac|matate|m[aá]tate|k[ae]?br[o0]n|retard|muerete|mu[eé]rete|hijodeperra|\bhdp\b|\bkys\b|travelo|ped[oó]fil|pendej|chinga|imb[eé]cil/i, BIEN = /^(maricarmen|mari ?carmen|maric(ielo|ela|risti|ruz)|putxet|sexto|sexta|follet|amatista)/i, DICHOS = { go: ['¡A merendar!', '¡Que empiece la pista!', 'Vengo sin merendar.', '¿Quién ha traído hielo?'], kill: ['¡Toma!', '¡Pa casa!', '¡Otra ronda!', '¡Ni las migas!'], die: ['¡Ay!', '¡Mi bocata!', '¡Se me enfría!', '¡Ay, mi peinado!'] };
const feo = n => { const q = n.replace(BIEN, ''); return feisimo(q); }, feisimo = n => FEO.test(n) || FEO.test(n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/0/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/[^a-z]/gi, '')) || /^put[aoi]/i.test(n.replace(/[^a-z]/gi, '').replace(/(.)\1+/gi, '$1')) || n.replace(/\D/g, '').length > 5;
const vistas2 = new Map(), ocultos = new Set();
function fichaAjena(c) {
  if (vistas2.has(c)) return vistas2.get(c); const r = deFicha(c, true); if (r && r.u && feo(r.u.apodo)) r.u.apodo = ''; if (r && !['', ...EQUIPO, ...FAMOSOS, ...TODOS].some(q => q.id === r.p.id)) { let h = 0; for (const x of r.p.n) h = h * 31 + x.charCodeAt(0) >>> 0; r.p = { ...r.p, cambiado: feo(r.p.n), go: DICHOS.go[h % 4], kill: DICHOS.kill[h % 4], die: DICHOS.die[h % 4] }; }
  if (vistas2.size > 40) vistas2.clear(); vistas2.set(c, r); return r;
}
// Nombre de quien juega en el puesto i de la sala
const quienEs = (m, i) => { const r = enSala(m, i), j = m.jug[i]; return r.u && r.u.apodo && !ocultos.has(j.id) ? r.u.apodo : r.p.n; };
const enSala = (m, i) => { const j = m.jug[i], r = j.id === RED.yo ? deFicha(j.f) : fichaAjena(j.f); return r && (r.p.cambiado || ocultos.has(j.id)) ? { ...r, p: { ...r.p, n: 'Piloto ' + (i + 1), ...(ocultos.has(j.id) ? { go: '¡A merendar!', kill: '¡Toma!', die: '¡Ay!' } : {}) } } : r; };
const novato = () => !(done[0] > 0) && !mem.get('rec', null) && !Object.keys(eps).length;
RED.u = { version: VERSION, rompe(i) { const o = Number.isInteger(i) && MUEBLES[i]; if (o) destroza(o); }, llega() { if (tapa) return void setTimeout(RED.u.llega, 500); if (state === 'edit' || !RED.sala) return; if (mis || me) { clear(); me = null; mis = null; } sala(); }, cuentaBatalla, sigueBatalla, quien: enSala, pinta() { if (state === 'sala') sala(); }, sitios: Object.keys(ESCENA), mia: () => aFicha(byId(who), load, true), ficha: c => deFicha(c, true), rival: (m, i) => { const r = m.jug[i] && enSala(m, i); return r ? { vs: quienEs(m, i), vsId: r.u ? r.u.movil : '' } : { vs: 'Tu rival' }; }, jugando: () => ['play', 'pause', 'elige', 'end'].includes(state), empieza(k, o) {
  // Las caras de los demás suelen estar ya; si no, se las espera tres segundos como mucho
  audio(); const s = RED.sala, n = s.n, van = () => { if (RED.sala === s && s.n === n && s.i !== undefined && state !== 'play') { s.estado = ''; clear(); start(reto(k, o)); } }, faltan = [...(o.gente || []), ...(o.rival ? [o.rival] : [])].map(q => q.p).filter(p => p.cara && !p.img && !MALLA[p.cabeza || p.id]);
  if (!faltan.length) return van(); if (state === 'sala') { s.estado = 'Llega tu rival…'; sala(); } Promise.race([Promise.all(faltan.map(p => pideCabeza(p.cabeza || p.id))), new Promise(ok => setTimeout(ok, 3000))]).then(van);
}, bots: n => [...FAMOSOS].sort(() => Math.random() - .5).slice(0, n).map(p => aFicha(p, serie(p.tank))) };
$('moback').onclick = $('gavuelve').onclick = menu;
const sitio = () => lugar === 'azar' ? pick(Object.keys(ESCENA).filter(k => k !== world.k)) : lugar;
$('mgo').onclick = () => {
  audio(); if (modo === 'amigos') { const l = ($('pega').value.match(/MT1-[\w-]+/g) || []).filter(c => deFicha(c) && !amigos.includes(c)); amigos = [...amigos, ...l].slice(0, 16); mem.set('amigos', amigos); avisoA = l.length ? (l.length === 1 ? 'Añadido: ' : 'Añadidos: ') + l.map(c => deFicha(c).p.n).join(', ') + '.' : 'No hay ningún código nuevo válido. Cópialo entero, desde MT1.'; return modes(); }
  if (modo === 'batalla') return empieza(); if (modo === 'torneo') { if (!copa) { sorteo(); return modes(); } const f = quien(copa.l[copa.r][1]); return empieza(reto('duelo', { tipo: 'copa', sitio: sitio(), q: copa.r === 2 ? 3 : 2, rival: f, lv: { facil: ['facil', 'facil', 'normal'], normal: ['facil', 'normal', 'dificil'], dificil: ['normal', 'dificil', 'dificil'] }[level === 'medio' ? 'facil' : level === 'fuerte' ? 'normal' : level][copa.r] })); }
  if (modo === 'diario') { const v = deAyer(); return empieza(v ? { ...delDia(v.d), viejo: v } : delDia(hoy())); } const otros = elenco().filter(p => p.id !== who).sort(() => Math.random() - .5).map(p => p.id), o = { sitio: sitio(), lv: level, foes: otros.slice(0, RETOS[modo].foes ?? 3) }; if (modo === 'duelo') o.rival = rival === 'azar' ? quien(amigos.length && Math.random() < .4 ? pick(amigos) : otros[0]) : quien(rival); if (modo === 'oleadas') Object.assign(o, { q: 999, s: 9999 }); if (modo === 'carrera') o.q = 12; if (modo === 'dianas') o.q = 12; empieza(reto(modo, o));
};
$('cust').onclick = () => { audio(); const p = byId(who); if (mine.includes(p)) return edit({ ...p }, false); const q = limpia({ ...p, id: '', cabeza: p.id }); edit(q, true); };

// ---------- Creador de personajes ----------
const TABS = { Cara: [['base', 'Tipo'], ['piel', 'Piel'], ['boca', 'Boca'], ['barba', 'Barba'], ['gafas', 'Gafas']], Pelo: [['pelo', 'Peinado'], ['cpelo', 'Color'], ['gorro', 'Gorro'], ['cgorro', 'Su color']], Ropa: [['ropa', 'Ropa'], ['c1', 'Color 1'], ['c2', 'Color 2'], ['extra', 'Detalle']], Estilo: [['baile', 'Baile'], ['voz', 'Voz'], ['muni', 'Dispara']], Frases: [], Código: [] };
const COLOR = ['piel', 'cpelo', 'cgorro', 'c1', 'c2'], pal = k => k === 'piel' || k === 'cpelo' ? OPC[k] : TELA;
let traza = '', avisado = ''; const huella = () => JSON.stringify(draft);
// Con cambios sin guardar, la primera vez avisa y la segunda sale
function dejaEditor() { const h = huella(); if (h === traza || h === avisado) return garaje(); avisado = h; $('warn').textContent = 'Hay cambios sin guardar. Vuelve a pulsar para salir sin ellos.'; }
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
    else { const step = d => { do draft[k] = (draft[k] + d + OPC[k].length) % OPC[k].length; while (k === 'base' && SIN_BASE.has(draft[k])); redo(); if (k === 'voz') snd.talk(draft); }, a = el('button', 'st', '‹'), z = el('button', 'st', '›'); a.setAttribute('aria-label', label + ' anterior'); z.setAttribute('aria-label', label + ' siguiente'); a.onclick = () => step(-1); z.onclick = () => step(1); row.append(a, el('b', '', OPC[k][draft[k]]), z); }
    h.append(row);
  }
  if (tab === 'Estilo') { const ks = Object.keys(PODER), row = el('div', 'row'), a = el('button', 'st', '‹'), z = el('button', 'st', '›'), pone = d => { draft.poder = ks[(Math.max(0, ks.indexOf(draft.poder)) + d + ks.length) % ks.length]; redo(); }; a.setAttribute('aria-label', 'Poder anterior'); z.setAttribute('aria-label', 'Poder siguiente'); a.onclick = () => pone(-1); z.onclick = () => pone(1); row.append(el('span', '', 'Poder'), a, el('b', '', PODER[draft.poder]?.n || 'Duro de roer'), z); h.append(row, el('p', '', 'Poder: ' + (PODER[draft.poder] || PODER.aguanta).t + '. Con la estrella dorada, ' + (NUMERO[draft.poder] || NUMERO.aguanta)[1] + '.')); }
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
  if (!guardaMios()) { [mine, imgs, voces] = antes; guardaMios(); $('warn').textContent = LLENO; return; } who = p.id; garaje();
};
const guardaMedios = () => { if (!caja) return [mem.set('voces', voces), mem.set('imgs', imgs)].every(Boolean); meteCaja().catch(() => { caja = null; if (!guardaMedios()) say(LLENO, 3); }); return true; };
const conserva = () => { if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); }, guardaMios = () => { conserva(); return [mem.set('mine', mine.map(({ img, ...q }) => q)), guardaMedios()].every(Boolean); };
// Fotos y voces, en una base de datos del navegador: ahí caben. Si no la hay, siguen donde el resto
let caja = null; const espera = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
const meteCaja = () => new Promise((ok, no) => { const t = caja.transaction('medios', 'readwrite'), s = t.objectStore('medios'); s.put(imgs, 'imgs'); s.put(voces, 'voces'); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
(async () => {
  try {
    const r = indexedDB.open('merendola', 1); r.onupgradeneeded = () => r.result.createObjectStore('medios'); const db = await espera(r), s = db.transaction('medios').objectStore('medios'), [a, b] = await Promise.all([espera(s.get('imgs')), espera(s.get('voces'))]);
    for (const k in a || {}) if (!imgs[k] && /^data:image\/(webp|png);base64,/.test(a[k])) imgs[k] = a[k]; for (const k in b || {}) if (!voces[k] && /^data:audio\//.test(b[k])) voces[k] = b[k];
    caja = db; mine.forEach(conImg); if (localStorage.getItem('merendola.imgs') || localStorage.getItem('merendola.voces')) { await meteCaja(); localStorage.removeItem('merendola.imgs'); localStorage.removeItem('merendola.voces'); } if (state === 'garaje' && Object.keys(imgs).length) garaje();
  } catch { caja = null; }
})();
$('del').onclick = () => { if ($('del').dataset.sure !== draft.id) { $('del').dataset.sure = draft.id; $('warn').textContent = 'Pulsa Borrar otra vez para confirmar.'; return; } mine = mine.filter(p => p.id !== draft.id); delete imgs[draft.id]; delete voces[draft.id]; guardaMedios(); mem.set('mine', mine.map(({ img, ...q }) => q)); if (!copaVale(copa)) { copa = null; mem.set('copa', copa); } who = 'juanfranela'; garaje(); };
// Lo que ve cada reto: la partida y sus herramientas
const GB = {
  get tanks() { return tanks; }, get me() { return me; }, get now() { return now; }, get t() { return now - t0; }, get cnt() { return cnt; }, get mis() { return mis; }, get score() { return score; }, get shells() { return shells; }, get view() { return view; },
  S: 0, CP: 0, extra: 0, get base() { return world.salida; }, guia: null, rnd, pick, pushOut, ground, orilla, sees, say, num, burst, bit, tone, snd, mix: a => a.slice().sort(() => Math.random() - .5), shake(v) { shake = Math.max(shake, v); },
  pon(...l) { for (const o of l) { scene.add(o); cosas.push(o); } }, quita(o) { scene.remove(o); }, fin(ok, por) { if (state === 'play') finish(ok, por); }, impacta(i) { const s = shells[i]; shells.splice(i, 1); impact(s); },
  feed(t, ms = 4500) { const e = document.createElement('div'); e.className = 'a'; e.textContent = t; $('feed').append(e); while ($('feed').children.length > 3) $('feed').firstChild.remove(); setTimeout(() => e.remove(), ms); },
  crea(p, L, team, o) { const t = new Tank(p, L || (o.fijo ? null : serie(p.tank)), team, o.slot ?? tanks.length, false, o.jefe || null, o); tanks.push(t); return t; }, barre() { tanks = tanks.filter(t => { if (t.unico && t.dead) { t.remove(); return false; } return true; }); },
  elige() { if (mis.tipo === 'libre') { this.olas0 ??= mem.get('olas', 0); mem.set('olas', Math.max(this.olas0, cnt.oleadas || 0)); } const l = RETOS.oleadas.MEJORA.slice().sort(() => Math.random() - .5).slice(0, 3), h = $('elb'); h.textContent = ''; $('elt').textContent = 'Oleada ' + this.ola + ' superada'; for (const [n, d, f] of l) { const b = document.createElement('button'), e = document.createElement('span'); e.textContent = d; b.append(n, e); b.onclick = () => { f(me, G); me.hp = Math.min(me.hp, me.d.hp); snd.heal(); resume(); }; h.append(b); } state = 'elige'; Object.assign(inp, { x: 0, y: 0, fire: false }); joyEnd(); looks.clear(); if (engG) engG.gain.value = 0; if (document.pointerLockElement) document.exitPointerLock(); screen('elige'); }
};
// Telón: quién contra quién, su frase y el objetivo, mientras se monta el sitio. Un toque lo salta en cuanto está listo
let tapa = null, tapada = '';
function empieza(m) {
  if (tapa || sin3d) return; const k = m && m.k ? m : null, h = $('telon'), [tit, caras, fr, ob] = h.children, [a, vs, b] = caras.children, yo = viste(byId(k && (k.pil || k.ep) || who)), id = k ? k.tipo + (k.ep || '') + (k.i ?? k.k) + (k.dia || '') : 'batalla', otra = id === tapada, gordo = k && (k.final || k.jefe || k.k === 'duelo'), T = tapa = { t: performance.now(), dur: otra ? 500 : gordo || k && k.tipo === 'primera' ? 2600 : 1700, listo: false }; tapada = id;
  const pon = l => { b.replaceChildren(...l.slice(0, 3).map(p => carita(p))); caras.className = 'caras2 n' + Math.min(3, l.length); vs.hidden = !l.length; const q = l[0]; fr.textContent = k && mania(k) ? mania(k).t : gordo && q ? q.n + ': «' + q.go + '»' : ''; fr.hidden = !fr.textContent; };
  tit.textContent = k ? k.n || MODOS[modo][0] : 'Batalla'; a.replaceChildren(carita(yo)); ob.textContent = k ? meta(k) + '.' + (k.mod && !mania(k) ? ' ' + LOCO[k.mod] : '') : 'Ocupa el plato: ahí se ganan los puntos. Con ' + GOAL + ' empieza el último baile.'; pon(k ? k.rival ? [k.rival.p] : k.jefe ? [byId(k.jefe[0])] : k.foes.filter(f => f !== yo.id).map(byId).filter(Boolean) : []); h.className = gordo ? 'gordo' : ''; h.hidden = false;
  const abre = () => { if (tapa !== T || !T.listo) return; tapa = null; h.hidden = true; last = performance.now(); if (T.para) pause(); }; h.onpointerdown = e => { e.stopPropagation(); T.dur = 0; abre(); };
  // Dos fotogramas para que se pinte el telón antes del parón
  Promise.race([new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))), new Promise(ok => setTimeout(ok, 90))]).then(() => { try { start(m); } catch (e) { tapa = null; h.hidden = true; throw e; } if (!k) pon(tanks.filter(t => t.team).map(t => t.p)); T.listo = true; setTimeout(abre, Math.max(0, T.dur - (performance.now() - T.t))); });
}
function start(m) {
  terco = 0;  finAfina(); if (ac && !aprendido && ac.outputLatency > 0) desfase = clamp(ac.outputLatency, 0, .35); toques.length = 0; view.giro = undefined;
  aviso1 = quieto = 0; clear(); mis = m && m.k ? m : null; const ma = mis && mania(mis); if (ma && ma.mod && !mis.mod) mis = { ...mis, mod: ma.mod }; cnt = {}; fiesta = null; platoOro = false; habla2 = null; cierraClase(); lento = 0; luego = []; $('gran').hidden = true; const plan = mis ? RETOS[mis.k].plan : undefined; goTo(mis ? mis.sitio : sitio(), plan, plan && mis && !mis.gente && ((mis.n || '').length + mis.i | 0) % 2 ? -1 : 1); arregla(); regalito(); nueva = !mis || mis.k === 'batalla' || mis.k === 'redbat'; tope = mis && nueva ? mis.q : GOAL; R = !mis || mis.k === 'batalla' ? null : RETOS[mis.k]; G = mis ? Object.create(GB) : null; luz();
  $('abl').classList.remove('oro'); if (show) { show.remove(); show = null; } audio(); cache2 = {}; score = [0, 0]; clock = mis ? mis.s + (mis.k === 'aguanta' ? 20 : mis.k === 'defiende' ? 5 : 0) : TIME; owner = -1; lastPlate = -2; hurt = 0; view.dist = 0; Object.assign(inp, { x: 0, y: 0, fire: false, abl: false });
  // Reparto sin repetir piloto: los tuyos y los del colectivo van en tu equipo; enfrente, cualquiera
  const p = viste(byId(mis && (mis.pil || mis.ep) || who)), mix = GB.mix, gente = mix([...mine, ...EQUIPO]).filter(q => q.id !== p.id), T = (q, team, slot, L) => new Tank(q, L || mezcla(q.tank), team, slot), galas = q => Math.random() < .25 && EPIS[q.id] ? gala(q) : q;
  tips = 0; t0 = now; mstep = 0; evN = 20; evLast = -1; lock = null; inp.tap = -9; me = null; me = new Tank(p, mis && mis.tanque ? { ...serie(mis.tanque), p: load.p, d: load.d, a: load.a, n: load.n } : load, 0, 1, true); tanks = [me]; $('yo').replaceChildren(carita(p));
  if (mis) {
    const ene = mis.rival ? [] : mis.foes.filter(f => f !== p.id).map(byId).filter(Boolean), malos = new Set([...ene.map(q => q.id), mis.jefe && mis.jefe[0]]), am = [...(mis.by && mis.by !== p.id ? [byId(mis.by)] : []), ...gente].filter((q, i, a) => a.indexOf(q) === i && !malos.has(q.id));
    for (let i = 0; i < mis.pals && am[i]; i++) tanks.push(T(am[i], 0, i * 2, serie(am[i].tank))); ene.forEach((q, i) => tanks.push(T(q, 1, mis.jefe ? i * 2 : mis.k === 'duelo' ? 1 : i, serie(q.tank)))); if (mis.rival) tanks.push(new Tank(mis.rival.p, mis.rival.L, 1, 1, false, null)); if (mis.jefe) { const q = byId(mis.jefe[0]); tanks.push(new Tank(q, kit(mis.jefe[3] || q.tank), 1, 1, false, mis.jefe)); }
    if (mis.gente) for (const q of mis.gente) { if (q.yo) { me.slot = q.slot; me.n = q.n; me.o.due = me.o.dueno = q.due; me.spawn(); } else tanks.push(Object.assign(new Tank(q.p, q.L, q.team, q.slot, false, null, { due: q.due, dueno: q.bot ? '' : q.due, ...(q.red ? { red: 1, cerebro: 'red', espera: 1e9 } : {}) }), { n: q.n })); }
    if (mis.mod === 'mini') for (const t of tanks) if (!t.fijo) t.d.speed *= 1.12; if (ma) { const t = tanks.find(t => t.team); if (t) { for (const k of ['hp', 'speed', 'reload', 'cd']) if (ma[k]) t.d[k] *= ma[k]; t.hp = t.d.hp = Math.round(t.d.hp); if (ma.size) t.m.g.scale.setScalar(t.size *= ma.size); } } if (R && R.ini) R.ini(G); if (G.reloj) clock = G.reloj;
  } else { const am = gente.slice(0, 2), re = mix(elenco()).filter(q => q.id !== p.id && !am.includes(q)); tanks.push(T(galas(am[0]), 0, 0), T(galas(am[1]), 0, 2), T(galas(re[0]), 1, 0), T(galas(re[1]), 1, 1), T(galas(re[2]), 1, 2)); }
  abrePlato(); state = 'play'; screen('play'); $('hud').hidden = false; $('fire').style.visibility = R && R.sinTiros ? 'hidden' : ''; $('ret').style.visibility = R && R.sinTiros ? 'hidden' : ''; if (R) say(R.grito, 2); else { say(ESCENA[world.k].n, 1.9); const s = document.createElement('small'); s.textContent = FRASE[world.k]; $('msg').append(s); luego.push({ t: now + 1.9, f: () => say('¡Al plato!', 1.6) }); } me.say(p.go, true); if (world.trampa && !(R && R.sinTrampa) && !(mem.get('veces', {})[world.k] > 2)) { const v = mem.get('veces', {}); v[world.k] = (v[world.k] | 0) + 1; mem.set('veces', v); aviso1 = 2.6; } { const q = mis && !enRed() && tanks.find(t => t.team && (t.boss || mis.k === 'duelo')); if (q) habla2 = { q, t: now + 2.5 }; } if (mis && mis.ayuda) { me.d.hp = Math.round(me.d.hp * 1.25); me.hp = me.d.hp; } if (touch && !mem.get('mandos', false) && !(sabe & 7)) clase = { n: 0, total: 0 }; if (!touch) grab();
}
// Estrellas: una por ganar y dos según el tipo de reto. Devuelve cuántas y lo que falta
function puntua() {
  if (mis.ayuda) return [1, ['gana sin ayuda']];
  const d = me.deaths, k = nueva ? 'batalla' : R.tres || (mis.k === 'duelo' ? 'duelo' : ''), pc = G.pc ? G.pc[0] / (G.pc[0] + G.pc[1] || 1) : 0, L = { batalla: [[me.danced > 1, 'baila sobre dos tanques caídos'], [me.beats > 2, 'acierta 3 disparos a compás']], vidas: [[d < 2, 'cae una vez como mucho'], [d < 1, 'no caigas ni una vez']], caidas: [[d < 2, 'cae una vez como mucho'], [d < 1, 'no caigas']], pct: [[pc > .55, 'pasa del 55 % de lo pintado'], [pc > .65, 'pasa del 65 %']], goles: [[G.go && G.go[1] < 2, 'recibe un gol como mucho'], [G.go && !G.go[1], 'deja tu portería a cero']], duelo: [[d < 2, 'cae una vez como mucho'], [me.beats > 2, 'acierta 3 disparos a compás']], '': [[d < 3, 'cae dos veces como mucho'], [me.beats > 2, 'acierta 3 disparos a compás']] }[k];
  return [1 + L.filter(x => x[0]).length, L.filter(x => !x[0]).map(x => x[1])];
}
let destino = menu, aviso1 = 0;
const clave = () => mis.tipo + (mis.ep || '') + mis.i;
// Dos victorias holgadas seguidas: se ofrece subir de nivel. Dos derrotas: bajar. Nunca cambia solo
function sugiere(r) {
  const e = $('niv'); e.hidden = true; if (r === null) return; const L = NIVELES, i = L.indexOf(level); let q = mem.get('racha', null); if (!q || q.l !== level) q = { l: level, n: 0 };
  q.n = r ? Math.sign(q.n) === r ? q.n + r : r : 0; const s = Math.abs(q.n) >= 2 && L[i + r]; if (Math.abs(q.n) >= 2) q.n = 0; mem.set('racha', q); if (!s) return;
  e.hidden = false; e.textContent = (r > 0 ? 'Te sobra nivel. ¿Subimos a ' : '¿Bajamos a ') + LEVEL[s].n + '?'; e.onclick = () => { audio(); level = s; mem.set('level', s); empieza(); };
}
function finish(ok, por) {
  junta();   if (nueva && ok === undefined) ok = score[0] > score[1]; const dura = now - t0, pri = mis && mis.tipo === 'primera', repe = !!mis && (mis.tipo === 'camp' || mis.tipo === 'ep') && ((mis.ep ? (eps[mis.ep] || [])[mis.i] : done[mis.i]) || 0) >= 1; if (pri) { mem.set('primera', 1); if (modo === 'historia') { modo = 'batalla'; mem.set('modo', modo); } }
  cierraClase(); faro.g.visible = false; $('zone').style.color = '';   state = 'end'; if (document.pointerLockElement) document.exitPointerLock(); if (engG) engG.gain.value = 0; const a = Math.floor(score[0]), b = Math.floor(score[1]), w = mis ? ok : score[0] > score[1], tipo = mis ? mis.tipo : 'batalla', cap = tipo === 'camp' || tipo === 'ep', r = mem.get('rec', { w: 0, n: 0, k: 0 }), rec = me.kills > r.k, gana = [], tenia = own(), premios = []; let nota = 0, falta = [], cabe = true;
  sugiere(!mis && state === 'end' ? w ? a - b >= 25 ? 1 : 0 : -1 : null);
  if (!mis || pri) mem.set('rec', { w: r.w + (w ? 1 : 0), n: r.n + 1, k: Math.max(r.k, me.kills) });
  $('et').textContent = w ? mis && !pri ? cap ? '¡Misión cumplida!' : '¡Has ganado!' : '¡Os coméis la tarta!' : mis && mis.nulo ? 'Sin ganador' : 'PARTY OVER';
  let txt = nueva && enRed() && por ? por : !nueva ? w ? '' : por || 'Se acabó el tiempo. ' + META[mis.k](mis.q) + '.' : `${a === b && (a || b) ? 'Por un pelo' : a + ' a ' + b}. ` + (baile && baile.gana === (w ? 0 : 1) ? w ? 'El último baile es vuestro.' : 'Han aguantado los cinco segundos en el plato: la próxima, échalos antes.' : w ? 'El plato es vuestro.' : 'La revancha se sirve caliente.') + (rec && me.kills && r.n ? ` Récord tuyo: ${me.kills} tanques.` : '') + (me.beats ? ` Disparos a compás: ${me.beats}.` : '');
  if (cap && ok) {
    [nota, falta] = puntua(); const listo = mis.ep && acabado(mis.ep), oroYa = mis.ep && logro(byId(mis.ep)); if (mis.ep) { const e = eps[mis.ep] = Array.isArray(eps[mis.ep]) ? eps[mis.ep].slice() : []; for (let j = 0; j < mis.i; j++) e[j] = e[j] || 0; e[mis.i] = Math.max(e[mis.i] || 0, nota); cabe = mem.set('eps', eps); } else { done[mis.i] = Math.max(done[mis.i] || 0, nota); cabe = mem.set('done', done); if (modo === 'historia' && faltaPrimera()) { modo = 'batalla'; mem.set('modo', modo); } }
    delete fallos[clave()]; const fam = mis.ep && byId(mis.ep).famoso; if (fam && !listo && acabado(mis.ep) && !tenia.has('x:' + mis.ep)) { gana.push('Fichaje: ' + byId(mis.ep).n); txt = '¡' + byId(mis.ep).n + ' ya es de tu equipo! '; } if (mis.ep && (fam ? !oroYa && logro(byId(mis.ep)) : !listo && acabado(mis.ep))) { const q = byId(mis.ep); trajes[mis.ep] = 1; mem.set('trajes', trajes); gana.push('Disfraz: ' + (q.traje ? q.traje.n : q.n + ' dorado')); txt = '¡Episodio completo! El disfraz ya está puesto. '; } if (falta.length) txt += (txt && !/ $/.test(txt) ? ' ' : '') + 'Más estrellas: ' + falta.join(' y ') + '.'; if (!cabe) txt = 'No se ha podido guardar. ' + LLENO;
  }
  const pu = $('pulla'); pu.textContent = ''; if (tipo === 'camp' && ok) { const l = [PULLA[mis.i]]; if (mis.i === MISIONES.length - 1) { l.push(...CIERRE); $('et').textContent = '¡MERENDOLA SALVADA!'; } l.forEach(([id, t], i) => { const e = document.createElement('p'); e.append(carita(byId(id)), '«' + t + '»'); if (i) { e.className = 'entra'; e.style.animationDelay = (calm ? 0 : 1 + i * 1.5) + 's'; } pu.append(e); }); }
  else if (tipo === 'camp' && !ok) { const [id, t] = BURLA[mis.jefe && mis.jefe[0]] || BURLA[mis.sitio], e = document.createElement('p'); e.append(carita(byId(id)), '«' + t + '»'); pu.append(e); }
  const nf = cap && !ok ? fallos[clave()] = (fallos[clave()] || 0) + 1 : 0; $('ayu').hidden = nf < 2 || !!mis.ayuda; $('sal').hidden = nf < 3 || !lista(mis.ep)[mis.i + 1]; if (nf > 1 && !mis.ayuda) txt += ' ¿Una mano? Con ayuda tienes más vida y rivales más blandos, por una estrella.';
  if (tipo === 'libre' && mis.k === 'oleadas') { const n = cnt.oleadas || 0, m = G.olas0 ?? mem.get('olas', 0); $('et').textContent = n > m && n ? '¡Récord!' : 'PARTY OVER'; txt = 'Has superado ' + n + (n === 1 ? ' oleada.' : ' oleadas.') + (n > m ? '' : ' Tu récord: ' + m + '.'); if (n > m) mem.set('olas', n); }
  if (tipo === 'red') { RED.acaba(ok); if (ok) txt = mis.gente && !mis.vs ? '¡Victoria de tu equipo!' + (nueva ? ' ' + a + ' a ' + b + '.' : '') : 'Duelo ganado a ' + (mis.vs || mis.rival.p.n) + '.'; if (mis.vs && RED.sala && !mis.nulo) { const T = RED.sala.tanteo ||= [0, 0], l = mem.get('duelos', {}), kd = mis.vsId ? '#' + mis.vsId : mis.vs, q = l && Array.isArray(l[kd]) ? l[kd].slice(0, 2) : [0, 0]; T[ok ? 0 : 1]++; q[ok ? 0 : 1]++; const o = { ...l }; delete o[kd]; o[kd] = q; for (const k of Object.keys(o).slice(0, -20)) delete o[k]; mem.set('duelos', o); txt += ' Tú ' + T[0] + ', ' + mis.vs + ' ' + T[1] + '.' + (q[0] + q[1] > T[0] + T[1] ? ' En total: ' + q[0] + ' a ' + q[1] + '.' : ''); } }
  if (tipo === 'diario') txt = apunta(ok) + txt;
  // Migas: una por acabar la partida y otra por ganarla, en cualquier modo; repetir una misión ya ganada deja solo una. Salir antes o ganar porque el otro se va no cuenta
  const mas = dura > 12 && jugado && !(mis && mis.nulo) ? 1 + (w && !repe ? 1 : 0) : 0; if (mas) { migas = { m: migas.m + mas, n: migas.n + 1 }; mem.set('migas', migas); } pintaMigas(mas);
  for (const g of own()) if (!tenia.has(g)) { const [t, k] = piezaDe(g); if (g[0] === 'x') gana.unshift(t + ': ' + k); else if (!/^n:n\d/.test(g)) premios.push(g); else if (g === 'n:n0') gana.push('Números para la placa, del 0 al 99'); }
  if (tipo === 'copa' && copa) { if (ok) { const l = copa.l[copa.r], s = ['yo']; for (let i = 2; i < l.length; i += 2) s.push(l[i + (Math.random() < .5 ? 0 : 1)]); if (copa.r === 2) { const n = mem.get('copas', 0) + 1; mem.set('copas', n); copa = null; $('et').textContent = '¡CAMPEÓN!'; txt = 'La copa es tuya. Ya tienes ' + n + '.'; gana.push('Copa Merendola'); } else { copa = { ...copa, r: copa.r + 1, l: [...copa.l, s] }; txt = 'Pasas a ' + ['', 'la semifinal', 'la final'][copa.r] + '.'; } } else { copa = null; txt = 'Eliminado del torneo.'; } mem.set('copa', copa); }
  if (adestiempo) { adestiempo = false; txt += ' ¿Vas a destiempo? En la pausa, toca «Ajustar el compás».'; }
  $('es').textContent = txt.trim(); const eg = $('eg'); eg.hidden = !(cap && ok) && !gana.length && !premios.length; eg.innerHTML = (nota ? stars(nota) : '') + '<div></div>'; for (const g of gana) { const e = document.createElement('b'); e.textContent = g; eg.lastChild.append(e); }
  if (premios.length || gana.length) conserva();
  if (premios.length) { const w = document.createElement('div'); w.className = 'grid vg pr'; for (const g of premios) { const [t, k] = g.split(':'), b = document.createElement('button'), s = document.createElement('small'), pon = () => { s.textContent = load[t] === k ? 'Puesto' : 'Ponérmelo'; b.setAttribute('aria-pressed', load[t] === k); }; b.append(muestra(g), piezaDe(g)[1], s); b.onclick = () => { load[t] = k; mem.set('load', load); snd.pop(.6); pon(); }; pon(); w.append(b); } eg.append(w); }
  { const f = $('sigf'), l = tipo === 'camp' && ok ? FAMOSOS.filter(p => !fichado(p)) : [], q = l.filter(p => hechas(p.id)).sort((a, b) => hechas(b.id) - hechas(a.id))[0] || l.find(p => mis.foes.includes(p.id)) || l[0]; f.hidden = !q; if (q) { const n = EPIS[q.id].m.length, s = document.createElement('span'); s.textContent = 'Tu siguiente fichaje: ' + q.n + '. ' + hechas(q.id) + ' de ' + n + ' misiones.'; f.replaceChildren(carita(q), s); f.onclick = () => { audio(); clear(); me = null; mis = null; story(undefined, q.id); }; } }
  const sig = pri ? MISIONES[1] : cap && ok && lista(mis.ep)[mis.i + 1]; $('en2').hidden = !sig && !(tipo === 'copa' && copa); $('en2').textContent = tipo === 'copa' ? 'Siguiente ronda' : cap && ok && !mis.ep && !mis.i && faltaPrimera() ? 'Tu primera batalla' : pri ? ok ? 'Seguir la historia' : 'Revancha' : 'Siguiente misión'; if (tipo === 'camp' && ok && !sig) { $('en2').hidden = false; $('en2').textContent = 'Episodio de Juanfranela'; } $('revancha').hidden = tipo !== 'red'; { const m = RED.sala && RED.sala.m, tor = m && m.modo === 'torneo', semi = tor && m.cr.length > 1; $('revancha').textContent = !tor ? 'Revancha' : !semi ? 'Otro torneo' : ok ? 'A la final' : 'Ver cómo va'; } $('ec').hidden = tipo !== 'diario' || !!mis.viejo; $('ea').hidden = tipo === 'copa' || tipo === 'red'; $('ea').textContent = !mis ? 'Otra ronda' : pri ? ok ? 'Batalla a 100' : 'Seguir la historia' : ok ? 'Repetir' : 'Reintentar'; $('ea').className = $('en2').hidden ? 'go' : ''; $('em').textContent = cap ? mis.ep ? 'Episodio' : 'Misiones' : tipo === 'red' ? 'Volver a la sala' : 'Menú';
  const ep = mis && mis.ep || '', i = mis ? mis.i : 0; destino = tipo === 'red' ? () => { clear(); me = null; mis = null; RED.sala ? sala() : menu(); } : cap ? sg => { clear(); me = null; mis = null; sg && !ep && i === MISIONES.length - 1 ? story(undefined, 'juanfranela') : story(sg ? i + 1 : i, ep); } : mis ? () => { clear(); me = null; mis = null; if (PREGUNTA.has(modo)) modes(); else menu(); } : menu;
  const fila = tanks.filter(t => !t.fijo && !(t.unico && t.team)).slice(0, 7); $('etb').innerHTML = '<tr><th>Piloto</th><th>Tanques</th><th>Bailes</th><th>Plato</th></tr>'; for (const t of fila.sort((p, q) => p.team - q.team || q.kills - p.kills)) { const tr = $('etb').insertRow(); tr.className = 't' + t.team + (t.human ? ' y' : ''); for (const v of [t.p.n, t.kills, t.danced, Math.round(t.held) + ' s']) tr.insertCell().textContent = v; tr.cells[0].prepend(carita(t.p)); } $('etb').hidden = !!mis && (cap || !CLASICO.has(mis.k));
  $('msg').style.opacity = $('hurt').style.opacity = 0; FL.forEach(f => { f.by = null; f.e.hidden = true; }); BO.forEach(e => e.hidden = true); $('guia').hidden = true; nums.forEach(n => n.e.remove()); nums.length = 0; $('foto').hidden = !w; celebra(w); w ? snd.win() : snd.lose();
}
// Al acabar, el equipo que gana baila mirando a cámara y el que pierde se queda torcido. Un toque lo salta
function celebra(w) {
  const l = tanks.filter(t => !t.fijo && !(t.unico && !t.boss)), g = l.filter(t => t.team === (w ? 0 : 1)).sort((a, b) => b.human - a.human).slice(0, 3), v = w ? l.filter(t => t.team).slice(0, 2) : [me], c = world.plan ? { x: me.x, z: me.z } : { x: SPOT[0], z: SPOT[1] }, a = world.plan ? me.yaw : SPOT[2], s = Math.sin(a), k = Math.cos(a);
  const pon = (t, lado, fondo, gana) => { t.x = c.x + k * lado - s * fondo; t.z = c.z - s * lado - k * fondo; t.y = ground(t.x, t.z); t.yaw = t.tyaw = a - lado * .05; Object.assign(t, { dead: 0, v: 0, pitch: 0, inv: 0, sh: 0, turbo: 0, dizzy: 0, joy: 0, dance: gana ? 1 : 0, vencido: !gana, ini: Math.ceil((now - t0) / BEAT), cadena: 0 }); t.m.g.visible = t.m.crew.visible = true; t.cerca = 1; t.m.g.scale.setScalar(t.size); t.m.g.userData.on = 0; if (t.bub) { t.bub.remove(); t.bub = null; } };
  luego = []; lento = 0; shake = 0; for (const p of ps) p.l = 0; for (const e of estrellas) { e.l = 0; e.m.visible = false; } flyers.forEach(f => scene.remove(f.f)); flyers = [];
  for (const t of tanks) { t.dead = 1e9; t.m.g.visible = false; } shells.forEach(dropShell); shells = []; if (w) { g.forEach((t, i) => { pon(t, [0, -3.6, 3.6][i], i ? 1.6 : -1, true); t.cadena = i ? .25 : 0; t.p = { ...t.p, baile: g[0].p.baile }; }); v.forEach((t, i) => pon(t, i ? 6.5 : -6.5, 7, false)); } else { pon(me, 0, -1.5, false); g.forEach((t, i) => pon(t, [0, -4.6, 4.6][i], 4.5, true)); }
  fiesta = { x: c.x, z: c.z, a, t: 0, w, fin: calm || pesado ? .7 : w ? 5.4 : 1.5, panel: false }; $('hud').hidden = true; $('gran').textContent = $('et').textContent; $('gran').hidden = false; me.combo = w ? 4 : 0;
}
function muestraFin() { if (!fiesta || fiesta.panel || state !== 'end') return; fiesta.panel = true; $('gran').hidden = true; screen('end'); $('hud').hidden = true; const b = !touch && ['en2', 'ea', 'revancha'].map($).find(q => !q.hidden && !q.disabled); (b || $('et')).focus({ preventScroll: true }); }
// Foto vertical para compartir: la escena del baile, el resultado y una frase. Sin caras sacadas de fotos
async function retrata(b) {
  const txt = b.textContent, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1080; c.height = 1920; const oc = tanks.filter(t => t.p.img && !t.dead).map(t => { const olla = new T3.Group(), k = new T3.MeshLambertMaterial({ color: '#c9d2d6' }), p = (g, y) => { const q = new T3.Mesh(g, k); q.position.y = y; olla.add(q); }; return [t, olla, p]; });
  // La cara puesta con una foto no sale: para el retrato, ese piloto se tapa con una olla
  for (const [t, olla, p] of oc) { const caras = t.m.crew.children.filter(o => o.userData.foto), y = caras.length ? caras[0].position.y : 1.6; caras.forEach(o => { o.userData.v = o.visible; o.visible = false; }); p(new T3.CylinderGeometry(.95, .95, 1.5, 24), y); p(new T3.CylinderGeometry(1.1, 1.1, .14, 24), y + .75); p(new T3.SphereGeometry(.2, 12, 8), y + .95); t.m.crew.add(olla); }
  ren.setPixelRatio(1); ren.setSize(1080, 1920, false); cam.aspect = 1080 / 1920; cam.fov = 62; cam.updateProjectionMatrix(); fiesta.foto = true; camera(0); fiesta.foto = false; ren.render(scene, cam); x.drawImage(ren.domElement, 0, 0); oc.forEach(([t, olla]) => { t.m.crew.remove(olla); t.m.crew.children.forEach(o => { if (o.userData.foto) o.visible = o.userData.v; }); }); if (oc.some(([t]) => t === me)) say('Tu cara no sale en la foto', 2.5); ren.setPixelRatio(quality); size();
  const g = x.createLinearGradient(0, 1250, 0, 1920); g.addColorStop(0, '#07181f00'); g.addColorStop(.6, '#07181fee'); x.fillStyle = g; x.fillRect(0, 1250, 1080, 670); x.textAlign = 'center'; x.lineJoin = 'round'; const pon = (t, y, s, c, max = 980) => { x.font = `${s}px Anton, Impact, sans-serif`; const w = x.measureText(t).width; if (w > max) x.font = `${s * max / w}px Anton, Impact, sans-serif`; x.lineWidth = s * .16; x.strokeStyle = '#07181f'; x.strokeText(t, 540, y); x.fillStyle = c; x.fillText(t, 540, y); };
  const riv = tanks.find(t => t.team && !t.fijo && !t.p.mio); pon('MERENDOLA BLINDADA', 170, 104, '#f7f4dc'); pon($('et').textContent.toUpperCase(), 1600, 120, '#d9ff6b'); pon(riv ? riv.p.n + ' me debe un plato' : 'La tarta es mía', 1720, 66, '#ffffff'); pon((enlace || 'DANZ COLLECTIVE').replace(/^https?:\/\//, ''), 1840, 44, '#ff5d73');
  const f = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .9)); if (!f) { b.textContent = 'No se ha podido'; return; } const file = new File([f], 'merendola.jpg', { type: 'image/jpeg' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], ...(enlace ? { text: 'Tanques que bailan. Merendola Blindada, gratis y sin instalar: ' + enlace } : {}) }); else { const l = document.createElement('a'); l.href = URL.createObjectURL(f); l.download = 'merendola.jpg'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 9000); b.textContent = 'Foto guardada'; setTimeout(() => b.textContent = txt, 2500); } } catch (e) { if (e && e.name !== 'AbortError') b.textContent = 'No se ha podido compartir'; }
}
function pause() { if (state !== 'play') return; if (!enRed() || document.hidden) state = 'pause'; inp.fire = false; screen('pause'); $('res').focus({ preventScroll: true }); if (engG) engG.gain.value = 0; if (document.pointerLockElement) document.exitPointerLock(); $('how').textContent = (!nueva ? meta(mis) + '. ' + (mis.mod ? LOCO[mis.mod] + ' ' : '') : 'Estar en el plato da puntos, y el plato cambia de sitio. Con ' + tope + ' empieza el último baile: aguantad 5 segundos en el centro y ganáis. ') + (touch ? (zurdo ? 'Derecha' : 'Izquierda') + ': conducir. ' + (zurdo ? 'Izquierda' : 'Derecha') + ': arrastra para apuntar y pulsa la mira para disparar. ' : 'WASD para conducir, ratón para apuntar, clic para disparar y E para el especial. ') + 'Pulsa justo cuando el aro se cierra y pegas más. ' + (enRed() ? '' : 'Acertar a compás y hacer daño llena tu estrella. Cuando se pone dorada, tócala: ' + (NUMERO[me.pod] || [, ''])[1] + '. ') + 'Para sobre el plato de un rival caído y baila. Por detrás haces más daño y la lechuga te esconde.'; opciones(); }
const resume = () => { if (!['play', 'pause', 'elige'].includes(state)) return; finAfina(); audio(); state = 'play'; screen('play'); $('hud').hidden = false; last = performance.now(); if (!touch) grab(); };
let gfx = mem.get('gfx', 'auto'); const GFX = { auto: 'automático', fluido: 'fluido', bonito: 'bonito' }; function setGfx() { $('gfx').textContent = 'Gráficos: ' + GFX[gfx]; const pobre = SINGPU && gfx === 'auto'; quality = pobre ? .5 : Math.min(devicePixelRatio || 1, gfx === 'fluido' ? 1 : 1.75); sun.castShadow = gfx !== 'fluido' && !pobre; ren.setPixelRatio(quality); size(); } if (!GFX[gfx]) gfx = 'auto'; setGfx(); $('gfx').onclick = () => { const k = Object.keys(GFX); gfx = k[(k.indexOf(gfx) + 1) % 3]; mem.set('gfx', gfx); setGfx(); };
let zurdo = mem.get('zurdo', false); const mano = () => document.body.classList.toggle('zurdo', zurdo); mano();
let grande = mem.get('grande', false), ritmo = 0; document.body.classList.toggle('grande', grande); $('tgr').onclick = () => { grande = !grande; mem.set('grande', grande); document.body.classList.toggle('grande', grande); opciones(); };
function opciones() { $('snd').textContent = 'Música: ' + (sinMusica ? 'no' : 'sí'); $('sfx').textContent = 'Efectos: ' + (sinEfectos ? 'no' : 'sí'); $('vib').textContent = 'Vibración: ' + (vibra ? 'sí' : 'no'); $('zur').textContent = zurdo ? 'Mandos: zurdo' : 'Mandos: diestro'; $('zur').hidden = !touch; $('vib').hidden = !touch || !navigator.vibrate; $('tgr').textContent = 'Texto: ' + (grande ? 'grande' : 'normal'); $('atr').textContent = 'Disparo automático: ' + (autotiro ? 'sí' : 'no'); $('atr').title = 'Solo contra la máquina'; $('atr').hidden = enRed(); $('apu').textContent = 'Ayuda al apuntar: ' + punteria; $('apu').hidden = !touch; $('vel').textContent = ritmo ? 'En este móvil: ' + Math.round(1 / ritmo) + ' imágenes por segundo, ' + (sun.castShadow ? 'con' : 'sin') + ' sombras y nitidez ' + quality.toFixed(1).replace('.', ',') + '.' : ''; }
$('snd').onclick = () => { sinMusica = !sinMusica; mem.set('sinmusica', sinMusica); audio(); volumen(); opciones(); }; $('sfx').onclick = () => { sinEfectos = !sinEfectos; mem.set('sinefectos', sinEfectos); audio(); volumen(); opciones(); };
$('vib').onclick = () => { vibra = !vibra; mem.set('vibra', vibra); tiembla(40); opciones(); }; $('zur').onclick = () => { zurdo = !zurdo; mem.set('zurdo', zurdo); mano(); opciones(); };
$('atr').onclick = () => { autotiro = !autotiro; mem.set('autotiro', autotiro); opciones(); }; $('apu').onclick = () => { const k = Object.keys(APUNTA); punteria = k[(k.indexOf(punteria) + 1) % 3]; mem.set('punteria', punteria); opciones(); };
// Ajustar el compás: suena un golpe fijo, se toca ocho veces con él y la mitad de en medio manda
let afina = null; const finAfina = () => { if (!afina) return; clearInterval(afina.t); afina = null; $('cal').textContent = 'Ajustar el compás'; $('cal').classList.remove('sol'); };
$('cal').onclick = () => { audio(); const P = 700; if (!afina) { const a = afina = { ini: performance.now() + 400, n: 0, l: [], t: 0 }; $('cal').classList.add('sol'); $('cal').textContent = 'Toca aquí con cada golpe'; a.t = setInterval(() => { const f = performance.now() - a.ini; if (f < a.n * P) return; if (++a.n > 24 || state !== 'pause' && !enRed()) return finAfina(); tone(880, 440, .08, .9, 'square'); if (!calm) $('cal').animate([{ filter: 'brightness(1.7)' }, { filter: 'none' }], 220); }, 8); return; }
  const f = performance.now() - afina.ini; let d = f % P; if (d > P * .7) d -= P; if (f > -200) afina.l.push(d / 1000); $('cal').textContent = 'Toca aquí con cada golpe: ' + afina.l.length + ' de 8'; if (afina.l.length < 8) return; desfase = clamp(medio(afina.l), -.05, .45); aprendido = true; adestiempo = false; mem.set('desfase', desfase); mem.set('afinado', true); toques.length = 0; finAfina(); $('cal').textContent = 'Compás ajustado (' + Math.round(desfase * 1000) + ' ms)'; };
$('ec').onclick = () => comparte($('ec')); $('foto').onclick = () => { if (fiesta) retrata($('foto')); }; $('ayu').onclick = () => empieza({ ...mis, ayuda: 1, lv: 'facil' }); $('sal').onclick = () => { if (mis.ep) { const e = eps[mis.ep] = Array.isArray(eps[mis.ep]) ? eps[mis.ep].slice() : []; for (let j = 0; j < mis.i; j++) e[j] = e[j] || 0; e[mis.i] = Math.max(e[mis.i] || 0, .5); mem.set('eps', eps); } else { done[mis.i] = Math.max(done[mis.i] || 0, .5); mem.set('done', done); } destino(true); }; $('revancha').onclick = () => { const s = RED.sala, m = s && s.m; destino(false); if (!(m && m.modo === 'torneo' && m.fase !== 'fin')) RED.quiere(); }; $('ea').onclick = () => mis && mis.tipo === 'primera' ? score[0] > score[1] ? empieza() : story(1, '') : empieza(mis && mis.ayuda ? lista(mis.ep)[mis.i] : mis); $('en2').onclick = () => { if (mis && mis.tipo === 'primera') { audio(); if (!(score[0] > score[1])) return empieza(PRIMERA); return story(1, ''); } if (mis && mis.tipo === 'camp' && !mis.i && faltaPrimera()) { audio(); return empieza(PRIMERA); } const s = mis && (mis.tipo === 'camp' || mis.tipo === 'ep') && lista(mis.ep)[mis.i + 1]; if (!s) return destino(true); audio(); epi = mis.ep || ''; sel = mis.i + 1; empieza(s); }; $('em').onclick = () => destino(false); $('quit').onclick = () => { if (mis && mis.tipo === 'red') { RED.abandona(); clear(); me = null; mis = null; sala(); } else menu(); }; $('bp').onclick = pause; $('res').onclick = () => sin3d ? location.reload() : resume();
$('fs').onclick = async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch { $('fs').textContent = 'No disponible aquí'; } };
// En directo la partida no espera: al volver a la app se sigue sin tocar nada
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); if (document.hidden) pause(); else if (state === 'pause' && enRed()) resume(); });

// ---------- Controles ----------
function grab() { try { const p = $('stage').requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch {} }
let locked = false; document.addEventListener('pointerlockchange', () => { const l = !!document.pointerLockElement; if (locked && !l) pause(); locked = l; });
const look = (dx, dy, k) => { view.giro = undefined; view.yaw -= dx * k; view.pitch = clamp(view.pitch - dy * k * .7, -.55, .2); view.idle = 0; view.gira = (view.gira || 0) + Math.abs(dx) / 60 * .5; }, LK = () => 3.6 / Math.max(420, Math.min(W, 900));
// Aporrear el botón no es ir a compás: un toque demasiado pegado al anterior dispara, pero no cuenta
let pulsoT = -9; const toca = () => { if (now - pulsoT >= .35) inp.tap = now; pulsoT = now; };
let joy = null; const looks = new Map(), J = $('joy'), stick = J.firstElementChild;
function joyMove(e) { const dx = e.clientX - joy.x, dy = e.clientY - joy.y, d = Math.hypot(dx, dy), k = Math.min(d, 46) / (d || 1); stick.style.transform = `translate(${dx * k}px,${dy * k}px)`; inp.x = dx * k / 46; inp.y = -dy * k / 46; }
function joyEnd() { joy = null; inp.x = inp.y = 0; stick.style.transform = ''; J.style.left = J.style.top = ''; }
$('stage').addEventListener('pointerdown', e => {
  if (state === 'end') return muestraFin(); if (state !== 'play') return; const t = e.pointerType !== 'mouse'; if (t !== touch) { touch = t; mode(); }
  if (!t) { if (!document.pointerLockElement) grab(); if (e.button === 0) { inp.fire = true; toca(); } if (e.button === 2) inp.abl = true; return; }
  if ((zurdo ? e.clientX > W * .55 : e.clientX < W * .45) && !joy) { joy = { id: e.pointerId, x: e.clientX, y: e.clientY }; J.style.left = e.clientX + 'px'; J.style.top = e.clientY + 'px'; } else looks.set(e.pointerId, [e.clientX, e.clientY, e.timeStamp]);
});
$('fire').addEventListener('pointerdown', e => { if (state !== 'play') return; inp.fire = true; toca(); inp.fid = e.pointerId; looks.set(e.pointerId, [e.clientX, e.clientY, e.timeStamp]); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); });
$('abl').addEventListener('pointerdown', () => { if (me && !me.dead) inp.abl = true; });
addEventListener('pointermove', e => { if (state !== 'play') return; if (joy && e.pointerId === joy.id) return joyMove(e); const l = looks.get(e.pointerId); if (l) { const dx = e.clientX - l[0], dy = e.clientY - l[1], v = Math.hypot(dx, dy) / Math.max(4, e.timeStamp - l[2]) * 1000; look(dx, dy, LK() * (1 + 1.5 * clamp((v - 600) / 900, 0, 1))); l[0] = e.clientX; l[1] = e.clientY; l[2] = e.timeStamp; } else if (e.pointerType === 'mouse') look(e.movementX, e.movementY, .0024); });
const up = e => { if (joy && e.pointerId === joy.id) joyEnd(); looks.delete(e.pointerId); if (e.pointerId === inp.fid || e.pointerType === 'mouse') { inp.fire = false; inp.fid = null; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { keys.clear(); joyEnd(); looks.clear(); Object.assign(inp, { x: 0, y: 0, fire: false }); });
const keys = new Set(), has = (...k) => k.some(x => keys.has(x)) ? 1 : 0;
addEventListener('keydown', e => { if (e.code === 'KeyP' || e.code === 'Escape') { if (state === 'play') pause(); else if (state === 'pause') resume(); else if (e.code === 'Escape' && state !== 'menu' && !tapa) { e.preventDefault(); merendola.atras(); } return; }
  if (e.code === 'Space' || e.code === 'Enter') { if (tapa) { e.preventDefault(); $('telon').onpointerdown(e); return; } if (e.repeat && e.target.tagName === 'BUTTON') e.preventDefault(); if (state === 'end' && $('end').hidden && !e.repeat) { e.preventDefault(); muestraFin(); return; } } if (state !== 'play') return; if (/^(Key[WASDEQ]|Arrow|Space)/.test(e.code)) { e.preventDefault(); if (touch) { touch = false; mode(); } } keys.add(e.code); if (e.code === 'KeyE' && !e.repeat && !me.dead) inp.abl = true; if (e.code === 'Space' && !e.repeat) { inp.fire = true; toca(); } move(); });
// Tras una llamada el móvil deja el sonido parado: vuelve con el siguiente toque
addEventListener('pointerdown', () => { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }, true);
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') inp.fire = false; if (state === 'play' && !joy) move(); });
function move() { inp.x = has('KeyD') - has('KeyA'); inp.y = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'); }

// ---------- Bucle ----------
let last = performance.now(), slow = 0, frames = 0, pesado = SINGPU;
let refresco = 16.67, antesT = 0, tropiezo = 0, volcado = false;
function frame(t) {
  if (volcado) return; requestAnimationFrame(frame); { const d = t - antesT; antesT = t; if (d > 4 && d < 60) refresco += (d - refresco) * (d < refresco * 1.25 ? .1 : .003); } if (state === 'menu') { last = t; return; } const raw = (t - last) / 1000; // la portada lo tapa todo
  // Si dibujar cuesta mucho, en los menús se dibuja solo dos veces por segundo para que los botones respondan
  if (pesado && gfx === 'auto' && state !== 'play' && raw < .5) return;
  // Batería: se dibuja cada N refrescos exactos de la pantalla (60, 72 o 90 por segundo), 30 en los menús y, en pausa, uno solo
  if (raw < (FUERA.has(state) ? .028 : state === 'end' ? fiesta && fiesta.panel ? .045 : .028 : 0) || Math.round(raw * 1000 / refresco) < Math.max(1, Math.round(16.67 / refresco - .1))) return; const quieta = state === 'pause' || state === 'elige'; if (quieta && parada) { last = t; return; } parada = quieta;
  // Un fotograma largo se reparte en varios pasos: la partida no se ralentiza y el compás no se va
  const n = clamp(Math.ceil(raw / .05), 1, 4); last = t;
  // Un error suelto no se nota; si se repite en cada fotograma, se dice en vez de dejar la imagen congelada
  try { draw(clamp(raw / n, .001, .05), n); tropiezo = 0; } catch (e) { if (++tropiezo === 20) { volcado = true; cartel('Se nos ha volcado la mesa. Tu progreso está guardado.', 'Volver a cargar'); } throw e; }
  // En automático, baja la calidad si el móvil va justo. Los parones sueltos (cambiar de app) no cuentan
  if (gfx !== 'auto' || state !== 'play' || raw > 2) return;
  slow += raw;
  if (++frames < 90 && slow < 6) return;
  const media = slow / frames; ritmo = media; pesado = SINGPU || media > .1; ajusta(media, slow); slow = frames = 0;
}
// Un paso cada vez: primero se afina el dibujo, luego se quitan sombras. Si afinar no mejora, se prueba sin sombras; si tampoco (móviles a 30 por ahorro de batería), se deshace y no se insiste hasta la partida siguiente o si empeora un 25 %
let recorte = null, terco = 0, bien = 0; const maxRes = () => Math.min(devicePixelRatio || 1, 1.75), pone = (q, s) => { quality = q; sun.castShadow = s; ren.setPixelRatio(q); size(); };
function ajusta(media, seg) {
  if (recorte) { const r = recorte; recorte = null; if (media > r.m * .9) { pone(r.q, r.s); if (r.s && !r.sombra) { recorte = { ...r, sombra: true }; pone(r.q, false); return; } terco = SINGPU ? 0 : r.m; return; } }
  if (media > .024) { bien = 0; if (terco && media < terco * 1.25) return; terco = 0; const suelo = media > .1 ? .5 : .8; recorte = { m: media, q: quality, s: sun.castShadow, sombra: quality <= 1 }; if (quality > 1) pone(Math.max(1, quality * .78), sun.castShadow); else if (sun.castShadow) pone(quality, false); else if (quality > suelo) pone(Math.max(suelo, quality * .78), false); else recorte = null; }
  else if (media < .018 && !SINGPU) { bien += seg; if (bien > 10 && (quality < maxRes() || !sun.castShadow)) { bien = -60; pone(Math.min(maxRes(), quality * 1.2), true); } }
}
const cartel = (t, b) => { $('avt').textContent = t; $('avb').textContent = b; $('averia').hidden = false; $('avb').focus({ preventScroll: true }); }; $('avb').onclick = () => location.reload();
$('gl').addEventListener('webglcontextlost', () => { if (state === 'play') pause(); sin3d = true; if (state !== 'pause') cartel('El móvil ha cerrado el 3D para ahorrar memoria. Si no vuelve solo en unos segundos, carga el juego otra vez.', 'Volver a cargar'); $('how').textContent = 'El móvil ha cerrado el 3D para ahorrar memoria. Si no vuelve solo en unos segundos, carga el juego otra vez.'; $('res').textContent = 'Volver a cargar'; }); $('gl').addEventListener('webglcontextrestored', () => { sin3d = false; $('averia').hidden = true; $('res').textContent = 'Seguir'; $('how').textContent = 'Ya está de vuelta.'; ren.shadowMap.needsUpdate = true; parada = false; mini.rt = null; });
let tickN = 0, jugado = false; ren.shadowMap.autoUpdate = false;
function draw(dt, n = 1) {
  if (state === 'play' && !tapa) { const k = has('ArrowLeft') - has('ArrowRight'); if (k) { view.yaw += k * 1.9 * dt; view.idle = 0; } for (let i = 0; i < n && state === 'play'; i++) { if (lento > 0) { lento -= dt; step(dt * .3); } else step(dt); } dt *= n; if (engG) { eng.frequency.value = 42 + Math.abs(me.v) * 5; engG.gain.value = me.dead ? 0 : (.05 + Math.abs(me.v) * .004) * .3; } music(); } else dt *= n;
  if (FUERA.has(state)) { now += dt; if (!pesado) music(); show.t += dt; show.joy = Math.max(0, show.joy - dt); show.pose(dt); }
  if (state === 'end' && fiesta) { now += dt; const f = fiesta; f.t += dt; for (const t of tanks) if (!t.dead) { t.t += dt; if (f.w && t.dance && Math.random() < dt * 3) burst(t.x, t.y + 4, t.z, 5, ['#d9ff6b', '#ff789f', '#ffd23f', '#8dd8c8'], 7, .3); } if (f.w) music(); if (f.t > f.fin) muestraFin(); }
  if (state !== 'pause') { effects(dt); if (!FUERA.has(state)) for (const t of tanks) if (!t.dead) t.pose(dt); }
  camera(dt); if (!FUERA.has(state) && state !== 'pause' && state !== 'end' && !tapa) hud(dt); if (sun.castShadow) ren.shadowMap.needsUpdate = ++tickN % 2 === 0 || state !== 'play' && state !== 'end'; ren.render(scene, cam);
}
self.merendola = { RED, sala, conecta(abre, salir, mas = {}) { RED.abre = abre; if (Array.isArray(mas.cabezas)) cabezas = mas.cabezas.filter(c => c && typeof c.png === 'string' && c.png.startsWith('data:image/png') && typeof c.name === 'string').slice(-24).reverse(); if (typeof mas.enlace === 'string') enlace = mas.enlace; if (state === 'edit') editor(); if (typeof mas.invita === 'function') manda = mas.invita; if (mas.turno) { RED.turno = mas.turno; avisa = mas.aviso; } if (mas.reto === 'hoy') modo = 'diario'; else if (mas.reto) { const r = deReto(mas.reto); if (r) { modo = 'diario'; if (vigente(r)) { retado = r; mem.set('retado', r); } } } if (salir) fuera = salir; if (state === 'menu') P.pinta(); if (state === 'modes') modes(); if (abre && RED.vuelve(mas.codigo)) sala(); else if (abre && mas.codigo) { RED.une(mas.codigo, true); sala(); } }, para() { if (RED.sala) RED.deja(); pause(); },
  // Atrás del móvil, un paso cada vez. Devuelve false si ya no queda nada que cerrar
  atras() { if (tapa) { tapa.para = true; return true; } if (!$('pause').hidden) $('quit').click(); else if (state === 'play') pause(); else if (state === 'end') destino(false); else if (state === 'sala') $('rdvolver').click(); else if (state === 'elige') return true; else if (state === 'menu') return P.atras(); else if (state === 'edit') dejaEditor(); else if (state === 'shop' || state === 'vit') garaje(); else if (state === 'gal') $('galv').click(); else menu(); return true; },
  delDia, hoy, music, get diario() { return diario; }, set diario(v) { diario = v; }, get cabezas() { return cabezas; },  get G() { return G; }, get R() { return R; }, modes, garaje, vitrina, aProgreso, deProgreso, cuenta, setModo(k) { modo = k; modes(); }, get copa() { return copa; }, get eps() { return eps; }, set eps(v) { eps = v; }, aFicha, deFicha, byId,  edit, get ev() { return { ev, evN, dishes, lock, t0, now, mine }; }, setEv(k) { evLast = -1; evN = 0; ev = { k, l: EVENT[k].s, on: false }; }, BEAT, step, draw, view, inp, ren, get s() { return { state, tanks, score, clock, me, shells, owner }; }, start(m) { clear(); start(m); }, menu, story, shop, goTo, own, finish, foco, get baile() { return baile; }, get mis() { return mis; }, get cnt() { return cnt; }, set done(v) { done = v; }, get done() { return done; }, get load() { return load; }, get world() { return world; }, stop() { requestAnimationFrame = () => {}; }, level(l) { level = l; } };
// Al llegar una cabeza o un disfraz, quien lo esperaba se lo pone
llegaCabeza = id => { for (const t of [show, ...tanks]) if (t && !t.gone && (t.p.cabeza || t.p.id) === id && !t.p.img) { const m = tankModel(t.L, t.team, t.p), c = t.m.crew; for (const o of [...c.children]) c.remove(o); for (const o of [...m.crew.children]) { o.traverse(q => { if (q.material === m.mt.M) q.material = t.m.mt.M; }); c.add(o); } t.m.eyes = m.eyes; t.m.manos = m.manos; const l = []; t.m.body.traverse(o => { if (o.material && o.material.side === T3.BackSide) l.push(o); }); t.m.lineas = l; t.m.lejos = undefined; } if (state !== 'play') parada = false; };
menu(); draw(.016); $('load').hidden = true; requestAnimationFrame(frame);
// Lo demás, por detrás y sin prisa: primero las caras y luego los disfraces ganados
(async () => { await pideCabeza(EQUIPO.some(p => p.id === who) ? who : 'juanfranela'); for (const p of EQUIPO) await pideCabeza(p.id); for (const p of EQUIPO) if (acabado(p.id)) await pideCabeza(p.id, true); })();
}
