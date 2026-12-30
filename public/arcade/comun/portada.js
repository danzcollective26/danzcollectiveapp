// Portada y carteles de los juegos que viven en su propia página: el mismo menú que ArcadeLobby.tsx en los demás.
// Un cartel: { id, n: nombre, q: 2 a 4 palabras, img, at, hoy, dato, cerrado, ir(): empieza o abre su pantalla, hijos: [carteles] }.
// `d` son funciones o datos: titulo, arte, acento, carteles(), actual(), jugar(), rotulo(), amigo() o null, lado() y mas() → [{ t, f }], salir().
self.Portada = d => {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const boton = (c, x, f, voz) => { const b = el('button', c, x); b.type = 'button'; if (voz) b.setAttribute('aria-label', voz); b.onclick = f; return b; };
  const fondo = (c, m) => { const s = el('span', c); s.setAttribute('aria-hidden', 'true'); if (m && m.img) s.style.backgroundImage = `url("${m.img}")`; if (m && m.at) s.style.backgroundPosition = m.at; return s; };
  const raiz = el('main', 'portada'); raiz.hidden = true; raiz.style.setProperty('--acento', d.acento); raiz.setAttribute('aria-label', 'Menú de ' + d.titulo); document.body.append(raiz);
  let pag = 'portada', padre = null, hoja = false, vista = false;
  const plano = () => d.carteles().flatMap(m => m.hijos ? m.hijos : [m]);
  const ve = (p, m = null) => { pag = p; padre = m; hoja = false; pinta(); (raiz.querySelector('.p-carteles [aria-pressed=true]') || raiz.querySelector(p === 'portada' ? '.p-cambiar' : '.p-cartel'))?.focus({ preventScroll: true }); };
  const cabecera = () => {
    const h = el('header', 'p-cab'), casa = pag === 'portada';
    if (!casa || d.salir()) { const b = boton('p-atras', '', () => casa ? d.salir()() : atras(), casa ? 'Volver a la biblioteca ARCADANZ' : 'Volver a la portada'); if (casa) b.id = 'casa'; const i = el('i', '', '←'); i.setAttribute('aria-hidden', 'true'); b.append(i, casa ? 'Juegos' : 'Volver'); h.append(b); } else h.append(el('span'));
    const t = el('h1', casa ? 'p-solo-voz' : '', padre ? padre.n : d.titulo); h.append(t);
    const g = boton('p-tuerca', '', () => { hoja = true; pinta(); raiz.querySelector('.p-hoja button')?.focus(); }, 'Ajustes');
    g.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>'; h.append(g); return h;
  };
  const cartel = (m, sel) => {
    const b = boton('p-cartel', '', () => { if (m.cerrado) return; if (m.hijos) return ve('grupo', m); pag = 'portada'; padre = null; m.ir(); }); b.dataset.m = m.id; b.setAttribute('aria-pressed', m.id === sel || !!m.hijos?.some(h => h.id === sel)); if (m.cerrado) b.setAttribute('aria-disabled', 'true');
    // La letra se ajusta a la palabra más larga: nunca se corta un nombre
    b.style.setProperty('--letras', Math.max(...m.n.split(' ').map(p => p.length)));
    const t = el('span', 'p-texto'); t.append(el('b', '', m.n), el('em', '', m.cerrado || m.q)); b.append(fondo('p-escena', m), t);
    if (m.hoy) { const h = el('i', 'p-hoy', new Date().getDate()); h.setAttribute('aria-hidden', 'true'); b.append(h); }
    if (m.cerrado) { const c = el('i', 'p-candado', '🔒'); c.setAttribute('aria-hidden', 'true'); b.append(c); } return b;
  };
  function pinta() {
    if (raiz.hidden) return; const todos = d.carteles(), sel = d.actual(); if (padre) padre = todos.find(m => m.id === padre.id) || null; raiz.dataset.p = pag; raiz.textContent = '';
    const velo = el('div', 'p-fondo'); velo.style.backgroundImage = `url("${d.arte}")`; raiz.append(velo, cabecera());
    if (pag === 'portada') {
      const arte = el('div', 'p-arte'), im = el('img'); im.src = d.arte; im.alt = ''; im.draggable = false; arte.append(im);
      // Con poca conexión el dibujo tarda: mientras, el título en letras
      if (!vista) { const n = el('span', 'p-nombre', d.titulo); n.setAttribute('aria-hidden', 'true'); arte.append(n); im.onload = () => { vista = true; n.remove(); }; }
      const muelle = el('div', 'p-muelle'), m = plano().find(x => x.id === sel) || plano()[0], lado = d.lado();
      if (lado.length) { const f = el('div', 'p-lado'); for (const l of lado) { const b = boton('', l.t, l.f); if (l.id) b.id = l.id; f.append(b); } muelle.append(f); }
      const p = el('div', 'p-placa'), tx = el('span'); tx.append(el('b', '', m.n), el('em', '', m.dato || m.q)); p.append(fondo('p-placa-escena', m), tx); if (todos.length > 1) p.append(boton('p-cambiar', 'CAMBIAR', () => ve('modos'), 'Cambiar de modo')); muelle.append(p);
      const v = el('div', 'p-jugar'), j = boton('p-ya', d.rotulo?.() || 'JUGAR AHORA', () => d.jugar()); j.id = 'pya'; v.append(j); const am = d.amigo(); if (am) { const b = boton('p-amigo', 'CON AMIGO', am, 'JUGAR CON UN AMIGO'); b.id = 'pamigo'; v.append(b); } muelle.append(v); raiz.append(arte, muelle);
    } else {
      const l = padre ? padre.hijos : todos, c = el('div', 'p-carteles'); c.dataset.n = Math.min(l.length, 7); c.setAttribute('role', 'group'); c.setAttribute('aria-label', padre ? padre.n : 'Modo'); for (const m of l) c.append(cartel(m, sel));
      c.onkeydown = e => { const s = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!s) return; e.preventDefault(); const b = [...c.children]; b[(b.indexOf(document.activeElement) + s + b.length) % b.length].focus(); }; raiz.append(c);
    }
    if (hoja) {
      const v = el('div', 'p-velo'), h = el('div', 'p-hoja'), cierra = () => { hoja = false; pinta(); raiz.querySelector('.p-tuerca').focus(); }; v.onclick = cierra; h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', 'Ajustes'); h.append(el('h2', '', 'Ajustes'));
      for (const o of d.mas()) if (o.l) { const g = el('div', 'p-serie'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', o.t); h.append(el('h3', '', o.t)); for (const [k, t] of o.l) { const b = boton('', t, () => { o.f(k); pinta(); }); b.setAttribute('aria-pressed', k === o.v); g.append(b); } h.append(g); } else h.append(boton('p-opcion', o.t, () => { o.f(); if (o.sigue) pinta(); else { hoja = false; pinta(); } }));
      h.append(boton('p-listo', 'LISTO', cierra)); raiz.append(v, h);
    }
  }
  /** Un paso atrás. Devuelve false en la portada, cuando ya no queda nada que cerrar. */
  function atras() { if (raiz.hidden) return false; if (hoja) { hoja = false; pinta(); return true; } if (pag === 'grupo') { ve('modos'); return true; } if (pag === 'modos') { ve('portada'); return true; } return false; }
  addEventListener('keydown', e => { if (!raiz.hidden && e.key === 'Escape') { e.preventDefault(); if (!atras()) d.salir()?.(); } });
  return { pinta, atras, abre() { pag = 'portada'; padre = null; hoja = false; raiz.hidden = false; pinta(); }, cierra() { raiz.hidden = true; raiz.textContent = ''; }, modos() { raiz.hidden = false; ve('modos'); }, get abierta() { return !raiz.hidden; } };
};
