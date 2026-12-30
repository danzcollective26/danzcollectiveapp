// Letra pequeña: la sala dentro de la app. La app presta un canal que solo pasa mensajes de un móvil a otro;
// aquí se convierte en lo que espera red.js: cada móvil publica su estado y ve el de los demás, también si llega tarde.
'use strict';
globalThis.Sala = abre => ({
  join: nombre => new Promise((ok, mal) => {
    const yo = Array.from(crypto.getRandomValues(new Uint8Array(8)), v => v.toString(16).padStart(2, '0')).join(''), otros = new Map(), salidos = new Set();
    let mio = {}, lista = false, dentro = false, cerrada = false, avisa = null, canal = null, reloj = 0, latido = Date.now();
    const peers = () => [{ peer: yo, isMe: true, presence: mio }, ...[...otros].map(([peer, q]) => ({ peer, isMe: false, presence: q.p, v: q.v }))];
    const cambia = () => { if (!cerrada) avisa?.({ peers: peers() }); }, manda = x => { if (lista && !cerrada) canal.manda({ ...x, de: yo }); }, estado = x => manda({ ...x, p: mio });
    const sala = {
      peers, connected: () => lista, salio: id => salidos.has(id), // se despidió: no hace falta esperarle
      presence: async patch => { mio = { ...mio, ...patch }; for (const k in mio) if (mio[k] === null) delete mio[k]; estado(); },
      onPeers(f) { avisa = f; queueMicrotask(cambia); return () => { avisa = null; }; },
      async leave() { if (cerrada) return; manda({ adios: 1 }); cerrada = true; clearInterval(reloj); clearTimeout(tope); canal.cierra(); }
    };
    const llega = o => {
      if (cerrada || !o || typeof o !== 'object' || typeof o.de !== 'string' || o.de.length !== 16 || o.de === yo) return;
      if (o.adios) { const q = otros.get(o.de); if (q) { if (q.p.id) salidos.add(q.p.id); otros.delete(o.de); cambia(); } return; }
      if (!o.p || typeof o.p !== 'object' || Array.isArray(o.p) || !otros.has(o.de) && otros.size > 11) return;
      const t = JSON.stringify(o.p); if (t.length > 8000) return; salidos.delete(o.p.id);
      const q = otros.get(o.de); if (q) q.v = Date.now(); if (q?.t !== t) { otros.set(o.de, { p: o.p, t, v: Date.now() }); cambia(); }
      if (o.hola) estado(); // alguien acaba de entrar: que me vea sin esperar al siguiente latido
    };
    const tope = setTimeout(() => { if (!dentro) { cerrada = true; clearInterval(reloj); canal.cierra(); mal(new Error('sin conexión')); } }, 12000);
    // Latido: repite el estado por si se perdió un mensaje y olvida a quien lleva rato callado
    reloj = setInterval(() => { if (!lista) return; const a = Date.now(); if (a - latido > 12000) { for (const q of otros.values()) q.v = a; estado({ hola: 1 }); } else estado(); latido = a; let n = 0; // si el móvil ha estado dormido, primero pregunta quién sigue
      for (const [k, q] of otros) if (a - q.v > 13000) { otros.delete(k); n++; } if (n) cambia(); }, 4000);
    canal = abre('letra-' + nombre, llega, si => { if (cerrada) return; lista = si; if (!si) return; for (const q of otros.values()) q.v = Date.now(); estado({ hola: 1 }); if (!dentro) { dentro = true; clearTimeout(tope); setTimeout(ok, 700, sala); } });
  })
});
