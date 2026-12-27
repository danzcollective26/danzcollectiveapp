// Letra pequeña: charanga de pueblo hecha con osciladores. En los duelos calla la melodía y queda el bajo.
'use strict';
globalThis.Musica = (() => {
  const PASO = 60 / 104 / 2, N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = s => 440 * 2 ** ((N[s[0]] + (s[1] === '#' ? 1 : 0) + 12 * (+s.at(-1) + 1) - 69) / 12);
  const AC = { C: ['C3', 'G2', 'E4', 'G4'], G: ['G2', 'D3', 'F4', 'B4'], F: ['F2', 'C3', 'A4', 'C5'], D: ['D3', 'A2', 'F#4', 'C5'], a: ['A2', 'E3', 'C4', 'E4'], E: ['E2', 'B2', 'G#4', 'D5'] };
  const A = ['CCGGGGCC', 'G4 . E4 G4|C5 - G4 .|B4 . A4 G4|F4 - - .|F4 . D4 F4|B4 - G4 .|E4 . G4 E4|C4 - - .'], B = ['FFCCDDGG', 'A4 . C5 A4|F4 - - .|G4 . C5 G4|E4 - - .|F#4 . A4 C5|D5 - C5 .|B4 . A4 .|G4 - - .'], C = ['aaEEEEaa', 'A4 . . E4|A4 B4 C5 .|B4 . . E4|G#4 A4 B4 .|D5 . B4 .|G#4 . E4 .|A4 C5 B4 G#4|A4 - - .'];
  const compases = [A, B, A, C].flatMap(([c, m]) => m.split('|').map((x, i) => [c[i], x.split(' ')]));
  let ac, sal, id, k = 0, sig = 0, modo = () => 'calle';
  const toca = (x, d, f, t, l, tipo, v, corte) => { const o = x.createOscillator(), g = x.createGain(), q = x.createBiquadFilter(); o.type = tipo; o.frequency.value = f; q.type = 'lowpass'; q.frequency.value = corte; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + l); o.connect(q).connect(g).connect(d); o.start(t); o.stop(t + l + .02); };
  function paso(x, d, n, t, m) { // una corchea
    const [c, mel] = compases[Math.floor(n / 4) % compases.length], j = n % 4, a = AC[m === 'duelo' ? 'a' : c];
    if (j % 2 === 0) toca(x, d, hz(a[j ? 1 : 0]), t, .3, 'triangle', .11, 700);
    else if (m === 'duelo') toca(x, d, 1900, t, .03, 'square', .008, 5000); else for (const f of [a[2], a[3]]) toca(x, d, hz(f), t, .11, 'square', .014, 1500);
    if (m === 'duelo' || mel[j] === '.' || mel[j] === '-') return; let l = 1; while (mel[j + l] === '-') l++;
    toca(x, d, hz(mel[j]), t, PASO * l * .92, 'square', .03, 1250); toca(x, d, hz(mel[j]) * 2, t, PASO * l * .6, 'sine', .012, 4000);
  }
  function para() { clearInterval(id); id = 0; if (sal) { const g = sal; g.gain.setTargetAtTime(0, ac.currentTime, .06); setTimeout(() => g.disconnect(), 500); sal = null; } }
  function suena(x) { ac = x; if (id || document.hidden) return; sal = ac.createGain(); sal.gain.value = 1.3; sal.connect(ac.destination); sig = ac.currentTime + .08; id = setInterval(() => { if (sig < ac.currentTime) sig = ac.currentTime + .05; while (sig < ac.currentTime + .35) { paso(ac, sal, k++, sig, modo()); sig += PASO; } }, 110); }
  return { suena, para, paso, PASO, largo: compases.length * 4, modo: m => modo = m, compases, hz };
})();
