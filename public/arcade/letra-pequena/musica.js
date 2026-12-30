// Letra pequeña: electrónica por capas a 124, hecha con osciladores. Entra gente según avanza la partida,
// en los duelos se queda en vilo y con «¡Mentira!» se corta hasta que se sabe la verdad.
'use strict';
globalThis.Musica = (() => {
  const PASO = 60 / 124 / 4, hz = m => 440 * 2 ** ((m - 69) / 12); // una semicorchea; las notas van en número MIDI
  const RUEDA = [[45, 57, 60, 64], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [45, 57, 60, 64], [48, 55, 60, 64], [41, 57, 60, 65], [40, 56, 59, 64]]; // bajo y acorde de cada compás
  const GOLPES = [0, 3, 6, 10, 13], MEL = ['4..4..5.4...2...', '4..4..5.7...5...', '5..5..4.2...0...', '2..2..4.5...7...'], ESC = [69, 71, 72, 74, 76, 79, 81, 84];
  let ac, sal, id = 0, k = 0, sig = 0, modo = () => ({ m: 'menu', n: 0 }), corte = false, ruido = null, salida = null;
  const sobre = (x, d, t, l, v, sube = .004) => { const g = x.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + sube); g.gain.exponentialRampToValueAtTime(.0001, t + l); g.connect(d); return g; };
  const toca = (x, d, f, t, l, tipo, v, corta, sube) => { const o = x.createOscillator(), q = x.createBiquadFilter(); o.type = tipo; o.frequency.value = f; q.type = 'lowpass'; q.frequency.setValueAtTime(corta, t); q.frequency.exponentialRampToValueAtTime(Math.max(120, corta * .35), t + l); o.connect(q).connect(sobre(x, d, t, l, v, sube)); o.start(t); o.stop(t + l + .02); };
  const chas = (x, d, t, l, v, f, tipo = 'highpass') => { // platos y palmas: un pellizco de ruido filtrado
    if (!ruido || ruido.sampleRate !== x.sampleRate) { ruido = x.createBuffer(1, x.sampleRate, x.sampleRate); const a = ruido.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = x.createBufferSource(), q = x.createBiquadFilter(); s.buffer = ruido; s.loop = true; q.type = tipo; q.frequency.value = f; s.connect(q).connect(sobre(x, d, t, l, v)); s.start(t, Math.random() * .5); s.stop(t + l + .02);
  };
  const bombo = (x, d, t, v) => { const o = x.createOscillator(); o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(52, t + .11); o.connect(sobre(x, d, t, .24, v)); o.start(t); o.stop(t + .26); chas(x, d, t, .022, v * .7, 1500, 'bandpass'); }; // el chasquido es lo único del bombo que da el altavoz de un móvil
  // n: semicorchea; m: menu, calle o duelo; nivel: de 1 a 3, cuánta gente hay ya en la fiesta
  function paso(x, d, n, t, m, nivel = 1) {
    const j = n % 16, c = Math.floor(n / 16), [b, ...ac3] = RUEDA[c % RUEDA.length];
    if (m === 'duelo') { // latido, tictac y una nota que no resuelve
      if (j === 0 || j === 3) bombo(x, d, t, j ? .2 : .32); if (j % 4 === 2) chas(x, d, t, .03, .05, 7000);
      if (j % 2 === 0) toca(x, d, hz(j === 14 ? 58 : 57), t, .14, 'sawtooth', .13, 2200); if (j === 8 && c % 2) toca(x, d, hz(77), t, .9, 'triangle', .06, 3000, .3); return;
    }
    const fiesta = m === 'calle', respira = fiesta && c % 16 === 15; // cada 16 compases se va el bombo y vuelve
    if (j % 4 === 0 && !respira) bombo(x, d, t, fiesta ? .42 : .24);
    if (j % 4 === 2) { chas(x, d, t, .07, fiesta ? .1 : .05, 7500); toca(x, d, hz(b), t, .2, 'sawtooth', fiesta ? .15 : .09, 900); toca(x, d, hz(b + 12), t, .18, 'sawtooth', fiesta ? .15 : .09, 2400); toca(x, d, hz(b + 24), t, .12, 'square', fiesta ? .045 : .025, 2600); } // el bajo suena también una octava más arriba
    if (GOLPES.includes(j)) for (const f of ac3) toca(x, d, hz(f + 12), t, fiesta ? .17 : .3, 'sawtooth', fiesta ? .072 : .055, 2000 + 500 * nivel);
    if (!fiesta) return;
    if (j % 8 === 4) { chas(x, d, t, .13, .2, 1700, 'bandpass'); chas(x, d, t + .012, .1, .1, 2600, 'bandpass'); }
    if (nivel > 1) { if (j % 2) chas(x, d, t, .025, .04, 9000); if (c % 8 > 3) { const q = MEL[c % 4][j]; if (q !== '.') toca(x, d, hz(ESC[+q]), t, .22, 'square', .08, 3400); } }
    if (nivel > 2) toca(x, d, hz(ac3[[0, 1, 2, 1][j % 4]] + 24), t, .09, 'sawtooth', .034, 4800);
    if (respira && j > 7) chas(x, d, t, .06, .03 + (j - 7) * .012, 3000);
  }
  const mueve = (v, s) => { if (sal) { sal.gain.cancelScheduledValues(ac.currentTime); sal.gain.setTargetAtTime(v, ac.currentTime, s); } };
  function para() { clearInterval(id); id = 0; if (sal) { const g = sal; mueve(0, .05); setTimeout(() => g.disconnect(), 500); sal = null; } }
  function suena(x, destino = x.destination) {
    ac = x; if (id || document.hidden) return; sal = ac.createGain(); sal.gain.value = corte ? 0 : 1; sal.connect(salida = destino); sig = ac.currentTime + .08;
    id = setInterval(() => { if (sig < ac.currentTime) sig = ac.currentTime + .05; while (sig < ac.currentTime + .3) { if (!corte) { const { m, n } = modo(); paso(ac, sal, k++, sig, m, n); } sig += PASO; } }, 100);
  }
  return {
    suena, para, paso, PASO, modo: f => modo = f, get cortada() { return corte; },
    pulso: () => corte ? null : id ? (((k - (sig - ac.currentTime) / PASO) / 4) % 1 + 1) % 1 : undefined, // por dónde va el golpe de bombo, de 0 a 1
    corta() { corte = true; mueve(0, .012); }, // silencio de golpe
    vuelve() { if (!corte) return; corte = false; if (!sal) return; const g = sal; sal = ac.createGain(); sal.connect(salida); g.disconnect(); k = Math.ceil(k / 16) * 16; sig = ac.currentTime + .04; chas(ac, sal, sig, .9, .16, 5000); }, // y entra de nuevo en el uno
    baja(s) { if (corte || !sal) return; mueve(.4, .04); sal.gain.setTargetAtTime(1, ac.currentTime + s, .18); } // se aparta mientras alguien habla
  };
})();
