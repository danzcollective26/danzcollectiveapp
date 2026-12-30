// Letra pequeña: los doce del colectivo. Cada modelo (gente/*.bin) se descarga cuando hace falta y trae sus piezas móviles sueltas.
'use strict';
// voz: tono al hablar; paso: ritmo y bote al andar; ancho: hombros; gorro: altura, fondo y tamaño de los gorros de premio; ojos: x, y, z, radio
const GENTE = {
  juanfranela: { voz: 300, paso: [16, .08], ancho: .94, gorro: [1.26, -.06, 1], ojos: [.54, .325, .087] },
  chichabass: { voz: 170, paso: [13, .16], ancho: 1, gorro: [1.02, -.07, 1.05], ojos: [.54, .321, .098] },
  jokannon: { voz: 460, paso: [18, .12], ancho: 1, gorro: [1.1, -.06, 1.1], ojos: [.5276, .325, .088] },
  luismisil: { voz: 540, paso: [21, .22], ancho: .95, gorro: [1.12, -.06, 1.15], ojos: [.54, .32, .096] },
  mike: { voz: 260, paso: [12, .1], ancho: 1, gorro: [1.12, -.06, 1.12], ojos: [.54, .321, .096] },
  ron007: { voz: 220, paso: [11, .04], ancho: .96, gorro: [1.03, -.07, 1.05], ojos: [.54, .3235, .09] },
  cosanostra: { voz: 115, paso: [9, .05], ancho: 1, gorro: [1.1, -.05, 1], ojos: [.54, .3255, .086] },
  leonidas: { voz: 140, paso: [12, .14], ancho: 1.06, gorro: [1.3, -.06, .9], ojos: null },
  bauldozer: { voz: 130, paso: [10, .12], ancho: 1.02, gorro: [1.3, -.06, 1], ojos: [.54, .323, .093] },
  tomyhawk: { voz: 340, paso: [15, .12], ancho: 1, gorro: [1.07, -.05, 1.1], ojos: [.54, .322, .094] },
  monolito: { voz: 95, paso: [8, .04], ancho: 1.16, gorro: [1.03, -.07, 1.1], ojos: [.54, .3276, .087] },
  alpixel: { voz: 620, paso: [19, .15], ancho: 1, gorro: [1.13, -.06, 1.1], ojos: null }
};
const Gente = {
  M: {}, P: {},
  es: ch => ch in GENTE, lista: ch => !(ch in GENTE) || ch in Gente.M,
  carga(L) { return Promise.all(L.filter(ch => !Gente.lista(ch)).map(ch => Gente.P[ch] ||= fetch(`gente/${ch}.bin`).then(r => { if (!r.ok) throw new Error('modelo'); return r.arrayBuffer(); }).then(b => { Gente.M[ch] = Gente.lee(b); }).finally(() => { delete Gente.P[ch]; }))); },
  lee(buf) { // cabecera [[pieza, vértices, triángulos]…] y, por pieza, posiciones de 16 bits, índices, normales y colores de 8
    const n = new DataView(buf).getUint16(0, true), P = {}; let o = 2 + n;
    for (const [id, v, t] of JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 2, n)))) {
      const p = new Int16Array(buf, o, v * 3), ix = new Uint16Array(buf, o += v * 6, t * 3), nn = new Int8Array(buf, o += t * 6, v * 3), c = new Uint8Array(buf, o += v * 3, v * 3); o += v * 3; o += o % 2;
      const g = new T3.BufferGeometry(), a = new T3.BufferAttribute(Float32Array.from(nn, x => x / 127), 3); g.setAttribute('position', new T3.BufferAttribute(Float32Array.from(p, x => x / 12000), 3)); g.setAttribute('normal', a); g.setAttribute('on', a); g.setAttribute('color', new T3.BufferAttribute(Float32Array.from(c, x => x / 255), 3)); g.setIndex(new T3.BufferAttribute(ix, 1)); g.computeBoundingSphere(); g.userData.comun = true; P[id] = g;
    }
    return P;
  },
  muneco(ch, gorro) {
    const D = GENTE[ch], M = Gente.M[ch], root = new T3.Group(), body = new T3.Group(), H = new T3.Group(), J = { root, ch, body, head: H, D }, fina = { line: false, cast: false };
    // pieza suelta que gira o se mueve alrededor de un punto
    const pon = (id, x, y, z, o) => { if (!M[id]) return null; const g = new T3.Group(), m = solid(M[id], o); m.position.set(-x, -y, -z); g.position.set(x, y, z); g.add(m); g.userData.b = g.position.clone(); H.add(g); return g; };
    root.add(body); body.add(solid(M.cuerpo)); H.position.y = 1.08; body.add(H); H.add(solid(M.cara));
    for (const s of [-1, 1]) {
      const l = s < 0 ? 'I' : 'D', f = new T3.Group(), a = new T3.Group(); f.position.set(s * .145 * D.ancho, .355, 0); f.add(solid(M['pie' + l])); body.add(f); J['f' + l] = f;
      a.position.set(s * .33 * D.ancho, .94, 0); a.rotation.z = s * .35; a.add(solid(M['brazo' + l])); body.add(a); J['b' + l] = a;
    }
    J.gorro = pon('gorro', 0, .7, -.07); J.gafas = pon('gafas', 0, .54, .5, { line: ch === 'leonidas' }); J.palillo = pon('palillo', 0, .24, .44, fina); J.coleta = pon('coleta', 0, .73, -.62); J.barba = pon('barba', 0, .26, .3); J.labios = pon('boca', 0, .255, .43, fina); J.rie = ch === 'leonidas' || ch === 'bauldozer';
    J.cejas = [-1, 1].map(s => { const g = pon('ceja' + (s < 0 ? 'I' : 'D'), s * .17, .69, .42, fina) || new T3.Group(); g.userData.s = s; return g; });
    if (D.ojos) { const [y, z] = D.ojos; J.ojo = [-1, 1].map(s => pon('ojo' + (s < 0 ? 'I' : 'D'), s * .1674, y, z, fina)); J.parpados = [-1, 1].map(s => pon('parp' + (s < 0 ? 'I' : 'D'), s * .1674, y, z, fina)); }
    // `mover` anima estos tres como en los demás personajes; aquí mandan sobre las piezas de verdad
    J.lid = { visible: false }; J.ojos = new T3.Group(); J.boca = new T3.Group();
    if (!J.rie) { J.boca.position.set(0, .245, .432); J.boca.add(solid(new Build().add(sph(.085, 14, 10), '#4a1420', 0, 0, 0, 0, 0, 0, 1.2, 1, .45).add(rbox(.13, .03, .03, .012), '#fffdf6', 0, .052, .022).add(sph(.045, 10, 8), '#ff7f8f', 0, -.045, .022, 0, 0, 0, 1.2, .6, .5).geo(), fina)); H.add(J.boca); }
    const pap = J.papel = solid(new Build().add(rbox(.46, .58, .03, .01), '#fffbe9').add(rbox(.3, .05, .02, .005), '#a89f8b', 0, .17, .02).add(rbox(.3, .035, .02, .005), '#cfc5ad', 0, .06, .02).add(rbox(.3, .035, .02, .005), '#cfc5ad', 0, -.02, .02).add(sph(.07), '#e2382b', .1, -.17, .03, 0, 0, 0, 1, 1, .4).geo()); pap.position.set(-.06, -.74, .16); pap.rotation.set(1.2, 0, .12); pap.visible = false; J.bD.add(pap);
    GESTO[ch].monta?.(J, H); if (gorro) ponGorro(J, gorro); root.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return J;
  },
  cara(J, on, p, c, t) { // expresión y gesto de mentir; devuelve lo que el gesto pide a los brazos y a la cabeza
    const a = J.boca.visible ? J.boca.scale.y : 0;
    if (J.labios) { J.labios.visible = J.rie || !a; if (J.rie) J.labios.scale.set(1 + a * .06, 1 + a * .4, 1); }
    J.ojo?.forEach(o => { o.rotation.y = J.ojos.position.x * 5; o.rotation.x = -(J.ojos.position.y - (J.ojosY || 0)) * 5; const k = J.ojos.scale.x < 1 ? 1.12 : 1; o.scale.setScalar(k); });
    J.parpados?.forEach(o => { o.rotation.x = J.lid.visible ? .95 : J.animo === 'susto' || J.animo === 'feliz' ? -.5 : 0; });
    J.cejas.forEach(e => { if (e.userData.b) e.position.z = e.userData.b.z + Math.max(0, e.position.y - e.userData.b.y) * .6; });
    return GESTO[J.ch].anima(J, on, p, c, t, Math.min(1, p * 1.8)) || {};
  }
};
// Cómo se le nota a cada cual que miente: `p` sube y baja en cada repetición, `q` llega antes arriba, `c` son segundos
const GESTO = {
  juanfranela: { anima(J, on, p, c, t, q) { J.gorro.scale.set(1 + .05 * q, 1 + .5 * q, 1 + .05 * q); J.gorro.position.y = J.gorro.userData.b.y - .29 * q; return on ? { bix: -2.75, biz: .1 } : 0; } },
  chichabass: {
    monta(J, H) { const b = new Build(), s = new T3.Shape(); s.moveTo(-.19, .05); s.quadraticCurveTo(0, -.03, .19, .05); s.quadraticCurveTo(.13, -.15, 0, -.15); s.quadraticCurveTo(-.13, -.15, -.19, .05); const g = k => { const e = new T3.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false, curveSegments: 14 }), p = e.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) + .445 - p.getX(i) ** 2 * 1.5); e.computeVertexNormals(); return e; }; b.add(g(1.12), '#3a1418', 0, .005, 0).add(g(1), '#fffdf6', 0, 0, .012); for (let k = -2; k <= 2; k++) b.add(rbox(.008, .1, .01, .003), '#cfc6bd', k * .055, -.045, .48 - Math.abs(k) * .008); J.sonrisa = solid(b.geo(), { line: false, cast: false }); J.sonrisa.position.set(0, .26, 0); J.sonrisa.visible = false; H.add(J.sonrisa); },
    anima(J, on, p, c, t, q) { J.sonrisa.visible = on; J.sonrisa.scale.set(.3 + .85 * q, .3 + .85 * q, 1); if (on) { J.labios.visible = J.boca.visible = false; J.cejas.forEach(e => { e.position.y = e.userData.b.y + .06 * q; }); return { hz: Math.sin(c * 5) * .12 * q }; } }
  },
  jokannon: { anima(J, on, p, c) { J.palillo.scale.setScalar(1 + p * 1.5); J.palillo.rotation.set(0, on ? Math.sin(c * 13) * .55 * p : 0, on ? c * 15 * (p > .02 ? 1 : 0) : 0); } },
  luismisil: { anima(J, on, p, c, t, q) { J.gafas.position.y = J.gafas.userData.b.y - .155 * q; J.gafas.position.z = J.gafas.userData.b.z + .05 * q; J.gafas.rotation.x = .25 * q; J.cejas.forEach(e => { e.position.y = e.userData.b.y + .05 * q; }); if (on) { J.ojo.forEach(o => { o.rotation.y = Math.sin(c * 10) * .6; }); return { bix: -2.35 * q, biz: .5 }; } } },
  mike: {
    monta(J) { J.moneda = solid(new Build().add(cyl(.13, .035), '#ffc93c', 0, 0, 0, Math.PI / 2).add(cyl(.09, .045), '#ffe487', 0, 0, 0, Math.PI / 2).geo()); J.moneda.visible = false; J.body.add(J.moneda); },
    anima(J, on, p, c) { J.moneda.visible = on; J.moneda.position.set(-.5, 1.0 + p * .95, .5); J.moneda.rotation.x = c * 17; return on ? { bix: -1.55 - Math.max(0, .3 - c) * 2, biz: -.1, hx: -.14 * p } : 0; }
  },
  ron007: { anima(J, on, p, c, t, q) { J.coleta.scale.set(1 + .3 * q, 1 + .75 * q, 1 + .3 * q); J.coleta.rotation.set(2.75 * q, 0, on ? Math.sin(c * 15) * .4 * p : Math.sin(t * 2) * .05); } },
  cosanostra: { anima(J, on, p, c, t, q) { J.barba.scale.y = 1 + .6 * q; return on ? { bix: -1.75 + Math.sin(c * 10) * .3, biz: .62 } : 0; } },
  leonidas: {
    monta(J, H) { const e = []; for (let k = 0; k < 8; k++) { const r = k % 2 ? .045 : .2; e.push([Math.sin(k * Math.PI / 4) * r, Math.cos(k * Math.PI / 4) * r]); } J.brillo = new T3.Mesh(prism(e, .01, .004), new T3.MeshBasicMaterial({ color: '#ffffff' })); const m = new T3.Mesh(prism(e.map(q => q.map(v => v * 1.45)), .005, .004), new T3.MeshBasicMaterial({ color: '#ffc93c' })); m.position.z = -.02; J.brillo.add(m); J.brillo.position.set(.1, .27, .58); J.brillo.visible = false; H.add(J.brillo); },
    anima(J, on, p, c, t, q) { J.brillo.visible = on; J.brillo.scale.setScalar(.05 + 1.25 * q); J.brillo.rotation.z = c * 3.2; return on ? { hy: .3 * q, hz: -.1 * q } : 0; }
  },
  bauldozer: { anima(J, on, p, c, t, q) { J.gorro.position.y = J.gorro.userData.b.y + (on ? Math.abs(Math.sin(c * 5.03)) * .3 : 0); J.gorro.rotation.y = on ? c / 1.25 * Math.PI * 4 : 0; } },
  tomyhawk: {
    monta(J) { J.hacha = solid(new Build().add(cyl(.035, .72, .03, 10), '#a5652c').add(prism([[0, .1], [.3, .2], [.3, -.16], [0, -.04]], .05, .02), '#dfe6ee', .02, .24, 0).add(rbox(.1, .2, .1, .02), '#8d98a6', 0, .27, 0).geo()); J.hacha.visible = false; J.body.add(J.hacha); },
    anima(J, on, p, c, t, q) { J.hacha.visible = on; J.hacha.scale.setScalar(.2 + 1.05 * q); J.hacha.position.set(-.62, 1.28, .3); J.hacha.rotation.z = c * 15; return on ? { bix: -2.2, biz: -.5, hz: -.1 * q } : 0; }
  },
  monolito: { anima(J, on, p, c) { return on ? { bix: -1.3, bdx: -1.3, biz: .72 + Math.sin(c * 20) * .13, bdz: -.72 - Math.sin(c * 20) * .13, ox: Math.sin(c * 5) * .08 } : 0; } },
  alpixel: { anima(J, on, p, c) { const k = Math.floor(c * 12), e = on && k % 3 ? 1 : 0; J.head.position.x = e * (k % 2 ? .13 : -.13); J.head.scale.set(1 + e * (k % 4 < 2 ? .28 : -.22), 1 - e * (k % 4 < 2 ? .16 : -.1), 1); if (J.gafas) J.gafas.scale.x = 1 + e * .25; } }
};
Object.assign(FRASES, {
  juanfranela: {
    cree: ['Te queda bien la mentira. Me la llevo.', 'Pago. Hoy voy de rebajas.', 'Vale, pero me haces el bajo.', 'Lo compro por el corte.'],
    acusa: ['¡Eso no te queda ni con alfileres!', 'Se te ve la costura.', 'Te he tomado medidas, y no.', 'Esa historia te queda grande.'],
    excusa: ['Era una prueba de vestuario.', 'Se me ha descosido la verdad.', 'En la percha parecía verdad.', 'Encogió al lavarla.'],
    digno: ['Verdad hecha a medida.', 'Cosido a mano y sin trampa.', '¿Ves? Ni un hilo suelto.'],
    compra: ['Aquí va el probador.', 'La forro entera de negro.', 'Local entallado. Me gusta.'],
    regalo: ['¿Es de esta temporada?', 'Me lo pongo ya mismo.'],
    preso: ['Las rayas engordan. Protesto.', 'Este uniforme pide unas pinzas.', '¿Quién ha cosido esta celda?'],
    dedo: ['¡Que me arrugas!', 'Se mira y no se toca la tela.', 'El gorro, ni rozarlo.'],
    ocio: ['Te tomo medidas mientras piensas.', 'Ese look para tirar… valiente.', 'He cosido un botón esperando.'],
    mania: ['Te he cortado un traje. De culpable.', 'A ti te tengo tomada la medida.', 'Contigo ya no doy puntada sin hilo.']
  },
  chichabass: {
    cree: ['Pago. Pero sube eso.', 'Suena bien. Raro, pero bien.', 'Toma. Y no me cortes el tema.', 'Vale. Tiene ritmo.'],
    acusa: ['Fuera de tempo.', 'Eso ha sonado a plato rayado.', 'Desafinas cuando mientes.', '¿Quién ha pinchado esa trola?'],
    excusa: ['Era un remix de la verdad.', 'Se ha acoplado el micro.', 'No me he reído. Era un calambre.', 'La culpa, del técnico.'],
    digno: ['Sonido limpio. Verdad limpia.', 'Drop. En toda tu cara.', 'Yo no miento. Mezclo.'],
    compra: ['Aquí caben cuatro altavoces.', 'Los vecinos se van a enterar.', 'Cabina propia. Por fin.'],
    regalo: ['No estoy sonriendo.', 'Ojalá sea un subwoofer.'],
    preso: ['La acústica es buenísima.', 'Barrotes en do menor.', 'Bajadme la luz y subidme el bajo.'],
    dedo: ['Los cascos no se tocan.', 'No me vas a hacer reír.', 'Quita, que pierdo el compás.'],
    ocio: ['Ciento veinticuatro pulsaciones y tú parado.', 'Este silencio dura demasiado.', 'Sube eso. O tira. Algo.'],
    mania: ['Te he quitado de la lista. De todas.', 'Para ti, solo cara B.', 'Hoy te corto la canción.']
  },
  jokannon: {
    cree: ['Capa a capa, me has convencido.', 'Cuela. Sin soportes y todo.', 'Pago y lo imprimo.', 'Vale, colega. Buena pieza.'],
    acusa: ['A esa historia le falta relleno.', 'Se te ha despegado la base.', '¡Eso está impreso deprisa!', 'Veo las capas desde aquí.'],
    excusa: ['Era un prototipo.', 'Se me atascó la boquilla.', 'En la pantalla salía perfecto.', 'Falló la primera capa, colega.'],
    digno: ['A la primera, sin soportes.', 'Resolución máxima, colega.', 'Lijado y sin una rebaba.'],
    compra: ['En cuatro horas le imprimo otro piso.', 'La hago en naranja.', 'Con esto ya tengo taller.'],
    regalo: ['¿Trae el archivo?', '¡Filamento! Ah, monedas.'],
    preso: ['Me imprimo la llave y salgo.', 'Barrotes macizos. Qué derroche.', '¿Hay enchufe?'],
    dedo: ['Cuidado, que está caliente.', 'El palillo es estructural.', 'No toques la cama. Es la norma.'],
    ocio: ['Voy por el ocho por ciento.', 'Mientras tiras imprimo un barco.', 'Paciencia: esto son capas.'],
    mania: ['Te he modelado. Sales feo.', 'Contigo siempre pongo soportes.', 'Tu próxima pieza sale torcida. Fijo.']
  },
  luismisil: {
    cree: ['¡YEEEPOOO! Digo… vale.', 'Pago y despego.', '¡Compro! Sin mirar los mandos.', 'Autorizado para aterrizar.'],
    acusa: ['¡Misil a la vista!', 'Te tengo en el radar.', '¡Eso no vuela ni con motor!', 'Torre a mentiroso: baja.'],
    excusa: ['Hubo turbulencias.', 'Se me fue el piloto automático.', '¡Cancelad el despegue!', 'Con las gafas no leía el papel.'],
    digno: ['¡Impacto confirmado!', '¡YEEEEEPOOOO!', 'Aterrizaje perfecto. Aplaudid.'],
    compra: ['¡Ya tengo pista de despegue!', 'Tejado perfecto para un cohete.', 'Rombos por toda la fachada.'],
    regalo: ['¡YEEEPO! ¡Para mí!', '¿Explota? Ojalá.'],
    preso: ['Vuelo cancelado.', 'Pido pista por la ventana.', '¿Dónde está la salida de emergencia?'],
    dedo: ['¡Los rizos no!', '¡Eh, que despego!', 'Huellas en las gafas no, por favor.'],
    ocio: ['Motores en marcha. ¿Y tú?', 'Diez, nueve, ocho… repito, diez.', 'Me quedo sin combustible.'],
    mania: ['Te tengo fijado como objetivo.', 'Contigo vuelo bajo y con ganas.', 'En mi radar eres un punto gordo.']
  },
  mike: {
    cree: ['Quédese con el cambio.', 'Apunta: gasto de representación.', 'Barato me sale.', 'Pago. ¿Aceptas un cheque enorme?'],
    acusa: ['¿Cuánto vale tu derrota?', 'He comprado verdades más baratas.', 'Ese precio no lo pago ni yo.', 'Mis inversores se están riendo.'],
    excusa: ['Fue una operación arriesgada.', 'Lo desgravo.', 'La moneda se me cayó sola.', '¡Mi inversión!'],
    digno: ['La verdad cotiza al alza.', 'Mi palabra es oro. Mira la cadena.', 'Cóbrate la lección.'],
    compra: ['La compro y compro la calle.', 'Al contado. Siempre.', 'Otra para la cartera.'],
    regalo: ['Dinero gratis: mi favorito.', 'Lo sumo a lo otro.'],
    preso: ['¿Cuánto por la llave?', 'Compro la cárcel. ¿Cuánto?', 'Esto me baja la cotización.'],
    dedo: ['Tocar son dos monedas.', 'La cadena, ni mirarla.', 'Habla con mi contable.'],
    ocio: ['Mi tiempo cuesta más que tu tienda.', 'He ganado tres monedas esperando.', 'Tira, que cierra la bolsa.'],
    mania: ['He comprado tu deuda.', 'Contigo solo pierdo dinero. Hoy no.', 'Te voy a dejar en números rojos.']
  },
  ron007: {
    cree: ['Agitado, no mezclado. Pago.', 'Archivado como cierto.', 'Le creo. De momento.', 'La misión exige pagar.'],
    acusa: ['Tengo un expediente sobre eso.', 'Mis fuentes dicen que no.', 'Le delata el pulso.', 'Conozco esa mentira. La inventé yo.'],
    excusa: ['¡Me han descubierto!', 'Eso era mi tapadera.', 'Esta conversación no ha existido.', 'La coleta actúa por su cuenta.'],
    digno: ['Expediente cerrado.', 'Archivado. Y usted, también.', 'Un agente solo miente trabajando.'],
    compra: ['Perfecta para un pasadizo.', 'Oficialmente, es una mercería.', 'La pago con otro nombre.'],
    regalo: ['¿Hace tictac?', 'Lo abrirá mi doble.'],
    preso: ['Todo según el plan.', 'Tengo una lima en la pajarita.', 'Me infiltro. No me han pillado.'],
    dedo: ['Retire el dedo, despacio.', 'El esmoquin es de alquiler.', 'Eso ha activado algo.'],
    ocio: ['Paz, amor y tira ya.', 'Le observo desde un seto.', 'He descifrado tu silencio.'],
    mania: ['Su nombre está en rojo en mi libreta.', 'Ahora la misión es usted.', 'Tengo fotos de tu tienda. De noche.']
  },
  cosanostra: {
    cree: ['Lo pago por respeto.', 'Esto queda en familia.', 'Buena toma. La compro.', 'Me lo creo. Me debes un favor.'],
    acusa: ['Y… ¡corten!', 'Esa toma no vale.', 'Me ofendes en mi propia calle.', 'He visto actuar mejor a una silla.'],
    excusa: ['Estaba en el guion.', 'Culpa del montador.', 'Repetimos la escena.', 'Eran efectos especiales.'],
    digno: ['Esto es cosa nuestra. Y verdad.', 'Toma buena. Positivada.', 'Besa el anillo y vete.'],
    compra: ['Plano general. Precioso.', 'Ahora este barrio es familia.', 'Pondremos la oficina atrás.'],
    regalo: ['Un detalle. Lo recordaré.', 'Espero que no sea un pez.'],
    preso: ['Gran decorado. Muy real.', 'Mis abogados son actores.', 'Buena luz para un drama.'],
    dedo: ['La barba impone respeto.', 'Nadie toca el abrigo.', 'Esa mano sale en los créditos.'],
    ocio: ['Silencio, se rueda.', 'La escena se está alargando.', 'Me ha crecido la barba esperando.'],
    mania: ['La familia no olvida. Yo tampoco.', 'Tu personaje muere en la próxima escena.', 'Te haré una oferta. Mala.']
  },
  leonidas: {
    cree: ['Pago. Un rey no regatea.', '¡Por la pista, sea!', 'Trato hecho. Con la mano en la capa.', 'Me lo creo. Hoy cenamos en la pista.'],
    acusa: ['¡Esto es DANZ!', '¡Ni un paso atrás, embustero!', '¡Trescientos como tú he pillado!', 'Eso no entra ni en el contrato.'],
    excusa: ['¡Rescindo el contrato!', 'Era una estrategia militar.', 'Me cegó mi propio brillo.', 'Lo dijo el casco.'],
    digno: ['¡La verdad se grita!', '¡Cenas en el banquillo!', 'Firmado, sellado y con capa.'],
    compra: ['¡Conquistada!', 'Aquí pongo la estatua. Mía.', 'Ficho esta tienda por tres temporadas.'],
    regalo: ['¡Tributo aceptado!', 'Digno de este abdomen.'],
    preso: ['Me han traicionado. Qué épico.', '¡La capa se me arruga!', 'Aguantaré aquí. Con pose.'],
    dedo: ['Sin huellas en el bronce.', 'Aprieta, aprieta. Es de verdad.', '¡La cresta es reglamentaria!'],
    ocio: ['¡Mi ejército bosteza!', 'Mantengo la pose, pero date prisa.', 'He negociado dos fichajes.'],
    mania: ['¡Contigo, guerra! Y con capa.', 'Tu nombre está en mi escudo. Tachado.', 'Esta noche cenas solo.']
  },
  bauldozer: {
    cree: ['Aguanta. Lo compro.', 'Vale. Tiene buenos cimientos.', 'Pago y lo monto yo.', 'Me vale. Con dos tornillos más.'],
    acusa: ['Eso se cae solo.', 'A esa historia le falta un pilar.', '¡No pasa la inspección!', 'He visto andamios más firmes.'],
    excusa: ['¡Se desmonta!', 'Me faltaba una pieza.', 'El plano estaba al revés.', 'Lo apaño en un momento.'],
    digno: ['Hecho a medida.', 'Eso no lo mueve ni una grúa.', 'Verdad con doble capa de cemento.'],
    compra: ['Esto lo monto yo.', 'Tiro ese tabique y listo.', 'Le pongo otra planta el jueves.'],
    regalo: ['¿Hay que montarlo?', '¡Tornillos! Ah, no. Mejor.'],
    preso: ['Esta pared la tiro yo.', 'Mal alicatado. Muy mal.', '¿Quién ha puesto estos barrotes?'],
    dedo: ['Sin casco no se toca.', 'Cuidado, zona de obras.', 'Recién pintado, avisa.'],
    ocio: ['Hora del bocadillo.', 'He levantado un muro mientras.', 'Esto va para otro presupuesto.'],
    mania: ['Tu tienda tiene grietas. Ya verás.', 'A ti te hago el presupuesto caro.', 'Vengo con la bola de demolición.']
  },
  tomyhawk: {
    cree: ['Directo. Me gusta. Pago.', 'Lo compro. Corte limpio.', 'Vale. Tiene filo.', 'Te sigo. Es buen lanzamiento.'],
    acusa: ['Corte final.', 'Eso lo parto en dos.', 'Se te ve venir de lejos.', '¡Leña a esa mentira!'],
    excusa: ['¡Se me fue el hacha!', 'Estaba afilando el discurso.', 'Fallo de lanzamiento.', 'El hacha giraba sola.'],
    digno: ['Directo a la diana.', 'Verdad de la buena. De roble.', 'Y sin astillas.'],
    compra: ['Lanzamiento oficial: mañana.', 'Aquí va una cabaña.', 'Ya tengo escaparate para la campaña.'],
    regalo: ['¿Es un hacha? Dime que sí.', 'Lo abro de un golpe.'],
    preso: ['Barrotes de hierro. Mala suerte.', '¿Me devolvéis el hacha?', 'Echo de menos el bosque.'],
    dedo: ['Cuidado, que corta.', 'El flequillo está medido.', 'Dedo valiente el tuyo.'],
    ocio: ['Afilando el lanzamiento.', 'He talado un pino esperando.', 'Menos hoja y más tronco.'],
    mania: ['He afilado esto pensando en ti.', 'Tu tienda haría buena leña.', 'Tu campaña acaba hoy.']
  },
  monolito: {
    cree: ['Pasa.', 'Estás en la lista. Toma.', 'Vale. Hoy.', 'Cóbralo y circula.'],
    acusa: ['Tú no entras.', 'Hoy no.', 'Con esa historia, no.', 'Enséñame ese papel. Despacio.'],
    excusa: ['¿Y el pinganillo?', 'Interferencias.', 'Órdenes de arriba.', 'No he sido yo. He sido el turno.'],
    digno: ['Y ahora, a la cola.', 'Dicho.', 'La lista no miente. Yo tampoco.'],
    compra: ['Aforo: uno. Yo.', 'Pongo cordón en la puerta.', 'Derecho de admisión, mío.'],
    regalo: ['Voy a tener que registrarlo.', 'Bonito. Que no se entere nadie.'],
    preso: ['Yo hago la puerta aquí.', 'Esta seguridad es floja.', '¿Quién vigila al que vigila?'],
    dedo: ['Distancia.', 'Eso no lo hagas otra vez.', 'No tengo cosquillas. Creo.'],
    ocio: ['Circula.', 'Llevo doce horas de pie. Tira.', 'Eres el primero de la cola. Avanza.'],
    mania: ['Estás en la lista. En la otra.', 'Tú ya no entras en ningún sitio.', 'Te acompaño a la salida.']
  },
  alpixel: {
    cree: ['Actualización aceptada.', 'Pago. Que cargue ya.', 'Me sirve. Sale bien en cámara.', 'Vale. Guardo partida antes.'],
    acusa: ['Rival no encontrado. Verdad, tampoco.', '¡Eso es un bug!', 'Te he visto los píxeles.', 'Zoom… y ahí está la trola.'],
    excusa: ['No es un bug, es una función.', '¡Pantallazo azul!', 'Tenía mala cobertura.', 'Se me ha colgado la cara.'],
    digno: ['Verdad en alta definición.', 'Sin filtros. Mira.', 'Parche instalado. De nada.'],
    compra: ['Quinientos por ser tú. Ah, tres.', 'Luces de colores por todas partes.', 'La grabo antes y después.'],
    regalo: ['¡Contenido desbloqueado!', '¿Es descargable?'],
    preso: ['Cargando libertad… uno por ciento.', '¿Hay cobertura en la celda?', 'Reinicio y salgo.'],
    dedo: ['La pantalla no se toca.', 'Sonríe, que estoy grabando.', '¡Me has cambiado el brillo!'],
    ocio: ['Buscando jugador…', 'Se te ha quedado congelado el dedo.', 'Hago un vídeo de esta espera.'],
    mania: ['Te he bloqueado. En todo.', 'Tu derrota la subo en vertical.', 'He guardado captura de lo que hiciste.']
  }
});
