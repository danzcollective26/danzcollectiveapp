// Sonido. Los golpes se fabrican aquí, con energía entre 700 Hz y 4 kHz para que se oigan en el altavoz de un móvil.
const SR = 32000, TAU = Math.PI * 2;
let ac = null, master, hits, music, rollG, rollF, muted = false; const bank = {}, voices = [];
const blank = (sec) => new Float32Array(Math.ceil(sec * SR));
const ring = (o, at, f, tau, amp) => { for (let i = (at * SR) | 0, n = 0; i < o.length && n < tau * 7 * SR; i++, n++) o[i] += amp * Math.exp(-n / SR / tau) * Math.sin((TAU * f * n) / SR); };
const hiss = (o, at, len, amp, lo = 0, hi = 1) => { let a = 0, b = 0; for (let i = (at * SR) | 0, n = 0; i < o.length && n < len * 6 * SR; i++, n++) { const w = Math.random() * 2 - 1; a += (w - a) * hi; b += (a - b) * lo; o[i] += amp * Math.exp(-n / SR / len) * (a - b); } }; // ruido entre dos cortes
const pluck = (o, at, f, amp, dur = 1.1) => { const N = Math.round(SR / f), l = Float32Array.from({ length: N }, () => Math.random() * 2 - 1); let j = 0; for (let i = (at * SR) | 0, n = 0; i < o.length && n < dur * SR; i++, n++) { const k = (j + 1) % N; o[i] += l[j] * amp * Math.min(1, n / 40); l[j] = (l[j] + l[k]) * 0.4972; j = k; } };
const clap = (o, at, amp) => { for (const d of [0, 0.007, 0.015]) hiss(o, at + d, 0.012, amp, 0.12, 0.6); };
const kick = (o, t, v) => { let p = 0; const a = (t * SR) | 0; for (let i = 0; i < 0.36 * SR && a + i < o.length; i++) { const q = i / SR; p += (TAU * (46 + 150 * Math.exp(-q * 34))) / SR; o[a + i] += v * Math.sin(p) * Math.exp(-q * 9); } };
const stab = (o, t, c, len, v) => { const a = (t * SR) | 0; for (const f of c) for (const d of [0.996, 1.004]) { let y = 0; for (let i = 0; i < (len + 0.1) * SR && a + i < o.length; i++) { const q = i / SR, x = 2 * ((f * d * q) % 1) - 1; y += (x - y) * (0.09 + 0.3 * Math.exp(-q * 14)); o[a + i] += v * 0.55 * y * Math.min(1, q * 200) * (q < len ? 1 : Math.exp((len - q) * 40)); } } };
const make = {
  golpe: (k) => { const o = blank(0.16), q = 0.92 + k * 0.045; hiss(o, 0, 0.0025, 0.9, 0.3, 0.9); ring(o, 0, 700 * q, 0.013, 0.7); ring(o, 0, 1150 * q, 0.010, 0.5); ring(o, 0, 2650 * q, 0.005, 0.35); ring(o, 0, 190, 0.018, 0.5); return o; },
  banda: (k) => { const o = blank(0.16), q = 0.94 + k * 0.03; hiss(o, 0, 0.002, 0.6, 0.2, 0.7); ring(o, 0, 450 * q, 0.016, 0.7); ring(o, 0, 910 * q, 0.012, 0.6); ring(o, 0, 1720 * q, 0.006, 0.3); return o; },
  poste: () => { const o = blank(0.6); hiss(o, 0, 0.002, 0.6, 0.3, 0.9); for (const [f, a] of [[1900, 0.5], [3120, 0.4], [4710, 0.2]]) ring(o, 0, f, 0.11, a); return o; },
  gol: () => { const o = blank(0.9); [0, 0.13, 0.23, 0.31, 0.37, 0.42].forEach((t, i) => { const a = 0.75 ** i, q = 1 + i * 0.05; hiss(o, t, 0.004, 0.7 * a, 0.1, 0.6); ring(o, t, 360 * q, 0.05, 0.6 * a); ring(o, t, 640 * q, 0.04, 0.6 * a); ring(o, t, 930 * q, 0.03, 0.5 * a); ring(o, t, 1850 * q, 0.01, 0.25 * a); }); hiss(o, 0.4, 0.09, 0.12, 0.08, 0.3); return o; },
  pisa: () => { const o = blank(0.08); ring(o, 0, 520, 0.008, 0.6); hiss(o, 0, 0.004, 0.3, 0.1, 0.5); return o; },
  canon: () => { const o = blank(0.9); for (let i = 0; i < 0.22 * SR; i++) o[i] += (Math.random() * 2 - 1) * 0.35 * (i / (0.22 * SR)) ** 2; hiss(o, 0.22, 0.12, 1.4, 0.01, 0.35); for (const [f, t] of [[95, 0.16], [210, 0.1], [520, 0.05]]) ring(o, 0.22, f, t, 0.7); return o; },
  efecto: () => { const o = blank(0.65); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / o.length; p += (TAU * (600 + 1200 * t * t + 45 * Math.sin(t * 60))) / SR; o[i] = 0.5 * Math.sin(p) * Math.sin(Math.PI * t); } return o; },
  banda2: () => { const o = blank(0.5); for (const [t, f] of [[0, 480], [0.13, 700], [0.25, 960]]) { hiss(o, t, 0.004, 0.7, 0.1, 0.6); ring(o, t, f, 0.03, 0.8); ring(o, t, f * 2.1, 0.012, 0.4); } return o; },
  colocado: () => { const o = blank(0.6); hiss(o, 0, 0.003, 0.7, 0.2, 0.8); for (const [f, t] of [[1320, 0.12], [1980, 0.1], [2640, 0.06]]) ring(o, 0.05, f, t, 0.4); return o; },
  latigazo: () => { const o = blank(0.5); for (let i = 0; i < 0.1 * SR; i++) o[i] += (Math.random() * 2 - 1) * 0.4 * (i / (0.1 * SR)) ** 3; hiss(o, 0.1, 0.02, 1.5, 0.25, 0.95); ring(o, 0.1, 1900, 0.02, 0.6); ring(o, 0.1, 820, 0.03, 0.5); return o; },
  vaselina: () => { const o = blank(0.6); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / o.length; p += (TAU * (420 + 520 * Math.sin(Math.PI * t))) / SR; o[i] = 0.5 * Math.sin(p) * Math.sin(Math.PI * t) ** 1.5; } return o; },
  // Sintonías de sala: bombo a negras y acordes de sintetizador
  gana: () => { const o = blank(3.6); for (let k = 0; k < 8; k++) { kick(o, k * 0.45, 0.9); if (k < 7) hiss(o, k * 0.45 + 0.225, 0.03, 0.35, 0.6, 0.98); } [[220, 262, 330, 392], [175, 220, 262, 330], [262, 330, 392, 494], [196, 247, 294, 392]].forEach((c, i) => { for (const q of [0, 0.34, 0.56]) stab(o, i * 0.9 + q, c, i === 3 && q > 0.5 ? 0.9 : 0.16, 0.16); }); return o; },
  pierde: () => { const o = blank(1.8); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / o.length; p += (TAU * 330 * (1 - t) ** 1.7) / SR; o[i] = 0.35 * (2 * ((p / TAU) % 1) - 1) * (1 - t) ** 0.6; } return o; }, // alguien ha parado el plato
  rasgueo: () => { const o = blank(1.7); for (let i = 0; i < 0.8 * SR; i++) o[i] += (Math.random() * 2 - 1) * 0.3 * (i / (0.8 * SR)) ** 2; kick(o, 0.82, 1); stab(o, 0.82, [220, 262, 330, 440], 0.6, 0.2); return o; },
  marron: () => { const o = blank(1.1); for (const [t, l] of [[0, 0.16], [0.2, 0.16], [0.4, 0.55]]) for (const f of [233, 294, 349]) for (let i = 0; i < l * SR; i++) { const q = i / SR; o[((t * SR) | 0) + i] += 0.13 * (2 * ((f * q) % 1) - 1) * Math.min(1, q * 90) * Math.min(1, (l - q) * 30); } return o; }, // bocina
  // Público, barra que corre, moneda y vaso: también fabricados, sin archivos de sonido
  aplauso: () => { const o = blank(2.6); for (let i = 0; i < 420; i++) { const t = 2.3 * Math.random() ** 1.3, v = Math.min(1, t * 7 + 0.3) * (1 - t / 2.5) ** 0.8; hiss(o, t, 0.006 + Math.random() * 0.007, (0.15 + Math.random() * 0.4) * v, 0.08 + Math.random() * 0.12, 0.35 + Math.random() * 0.4); } for (let i = 0, y = 0, z = 0; i < o.length; i++) { const q = i / o.length; y += (Math.random() * 2 - 1 - y) * 0.16; z += (y - z) * 0.05; o[i] += (y - z) * 0.55 * Math.sin(Math.PI * Math.min(1, q * 1.6)) * (1 - q); } return o; },
  barra: () => { const o = blank(0.24); for (let i = 0, y = 0, z = 0; i < o.length; i++) { const q = i / o.length; y += (Math.random() * 2 - 1 - y) * 0.4; z += (y - z) * 0.12; o[i] = (y - z) * 0.5 * Math.sin(Math.PI * q); } ring(o, 0.17, 1450, 0.012, 0.35); ring(o, 0.17, 2300, 0.008, 0.2); return o; },
  moneda: () => { const o = blank(1); for (const [t, v] of [[0, 1], [0.11, 0.6], [0.19, 0.45], [0.25, 0.3], [0.29, 0.2]]) { hiss(o, t, 0.0015, 0.5 * v, 0.4, 0.95); for (const [f, a, d] of [[3150, 0.5, 0.09], [4820, 0.4, 0.07], [6900, 0.2, 0.04]]) ring(o, t, f * (1 + t * 0.03), d, a * v); } return o; },
  vaso: () => { const o = blank(0.8); hiss(o, 0, 0.002, 0.5, 0.4, 0.95); for (const [f, a, d] of [[2090, 0.6, 0.12], [3370, 0.35, 0.08], [5240, 0.2, 0.05]]) ring(o, 0, f, d, a); for (const [f, a, d] of [[2310, 0.3, 0.1], [3710, 0.2, 0.06]]) ring(o, 0.07, f, d, a); return o; },
  bombo: () => { const o = blank(0.5); kick(o, 0, 1); return o; },
};
function put(name, data) { const b = ac.createBuffer(1, data.length, SR); let top = 0; for (const v of data) top = Math.max(top, Math.abs(v)); const g = b.getChannelData(0); for (let i = 0; i < data.length; i++) g[i] = (data[i] / (top || 1)) * 0.9; (bank[name] ??= []).push(b); }
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; } // en iOS puede quedar «interrupted» tras una llamada
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.12;
  master = ac.createGain(); master.gain.value = muted ? 0 : 1; hits = ac.createGain(); music = ac.createGain(); music.gain.value = 0.6; hits.connect(master); music.connect(master); master.connect(lim).connect(ac.destination);
  const n = ac.createBuffer(1, SR * 2, SR), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; // rodadura
  const s = ac.createBufferSource(); s.buffer = n; s.loop = true; rollF = ac.createBiquadFilter(); rollF.type = 'bandpass'; rollF.Q.value = 1.1; rollG = ac.createGain(); rollG.gain.value = 0; s.connect(rollF).connect(rollG).connect(master); s.start();
  const jobs = Object.entries(make).flatMap(([k, f]) => (k === 'golpe' || k === 'banda' ? [0, 1, 2, 3, 4] : [0]).map((i) => () => put(k, f(i)))); (function next() { const j = jobs.shift(); if (j) { j(); setTimeout(next, 0); } })();
}
let prev = null;
export function play(name, vol = 1, rate = 1, tone = 1) { // tone: 0..1, lo brillante que suena (un golpe flojo suena apagado)
  const l = bank[name]; if (!ac || muted || !l || !Number.isFinite(vol + rate)) return; let b = l[(Math.random() * l.length) | 0]; if (b === prev && l.length > 1) b = l[(l.indexOf(b) + 1) % l.length]; prev = b;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); g.gain.value = vol; let end = s;
  if (tone < 1) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500 + 7500 * tone; s.connect(f); end = f; }
  end.connect(g).connect(name === 'gana' || name === 'pierde' || name === 'rasgueo' || name === 'marron' ? music : hits); s.start(); voices.push(s); if (voices.length > 14) { try { voices.shift().stop(); } catch {} } s.onended = () => { const i = voices.indexOf(s); if (i >= 0) voices.splice(i, 1); };
}
export function roll(v, ball) { // ball: cork | fast | undefined
  if (!ac || !rollG) return; const t = ac.currentTime, k = ball === 'cork' ? 0.7 : ball === 'fast' ? 1.3 : 1; rollF.frequency.setTargetAtTime((380 + 420 * v) * k, t, 0.04); rollG.gain.setTargetAtTime(v > 0.05 ? 0.16 * Math.min(1, v / 5) ** 0.7 : 0, t, 0.04);
}
export function mute(m) { muted = m; if (ac) master.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, 0.02); }
