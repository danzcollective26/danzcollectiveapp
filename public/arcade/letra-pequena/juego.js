// Letra pequeña: pantalla, voz de los personajes y primera partida guiada.
'use strict';
(async () => {
const M = Motor, $ = i => document.getElementById(i), KEY = 'letra4.partida', OPT = 'letra4.opciones';
const lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const guarda = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const opt = { ch: 'juanfranela', visto: false, mudo: false, avisos: {}, ...lee(OPT) }; let G = null, cur = 0, tiene = null, fotos = [], saved = lee(KEY), cola = [];
if (saved?.v !== 2 || !Array.isArray(saved.P) || saved.P.length !== 4 || !Array.isArray(saved.S)) saved = null; // de otra versión o estropeada
// Cada decisión se guarda con la partida: al volver se repiten solas y se sigue justo donde estaba
const apunta = v => { if (!Red.R && saved?.L) { saved.L.push(v ?? null); guarda(KEY, saved); } return v; }, repite = () => { const v = cola.shift(); Red.repasa = cola.length; return v; };
try { await Promise.race([Promise.all(['40px "Titan One"', '40px Anton'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch {}
let E; try { E = new Escena($('gl')); } catch (e) { $('carga').textContent = 'Este navegador no puede mostrar gráficos 3D.'; return; }
const prog = { hechos: [], n: {}, ...lee('letra4.progreso') }, cara = E.retratos(), mon = n => `${n}<span class="m"></span>`, monedas = n => n === 1 ? '1 moneda' : `${n} monedas`;
const limpia = Red.limpia, dicho = (i, c) => G.S[i].x ?? cuento(i, c), trola = (i, c) => dicho(i, c) || 'algo que ya nadie sabe repetir'; // lo que se contó, con las palabras del juego o con las suyas
const cuento = (i, c) => HISTORIAS[i][c - 1][G.S[i].h ?? 0]; // la historia de hoy para el precio c
const nom = p => M.name(G, p), dice = (p, k) => bromas[k]?.length && Math.random() < .5 ? saca('b' + k + bromas[k], bromas[k]) : saca(G.P[p].ch + k, FRASES[G.P[p].ch][k]), cita = (t, p) => `<q>${p == null ? '' : `<b>${n(p)}:</b> `}${t}</q>`; // una frase del personaje
let yo = 0; // a quien se habla de tú: 0 si juega una persona, su sitio si cada una tiene su móvil, -1 si comparten uno
const X = p => p !== yo, pasan = () => yo < 0, H = p => !G.P[p].bot; // X: se le nombra por su nombre; H: es una persona
const n = p => X(p) ? M.name(G, p) : 'Tú', info = p => M.CHARS[G.P[p].ch], tienda = i => M.SHOPS[i];
// Los nombres propios llevan su artículo, o ninguno («El Bar de Ana»), y se escriben como los hayan puesto
const ARTI = { la: 'la', el: 'el', no: '' }, adivina = t => /^(el|la|los|las|un|una|mi|casa|donde)\s/i.test(t) ? 'no' : /(a|ción|dad|tud)$/i.test(t.split(' ')[0]) ? 'la' : 'el';
const propia = i => bromas.tiendas?.[i]?.n, arti = i => propia(i) ? ARTI[bromas.tiendas[i].a] ?? ARTI[adivina(propia(i))] : 'la', minus = i => propia(i) || tienda(i)[0].toLowerCase() + tienda(i).slice(1);
const LA = i => arti(i) ? arti(i) + ' ' + minus(i) : minus(i), tu = (i, de = 'tu') => arti(i) ? de + ' ' + minus(i) : minus(i); // «la panadería» y «tu panadería»

// ---------- vuestras bromas: frases y tiendas propias ----------
const BASE = { H: structuredClone(HISTORIAS), S: [...M.SHOPS] }; let bromas = {};
const CAMPOS = [['acusa', 'Al gritar «¡Mentira!»', 'Eso no te lo crees ni tú'], ['excusa', 'Excusas al pillarte', 'Me lo dijo mi primo'], ['cree', 'Al creérselo', 'Venga, va, por ser tú'], ['pancartas', 'Pancartas de la avioneta', 'Marta, saca al perro'], ['anuncios', 'Anuncios del periódico', 'Se busca al que no pagó la cena']];
const lineas = (t, n, l) => (Array.isArray(t) ? t : String(t || '').split('\n')).map(x => limpia(x, l)).filter(Boolean).slice(0, n);
function ponBromas(b) { // las vuestras ocupan el sitio de las del juego; lo que falte se queda como estaba
  bromas = {}; for (const [k] of CAMPOS) bromas[k] = lineas(b?.[k], 8, k === 'pancartas' ? 28 : 60);
  bromas.tiendas = {}; for (const i in BASE.H) { const t = b?.tiendas?.[i], h = [0, 1, 2].map(c => lineas(t?.h?.[c], 4, 60)); M.SHOPS[i] = limpia(t?.n, 18) || BASE.S[i]; h.forEach((L, c) => { HISTORIAS[i][c] = BASE.H[i][c].map((x, j) => L[j] || x); }); if (t) bromas.tiendas[i] = { n: limpia(t.n, 18), a: Object.hasOwn(ARTI, t.a) ? t.a : undefined, h }; }
}
const suma = (k, L) => bromas[k]?.length && Math.random() < .55 ? saca('b' + k + bromas[k], bromas[k]) : saca(k, L);
ponBromas(lee('letra4.bromas'));

// ---------- sonido ----------
let ac, mesa; // música y efectos van por separado a un compresor, que evita que el conjunto sature
const enchufa = () => { ac = new (globalThis.AudioContext || webkitAudioContext)(); const c = ac.createDynamicsCompressor(), pista = v => { const g = ac.createGain(); g.gain.value = v; g.connect(c); return g; }; c.threshold.value = -16; c.ratio.value = 5; c.attack.value = .004; c.release.value = .16; c.connect(ac.destination); mesa = { musica: pista(1), efectos: pista(1.5) }; };
const nota = (f, at = 0, d = .12, type = 'triangle', v = .13) => { if (opt.mudo || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(mesa.efectos); o.start(t); o.stop(t + d); };
const son = { paso: () => nota(330 + Math.random() * 60, 0, .06, 'square', .035), dado: () => [0, .07, .15, .25].forEach((t, i) => nota(190 + i * 45, t, .05, 'square', .06)), moneda: () => { nota(988); nota(1319, .07, .2); }, mal: () => { nota(233, 0, .2, 'sawtooth', .07); nota(165, .16, .35, 'sawtooth', .07); }, bien: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, i * .08, .22)), casa: () => { nota(262); nota(392, .09); nota(523, .18, .25); }, sirena: () => [0, .22, .44].forEach(t => { nota(780, t, .11, 'square', .05); nota(585, t + .11, .11, 'square', .05); }), sello: () => { nota(95, .55, .25, 'square', .2); nota(760, .55, .05, 'square', .09); nota(1500, .55, .03, 'square', .05); nota(380, .56, .16, 'triangle', .14); }, habla: p => { Musica.baja(.5); const b = { remedios: 420, kiko: 620, manolo: 150, lola: 330, paca: 240, nico: 700, dolores: 520, bartolo: 120 }[G.P[p].ch] || GENTE[G.P[p].ch].voz; for (let k = 0; k < 6; k++) { const f = b * (1 + Math.random() * .35); nota(f, k * .075, .06, 'square', .035); if (b < 200) nota(f * 4, k * .075, .055, 'square', .03); } } };
const curva = (L, d, type = 'sawtooth', v = .06, at = 0) => { if (opt.mudo || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(L[0], t); L.slice(1).forEach((f, i) => o.frequency.exponentialRampToValueAtTime(f, t + d * (i + 1) / (L.length - 1))); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(v, t + .03); g.gain.setValueAtTime(v, t + d * .7); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(mesa.efectos); o.start(t); o.stop(t + d); };
Object.assign(son, { grito: ch => Gente.es(ch) ? [1, ...GENTE[ch].voz < 200 ? [3] : []].forEach(k => curva([1.4, 2.3, 1.5].map(x => GENTE[ch].voz * x * k), .42, 'sawtooth', .07)) : ({ remedios: () => curva([500, 900, 620], .35, 'triangle', .1), kiko: () => { curva([620, 700], .1); curva([700, 760], .1, 'sawtooth', .06, .13); curva([760, 1150, 700], .42, 'sawtooth', .06, .26); }, manolo: () => curva([95, 150, 105], .7, 'sawtooth', .09), lola: () => { for (let k = 0; k < 6; k++) curva([430, 370], .075, 'sawtooth', .05, k * .08); }, paca: () => { curva([150, 210], .16, 'square', .06); curva([240, 170], .2, 'square', .06, .18); }, nico: () => curva([900, 1500, 1100], .2, 'square', .04), dolores: () => curva([600, 1100, 900, 1200], .6, 'triangle', .1), bartolo: () => curva([160, 130, 95], 1, 'triangle', .13) })[ch](), plof: () => { curva([260, 70], .14, 'sine', .22); curva([1500, 420], .09, 'triangle', .16); curva([900, 1700], .05, 'square', .03, .07); }, clonc: () => { nota(880, 0, .5, 'triangle', .14); nota(1320, 0, .35, 'square', .03); curva([140, 50], .2, 'sine', .25); }, trueno: () => curva([90, 45, 60, 38], .7, 'sawtooth', .08), zas: () => curva([900, 220], .09, 'square', .07), guau: () => { curva([320, 180], .11, 'sawtooth', .08); curva([340, 170], .13, 'sawtooth', .08, .19); }, miau: () => curva([520, 880, 480], .5, 'triangle', .09), boing: () => curva([170, 420, 230, 380], .35, 'triangle', .1), cuac: () => { curva([620, 480], .12, 'sawtooth', .08); curva([700, 500], .16, 'sawtooth', .08, .16); }, acorde: () => { for (const f of [131, 156, 185, 220, 277]) { nota(f, 0, .9, 'triangle', .07); nota(f * 4, 0, .5, 'triangle', .04); } nota(2100, 0, .04, 'square', .05); curva([140, 50], .2, 'sine', .2); }, zumba: () => curva([190, 230, 180, 240, 190], 1.8, 'sawtooth', .035), ovni: () => curva([400, 900, 400, 900, 400, 900], 1.6, 'sine', .05) });
const castiga = (J, t) => E.castigo(J, t, k => son[k]?.()); // quien pierde se lleva un golpe distinto cada vez
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { try { if (!ac) enchufa(); if (ac.state !== 'running' && !document.hidden) ac.resume().then(musica, () => {}); musica(); } catch {} }, true); // iPhone no deja sonar al posar el dedo, solo al levantarlo
const musica = () => { if (!ac) return; if (opt.mudo || opt.sinMusica || document.hidden) Musica.para(); else Musica.suena(ac, mesa.musica); };
E.pulso = () => { const p = Musica.pulso(); return p === undefined ? E.t * 124 / 60 % 1 : p; }; // sin música, las luces llevan su propio compás
Musica.modo(() => !G || G.over ? { m: 'menu', n: 0 } : E.duelos != null ? { m: 'duelo', n: 0 } : { m: 'calle', n: G.round > (G.R || 12) - 2 ? 3 : G.round > (G.R || 12) / 3 ? 2 : 1 }); // la fiesta va a más según pasan las rondas
document.addEventListener('visibilitychange', () => { if (!document.hidden && ac && ac.state !== 'running') ac.resume().catch(() => {}); musica(); });

// ---------- piezas de pantalla ----------
let salta = null; // tocar el pueblo acelera, salvo las esperas fijas
let parada = false, enPausa = false; const relojes = new Set();
const espera = (ms, fija) => Red.atrasado() ? Promise.resolve() : new Promise(r => {
  let t = null, t0 = 0, queda = ms;
  const c = { para() { if (t == null) return; clearTimeout(t); t = null; queda -= Date.now() - t0; }, sigue() { t0 = Date.now(); t = setTimeout(fin, Math.max(0, queda)); } };
  function fin() { clearTimeout(t); relojes.delete(c); if (salta === fin) salta = null; r(); }
  relojes.add(c); if (!parada) c.sigue(); if (!fija) salta = fin;
});
function congela(si) { // para de verdad la partida; con otros móviles en la sala no se puede
  si = si && !!G && !Red.R; if (si === parada) return; parada = E.parado = si; document.body.classList.toggle('parada', si); relojes.forEach(c => si ? c.para() : c.sigue());
}
let luz = null; const despierto = async () => { try { if (Red.R && !document.hidden) luz = await navigator.wakeLock?.request('screen'); else { await luz?.release(); luz = null; } } catch {} }; // en sala la pantalla no se apaga sola
document.addEventListener('visibilitychange', () => { congela(document.hidden || enPausa); despierto(); });
E.alAbducir = () => son.ovni();
let callado = 0; E.alTocar = (x, y) => { // tocar cosas del pueblo las hace reaccionar
  const q = E.que(x, y); if (!q) return salta?.();
  if (q.J) { E.bote(q.J, -.4); son.boing(); if (!salta && G && $('voz').hidden) { voz(dice(q.p, 'dedo'), 'nadie'); const id = ++callado; setTimeout(() => id === callado && !salta && $('voz').classList.contains('nadie') && voz(''), 1500); } }
  if (q.poli) { son.guau(); E.anim(.35, k => E.poli.root.position.y = .14 + Math.sin(k * Math.PI) * .6); } if (q.gato) { son.miau(); E.gato.userData.anda = true; E.gato.userData.t = 2; E.gato.userData.v *= -1; } if (q.paloma) E.espanta(q.paloma, q.paloma.userData.a + .8); if (q.i != null) { E.botaTienda(q.i, 2.4); son.boing(); } salta?.();
};
// Lo que ocupan el bocadillo y los botones, para que la cámara encuadre en el hueco. En un primer plano solo crece: la cámara no baila
const tumbado = matchMedia('(orientation:landscape) and (max-height:520px)');
function mide() {
  const v = $('voz'), p = $('pan'), Z = E.zona ??= { v: 0, p: 0 }; E.lado = tumbado.matches && G ? Math.min(innerWidth * .44, 360) : 0; E.techo = v.hidden && !Z.v ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--voz')) + 62 : 0;
  if (!v.hidden) Z.v = Math.max(Z.v, v.offsetTop + v.offsetHeight + (v.classList.contains('nadie') ? 0 : 11)); if (!p.hidden && !tumbado.matches) Z.p = Math.max(Z.p, p.offsetHeight);
  E.pie = !p.hidden && innerWidth <= innerHeight ? Math.min(230, p.offsetHeight) : tumbado.matches ? 0 : 40;
}
addEventListener('resize', () => { E.zona = null; mide(); });
const panel = html => { $('pan').innerHTML = html || ''; $('pan').hidden = !html; mide(); };
const voz = (html, c = '') => { $('voz').hidden = true; if (!html) return; void $('voz').offsetWidth; $('voz').innerHTML = html; $('voz').className = c; $('voz').hidden = false; mide(); };
const elige = html => new Promise(r => { panel(html); $('pan').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; $('pan').onclick = null; panel(''); nota(660, 0, .06); r(JSON.parse(b.dataset.v)); }; });
const velo = html => new Promise(r => { $('velo').innerHTML = `<div class="cuad">${html}</div>`; $('velo').hidden = false; $('velo').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { $('velo').hidden = true; r(b.dataset.v); } }; });
const escribe = (t, val = '', no = 'Volver', max = 60) => new Promise(r => { // devuelve el texto, o null si se echa atrás
  $('velo').innerHTML = `<form class="cuad"><h2>${t}</h2><input maxlength="${max}" autocomplete="off" aria-label="${t}"><button class="go">Listo</button><button type="button">${no}</button></form>`; $('velo').hidden = false; $('velo').classList.add('arriba'); const f = $('velo').firstChild, i = f.querySelector('input'), fin = v => { $('velo').hidden = true; $('velo').classList.remove('arriba'); r(v); };
  i.value = val; i.focus(); $('velo').onclick = e => { if (e.target.type === 'button') fin(null); }; f.onsubmit = e => { e.preventDefault(); const v = limpia(i.value, max); if (v) fin(v); };
});
const pideTexto = async () => await escribe('¿Qué le cuentas?', '', 'Decirlo en voz alta') ?? '';
let limite = 0; // hasta cuándo puedo decidir en una sala antes de que juegue la máquina
function rotulo() { // la ronda, o lo que pase con la conexión
  if (!G) return; const e = $('ronda'), f = Red.faltan(), q = limite ? Math.ceil((limite - Date.now()) / 1000) : 99, L = f && !G.over ? f.L : [], ido = L.find(x => x.ido), falta = L[0];
  const t = !f || G.over ? '' : f.corte ? 'Sin conexión. Reconectando' : q <= 20 ? `Decide: quedan ${Math.max(0, q)} s` : f.solo && L.length > 1 ? 'No se oye a nadie. ¿Tienes conexión?' : ido ? `${M.name(G, ido.k)} no está: juega la máquina` : falta ? `${M.name(G, falta.k)} no responde` : '';
  e.textContent = t || `Ronda ${Math.min(G.round, G.R || 12)} de ${G.R || 12}${G.suceso ? ' · ' + M.SUCESOS[G.suceso].name : ''}`; e.classList.toggle('mal', !!t);
}
setInterval(() => { if (Red.R || $('ronda').classList.contains('mal')) rotulo(); }, 1000);
function chips() {
  E.marcas(); const T = G.P.map((_, p) => M.total(G, p)), max = Math.max(...T), corona = T.filter(t => t === max).length < 3; // con todos igualados no manda nadie
  $('top').innerHTML = G.P.map((q, p) => `<div class="pl${G.turn === p ? ' on' : ''}${q.out ? ' out' : ''}${q.bus ? ' bus' : ''}${q.preso ? ' preso' : ''}${corona && !q.out && T[p] === max ? ' va' : ''}" id="p${p}"><img src="${fotos[p]}" alt=""><div><b${q.out ? ' class="alma"' : ''}>${q.out ? (q.alma || 0) + '/' + M.ALMA : q.cash}</b>${q.out ? '' : `<small><i>total </i>${T[p]}</small>`}</div><span>${q.out ? 'Fantasma' : q.bus ? '¡Buscado!' : q.preso ? 'Calabozo' : q.bot && yo >= 0 && G.man?.[p][yo] >= 3 ? '¡Ojeriza!' : X(p) ? M.name(G, p) : 'Tú'}</span></div>`).join(''); rotulo();
}
const centro = p => { const b = p == null ? { left: innerWidth / 2 - 14, top: innerHeight * .5, width: 28, height: 28 } : $('p' + p).querySelector('b').getBoundingClientRect(); return [b.left + b.width / 2 - 14, b.top + b.height / 2 - 14]; };
async function vuelan(de, a, k) { // monedas de un marcador a otro
  const [x0, y0] = centro(de), [x1, y1] = centro(a), c = Math.min(k, 8);
  for (let j = 0; j < c; j++) { const m = document.createElement('div'); m.className = 'fly'; document.body.append(m); m.animate([{ transform: `translate(${x0}px,${y0}px)` }, { transform: `translate(${(x0 + x1) / 2 + (j % 3 - 1) * 30}px,${(y0 + y1) / 2 + 90}px) scale(1.5)`, offset: .5 }, { transform: `translate(${x1}px,${y1}px)` }], { duration: 650, delay: j * 70, fill: 'both', easing: 'ease-in-out' }); setTimeout(() => m.remove(), 660 + j * 70); }
  son.moneda(); await espera(650 + c * 70); chips();
}

// ---------- pasarse el móvil ----------
async function pasa(p) { // tapa la pantalla hasta que la coge quien debe mirar
  if (!pasan() || tiene === p) return; tiene = p; voz(''); panel(''); son.casa(); $('velo').classList.add('tapa');
  await velo(`<img class="gran" src="${fotos[p]}" alt=""><h2>Pásale el móvil a ${n(p)}</h2><p style="text-align:center">Que nadie más mire.</p><button class="go" data-v="1">Soy ${n(p)}</button>`); $('velo').classList.remove('tapa');
}
const fama = o => { const { seen: v, lied: k } = G.rec[o]; return v ? ` <span class="fama">${X(o) ? 'Lleva' : 'Llevas'} ${k === 1 ? '1 mentira' : k + ' mentiras'} de ${v}.</span>` : ''; }; // lo que ya sabe todo el mundo
const decide = (p, t = '', o) => { if (o != null) t += fama(o); return pasan() ? `<p>Decide <b>${n(p)}</b>.${t ? ' ' + t : ''}</p>` : t ? `<p>${t}</p>` : ''; };

// ---------- avisos la primera vez que aparece cada cosa ----------
const AVISO = {
  duelo: `<h2>Aquí se miente</h2><div class="regla"><b>1</b><p>Si caes en una tienda, te cuentan qué venden hoy y te piden un precio. Pagas, o gritas «¡Mentira!».</p></div><div class="regla"><b>2</b><p>Si mentía, te paga a ti lo que pedía. Si era verdad, pagas el precio y ${M.SOBRA} más.</p></div><div class="regla"><b>3</b><p>Si caen en la tuya, miente tú: cobras más, y si cuela te llevas 1 de premio.</p></div><p>Al final gana quien más tenga entre monedas y tiendas.</p>`,
  amigos: `<h2>Con un solo móvil</h2><div class="regla"><b>1</b><p>En tu turno coges el móvil. Las trampas las preparas a escondidas.</p></div><div class="regla"><b>2</b><p>Si caen en tu tienda, solo tú ves qué vendes hoy. Eliges qué contar y enseñas la pantalla.</p></div><div class="regla"><b>3</b><p>Léelo en voz alta y pon cara seria. A las personas se les nota en la cara de verdad.</p></div>`,
  trampas: `<h2>Ahora, a trampear</h2><p>Antes de tirar puedes hacer <b>una trampa</b>:</p><div class="regla"><img src="${cara.cambiazo}" alt=""><p><b>Jugarreta.</b> Robas, pones plátanos o cambias tiendas. Puedes decir una carta que no llevas.</p></div><div class="regla"><b>12</b><p><b>Dados trucados.</b> Eliges cuánto sacas.</p></div><p>Si te pillan, pagas ${M.MULTA} y vas al calabozo. Quien acusa y falla paga ${M.MULTA}.</p>`,
  buscado: `<h2>¡Se busca!</h2><p>Quien roba queda <b>buscado</b>. Al acabar cada ronda el poli avanza y detiene a los buscados que se encuentra.</p><p>Te libras si llegas a la salida o si le cargas el marrón a otro.</p>`
};
async function aviso(k) { if (Red.atrasado() || opt.avisos[k]) return; opt.avisos[k] = 1; guarda(OPT, opt); await velo(AVISO[k] + '<button class="go" data-v="1">Entendido</button>'); }
// lo que de verdad paga quien pierde: a veces no le llega
const paga = (p, k = M.MULTA) => { const c = Math.min(k, G.P[p].cash); return c ? `${X(p) ? n(p) + ' paga' : 'Pagas'} ${mon(c)}` : `${X(p) ? n(p) + ' no tiene' : 'No tienes'} con qué pagar`; };
const quien = p => X(p) ? M.name(G, p) : 'ti';
const DICE = { // lo que se anuncia, y la misma frase cuando la víctima eres tú
  mangar: (p, q) => X(q) ? `Le robo ${M.ROBO} a ${n(q)}` : `Te robo ${M.ROBO}`, cascara: p => 'Pongo un plátano ante mi tienda', marron: (p, q) => X(q) ? `¡Ha sido ${n(q)}!` : '¡Has sido tú!',
  liar: (p, q) => X(q) ? `${n(q)} se viene a mi tienda` : 'Tú te vienes a mi tienda', cambiazo: (p, q) => `${tu(M.peor(G, p), 'Mi')} por ${tu(M.alta(G, q), X(q) ? 'su' : 'tu')}`
};
const rivales = (L, t) => `<h2>${t}</h2><div class="fila">${L.map(q => `<button data-v="${q}" class="riv"><img src="${fotos[q]}" alt="">${M.name(G, q)}<small>${mon(G.P[q].cash)}</small></button>`).join('')}</div>`;
async function planJugada() {
  const me = G.turn, h = G.P[me].mano, c = await elige(`<div class="cuad lista"><h2>¿Qué dices que llevas?</h2>${Object.entries(M.CARTAS).map(([k, x]) => { const t = h.filter(y => y === k).length; return `<button data-v='"${k}"' class="${t ? 'oro' : ''}" ${M.puede(G, me, k) ? '' : 'disabled'}><img src="${cara[k]}" alt=""><span><b>${x.name}</b><i>${t ? t > 1 ? 'Llevas ' + t : 'La llevas' : 'Farol'}</i><small>${x.que}</small></span></button>`; }).join('')}<button data-v="null">Volver</button></div>`);
  if (!c) return null; if (!M.conVictima(c)) return { k: 'jugada', c, q: null };
  const q = await elige(rivales(M.alive(G).filter(x => M.puede(G, me, c, x)), '¿A quién?') + '<button data-v="null">Volver</button>'); return q == null ? planJugada() : { k: 'jugada', c, q };
}
async function planTruco() {
  const me = G.turn, q = G.P[me], d = await elige(`<div class="cuad"><h2>¿Cuánto quieres sacar?</h2><div class="nums">${Array.from({ length: 11 }, (_, k) => { const i = (q.pos + k + 2) % M.N, s = G.S[i], e = M.ESP[i], t = e ? { salida: 'Salida', calabozo: 'Visita', callejon: 'Carta', regalo: 'Regalo', comisaria: 'Comisaría' }[e] : s.o < 0 ? 'Libre' : s.o === me ? 'Tuya' : M.name(G, s.o); return `<button data-v="${k + 2}" class="${!e && s.o < 0 || s.o === me ? 'oro' : ''}">${k + 2}<small>${t}</small></button>`; }).join('')}<button data-v="null"><small>Volver</small></button></div></div>`);
  return d == null ? null : { k: 'truco', d };
}

// ---------- el periódico: cuenta de verdad lo que ha pasado ----------
const noticia = (w, p, t, x) => (G.crono ??= []).push({ w: w + Math.random(), p, t, x });
const alMonedas = () => { for (const J of E.P) if (J.root.visible) E.ch.echa(E.cabeza(J).setY(5), { n: 16, col: ['#ffc93c', '#ffe05a'], v: .7, up: 1, g: 6, vida: 1.3, r: .13 }); };
async function periodico(k) {
  const e = (G.crono || []).sort((a, b) => b.w - a.w)[0], c = saca('calma', GAGS.calma); G.crono = []; son.casa();
  $('papel').innerHTML = `<div class="diario"><h3>El Chismoso</h3><img src="${fotos[e?.p ?? 0]}" alt=""><h2>${e ? e.t : c[0]}</h2><p>${e ? e.x : c[1]}</p><hr>${k ? `<div class="hoy"><b>${M.SUCESOS[k].name}</b>${M.SUCESOS[k].que}</div>` : ''}<small>${suma('anuncios', GAGS.anuncios)}</small></div>`; $('papel').hidden = false; await espera(6000); $('papel').hidden = true;
}

// ---------- decisiones ----------
const ASK = {
  roll: async ({ p, solo }) => {
    E.mirar('sigue', p); voz(''); if (pasan()) await aviso('amigos'); await pasa(p); if (!solo) await aviso('trampas'); E.ocio = .01;
    const g = G, tr = G.tuto ? 0 : setTimeout(() => { if (G === g && E.ocio && $('tirar') && $('voz').hidden) { voz(dice(p, 'ocio')); son.habla(p); setTimeout(() => G === g && E.ocio && voz(''), 2600); } }, 9000);
    const deja = a => { clearTimeout(tr); E.ocio = 0; voz(''); return a; };
    for (;;) {
      const v = await elige((G.tuto === 3 ? `<p class="pista">Tira los dados y da la vuelta al pueblo.</p>` : '') + (pasan() ? `<h2>Turno de ${n(p)}</h2>` : '') + (solo ? '' : `<div class="fila"><button data-v="1"><img class="ico" src="${cara.cambiazo}" alt="">Jugarreta</button><button data-v="2"><img class="ico" src="${cara.dados}" alt="">Trucar dados</button></div>`) + `<button class="go" data-v="0" id="tirar" style="font-size:28px;min-height:70px">${solo ? 'Tirar los dados' : 'Tirar limpio'}</button>`);
      if (!v) return deja({ k: 'limpio' }); const a = v === 1 ? await planJugada() : await planTruco(); if (a) return deja(a);
    }
  },
  dudaCarta: async ({ p, v }) => { const r = await elige(decide(v, H(p) ? `¿Te fías de ${n(p)}?` : `Cuando ${n(p)} miente, a menudo ${info(p).tic}.`, p) + `<div class="fila"><button data-v="false">Me lo creo</button><button class="go" data-v="true">¡Mentira!<small>Aciertas: cobras ${M.MULTA}<br>Fallas: pagas ${M.MULTA}</small></button></div>`); if (pasan()) tiene = v; return r; },
  chivato: ({ p, L }) => { E.mirar('tienda', 15); return elige(decide(p, 'Estás en comisaría. El poli irá a por quien digas.') + rivales(L, '¿A quién delatas?')); },
  soborno: ({ p }) => { E.mirar('tienda', M.CELDA); return elige(`<h2>${pasan() ? n(p) + ': calabozo' : 'Estás en el calabozo'}</h2><div class="fila"><button data-v="false">Esperar un turno</button><button class="oro" data-v="true">Soborno <span style="white-space:nowrap">${mon(M.MULTA)}</span></button></div>`); },
  buy: ({ p, i }) => { E.mirar('tienda', i); return elige(`<h2>${tienda(i)}, sin dueño</h2>${decide(p, 'Quien caiga aquí te pagará entre 1 y 3. Lo que vendes cambia en cada visita.')}<div class="fila"><button data-v="false">Paso</button><button class="oro" data-v="true">Comprar <span style="white-space:nowrap">${mon(M.coste(G))}</span></button></div>`); },
  floor: ({ p, i }) => { E.mirar('tienda', i); const s = G.S[i]; return elige(`<h2>Es ${tu(i)}</h2>${decide(p, `Con otro piso cobrará de ${s.f + 1} a ${(s.f + 1) * 3}, en vez de ${s.f} a ${s.f * 3}.`)}<div class="fila"><button data-v="false">Paso</button><button class="oro" data-v="true">Otro piso <span style="white-space:nowrap">${mon(M.coste(G))}</span></button></div>`); },
  claim: async ({ p, o, i, lesson }) => {
    if (pasan() && tiene !== o) { E.mirar('tienda', i); voz(`${n(p)} cae en ${LA(i)} de ${n(o)}`, 'nadie'); await espera(1300); } await pasa(o);
    const s = G.S[i]; E.duelo(p, o, i); E.act[p].animo = 'duda'; E.bote(E.act[p], -.4); voz(`${n(p)} cae en ${tu(i)}. ¿Qué le cuentas?`, 'izq');
    const precio = c => mon(c * s.f * M.mult(G)), ops = t => `<div class="cuentos">${[1, 2, 3].filter(c => c >= s.t).map(c => `<button data-v="${c}" class="${c === s.t ? 'oro' : ''}"><b>${precio(c)}</b><span><i>${c === s.t ? 'La verdad' : 'Mentira'}</i>${t(c)}</span></button>`).join('')}</div>`;
    if (G.inv) { // las mentiras las ponen ellos
      const c = await elige(`<p>Hoy vendes: <b>${cuento(i, s.t)}</b>${fama(o)}</p>` + ops(c => c === s.t ? 'Cuéntalo a tu manera' : c === 3 ? 'Invéntate algo carísimo' : 'Invéntate algo mejor') + (pasan() ? '<p>Elige precio, enseña la pantalla y cuéntalo en voz alta.</p>' : ''));
      return { c, x: pasan() ? '' : await pideTexto() };
    }
    for (;;) {
      const v = await elige((lesson ? `<p class="pista">Ahora mientes tú. ${M.name(G, p)} no sabe qué vendes hoy: invéntate algo mejor.</p>` : '') + (pasan() ? '<p>Elige y enseña la pantalla. Pon cara seria.</p>' : !lesson && G.rec[o].seen ? `<p>${fama(o)} Cuantas más, menos te creen.</p>` : '') + ops(c => cuento(i, c)) + (lesson ? '' : '<button class="mini" data-v="0">Escribir la mía</button>')); if (v) return v;
      const x = await escribe('¿Qué le cuentas?'); if (!x) continue; const c = await elige(`<p>«${x}»</p>` + ops(c => c === s.t ? 'Al precio justo' : 'Y le cobras de más') + '<button class="mini" data-v="0">Volver</button>'); if (c) return { c, x };
    }
  },
  fantasma: async ({ p, L }) => {
    E.mirar('todo'); const me = G.P[p]; for (;;) {
      const v = await elige(`<h2>${pasan() ? n(p) + ', fantasma' : 'Eres un fantasma'}</h2><p>Tienes ${me.alma || 0} de ${M.ALMA} monedas para volver a la vida.</p><button class="oro" data-v='"susto"'>Dar un susto<small>Se le caen 2 monedas y te las quedas</small></button><div class="fila"><button data-v='"bulo"' ${L.some(q => !G.P[q].bus && !G.P[q].preso) ? '' : 'disabled'}>Soltar un bulo<small>La policía le busca</small></button><button data-v='"platano"' ${G.S.some(s => s.o >= 0 && !s.c) ? '' : 'disabled'}>Dejar un plátano<small>Ante una tienda</small></button></div>`);
      if (v === 'platano') return { k: v, q: null }; const q = await elige(rivales(v === 'bulo' ? L.filter(q => !G.P[q].bus && !G.P[q].preso) : L, '¿A quién?') + '<button data-v="null">Volver</button>'); if (q != null) return { k: v, q };
    }
  },
  doubt: async ({ p, o, n: k, tic, lesson, votos }) => { const r = await elige(corro(votos) + (pasan() && G.P.filter((q, v) => !q.bot && !q.out && v !== p && v !== o).length ? '<p>Los demás: a la de tres, pulgar arriba si cuela y abajo si es trola.</p>' : '') + (lesson && tic ? `<p class="pista">¡Mira! ${M.name(G, o)} ${info(o).tic}. Casi siempre es que miente. ¡A por ello!</p>` : decide(p, H(o) ? pasan() || G.inv ? `Mírale a la cara a ${n(o)}: ¿miente?` : `¿Te fías de ${n(o)}?` : `Cuando ${n(o)} miente, a menudo ${info(o).tic}.`, o)) + `<div class="fila"><button data-v="false">Pagar<b>${mon(k)}</b></button><button class="go" data-v="true">¡Mentira!<small>Aciertas: cobras ${k}<br>Fallas: pagas ${k + M.SOBRA}</small></button></div>`); if (H(o) || tiene !== p) tiene = pasan() ? p : null; return r; }
};
const CASTIGOS = ['tomate', 'yunque', 'tarta', 'nube', 'pez'];

// ---------- retos y premios ----------
const RETOS = [ // qué hay que hacer, cuándo se cumple y qué da
  ['fin', 'Acaba una partida', s => 1, 'ch', 'paca'], ['gana', 'Gana una partida', s => s.gana, 'g', 'corona'], ['tres', 'Acaba tres partidas', s => prog.n.partidas >= 3, 'ch', 'dolores'],
  ['labia', 'Cuela 4 mentiras en una partida', s => s.cuela >= 4, 'ch', 'nico'], ['primo', 'Cree 3 mentiras en una partida', s => s.pica >= 3, 'ch', 'bartolo'],
  ['lince', 'Pilla 3 trampas o mentiras en una partida', s => s.pilla >= 3, 'g', 'detective'], ['santo', 'Gana sin que te pillen', s => s.gana && !s.cazado, 'g', 'aureola'], ['ladron', 'Roba 2 veces en una partida', s => s.robo >= 2, 'g', 'pirata'],
  ['reja', 'Visita 5 veces el calabozo', s => prog.n.celda >= 5, 'g', 'preso'], ['fruta', 'Haz resbalar a 2 rivales en una partida', s => s.tumba >= 2, 'g', 'platano'], ['obra', 'Acaba con una tienda de 3 pisos', s => s.pisos >= 3, 'g', 'casco'], ['amigos', 'Juega una partida con amigos', s => s.grupo, 'g', 'fiesta'],
  ['boca', 'Acusa en falso 5 veces', s => prog.n.falsa >= 5, 'c', 'abeja'], ['corta', 'Gana una partida corta', s => s.gana && s.corta, 'c', 'pato'], ['rico', 'Gana con 50 o más', s => s.gana && s.total >= 50, 'c', 'piano']
].map(([id, t, ok, tipo, k]) => ({ id, t, ok, tipo, k })), GNOM = { corona: 'Corona', detective: 'Gorra de detective', aureola: 'Aureola', pirata: 'Gorro pirata', preso: 'Gorro de preso', platano: 'Plátano en la cabeza', casco: 'Casco de obra', fiesta: 'Gorro de fiesta', abeja: 'Castigo: abejas', pato: 'Castigo: pato gigante', piano: 'Castigo: piano' };
const hecho = x => prog.hechos.includes(x.id), imagen = x => cara[x.tipo === 'ch' ? x.k : x.tipo + '_' + x.k], premio = x => x.tipo === 'ch' ? `${M.CHARS[x.k].name}, personaje` : GNOM[x.k];
const abierto = ch => !RETOS.some(x => x.k === ch && !hecho(x)), golpes = () => [...CASTIGOS, ...RETOS.filter(x => x.tipo === 'c' && hecho(x)).map(x => x.k === 'abeja' ? 'abejas' : x.k)];
const golpe = () => { const L = golpes(); return saca('castigo' + L.length, L); };
async function premios(R) {
  const s = G.grupo ? { grupo: 1 } : { ...G.st[0], gana: R[0] === 0, total: M.total(G, 0), pisos: Math.max(0, ...M.mine(G, 0).map(i => G.S[i].f)), corta: G.R < 12 }, N = prog.n; if (!G.grupo) { N.partidas = (N.partidas || 0) + 1; N.celda = (N.celda || 0) + s.celda; N.falsa = (N.falsa || 0) + s.falsa; }
  const L = RETOS.filter(x => !hecho(x) && (G.grupo ? x.id === 'amigos' : x.id !== 'amigos' && x.ok(s))); prog.hechos.push(...L.map(x => x.id)); guarda('letra4.progreso', prog); if (!L.length) return;
  son.bien(); await velo(`<h2>${L.length > 1 ? '¡Premios nuevos!' : '¡Premio nuevo!'}</h2>${L.map(x => `<div class="regla reto"><img src="${imagen(x)}" alt=""><p><b>${premio(x)}</b>${x.t}</p></div>`).join('')}<button class="go" data-v="1">¡Toma ya!</button>`);
}
async function vitrina() {
  const L = RETOS.filter(x => x.tipo === 'g' && hecho(x)), v = await velo(`<h2>Retos y premios</h2><p style="text-align:center">Llevas ${prog.hechos.length} de ${RETOS.length}.</p>${L.length ? `<p><b>Tu sombrero</b></p><div class="gorros"><button data-v="g:" aria-pressed="${!opt.gorro}">Sin nada</button>${L.map(x => `<button data-v="g:${x.k}" aria-pressed="${opt.gorro === x.k}"><img src="${imagen(x)}" alt="${GNOM[x.k]}"></button>`).join('')}</div>` : ''}<button class="go" data-v="1">Volver</button>${[...RETOS].sort((a, b) => hecho(a) - hecho(b)).map(x => `<div class="regla reto${hecho(x) ? ' si' : ''}"><img src="${imagen(x)}" alt=""><p><b>${x.t}</b>${hecho(x) ? 'Conseguido: ' : 'Premio: '}${premio(x)}</p></div>`).join('')}`);
  if (v.startsWith('g:')) { opt.gorro = v.slice(2) || null; guarda(OPT, opt); menu(); vitrina(); }
}
const sinPunto = t => String(t).replace(/\.$/, '');
const PIDE = (i, c, k) => `<div class="anuncio pide"><span class="t">${mon(k)}</span><p>${dicho(i, c) || (X(G.S[i].o) ? `Escucha bien a ${n(G.S[i].o)}.` : 'Cuéntalo en voz alta.')}</p></div>`;

// ---------- lo que cuenta el motor ----------
const TITULOS = { cuela: 'Nariz de Pinocho', pica: 'Se lo traga todo', pilla: 'Ojo de lince', robo: 'Dedos largos', falsa: 'Dedo acusador', celda: 'Cliente fijo del calabozo', cazado: 'Miente fatal', tumba: 'Rey del plátano', malo: 'Mal consejero' };
const corro = L => L?.length ? `<div class="corro">${L.map(({ v, t }) => `<span class="${t ? 'no' : ''}"><img src="${fotos[v]}" alt=""><b>${X(v) ? n(v) : 'Tú'}</b>${t ? 'Huele a trola' : 'Cuela'}</span>`).join('')}</div>` : ''; // lo que opinan los que miran
const titulos = () => { const t = {}; for (const k in TITULOS) { const p = [0, 1, 2, 3].filter(p => !t[p]).sort((a, b) => G.st[b][k] - G.st[a][k])[0]; if (p != null && G.st[p][k] > 0 && G.st.every(x => x[k] <= G.st[p][k])) t[p] = TITULOS[k]; } return t; };
function pantalla(run) {
  let ultC = 1; // último precio pedido, de 1 a 3
  const suelta = () => { E.quitaDados(); E.act.forEach(J => J.tic = false); E.P.forEach(J => J.tic = false); if (E.duelos != null) E.finDuelo(); else E.todos(); };
  const di = async (t, ms = 1500) => { voz(t, 'nadie'); await espera(ms); voz(''); };
  const io = {
    vigila: async (p, tic, lesson, ojos) => cola.length ? repite() : Red.R ? Red.vigila(ojos, async () => await io.mira(p, tic, lesson, [yo]) === yo) : apunta(await io.mira(p, tic, lesson, ojos)),
    mira: async (p, tic, lesson, ojos) => {
      const ms = (opt.lento ? 4500 : 3000) + (H(p) ? 1500 : 0); E.P[p].ticT = 0;
      panel((lesson ? `<p class="pista">¡Ojo! ${n(p)} ${info(p).tic}: ha trucado los dados. ¡Dale!</p>` : `<p>${H(p) ? `¿Habrá trucado ${n(p)} los dados?` : `Si truca, a menudo ${info(p).tic}.`}</p>`) + `<button class="go ojo" id="trampa">¡Trampa!<small>Si fallas, pagas ${M.MULTA}</small>${lesson ? '' : `<i style="animation-duration:${ms}ms"></i>`}</button>`);
      let si = false; await new Promise(r => { $('trampa').onclick = () => { si = true; r(); }; if (!lesson) espera(ms, true).then(r); }); panel(''); if (!si) return -1; return ojos.length > 1 ? elige(rivales(ojos, '¿Quién acusa?')) : ojos[0];
    },
    corrillo: async (ojos, d) => {
      if (pasan()) return []; if (cola.length) return repite(); // con un solo móvil se opina con el pulgar
      const vota = () => new Promise(r => {
        const ms = opt.lento ? 8000 : 5000, fin = v => { panel(''); $('pan').onclick = null; r(v); };
        panel(`<p>¿Qué le dices a ${n(d.p)}?${H(d.o) ? '' : ` Cuando miente, ${n(d.o)} a menudo ${info(d.o).tic}.`}</p><div class="fila voto"><button data-v="1">Cuela</button><button class="go" data-v="2">Huele a trola</button><i style="animation-duration:${ms}ms"></i></div><p class="chico">Si grita «¡Mentira!», acertar te da 1 y fallar te quita 1. Puedes aconsejar mal.</p>`);
        $('pan').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { nota(660, 0, .06); fin(+b.dataset.v); } }; espera(ms, true).then(() => fin(0));
      });
      if (!Red.R) return apunta([await vota()]);
      if (!ojos.includes(yo)) panel('<p>El corrillo está opinando</p>'); const v = await Red.corrillo(ojos, vota); panel(''); return v;
    },
    votos: async (p, o, L) => { if (!H(p) || (!pasan() && X(p))) { panel(corro(L)); await espera(1300); panel(''); } },
    corro: async (p, o, L, lie) => {
      chips(); if (Red.atrasado()) return; const mio = L.find(x => x.v === yo), malo = !X(p) && L.find(x => X(x.v) && x.t !== lie);
      if (mio) { const si = mio.t === lie; son[si ? 'bien' : 'mal'](); await di(si ? `Buen ojo: +${mon(1)}` : `Mal consejo: −${mon(1)}`, 1300); }
      else if (malo) await di(`${n(malo.v)} te dijo que ${malo.t ? 'era trola' : 'colaba'}${cita(saca('corrillo', GAGS.corrillo))}`, 1900);
    },
    acusa: async (p, v, si) => { voz(''); son.habla(v); voz(`${X(v) ? n(v) + ' grita' : 'Gritas'}: <span class="t">¡Trampa!</span>`, 'nadie'); E.P[p].tic = false; await espera(1100); E.P[p].animo = si ? 'susto' : 'feliz'; if (si) castiga(E.P[p], golpe()); son[pasan() || (v === yo) === si || (p === yo && !si) ? 'bien' : 'mal'](); await di(si ? `¡Dados trucados! ${paga(p)}` : `Estaban limpios. ${paga(v)}`, 1700); E.P[p].animo = 'normal'; E.recoge(); },
    dice: async (p, v, c, q, tic) => { G.dicha = c;
      suelta(); E.duelo(v, p, G.P[p].pos); const B = E.act[p], A = E.act[v]; voz(''); await espera(350); B.habla = true; son.habla(p); B.ticT = 0; B.tic = tic;
      voz(`<div class="anuncio"><img src="${cara[c]}" alt=""><p><span class="t">¡${M.CARTAS[c].name}!</span>${DICE[c](p, q)}</p></div>`); await espera(X(v) ? 1500 : 900); B.habla = false; if (!H(v)) { A.animo = 'duda'; await espera(X(p) ? 700 : 1300); }
    },
    cuela: async (p, v) => { E.act[p].tic = false; E.act[v].animo = 'normal'; if (!H(v)) { voz(M.pesado(G, p, G.dicha) > 2 && Math.random() < .7 ? saca('harto', GAGS.harto).replace('#', M.CARTAS[G.dicha].name) : dice(v, 'cree'), 'izq'); son.habla(v); await espera(X(p) ? 700 : 1400); } voz(''); },
    destapa: async (p, v, c, ok) => {
      const B = E.act[p], A = E.act[v]; B.tic = false; A.animo = 'enfado'; B.animo = 'susto'; E.bote(A, .3); voz(`<span class="t">¡Mentira!</span>${X(v) ? cita(!H(v) && M.pesado(G, p, c) > 2 ? saca('calado', GAGS.calado).replace('#', M.CARTAS[c].name) : dice(v, 'acusa')) : ''}`, 'izq'); Musica.corta(); son.grito(G.P[v].ch); await espera(X(v) ? 1300 : 900); voz(''); B.papel.visible = false; son.sello();
      $('papel').innerHTML = `<div>${ok ? `<img src="${cara[c]}" alt="">` : '<div class="t">?</div>'}<h2>${ok ? M.CARTAS[c].name : 'No la lleva'}</h2><hr><span class="s ${ok ? '' : 'no'}">${ok ? 'Era verdad' : '¡Farol!'}</span></div>`; $('papel').hidden = false; await espera(X(p) && X(v) ? 1500 : 2000); $('papel').hidden = true; Musica.vuelve();
      A.animo = ok ? 'triste' : 'feliz'; B.animo = ok ? 'feliz' : 'triste'; if (pasan() || !X(p) || !X(v)) son[pasan() || (v === yo) !== ok ? 'bien' : 'mal'](); castiga(ok ? A : B, golpe()); voz(ok ? `${paga(v)}${cita(dice(p, 'digno'), p)}` : `${paga(p)}${cita(dice(p, 'excusa'))}`, 'nadie'); await espera(600);
    },
    finCareo: async () => { voz(''); suelta(); chips(); },
    efecto: async (p, q, c, a, b) => {
      if (c === 'mangar') { const k = Math.min(M.ROBO, G.P[q].cash); if (k) noticia(4, p, `Vuela${k === 1 ? '' : 'n'} ${monedas(k)}`, `${nom(q)} denuncia un robo. ${nom(p)} silba y mira a una farola.`); E.mirar('sigue', q); await di(!k ? `${X(q) ? n(q) + ' no lleva' : 'No llevas'} ni una moneda` : X(q) ? `${X(p) ? n(p) + ' le birla' : 'Le birlas'} ${mon(k)} a ${n(q)}` : `${n(p)} te birla ${mon(k)}`, 1300); }
      if (c === 'cascara') { E.mirar('tienda', a); E.cascara(a, true); son.casa(); await di(`Plátano ante ${X(p) ? LA(a) + ' de ' + n(p) : tu(a)}`, 1700); }
      if (c === 'marron') { E.mirar('sigue', q); son.mal(); await di(`¡${X(q) ? n(q) + ' se come' : 'Te comes'} el marrón!`, 1100); }
      if (c === 'liar') { voz(`${X(p) ? n(p) + ' lía' : 'Lías'} ${X(q) ? 'a ' + n(q) : 'contigo'}`.replace('lía contigo', 'te lía'), 'nadie'); await E.llevar(q); son.casa(); await espera(500); voz(''); }
      if (c === 'cambiazo') { E.mirar('tienda', b); await espera(500); E.tienda(b, true); son.casa(); await di(`¡${X(p) ? n(p) + ' se queda' : 'Te quedas'} ${X(q) ? LA(b) + ' de ' + n(q) : tu(b)}!`, 1500); E.mirar('tienda', a); E.tienda(a, true); [a, b].forEach(i => E.cascara(i, false)); await di(X(p) ? `${X(q) ? 'A ' + n(q) + ' le' : 'A ti te'} deja ${LA(a)}` : `A cambio, le dejas ${tu(a)}`, 1400); }
    },
    busca: async p => { chips(); E.mirar('sigue', p); son.sirena(); await di(X(p) ? `${n(p)} está en busca y captura` : '¡Te busca la policía!', 1300); await aviso('buscado'); },
    libre: async (p, k) => { chips(); if (k === 'soborno') await di(`${X(p) ? n(p) + ' suelta' : 'Sueltas'} un soborno y a la calle`, 1100); },
    espera: async p => { chips(); E.mirar('tienda', M.CELDA); await di(X(p) ? `${n(p)} pasa el turno en el calabozo` : 'Pasas el turno en el calabozo', 1100); },
    pilla: async p => { suelta(); E.mirar('sigue', p); son.sirena(); E.P[p].animo = 'triste'; await di(`¡Quieto ahí! El poli ${X(p) ? 'pilla a ' + n(p) : 'te pilla'}`, 1500); },
    celda: async p => { suelta(); noticia(3, p, `${nom(p)}, entre rejas`, `«${dice(p, 'preso')}», declara desde el calabozo.`); voz(`${X(p) ? n(p) + ' va' : 'Vas'} al calabozo`, 'nadie'); son.mal(); E.P[p].animo = 'triste'; await E.llevar(p); chips(); voz(cita(dice(p, 'preso')), 'nadie'); await espera(1300); E.P[p].animo = 'normal'; voz(''); },
    patrulla: async d => { suelta(); chips(); E.mirar('poli'); await di(saca('poli', GAGS.poli).replace('#', d), 1200); },
    pasoPoli: async () => { son.paso(); await E.pasoPoli(.17); }, finPatrulla: async () => { await espera(350); },
    siesta: async () => { suelta(); chips(); E.mirar('poli'); await di('Chusco ronca. Hoy no patrulla nadie.', 1500); },
    suceso: async (k, L) => { suelta(); await periodico(k); son.boing(); if (k === 'platanos') for (const i of L) { E.mirar('tienda', i); E.cascara(i, true); son.paso(); await espera(450); } if (k === 'propina') { E.mirar('todo'); alMonedas(); son.moneda(); await espera(900); } if (k === 'doble') E.T.forEach((t, i) => t && E.botaTienda(i, 2.4)); chips(); },
    chivato: async (p, q) => { suelta(); await di(X(p) ? X(q) ? `${n(p)} delata a ${n(q)}` : `${n(p)} te delata` : `Delatas a ${n(q)}`, 1300); }, saltaPoli: async () => { son.sirena(); await E.saltaPoli(); },
    carta: async p => { E.mirar('tienda', G.P[p].pos); const c = G.P[p].mano.at(-1); son.casa(); await di(X(p) ? `${n(p)} pilla una carta en el callejón` : `<img class="carta" src="${cara[c]}" alt="">Carta nueva: <b>${M.CARTAS[c].name}</b>`, X(p) ? 1100 : 2200); },
    resbala: async (p, i, de) => { noticia(3.5, p, `Un plátano tumba a ${nom(p)}`, 'El plátano no ha querido hacer declaraciones.'); son.boing(); E.cascara(i, false); E.mirar('sigue', p); son.mal(); voz(`¡${X(p) ? n(p) + ' resbala' : 'Resbalas'} con ${de < 0 ? 'un plátano' : X(de) ? 'el plátano de ' + n(de) : 'el plátano que pusiste'}!`, 'nadie'); await E.salto(E.P[p], E.sitio(p, i).v, E.sitio(p, i).a + .35, .8); await espera(700); voz(''); },
    save: () => { if (Red.R) return; saved = structuredClone(G); saved.L = [...cola]; guarda(KEY, saved); },
    turn: async p => { E.ocio = 0; E.ponHora(hora()); if (G.hola != null) { const b = G.hola; delete G.hola; E.mirar('sigue', b); E.P[b].animo = 'enfado'; son.grito(G.P[b].ch); await di(`${n(b)} no ha olvidado lo de la otra partida${cita(dice(b, 'mania'))}`, 2300); E.P[b].animo = 'normal'; } if (!G.tuto && !p && G.round % 3 === 2) E.vuelo(suma('pancartas', GAGS.pancartas).toUpperCase()); chips(); panel(''); voz(''); G.P[p].out || E.mirar('sigue', p); if (!H(p)) await espera(500); },
    ask: async (q, d) => {
      chips(); if (cola.length) return repite(); if (!Red.R) return apunta(await ASK[q](d)); const quien = { claim: d.o, doubt: d.p, dudaCarta: d.v }[q] ?? d.p, R = Red.R, i = R.k; panel('');
      if (quien !== yo && R.L[i] == null) { if (q === 'claim') { E.duelo(d.p, d.o, d.i); voz(`${n(d.p)} ${X(d.p) ? 'cae' : 'caes'} en ${LA(d.i)} de ${n(d.o)}`.replace('Tú caes', 'Caes'), 'nadie'); } else if (q === 'roll') E.mirar('sigue', quien); panel(`<p class="espera"><img src="${fotos[quien]}" alt=""><span>${n(quien)} ${{ claim: 'prepara su historia', doubt: 'se lo está pensando', dudaCarta: 'se lo está pensando', roll: 'trama algo', chivato: 'busca a quién delatar', fantasma: 'elige víctima' }[q] || 'decide'}</span></p>`); }
      const v = await Red.decide(quien, q, d, () => { limite = Date.now() + 80000; return ASK[q](d); }); limite = 0; panel(''); if (quien === yo) { $('velo').hidden = true; $('velo').classList.remove('arriba'); } return v;
    },
    mania: async (b, q) => { suelta(); E.mirar('sigue', b); E.P[b].animo = 'enfado'; E.bote(E.P[b], -.4); son.grito(G.P[b].ch); chips(); await di(`${n(b)} ${X(q) ? `se la guarda a ${n(q)}` : 'te la guarda'}${cita(dice(b, 'mania'))}`, 1900); E.P[b].animo = 'normal'; },
    espanto: async (p, k, q, m, i) => { suelta(); const t = k === 'platano' ? E.T[i].position : E.P[q].root.position; E.mirar(k === 'platano' ? 'tienda' : 'sigue', k === 'platano' ? i : q); voz(`${X(p) ? `El fantasma de ${n(p)} aparece` : 'Apareces por sorpresa'}${cita(saca('susto', GAGS.susto))}`, 'nadie'); son.ovni(); await E.aparece(p, t); if (k === 'platano') { E.cascara(i, true); son.paso(); } else { E.P[q].animo = 'susto'; E.bote(E.P[q], .4); son.grito(G.P[q].ch); if (k === 'bulo') noticia(4, q, `Un fantasma acusa a ${nom(q)}`, 'La policía lo da por bueno. Es viernes.'); } await espera(1100); voz(''); if (q != null) E.P[q].animo = 'normal'; },
    alma: async (p, q, k) => { if (k) { chips(); await vuelan(q, p, k); } else await di(X(q) ? `A ${n(q)} no le queda ni una moneda` : 'No te queda ni una moneda', 1000); },
    resucita: async p => { E.revive(p); chips(); E.mirar('sigue', p); son.bien(); noticia(9, p, `${nom(p)} vuelve de la tumba`, 'El enterrador pide que le devuelvan la pala.'); E.P[p].animo = 'feliz'; E.confeti(E.cabeza(E.P[p]), 40); await di(`¡${X(p) ? n(p) + ' resucita' : 'Resucitas'}!`, 2000); E.P[p].animo = 'normal'; },
    roll: async (p, x, y, tic) => {
      panel(''); E.solo(p); E.P[p].ticT = 0; E.P[p].tic = tic; await espera(X(p) ? 550 : 350); son.dado(); E.dados(x, y); await espera(950); voz(`${X(p) ? n(p) + ' saca' : 'Sacas'} <span class="t">${x + y}</span>`, 'nadie'); await espera(X(p) ? 250 : 800);
    },
    step: async p => { if (E.dd) { suelta(); voz(''); } son.paso(); await E.paso(p, salta ? .1 : .17); E.parar(p); },
    pass: async (p, k, carta) => { chips(); voz(`${X(p) ? n(p) + ' pasa' : 'Pasas'} por la salida: +${mon(k)}${carta ? ' y una carta' : ''}`, 'nadie'); await vuelan(null, p, k); voz(''); },
    gift: async (p, k) => { E.P[p].animo = 'feliz'; E.confeti(E.cabeza(E.P[p]), 20); voz(`¡Regalo! +${mon(k)}${cita(dice(p, 'regalo'))}`, 'nadie'); await vuelan(null, p, k); await espera(500); E.P[p].animo = 'normal'; voz(''); },
    say: async (p, k, i) => { voz(k === 'poor' ? `${X(p) ? n(p) + ' no tiene' : 'No tienes'} para comprar ${LA(i)}.` : `${X(p) ? n(p) + ' descansa en' : 'Descansas en'} ${tu(i, X(p) ? 'su' : 'tu')}.`, 'nadie'); await espera(X(p) ? 800 : 1300); voz(''); },
    bought: async (p, i) => { chips(); E.mirar('tienda', i); E.tienda(i, true); son.casa(); E.P[p].animo = 'feliz'; voz(X(p) ? `${n(p)} compra: ${tienda(i)}${cita(dice(p, 'compra'))}` : `¡Tuya! Cada vez que caiga alguien tendrás algo distinto que venderle.`, 'nadie'); await espera(X(p) ? 1400 : 2600); E.P[p].animo = 'normal'; voz(''); },
    floor: async (p, i) => { chips(); E.mirar('tienda', i); E.tienda(i, true); son.casa(); voz(X(p) ? `${n(p)} sube un piso: cobrará más` : `¡Otro piso! Ahora cobra <span class="t">de ${G.S[i].f} a ${mon(G.S[i].f * 3)}</span>`, 'nadie'); await espera(X(p) ? 1200 : 1900); voz(''); },
    claim: async (p, o, i, k, tic, c) => {
      if (E.duelos !== i) { E.duelo(p, o, i); E.bote(E.act[p], -.4); voz(X(p) ? X(o) ? `${n(p)} cae donde ${n(o)}` : `${n(p)} cae en ${tu(i)}` : `Caes en ${LA(i)} de ${n(o)}`, 'nadie'); await espera(X(p) ? 800 : 1200); }
      ultC = c; const B = E.act[o], A = E.act[p]; A.animo = 'normal'; B.habla = true; son.habla(o); voz(PIDE(i, c, k)); B.ticT = 0; B.tic = tic; await espera(X(p) ? 1500 : 1100); B.habla = false; if (!H(p)) { A.animo = 'duda'; await espera(X(o) ? 900 : 1500); }
    },
    believe: async (p, o, i, k) => { E.act[o].tic = false; E.act[p].animo = 'normal';
      if (G.tuto === 3 && !X(p)) { voz(''); son.sello(); $('papel').innerHTML = `<div><p>Has pagado ${mon(k)}. En realidad…</p><h2 style="margin:8px 0">${cuento(i, G.S[i].t)}</h2><hr><div class="t" style="font-size:58px">${mon(G.S[i].t * G.S[i].f)}</div><span class="s no">¡Te la ha colado!</span></div>`; $('papel').hidden = false; await espera(3400); $('papel').hidden = true; }
      const c = ultC, s = G.S[i]; if (c > s.t) { noticia(X(p) ? 3 : 5 + k, p, `${nom(p)} pica y paga ${k}`, `Compró: «${trola(i, c)}» En realidad: «${cuento(i, s.t)}»`); if ((pasan() ? H(p) : p === yo) && !(G.timo?.k > k)) G.timo = { k, o, p, a: trola(i, c), b: cuento(i, s.t) }; }
      if (!H(p)) { E.act[p].habla = true; voz(c === 3 && s.x == null && !bromas.tiendas[i]?.h[2][s.h] ? REPLICAS[i][s.h ?? 0] : dice(p, 'cree'), 'izq'); son.habla(p); await espera(X(o) ? 1100 : 1700); E.act[p].habla = false; } E.act[o].animo = 'feliz'; if (G.P[o].ch === 'lola' && Math.random() < .6) { E.act[o].animo = 'normal'; E.gesto(E.act[o], 'come'); } },
    colada: async (p, o, i, k) => { // la mentira que cuela se sabe al cobrar, y tiene premio
      chips(); if (G.tuto !== 3) { voz(`${X(p) ? X(o) ? `${n(o)} se la cuela a ${n(p)}` : '¡Ha colado!' : `¡${n(o)} te la ha colado!`} <b>+${mon(k)}</b><q>Era: ${sinPunto(cuento(i, G.S[i].t))}</q>`, 'nadie'); if (!pasan() && !(X(p) && X(o))) son[X(o) ? 'mal' : 'bien'](); }
      await vuelan(null, o, k); if (G.tuto !== 3) await espera(X(p) && X(o) ? 700 : 1500); voz('');
    },
    reveal: async (p, o, i, r) => {
      const A = E.act[p], B = E.act[o]; B.tic = false; A.animo = 'enfado'; B.animo = 'susto'; E.bote(A, .3); voz(`<span class="t">¡Mentira!</span>${X(p) ? cita(dice(p, 'acusa')) : ''}`, 'izq'); Musica.corta(); son.grito(G.P[p].ch); await espera(X(p) ? 1300 : 900); voz(''); B.papel.visible = false; son.sello();
      $('papel').innerHTML = `<div><p>${r.lie ? 'En realidad…' : `Hoy, en ${LA(i)}…`}</p><h2 style="margin:8px 0">${cuento(i, r.t)}</h2><hr><div class="t" style="font-size:58px">${mon(r.real)}</div><span class="s ${r.lie ? 'no' : ''}">${r.lie ? '¡Mentía!' : 'Era verdad'}</span></div>`; $('papel').hidden = false;
      await espera(X(p) && X(o) ? 2100 : 2900); $('papel').hidden = true; Musica.vuelve(); A.animo = r.lie ? 'feliz' : 'triste'; B.animo = r.lie ? 'triste' : 'feliz'; castiga(r.lie ? B : A, golpe());
      if (r.lie) { E.vuelo(`${nom(o).toUpperCase()} MIENTE`); noticia(4 + r.claim, o, `${nom(o)} mentía`, `Decía: «${trola(i, ultC)}» Era: «${cuento(i, r.t)}»`); } else noticia(3 + r.claim, p, `${nom(p)} acusa y patina`, `Gritó «¡Mentira!», pero era verdad: «${cuento(i, r.t)}»`);
      if (pasan()) son.bien(); else if (!X(o) || !X(p)) son[(p === yo) === r.lie ? 'bien' : 'mal']();
      voz(r.lie ? `${X(o) ? n(o) + ' paga' : 'Pagas'} ${mon(r.claim)}${cita(dice(o, 'excusa'))}` : `${X(p) ? n(p) + ' paga' : 'Pagas'} ${mon(r.claim + M.SOBRA)}: el precio y ${M.SOBRA} por acusar${cita(dice(o, 'digno'), o)}`, 'nadie'); await espera(600);
    },
    money: async (a, b, k) => { await vuelan(a, b, k); await espera(450); },
    give: async (p, o, i, cambio) => { E.finDuelo(); E.cascara(i, false); E.tienda(i, true); E.mirar('tienda', i); son.mal(); voz(`${X(p) ? 'A ' + n(p) + ' no le' : 'No te'} llega. ${X(o) ? n(o) + ' se queda' : 'Te quedas'} ${tu(i, X(p) ? 'su' : 'tu')} ${cambio ? `y ${X(o) ? 'devuelve' : 'devuelves'} ${mon(cambio)}` : 'y en paz'}.`, 'nadie'); await espera(2500); voz(''); },
    out: async (p, o) => { chips(); son.mal(); voz(X(p) ? `${n(p)} se queda sin nada. Volverá como fantasma.` : 'Te has quedado sin nada. Ahora eres un fantasma.', 'nadie'); E.muere(p); await espera(2300); },
    endDuel: async p => { await espera(500); voz(''); E.finDuelo(); chips(); if (Red.atrasado()) return; if (G.tuto === 3) await velo('<h2>Así se juega</h2><p>Te cuentan qué venden hoy y te piden un precio. Tú pagas o gritas «¡Mentira!».</p><p>La próxima vez venderán otra cosa, así que fíjate siempre en su gesto.</p><button class="go" data-v="1">Entendido</button>'); if (G.tuto === 2) await velo(`<h2>Mentir da dinero</h2>${ultC === 1 ? '<p>Has dicho la verdad y has cobrado 1. Con una mentira podías sacar 3.</p>' : ''}<p>Cada visita trae otro producto y otro precio, y solo tú sabes cuál es. Pero si te pillan a menudo, dejarán de creerte.</p><p>A las ${G.R === 6 ? 'seis' : 'doce'} rondas gana quien más tenga entre monedas y tiendas.</p><button class="go" data-v="1">¡A mentir!</button>`); },
    over: async R => {
      if (!Red.R) { saved = null; guarda(KEY, null); } if (!G.grupo) { prog.man ??= {}; G.P.forEach((q, b) => { if (b) prog.man[q.ch] = +(G.man[b][0]).toFixed(1); }); } const enRed = !!Red.R; Red.acaba(); opt.visto = true; guarda(OPT, opt); chips(); panel(''); voz(''); E.ponHora(1); E.podio(R); const pierdo = !pasan() && X(R[0]), remate = saca(pierdo ? 'pierde' : 'gana', GAGS[pierdo ? 'pierde' : 'gana']); son[pierdo ? 'mal' : 'bien'](); son.grito(G.P[R[0]].ch); await espera(3200); await premios(R); const titulo = titulos(), igual = M.total(G, R[0]) === M.total(G, R[1]);
      for (;;) { const v = await velo(`${!pasan() && X(R[0]) ? '<p class="over">PARTY OVER</p>' : ''}<h2>${X(R[0]) ? `Gana ${n(R[0])}` : '¡Has ganado!'}</h2><p style="text-align:center">${remate}</p>${igual ? '<p style="text-align:center">Empate: decide quien tiene más monedas sueltas.</p>' : ''}${R.map(p => `<div class="rk${X(p) ? '' : ' yo'}"><img src="${fotos[p]}" alt=""><span>${n(p)}${titulo[p] ? `<em>${titulo[p]}</em>` : ''}<small>${G.P[p].out ? 'Sin nada' : `${monedas(G.P[p].cash)} y ${M.mine(G, p).length === 1 ? '1 tienda' : M.mine(G, p).length + ' tiendas'}`}</small></span><b>${mon(M.total(G, p))}</b></div>`).join('')}${G.timo ? `<p class="timo"><b>${pasan() ? `Se la colaron a ${n(G.timo.p ?? 0)}.` : 'Te la colaron.'}</b> ${n(G.timo.o)} ${pasan() ? 'vendió' : 'te vendió'}: «${sinPunto(G.timo.a)}». Era: «${sinPunto(G.timo.b)}».</p>` : ''}<button class="go" data-v="1">Otra partida</button><div class="fila"><button data-v="2">Compartir</button><button data-v="0">Menú</button></div>`);
      if (v === '2') { await comparte(R, titulo); continue; }
      if (v === '1') enRed ? vestibulo() : G.grupo ? conAmigos(true) : nueva(); else menu(); return; }
    }
  };
  // una partida abandonada se queda esperando y no vuelve a tocar la pantalla
  return new Proxy(io, { get: (o, k) => async (...a) => { if (run !== cur) return new Promise(() => {}); const v = await o[k](...a); return run === cur ? v : new Promise(() => {}); } });
}
// Los modelos del colectivo se bajan justo antes de salir a escena
async function trae(L) {
  const falta = L.filter(c => !Gente.lista(c)); if (!falta.length) return; $('carga').textContent = 'Llamando a la gente'; $('carga').hidden = false;
  for (let k = 0; ; k++) try { await Gente.carga(falta); $('carga').hidden = true; return; } catch { if (k > 1) $('carga').textContent = 'Sin conexión. Sigo intentándolo.'; await new Promise(r => setTimeout(r, 700 * (k + 1))); }
}
function juega(g) { const L = g.P.map(q => q.ch); if (L.every(Gente.lista)) return empieza(g); const id = ++cur; trae(L).then(() => id === cur && empieza(g)); }
const hora = () => (Math.min(G.round, G.R || 12) - 1) / ((G.R || 12) - 1); // la primera ronda es de tarde y la última, noche cerrada
function empieza(g) { cola = Array.isArray(g.L) ? g.L : []; delete g.L; Red.repasa = cola.length; limite = 0; enPausa = false; congela(false); despierto(); yo = Red.R ? Red.R.yo : g.grupo ? -1 : 0; E.yo = yo; E.demo = false; $('velo').classList.remove('tapa', 'arriba'); G = g; tiene = null; fotos = G.P.map(q => q.gorro ? E.retrato(q.ch, q.gorro) : cara[q.ch]); const run = ++cur; salta = null; E.duelos = null; E.poner(G); E.ponHora(hora(), true); E.parado = false; P.cierra(); $('menu').hidden = true; $('velo').hidden = true; $('papel').hidden = true; $('top').hidden = $('bar').hidden = false; E.zona = null; mide(); chips(); E.mirar('sigue', Math.max(0, yo)); globalThis.partida = Red.R ? null : G; M.run(G, pantalla(run)); }
const semilla = () => (Date.now() ^ Math.random() * 2 ** 31) >>> 0, largo = () => opt.corta ? 6 : 12;
const nueva = () => { const g = M.create([{ ch: opt.ch, gorro: opt.gorro }], semilla(), !opt.visto, largo()); g.P.forEach((q, b) => { if (b) g.man[b][0] = Math.min(2.2, (prog.man?.[q.ch] || 0) * .6); }); const b = [1, 2, 3].sort((a, b) => g.man[b][0] - g.man[a][0])[0]; if (g.man[b][0] > 1.4 && !g.tuto) g.hola = b; juega(g); }; // los rivales recuerdan la partida anterior
// Dos a cuatro personas con un solo móvil; el resto de sitios los lleva la máquina
const inventa = () => `<div class="par"><button data-inv="1" aria-pressed="${opt.inv !== false}">Mentiras inventadas</button><button data-inv="0" aria-pressed="${opt.inv === false}">Las da el juego</button></div>`;
const caras = (L, on, no = []) => L.map(k => `<button data-ch="${k}" id="ch-${k}" class="${abierto(k) ? '' : 'cerrado'}" aria-label="${M.CHARS[k].name}${abierto(k) ? '' : ', por desbloquear'}" aria-pressed="${k === on}" ${no.includes(k) ? 'disabled' : ''}><img src="${cara[k]}" alt=""></button>`).join('');
const CASA12 = Object.keys(M.CHARS).filter(k => M.CHARS[k].col), VECINOS = Object.keys(M.CHARS).filter(k => !M.CHARS[k].col);
const eleccion = (on, no) => `<div class="cuad"><h2>Elige personaje</h2><div class="caras">${caras(CASA12, on, no)}</div><p class="nota">Los vecinos</p><div class="caras">${caras(VECINOS.filter(abierto), on, no)}</div><button data-a="atras">Volver</button></div>`;
function conAmigos(ya) {
  const K = CASA12; let cambia = null, L = (opt.gente || [{ ch: opt.ch, nick: '' }, { ch: K.find(c => c !== opt.ch), nick: '' }]).map(q => ({ ...q }));
  const limpia = t => t.replace(/[<>&"'`]/g, '').trim().slice(0, 10), sale = async () => { opt.gente = L; guarda(OPT, opt); $('velo').hidden = true; if (!await seguro()) return; if (!opt.visto) await aviso('duelo'); const v = {}, g = M.create(L.map(q => { let k = limpia(q.nick) || M.CHARS[q.ch].name; if (v[k.toLowerCase()]) k = k.slice(0, 8) + ' ' + (v[k.toLowerCase()] + 1); v[k.toLowerCase()] = (v[k.toLowerCase()] || 0) + 1; return { ch: q.ch, nick: k }; }), semilla(), false, largo()); g.inv = opt.inv !== false; juega(g); };
  if (ya) return sale();
  const pinta = () => { if (cambia != null) return $('velo').innerHTML = eleccion(L[cambia].ch, L.filter((q, k) => k !== +cambia).map(q => q.ch)); $('velo').innerHTML = `<div class="cuad"><h2>¿Quién juega?</h2><p style="text-align:center">Os pasáis un solo móvil. Los sitios libres los lleva la máquina.</p>${L.map((q, k) => `<div class="gente"><button data-c="${k}" aria-label="Cambiar personaje"><img src="${cara[q.ch]}" alt="${M.CHARS[q.ch].name}"></button><input data-n="${k}" maxlength="10" placeholder="${M.CHARS[q.ch].name}" aria-label="Nombre" autocomplete="off">${L.length > 2 ? `<button data-x="${k}" aria-label="Quitar">×</button>` : ''}</div>`).join('')}<p class="nota">Toca la cara para cambiar de personaje.</p>${inventa()}${L.length < 4 ? '<button data-a="mas">Añadir persona</button>' : ''}<button class="go" data-a="ya">Empezar</button><button data-a="no">Volver</button></div>`; $('velo').querySelectorAll('input').forEach(e => { e.value = L[e.dataset.n].nick; e.oninput = () => L[e.dataset.n].nick = e.value; }); };
  const libre = c => { let i = K.indexOf(c); do i = (i + 1) % K.length; while (L.some(q => q.ch === K[i])); return K[i]; };
  $('velo').hidden = false; pinta(); $('velo').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; nota(660, 0, .06); if (d.c) cambia = d.c; if (d.ch) { L[cambia].ch = d.ch; cambia = null; } if (d.a === 'atras') cambia = null; if (d.x) L.splice(d.x, 1); if (d.inv) opt.inv = d.inv === '1'; if (d.a === 'mas') L.push({ ch: libre(L.at(-1).ch), nick: '' }); if (d.a === 'ya') return sale(); if (d.a === 'no') { $('velo').hidden = true; return; } pinta(); };
}
// ---------- cada persona en su móvil ----------
const CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
// La invitación la manda la app, con el compartir del móvil: el enlace abre el juego ya dentro de la sala.
let copiado = '', repinta = null;
async function invita() { const c = Red.codigo, r = c && Red.invita ? await Red.invita(c) : ''; copiado = r === 'copied' ? 'Enlace copiado' : r === 'failed' ? 'Pasa el código' : ''; if (!Red.R) repinta?.(); }
const conectando = () => { $('velo').hidden = false; $('velo').classList.remove('arriba'); $('velo').innerHTML = '<div class="cuad"><h2>Conectando</h2></div>'; $('velo').onclick = null; };
async function entraEn(c, crea) {
  Red.id = opt.id ??= Math.random().toString(36).slice(2, 12); opt.sala = c; guarda(OPT, opt); conectando();
  if (!await Red.abre()) return enLinea('Ahora mismo no hay conexión para jugar en directo.');
  try { await Red.entra(c, { nick: opt.nick || M.CHARS[opt.ch].name, ch: opt.ch }, crea); } catch { return enLinea('No se ha podido entrar en la sala. Prueba otra vez.'); } vestibulo();
}
function enLinea(aviso = '') {
  $('velo').innerHTML = `<form class="cuad"><h2>Con amigos</h2>${aviso ? `<p class="nota mal">${aviso}</p>` : ''}<label>Tu nombre<input id="ln" maxlength="10" autocomplete="off" placeholder="${M.CHARS[opt.ch].name}"></label>${Red.hay ? `<button class="go" type="button" data-a="crea">Invitar a mis amigos<small>Quien toque el enlace entra directo</small></button><button class="oro" type="button" data-a="uno">Un solo móvil<small>Os lo vais pasando</small></button><label>¿Te han pasado un código?<input id="lc" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="ABCD"></label><button data-a="entra">Entrar</button>` : '<button class="go" type="button" data-a="uno">Un solo móvil<small>Os lo vais pasando</small></button>'}<button type="button" data-a="no">Volver</button></form>`; $('velo').hidden = false; $('velo').classList.add('arriba'); $('ln').value = opt.nick || ''; if ($('lc')) $('lc').value = opt.sala || '';
  const ve = crea => {
    const c = crea ? Array.from({ length: 4 }, () => alAzar([...CODIGO])).join('') : $('lc')?.value.toUpperCase().replace(/[^A-Z]/g, '') || ''; if (c.length !== 4) return enLinea('El código tiene cuatro letras.');
    opt.nick = limpia($('ln').value); if (crea) { Red.codigo = c; invita(); } entraEn(c, crea);
  };
  $('velo').firstChild.onsubmit = e => { e.preventDefault(); ve(false); }; $('velo').onclick = e => { const a = e.target.closest('button')?.dataset.a; if (a === 'crea') ve(true); if (a === 'uno') { $('velo').classList.remove('arriba'); conAmigos(); } if (a === 'no') { $('velo').hidden = true; $('velo').classList.remove('arriba'); } };
}
function vestibulo() { // lista de quien ha entrado; quien creó la sala da la salida
  $('velo').classList.remove('arriba'); $('velo').hidden = false; let antes = '', cambia = false;
  const pinta = e => { if (e === 'fin') { menu(); return enLinea('Se ha cortado la conexión.'); } if (Red.R) return; const L = Red.gente(), ya = Red.enMarcha(), h = !ya && Red.host && (L.length > 1 || !!L[0]?.h), clave = JSON.stringify([ya, cambia, copiado, L, h, opt.inv, opt.corta, Red.cola()]); if (clave === antes) return; antes = clave; if (cambia) return $('velo').innerHTML = eleccion(L.find(q => q.id === Red.id)?.ch, L.filter(q => q.id !== Red.id).map(q => q.ch));
    $('velo').innerHTML = `<div class="cuad"><h2>Sala ${Red.codigo}</h2><p style="text-align:center">${ya ? 'Hay una partida en marcha. Entras en la siguiente.' : Red.cola() && Red.aviso ? Red.aviso(Red.cola()) : h || L.length > 1 ? 'Podéis ser de dos a cuatro.' : 'Ya estás dentro. En cuanto tu amigo vuelva al juego, empezáis.'}</p>${L.map((q, k) => `<div class="gente"><button ${q.id === Red.id ? 'data-a="cara"' : 'disabled'}><img src="${cara[q.ch]}" alt="${M.CHARS[q.ch].name}"></button><b>${q.nick}${q.id === Red.id ? ' (tú)' : ''}</b>${k > 3 ? '<i>Espera</i>' : ''}</div>`).join('')}<p class="nota">Toca tu cara para cambiar de personaje.</p>${h && L.length < 2 ? '<p class="nota">¿No aparece nadie? Que vuelva a abrir el juego desde el enlace.</p>' : ''}${h ? inventa() + `<button class="go" data-a="ya" ${L.length < 2 ? 'disabled' : ''}>${L.length < 2 ? 'Falta alguien' : Red.cola() ? 'Salir de la cola' : 'Empezar'}</button>` : ya ? '' : '<p class="nota"><b>Empieza quien creó la sala.</b></p>'}${opt.visto ? '' : `<div class="primera">${AVISO.duelo}</div>`}${Red.invita && L.length < 4 ? `<button class="oro" data-a="invita">${copiado || 'Invitar'}</button>` : ''}<button data-a="no">Salir</button></div>`; };
  $('velo').onclick = e => { const b = e.target.closest('button'), d = b?.dataset; if (!d) return; nota(660, 0, .06); if (d.inv) { opt.inv = d.inv === '1'; guarda(OPT, opt); } if (d.a === 'invita') { invita(); return; } if (d.a === 'cara') cambia = true; if (d.a === 'atras') cambia = false; if (d.ch) { cambia = false; Red.soy({ ch: d.ch }); } if (d.a === 'no') { repinta = null; $('velo').hidden = true; return menu(); } if (d.a === 'ya' && !Red.enMarcha()) { const x = { s: semilla(), R: largo(), inv: opt.inv !== false }, b = lee('letra4.bromas'); if (b && new TextEncoder().encode(JSON.stringify(b)).length < 1500) x.b = b; if (Red.deja) { Red.suelta(); return pinta(); } if (!Red.turno) return Red.empieza(x); const s = Red.codigo; Red.deja = Red.turno(Math.min(4, Red.gente().length), c => { if (Red.R || Red.codigo !== s) return; if (c) { Red.soy({ q: c }); pinta(); return; } if (Red.gente().length < 2) { Red.suelta(); return pinta(); } Red.soy({ q: null }); Red.empieza(x); }); return; } pinta(); };
  repinta = pinta; Red.al(pinta, g => { repinta = null; ponBromas(g.b); const u = M.create(g.P.map(q => ({ ch: q.c, nick: limpia(q.n) || M.CHARS[q.c].name })), g.s >>> 0, false, g.R); u.inv = !!g.inv; juega(u); }); pinta();
}

// ---------- editor de bromas ----------
function editaBromas() {
  const b = lee('letra4.bromas') || {}, T = b.tiendas ||= {}; let i = '3';
  const guardaT = () => { const v = k => $('velo').querySelector(`[data-k="${k}"]`), t = { n: limpia(v('n').value, 18), a: v('a').value || undefined, h: [0, 1, 2].map(c => lineas(v('h' + c).value, 4, 60)) }; if (t.n || t.h.some(x => x.length)) T[i] = t; else delete T[i]; };
  const tiendaHtml = () => `<label>Nombre<input data-k="n" maxlength="18" placeholder="${BASE.S[i]}"></label><label>Cómo se dice<select data-k="a"><option value="">Que lo adivine el juego</option><option value="la">Caes en la…</option><option value="el">Caes en el…</option><option value="no">Caes en… (sin artículo)</option></select></label>${['Cuando vale poco', 'Cuando es normal', 'Cuando es carísimo'].map((t, c) => `<label>${t}<textarea data-k="h${c}" rows="2" maxlength="250" placeholder="${BASE.H[i][c][0]}"></textarea></label>`).join('')}`;
  const llena = () => { $('unaTienda').innerHTML = tiendaHtml(); const t = T[i] || { n: '', h: [[], [], []] }; $('velo').querySelector('[data-k=n]').value = t.n || ''; $('velo').querySelector('[data-k=a]').value = t.a || ''; [0, 1, 2].forEach(c => $('velo').querySelector(`[data-k=h${c}]`).value = (t.h?.[c] || []).join('\n')); };
  $('velo').innerHTML = `<div class="cuad bromas"><h2>Vuestras bromas</h2><p>Una por línea. Saldrán mezcladas con las del juego.</p>${CAMPOS.map(([k, t, e]) => `<label>${t}<textarea data-f="${k}" rows="2" maxlength="500" placeholder="${e}"></textarea></label>`).join('')}<h2>Vuestras tiendas</h2><label>Tienda<select id="queTienda">${Object.keys(BASE.H).map(k => `<option value="${k}">${BASE.S[k]}</option>`).join('')}</select></label><div id="unaTienda" class="bromas"></div><button class="go" data-a="si">Guardar</button><button data-a="no">Volver sin guardar</button></div>`; $('velo').hidden = false;
  CAMPOS.forEach(([k]) => $('velo').querySelector(`[data-f=${k}]`).value = (b[k] || []).join('\n')); $('queTienda').value = i; llena(); $('queTienda').onchange = e => { guardaT(); i = e.target.value; llena(); };
  $('velo').onclick = e => { const a = e.target.closest('button')?.dataset.a; if (!a) return; if (a === 'si') { guardaT(); CAMPOS.forEach(([k]) => b[k] = lineas($('velo').querySelector(`[data-f=${k}]`).value, 8, k === 'pancartas' ? 28 : 60)); guarda('letra4.bromas', b); ponBromas(b); son.casa(); } $('velo').hidden = true; };
}

// ---------- imagen del final ----------
async function lamina(R, titulo) {
  const c = document.createElement('canvas'), W = c.width = 1080, A = c.height = 1350, x = c.getContext('2d'), T = (t, X0, y, px, col = INK, al = 'center', f = 'Anton', max = 980) => { x.font = `${f === 'system-ui' ? '900 ' : ''}${px}px ${f},sans-serif`; x.textAlign = al; x.fillStyle = col; x.fillText(t, X0, y, max); };
  const caja = (X0, y, w, h, r, col) => { x.beginPath(); x.moveTo(X0 + r, y); x.arcTo(X0 + w, y, X0 + w, y + h, r); x.arcTo(X0 + w, y + h, X0, y + h, r); x.arcTo(X0, y + h, X0, y, r); x.arcTo(X0, y, X0 + w, y, r); x.closePath(); x.fillStyle = col; x.fill(); x.lineWidth = 9; x.strokeStyle = INK; x.stroke(); };
  const g = x.createLinearGradient(0, 0, 0, A); g.addColorStop(0, '#07181f'); g.addColorStop(1, '#17404d'); x.fillStyle = g; x.fillRect(0, 0, W, A); for (let k = 0; k < 70; k++) { x.save(); x.translate((k * 397) % W, (k * 211) % 620); x.rotate(k); x.fillStyle = CONFETI[k % 6]; x.fillRect(-9, -6, 18, 12); x.restore(); }
  x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = 1; x.font = '128px Anton,sans-serif'; x.textAlign = 'center'; T('LETRA PEQUEÑA', W / 2 + 6, 156, 128, '#ff5d73'); T('LETRA PEQUEÑA', W / 2, 150, 128, '#f7f4dc');
  const im = await Promise.all(R.map(p => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = fotos[p]; })));
  const foto = (k, X0, y, t) => { caja(X0, y, t, t, t * .18, '#fff'); if (im[k]) { x.save(); x.clip(); x.drawImage(im[k], X0, y, t, t); x.restore(); x.stroke(); } };
  const nm = p => pasan() || X(p) ? M.name(G, p) : opt.nick || M.name(G, p); foto(0, 370, 200, 340); caja(190, 505, 700, 142, 14, '#d9ff6b'); T(`Gana ${nm(R[0])}`, W / 2, 574, 62, INK, 'center', 'Anton', 640); T(`${M.total(G, R[0])} monedas${titulo[R[0]] ? ' · ' + titulo[R[0]] : ''}`, W / 2, 624, 34, INK, 'center', 'system-ui', 640);
  R.slice(1).forEach((p, j) => { const y = 680 + j * 128; caja(90, y, 900, 112, 30, '#fffbe9'); foto(j + 1, 104, y + 11, 90); T(nm(p), 222, titulo[p] ? y + 52 : y + 70, 42, INK, 'left', 'Anton', 560); if (titulo[p]) T(titulo[p], 222, y + 92, 31, '#c22a20', 'left', 'system-ui', 560); T(M.total(G, p), 950, y + 74, 56, INK, 'right'); });
  if (G.timo) { caja(60, 1085, 960, 205, 34, '#fff'); T('La trola de la partida', W / 2, 1136, 38, '#e2382b'); const deVoz = G.timo.a === 'algo que ya nadie sabe repetir', pal = (deVoz ? `Coló de viva voz esto: «${G.timo.b}»` : `«${G.timo.a}»`).split(' '), L = ['']; x.font = '900 38px system-ui,sans-serif'; for (const w of pal) { const t = (L.at(-1) + ' ' + w).trim(); if (x.measureText(t).width > 880) L.push(w); else L[L.length - 1] = t; } L.slice(0, 2).forEach((t, k) => T(t, W / 2, 1186 + k * 42, 38, INK, 'center', 'system-ui')); T(`${nm(G.timo.o)} a ${nm(G.timo.p ?? 0)}, por ${monedas(G.timo.k)}`, W / 2, 1270, 28, '#6b5a6e', 'center', 'system-ui'); } else T('Aquí miente hasta el perro', W / 2, 1200, 54, '#fff');
  return c;
}
let descargas = null; globalThis.claude?.use?.('downloads').then(d => descargas = d).catch(() => {});
async function comparte(R, titulo) {
  const c = await lamina(R, titulo), url = c.toDataURL('image/png'), B = atob(url.split(',')[1]), u = new Uint8Array(B.length); for (let i = 0; i < B.length; i++) u[i] = B.charCodeAt(i); const f = new File([u], 'letra-pequena.png', { type: 'image/png' });
  let puede = false; try { puede = !!navigator.canShare?.({ files: [f] }); } catch {} let nota2 = 'Mantén el dedo sobre la imagen para guardarla o enviarla.';
  for (;;) { const v = await velo(`<img class="lamina" src="${url}" alt="Resultado de la partida"><p class="nota">${nota2}</p>${puede ? '<button class="go" data-v="1">Compartir</button>' : ''}${descargas ? '<button data-v="2">Guardar</button>' : ''}<button data-v="0">Volver</button>`); if (v === '0') return;
    try { if (v === '1') await navigator.share({ files: [f] }); else await descargas.save({ filename: 'letra-pequena.png', data: f }); } catch (e) { if (e?.name !== 'AbortError') { if (v === '1') puede = false; nota2 = 'Aquí no se ha podido. Mantén el dedo sobre la imagen para guardarla.'; } } }
}
let fuera = null;
const sigue = () => juega(structuredClone(saved));
async function seguro() { // empezar otra borra la que hay a medias: se pregunta
  if (!saved) return true; const v = await velo(`<h2>Tienes una partida a medias</h2><p style="text-align:center">Vas por la ronda ${Math.min(saved.round, saved.R || 12)} de ${saved.R || 12}. Si empiezas otra, se pierde.</p><button class="go" data-v="s">Seguir la que tengo</button><button data-v="1">Empezar otra</button><button data-v="0" data-a="no">Volver</button>`);
  if (v === 's') sigue(); return v === '1';
}
const deRondas = async corta => { if (!await seguro()) return; opt.corta = corta; guarda(OPT, opt); nueva(); };
const P = Portada({
  titulo: 'Letra pequeña', arte: 'portada-v2.webp', acento: '#d9ff6b', salir: () => fuera, amigo: () => Red.hay ? () => enLinea() : null,
  // Con una partida a medias, lo primero es seguirla
  actual: () => saved ? 'seguir' : opt.corta ? 'corta' : 'larga',
  carteles: () => [saved && ['seguir', 'SEGUIR', 'Tu partida a medias', sigue], ['larga', 'NORMAL', 'Doce rondas', () => deRondas(false)], ['corta', 'CORTA', 'Seis rondas', () => deRondas(true)], Red.hay && ['amigos', 'CON AMIGOS', 'Cada uno en su móvil', () => enLinea()]].filter(Boolean).map(([id, n, q, ir]) => ({ id, n, q, ir, img: `/arcade/modos/letra-${id}.webp`, at: '50% 85%' })),
  rotulo: () => saved ? 'SEGUIR' : 'JUGAR AHORA', jugar: () => saved ? sigue() : nueva(),
  lado: () => [{ t: 'PERSONAJE', f: () => { P.cierra(); E.parado = false; $('menu').hidden = false; E.pie = $('menu').querySelector('.cuad').offsetHeight - 110; eligeCh(); } }, { t: 'RETOS', f: () => vitrina() }],
  mas: () => [{ t: 'Cómo se juega', f: () => reglas() }, { t: 'Vuestras bromas', f: () => editaBromas() }, { t: opt.mudo ? 'Poner sonido' : 'Quitar sonido', sigue: true, f: () => { opt.mudo = !opt.mudo; guarda(OPT, opt); musica(); } }, { t: opt.sinMusica ? 'Poner música' : 'Quitar música', sigue: true, f: () => { opt.sinMusica = !opt.sinMusica; guarda(OPT, opt); musica(); } }]
});
function menu() {
  cola = []; Red.repasa = limite = 0; enPausa = false; congela(false); relojes.clear(); Musica.vuelve(); cur++; salta = null; G = null; voz(''); panel(''); E.duelos = null; $('top').hidden = $('bar').hidden = $('velo').hidden = $('papel').hidden = true; $('velo').hidden = $('menu').hidden = true;
  const lista = [...new Set([opt.ch, ...CASA12, ...VECINOS])].filter(Gente.lista).slice(0, 4), demo = M.create(lista.map(ch => ({ ch, gorro: ch === opt.ch ? opt.gorro : undefined })), 77); $('velo').classList.remove('tapa'); let k = 0; demo.S.forEach((x, i) => { if (M.SHOPS[i]) { x.o = k++ % 4; x.f = 1 + (k * 5 % 3); } }); demo.P.forEach((q, p) => q.pos = p * 5 + 1); E.demo = true; yo = E.yo = 0; if (Red.codigo) { Red.sal(); Red.codigo = ''; ponBromas(lee('letra4.bromas')); } E.poner(demo); E.vuelo('MIENTE CON ESTILO'); E.ponHora(.5, true); E.T.forEach(t => t && (t.userData.cartel.visible = false)); E.mirar('menu');
  E.parado = true; P.abre(); // la portada lo tapa todo: el pueblo no se dibuja
}
let vecinos = !CASA12.includes(opt.ch);
const eligeCh = () => { $('quien').innerHTML = caras(vecinos ? VECINOS : CASA12, opt.ch); $('quien').className = 'caras' + (vecinos ? ' ocho' : ''); $('ficha').innerHTML = `<b>${M.CHARS[opt.ch].name}</b><span>De rival, cuando miente ${M.CHARS[opt.ch].tic}</span><button data-a="vecinos">${vecinos ? 'Colectivo' : 'Vecinos'}</button>`; };
$('quien').onclick = e => { const b = e.target.closest('button'); if (b && !abierto(b.dataset.ch)) return vitrina(); if (b) { opt.ch = b.dataset.ch; guarda(OPT, opt); eligeCh(); nota(660, 0, .06); } };
$('ficha').onclick = e => { if (e.target.closest('button')) { vecinos = !vecinos; eligeCh(); nota(660, 0, .06); } };
$('listo').onclick = menu;
const reglas = () => velo(`<h2>Cómo se juega</h2>${['<b>Gana quien más tenga</b> entre monedas y tiendas al acabar las 12 rondas, o las 6 en CORTA. La corona marca quién va primero.', `Compra tiendas por ${M.PRICE}. Cada piso añade ${M.FLOOR} a lo que valen, y cobran más.`, 'Cada vez que alguien cae en una tienda, cambian el producto y el precio. Solo el dueño sabe la verdad, y puede contar otra historia. Quien cae paga o grita «¡Mentira!».', `Si te pillan mintiendo, pagas tú lo que pedías. Si era verdad, quien acusó paga el precio y ${M.SOBRA} más. Si cuela, cobras y te llevas ${M.PROPINA} de premio.`, 'Las mentiras se acaban sabiendo: cuantas más lleves, menos te creen.', 'Los que miran opinan: cuela o huele a trola. Pueden aconsejar mal a propósito. Si se destapa, acertar da 1 moneda y fallar la quita.', `Cada turno puedes hacer una trampa: una jugarreta, la lleves o no, o trucar los dados. Si te pillan, pagas ${M.MULTA} y vas al calabozo. Quien acusa y falla paga ${M.MULTA}.`, 'El poli patrulla cada ronda y detiene a los buscados. En la salida te libras, cobras y robas carta.', `Si no te llega para pagar, das tiendas. Sin nada, te vuelves fantasma: roba ${M.ALMA} monedas a sustos y resucitas.`, 'De vez en cuando el periódico anuncia un suceso que cambia la ronda siguiente.'].map((t, k) => `<div class="regla"><b>${k + 1}</b><p>${t}</p></div>`).join('')}<button data-v="c">Ver las jugarretas</button><button class="go" data-v="1">Entendido</button>`).then(v => { if (v === 'c') return velo(`<h2>Jugarretas</h2>${Object.entries(M.CARTAS).map(([k, c]) => `<div class="regla"><img src="${cara[k]}" alt=""><p><b>${c.name}.</b> ${c.que}</p></div>`).join('')}<button class="go" data-v="1">Entendido</button>`); });
$('pausa').onclick = async () => {
  const run = cur, enSala = !!Red.R; enPausa = true; congela(true);
  for (;;) {
    const v = await velo(`<h2>${enSala ? 'Menú' : 'Pausa'}</h2>${enSala ? '<p style="text-align:center">La partida sigue para todos.</p>' : ''}<button class="go" data-v="s">Seguir</button><button data-v="r">Cómo se juega</button><button data-v="l">Tiempo para acusar: ${opt.lento ? 'largo' : 'normal'}</button><button data-v="m">${opt.mudo ? 'Poner sonido' : 'Quitar sonido'}</button><button data-v="t">${opt.sinMusica ? 'Poner música' : 'Quitar música'}</button><button data-v="x">${enSala ? 'Salir de la sala' : 'Salir al menú'}</button>`);
    if (run !== cur) return;
    if (v === 'r') await reglas(); else if (v === 'x') { if (!enSala || await velo('<h2>¿Salir de la sala?</h2><p style="text-align:center">La máquina jugará por ti. Puedes volver con el mismo código.</p><button class="go" data-v="n">Quedarme</button><button data-v="x">Salir</button>') === 'x') return menu(); }
    else if (v === 's') break; else { const k = { l: 'lento', m: 'mudo', t: 'sinMusica' }[v]; opt[k] = !opt[k]; guarda(OPT, opt); musica(); }
    if (run !== cur) return;
  }
  enPausa = false; congela(false);
};
// Al actualizarse la página se vuelve a la partida abierta.
window.claude?.hot?.snapshot?.(() => ({ game: G && !G.over ? saved : null }));
let montado; const listo = new Promise(r => montado = r), boot = async d => { await Promise.race([Gente.carga([...new Set([opt.ch, ...CASA12])].slice(0, 4)).catch(() => {}), new Promise(r => setTimeout(r, 9000))]); menu(); $('carga').hidden = true; montado(); if (d?.game) juega(d.game); }; globalThis.E = E;
// Lo que presta la app: el canal para las salas, la salida a la biblioteca y el botón de invitar.
globalThis.letra = {
  conecta(abre, salir, invita, codigo, turno, aviso) {
    Red.presta(abre && Sala(abre)); Red.hay = !!abre; Red.invita = invita; Red.turno = turno || null; Red.aviso = aviso; fuera = salir; P.pinta();
    descargas ??= { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } };
    codigo = codigo.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); if (codigo.length === 4 && abre) listo.then(() => entraEn(codigo, false));
  },
  atras() { // el botón de atrás del móvil, un paso cada vez; false: volver a la biblioteca
    const v = !$('velo').hidden, no = $('velo').querySelector('form button[type=button]:last-child,[data-a=no],[data-a=atras]');
    if (!G) { if (!v) { if (P.abierta) return P.atras(); menu(); return true; } if (no) no.click(); else $('velo').hidden = true; return true; }
    if (!v) $('pausa').click(); else if (no) no.click(); else if ($('velo').classList.contains('tapa')) return true; // el móvil está cambiando de manos
    else if (!G.over && $('velo').querySelector('.go[data-v]')) $('velo').querySelector('.go[data-v]').click(); else menu();
    return true;
  }
};
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
})();
