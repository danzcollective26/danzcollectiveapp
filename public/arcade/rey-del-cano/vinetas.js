// Viñetas de tebeo de la historia: se dibujan con los propios muñecos y se pasan tocando.
const FONDOS = {
  barrio: (x, w, h) => { x.fillStyle = '#f0a35c'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9583f'; x.fillRect(0, h * .2, w, h); x.strokeStyle = '#a8432f'; x.lineWidth = 3; for (let y = h * .2, n = 0; y < h; y += 22, n++) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); for (let q = n % 2 ? 0 : 26; q < w; q += 52) { x.moveTo(q, y); x.lineTo(q, y + 22); } x.stroke(); } },
  estadio: (x, w, h) => { x.fillStyle = '#4db4e8'; x.fillRect(0, 0, w, h); x.fillStyle = '#2b4f9e'; x.fillRect(0, h * .3, w, h * .45); const c = ['#ffd21f', '#ff3d6e', '#fff', '#22b573']; for (let i = 0; i < 190; i++) { x.fillStyle = c[i % 4]; x.beginPath(); x.arc((i * 53) % w, h * .34 + (i * 29) % (h * .4), 6, 0, 7); x.fill(); } x.fillStyle = '#3f9e57'; x.fillRect(0, h * .76, w, h); },
  zoo: (x, w, h) => { x.fillStyle = '#ffd98a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#2f8f5b' : '#1f7048'; x.beginPath(); x.ellipse(i * w / 12, h * (i % 3 ? .3 : .16), 48, 34, i, 0, 7); x.fill(); } x.fillStyle = '#5b3f2a'; for (let q = 14; q < w; q += 62) x.fillRect(q, 0, 9, h); x.fillStyle = '#6fae4a'; x.fillRect(0, h * .84, w, h); },
  noche: (x, w, h) => { x.fillStyle = '#2a2458'; x.fillRect(0, 0, w, h); x.fillStyle = '#f7efc0'; x.beginPath(); x.arc(w * .78, h * .24, 38, 0, 7); x.fill(); x.fillStyle = '#17122b'; for (let i = 0; i < 7; i++) x.fillRect(i * w / 6 - 26, h * (.42 + (i * 37 % 5) * .06), 54, h); x.fillStyle = '#ffd21f'; for (let i = 0; i < 12; i++) x.fillRect((i * 71) % w, h * .62 + (i * 41) % (h * .3), 8, 11); },
  luna: (x, w, h) => { x.fillStyle = '#0c0f2e'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = 0; i < 70; i++) x.fillRect((i * 97) % w, (i * 61) % (h * .75), 3, 3); x.fillStyle = '#3cc4ff'; x.beginPath(); x.arc(w * .2, h * .24, 34, 0, 7); x.fill(); x.fillStyle = '#5fcf7a'; x.beginPath(); x.ellipse(w * .18, h * .22, 18, 10, .6, 0, 7); x.fill(); x.fillStyle = '#a9aec2'; x.beginPath(); x.ellipse(w / 2, h * 1.1, w * .8, h * .38, 0, 0, 7); x.fill(); },
  palco: (x, w, h) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#8d1237' : '#b01c48'; x.fillRect(i * w / 12, 0, w / 12 + 1, h); } x.fillStyle = '#f2c230'; x.fillRect(0, 0, w, 14); x.fillRect(0, h * .84, w, 12); for (let q = 14; q < w; q += 28) { x.beginPath(); x.arc(q, 16, 14, 0, 3.15); x.fill(); } x.fillStyle = '#5e0d28'; x.fillRect(0, h * .84 + 12, w, h); },
};
const POSE_GESTO = { grito: 'saludo', pillo: 'brazos', serio: 'brazos', sonrisa: 'puno', triste: 'triste', lengua: 'puno', guino: 'puno' };
// A: lo que presta el juego (caja principal, retratos, nombres y equipo propio).
function crearVinetas(A) {
  const el = document.createElement('div'); el.id = 'tebeo'; el.hidden = true; document.body.append(el); const telas = {}; let st = null;
  const tela = n => telas[n] ||= (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); FONDOS[n](x, 512, 256); x.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 26; i++) for (let k = 0; k < 13; k++) { x.beginPath(); x.arc(i * 20 + (k % 2) * 10, k * 20, 1.5 + k * .4, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  // Quién sale: el capitán, alguien del colectivo, Don Palco o un rival del partido.
  const quien = q => { if (q === 'yo') return { b: A.mia(), i: 1, n: A.mia().jugadores[1].nombre, nuestro: true }; if (DEL(q)) return { b: bandaColectivo([q, q, q, q]), i: 1, n: DEL(q).n, nuestro: true }; const b = q === 'palco' ? RIVALES.embargo : st.rival; return { b, i: q === 'palco' ? 1 : b.eq.j.findIndex(j => j.n === q), n: q === 'palco' ? 'Don Palco' : q }; };
  const gesto = (b, i, g) => g && g !== 'triste' && b.eq.j[i].ge !== undefined ? { ...montar({ ...b.eq, j: b.eq.j.map((j, k) => k === i ? { ...j, ge: g } : j) }, b.id, b.corto) } : b;
  // Con una viñeta impar, la primera y la última ocupan todo el ancho.
  const ancha = (i, n) => n % 2 ? i === 0 || n === 1 : i === 0 || i === n - 1;
  function dibuja(i) {
    const f = el.querySelectorAll('figure')[i], [q, t, g] = st.l[i]; if (!f || f.dataset.ya) return; f.dataset.ya = 1; const r = f.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height), wide = w > h * 1.25, hb = Math.min(.62, (f.querySelector('figcaption').getBoundingClientRect().height + (q ? 8 : 0)) / h); let src; // hb: lo que tapa el bocadillo por arriba
    if (!q) { const b = A.mia(); src = A.escena([0, 1, 2, 3].map(k => ({ b, i: k, pose: ['', 'brazos', '', ''][k], x: [-1.25, .45, -.4, 1.3][k] * Math.min(1, w / h / 1.7), giro: 0 })), w, h, Math.max(2.2, 1.5 / (1 - hb)), Math.max(...b.jugadores.map(j => j.look.alto)) * 1.9 + .15 - Math.max(2.2, 1.5 / (1 - hb)) * (.5 - hb), tela(st.fondo)); }
    else { const p = quien(q), lado = p.nuestro ? -1 : 1, k = p.b.jugadores[p.i].look, al = k.alto, alta = 1.9 * al + ({ nada: 0, chistera: wide ? .5 : .2 }[k.toc] ?? .2) + (wide ? .08 : 0), vis = wide ? 1.9 : Math.max(1.6, 1.2 / (1 - hb)); src = A.escena([{ b: gesto(p.b, p.i, g), i: p.i, pose: q === 'palco' && g === 'triste' ? '' : POSE_GESTO[g] || '', x: wide ? lado * vis * w / h * .27 : 0, giro: -lado * .35 }], w, h, vis, alta + .04 - vis * (wide ? .5 : .5 - hb), tela(q === 'palco' ? 'palco' : st.fondo)); f.classList.add(p.nuestro ? 'izq' : 'der'); }
    if (wide) f.classList.add('wide'); f.querySelector('img').src = src;
  }
  const nombre = q => q && quien(q).n;
  function pasa() {
    if (!st) return; if (st.k < st.l.length) { const f = el.querySelectorAll('figure')[st.k]; dibuja(st.k); f.classList.add('va'); f.scrollIntoView?.({ block: 'nearest' }); st.k++; A.sonido(); if (st.k === st.l.length) fin(); return; }
    if (!st.e) cierra(-1);
  }
  function fin() {
    const p = el.querySelector('.pie'); p.innerHTML = st.e ? `<b>¿Qué contestas?</b><div class="ops">${st.e.map(([t, e], i) => `<button data-op="${i}">${A.esc(t)}<small>${A.esc(textoEfecto(e))}</small></button>`).join('')}</div>` : `<button class="gordo" data-op="-1">${st.boton}</button>`; el.classList.toggle('elige', !!st.e); const s = el.querySelector('section'); s.scrollTop = s.scrollHeight; // que se vea la última con las respuestas puestas
  }
  function cierra(i) { const f = st.f; el.hidden = true; el.innerHTML = ''; st = null; f(i); }
  // l = viñetas, f = qué hacer al acabar con la respuesta elegida
  function abre({ l, e, rival, fondo, titulo, boton = 'Seguir', f, atras }) {
    st = { l, e, rival, fondo, boton, f, atras, k: 0 }; const n = l.length;
    el.className = 'n' + n + (e ? ' con' : ''); el.innerHTML = `<header>${atras ? '<button data-v="atras" aria-label="Volver">‹</button>' : ''}<b>${A.esc(titulo)}</b><button data-v="salta">Saltar</button></header><section aria-live="polite">${l.map(([q, t], i) => `<figure class="${ancha(i, n) ? 'a2' : ''}${q ? '' : ' voz'}"><img alt=""><figcaption>${q ? `<b>${A.esc(nombre(q))}</b>` : ''}${A.esc(t)}</figcaption></figure>`).join('')}</section><div class="pie"><button class="gordo" data-v="mas">Siguiente</button></div>`;
    el.hidden = false; pasa(); el.querySelector('.pie button')?.focus({ preventScroll: true });
  }
  el.addEventListener('click', ev => { const b = ev.target.closest('button'), d = b ? b.dataset : {}; if (d.op !== undefined) return cierra(+d.op); if (d.v === 'atras') { const a = st.atras; el.hidden = true; st = null; return a(); } if (d.v === 'salta') { while (st && st.k < st.l.length) { dibuja(st.k); el.querySelectorAll('figure')[st.k].classList.add('va'); st.k++; } return fin(); } if (st.k < st.l.length || d.v === 'mas') pasa(); });
  return { abre, get abierto() { return !!st; }, cierra: () => { if (!st) return false; const a = st.atras; el.hidden = true; st = null; if (a) a(); return true; } };
}
