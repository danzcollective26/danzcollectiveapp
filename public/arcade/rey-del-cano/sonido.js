// Todo el sonido se genera aquí: golpes, público, silbato y una base de ritmo.
const Sonido = {
  on: true, ac: null,
  iniciar() {
    if (this.ac) { this.ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const a = this.ac = new A();
    this.sal = a.createGain(); this.sal.gain.value = this.on ? .8 : 0; const co = a.createDynamicsCompressor(); co.threshold.value = -14; co.ratio.value = 6; co.attack.value = .003; co.release.value = .18; this.sal.connect(co).connect(a.destination);
    const n = this.ruido = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource(), f = a.createBiquadFilter(); this.gente = a.createGain(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .6; this.gente.gain.value = .035; s.connect(f).connect(this.gente).connect(this.sal); s.start();
    this.sig = a.currentTime + .1; this.paso = 0; setInterval(() => this.ritmo(), 60);
  },
  mudo(m) { this.on = !m; if (this.ac) this.sal.gain.setTargetAtTime(m ? 0 : .8, this.ac.currentTime, .03); },
  tono(f, f2, d, v, tipo = 'sine', t = this.ac.currentTime) { const a = this.ac, o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(this.sal); o.start(t); o.stop(t + d + .02); },
  soplo(fr, d, v, t = this.ac.currentTime, tipo = 'highpass') { const a = this.ac, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.ruido; f.type = tipo; f.frequency.value = fr; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(g).connect(this.sal); s.start(t, Math.random()); s.stop(t + d + .02); },
  ritmo() { // boom bap a 94 pulsos
    if (!this.ac || this.ac.state !== 'running' || document.hidden) { if (this.ac) this.sig = this.ac.currentTime + .1; return; }
    while (this.sig < this.ac.currentTime + .15) {
      const p = this.paso % 32, t = this.sig, m = (this.musica ?? .5) * (this.ac.currentTime < (this.baja || 0) ? .3 : 1); if ([0, 7, 10, 16, 23, 26].includes(p)) this.tono(120, 42, .2, .5 * m, 'sine', t); if (p % 8 === 4) this.soplo(1600, .16, .28 * m, t); if (p % 2 === 0) this.soplo(7000, .04, .1 * m, t);
      const bajo = { 0: 55, 3: 55, 6: 65.4, 10: 49, 16: 55, 19: 55, 22: 73.4, 26: 82.4, 29: 49 }[p]; if (bajo) { this.tono(bajo, bajo, .24, .3 * m, 'triangle', t); this.tono(bajo * 2, bajo * 2, .2, .13 * m, 'triangle', t); } const mel = { 4: 440, 7: 523, 12: 392, 20: 440, 23: 587, 28: 523 }[p]; if (mel && this.paso % 64 > 31) this.tono(mel, mel, .16, .06 * m, 'square', t);
      this.sig += 60 / 94 / 4 * (this.paso % 2 ? .9 : 1.1); this.paso++;
    }
  },
  publico(v, d) { const g = this.gente.gain, t = this.ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, .08); g.setTargetAtTime(.035, t + d, .6); },
  // «Olé» de la grada: dos sierras pasadas por formantes que van de la o a la e.
  ole() { const a = this.ac, t = a.currentTime; for (const [f, d] of [[196, 0], [147, .02], [233, .04]]) { const o = a.createOscillator(), f1 = a.createBiquadFilter(), f2 = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t + d); o.frequency.linearRampToValueAtTime(f * 1.12, t + d + .3); o.frequency.linearRampToValueAtTime(f * .94, t + d + .6); for (const [F, x, y] of [[f1, 480, 460], [f2, 860, 1900]]) { F.type = 'bandpass'; F.Q.value = 5; F.frequency.setValueAtTime(x, t + d + .18); F.frequency.linearRampToValueAtTime(y, t + d + .34); o.connect(F).connect(g); } g.gain.setValueAtTime(.001, t + d); g.gain.linearRampToValueAtTime(.3, t + d + .08); g.gain.setValueAtTime(.3, t + d + .42); g.gain.exponentialRampToValueAtTime(.001, t + d + .7); g.connect(this.sal); o.start(t + d); o.stop(t + d + .75); } },
  de(e, x) {
    if (!this.ac || !this.on) return;
    switch (e) {
      case 'pase': this.tono(210, 90, .09, .4); break; case 'tiro': { const c = Math.min(1, x || .4); this.tono(260 + c * 60, 65, .16, .5 + c * .35); this.tono(1800, 500, .04, .14 + c * .14, 'triangle'); this.soplo(1200, .07, .2 + c * .2); break; } case 'bloqueo': this.tono(240, 80, .1, .5); this.soplo(900, .08, .3); break; case 'aire': this.soplo(1800, .1, .12); break; case 'control': this.tono(160, 110, .05, .2); break;
      case 'super': this.tono(90, 900, .3, .3, 'sawtooth'); this.tono(300, 40, .4, .9); this.publico(.16, 1); break;
      case 'bote': this.tono(190, 120, .06, .18); break; case 'pared': this.tono(130, 60, .12, .4); this.soplo(2500, .12, .12); break; case 'palo': this.tono(1250, 1180, .5, .35, 'triangle'); this.publico(.14, .6); break;
      case 'parada': this.tono(140, 60, .12, .6); this.publico(.13, .7); break; case 'golc': this.publico(.12, 1.4); this.baja = this.ac.currentTime + 1.2; [392, 330, 262].forEach((f, i) => this.tono(f, f * .97, .3, .15, 'triangle', this.ac.currentTime + i * .17)); break; case 'gana': [523, 523, 659, 784, 659, 1047].forEach((f, i) => this.tono(f, f, .24, .15, 'square', this.ac.currentTime + .7 + i * .13)); this.publico(.35, 3); break; case 'pierde': [330, 294, 262, 196].forEach((f, i) => this.tono(f, f * .96, .34, .15, 'triangle', this.ac.currentTime + .8 + i * .24)); break; case 'ole': this.ole(); this.publico(.16, .7); break; case 'gol': this.publico(.4, 2.4); this.baja = this.ac.currentTime + 1.2; [523, 659, 784, 1047].forEach((f, i) => this.tono(f, f, .28, .16, 'square', this.ac.currentTime + i * .1)); break;
      case 'truco': if (x === 'cano') this.tono(300, 1250, .1, .25, 'triangle'); else if (x === 'firma') { this.tono(300, 1250, .12, .25, 'triangle'); this.soplo(1500, .5, .25, undefined, 'bandpass'); this.publico(.4, 1.4); } else if (x === 'ruleta') this.soplo(1500, .28, .22, undefined, 'bandpass'); else if (x === 'pisada') this.tono(190, 90, .12, .4); else if (x === 'sombrero') this.tono(500, 1500, .3, .15, 'sine'); else this.tono(420, 980, .16, .2, 'triangle'); break; case 'roto': this.tono(700, 160, .35, .2, 'sawtooth'); this.publico(.18, .8); break; case 'robo': case 'corte': this.tono(180, 70, .12, .5, 'square'); break; case 'barrida': this.soplo(900, .35, .25); break;
      case 'lleno': [660, 880, 1320].forEach((f, i) => this.tono(f, f, .12, .16, 'square', this.ac.currentTime + i * .07)); break;
      case 'pitido': case 'fin': for (let i = 0; i < (e === 'fin' ? 3 : 1); i++) { const t = this.ac.currentTime + i * .28; this.tono(2300, 2350, .2, .13, 'square', t); this.tono(2420, 2380, .2, .1, 'square', t); } break;
      case 'clic': this.tono(500, 700, .06, .2, 'triangle'); break;
    }
  },
};
