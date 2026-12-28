// Liga de los chavales: apuntarse, jornada, fechas, partidos en directo, tabla y administración.
// Solo aparece cuando el juego vive dentro de la app, que es quien presta la conexión (A.puente).
const LEE_FECHA = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), fechaL = f => LEE_FECHA.format(new Date(f));
// Tabla y goleadores salen siempre de los resultados. Ida y vuelta dan 3 puntos; el directo, 6.
function tablaDe(v) {
  const t = new Map(v.equipos.map(e => [e.id, { id: e.id, pj: 0, g: 0, gf: 0, gc: 0, pts: 0 }]));
  for (const c of v.cruces) for (const [tipo, r] of Object.entries(c.res)) { if (r.m === 'nadie') continue; for (const [id, a, b] of [[c.a, r.ga, r.gb], [c.b, r.gb, r.ga]]) { const f = t.get(id); if (!f) continue; f.pj++; f.gf += a; f.gc += b; if (a > b) { f.g++; f.pts += tipo === 'directo' ? 6 : 3; } } }
  return [...t.values()].sort((a, b) => b.pts - a.pts || b.gf - b.gc - a.gf + a.gc || b.gf - a.gf || a.id - b.id);
}
function goleadoresDe(v) {
  const t = {}; for (const c of v.cruces) for (const r of Object.values(c.res)) [[c.a, r.g[0]], [c.b, r.g[1]]].forEach(([id, l]) => l.forEach((n, i) => { if (n) t[id + '-' + i] = (t[id + '-' + i] || 0) + n; }));
  return Object.entries(t).map(([k, n]) => ({ id: +k.split('-')[0], i: +k.split('-')[1], n })).sort((a, b) => b.n - a.n).slice(0, 15);
}
function crearLiga(A) {
  const { $, esc, cab, caja } = A, K = (() => { try { return JSON.parse(localStorage.getItem('reydelcano-liga')) || {}; } catch (e) { return {}; } })(), guarda = () => { try { localStorage.setItem('reydelcano-liga', JSON.stringify(K)); } catch (e) {} };
  let V = null, AD = null, pest = 0, cargando = false, fallo = '', visto = null, red = null, lat = 0, cual = null, enSala = false, envio = null, sinEquipo = false, cita = 0;
  const pide = async (fn, args = {}) => { let r; try { r = await A.puente().rpc('cano_' + fn, args); } catch (e) { r = { error: { message: 'red' } }; } if (r.error) { const m = r.error; throw new Error(m.code === 'P0001' ? m.message : m.code === '42501' ? 'No tienes permiso.' : 'No hay conexión con la liga. Inténtalo otra vez.'); } return r.data; };
  const cierra = () => { $('capa').hidden = true; }, mal = e => caja(`<h2>Vaya</h2><p>${esc(e.message)}</p>`, [['Vale', cierra]]);
  const eq = id => V.equipos.find(e => e.id === id), nom = id => esc(eq(id)?.apodo || '¿?'), banda = id => A.monta(eq(id)?.banda, 'liga' + id);
  // La liga va con la cuenta de la app: con la sesión abierta, la llave se pide sola y cambia si entra otra persona.
  const yo = () => A.puente()?.yo || '', dentroYa = () => !!yo() && K.yo === yo() && !!K.llave;
  async function busca(args) { const u = yo(), k = await pide('mia', args); if (K.yo !== u) { delete K.pend; delete K.apodo; } K.yo = u; if (k) K.llave = k; else delete K.llave; guarda(); return k; }
  async function carga(mudo) {
    if (!yo() || cargando) return; if (K.yo !== yo()) { V = null; sinEquipo = false; } cargando = true; if (!mudo) { fallo = ''; pinta(); }
    try { if (!dentroYa()) sinEquipo = !await busca({}); if (sinEquipo) { cargando = false; fallo = ''; return pinta(); } await reenvia(); let v = await pide('liga', { p_llave: K.llave }); if (!v && !(sinEquipo = !await busca({}))) v = await pide('liga', { p_llave: K.llave }); if (!v) V = null; else { V = v; fallo = ''; if (v.equipos) K.apodo = eq(v.yo)?.apodo || K.apodo; else K.apodo = v.apodo; } } catch (e) { fallo = e.message; }
    cargando = false; pinta(); acude();
  }
  // Quien llega por la invitación de su rival va directo al vestuario de ese partido.
  function acude() { if (!cita || !V?.liga) return; const c = cr(cita); cita = 0; if (c && [c.a, c.b].includes(V.yo) && !c.res.directo && !c.revisar && !c.parte) sala(c); }
  const pinta = () => { if (A.vista() === 'liga' || A.vista() === 'ligaAdmin') A.pinta(); };
  // Un resultado que no pudo salir por falta de conexión se guarda y se vuelve a intentar.
  function reenvia() {
    return envio ||= (async () => { while (K.pend && K.pend.length) { const [fn, args] = K.pend[0]; try { await pide(fn, { p_llave: K.llave, ...args }); } catch (e) { if (/conexión/.test(e.message)) throw e; K.aviso = e.message; } K.pend.shift(); guarda(); } })().finally(() => { envio = null; });
  }
  const manda = (fn, args) => { K.pend = [...K.pend || [], [fn, args]]; guarda(); return reenvia(); };

  // ---------- lo que se ve ----------
  const mios = () => V.cruces.filter(c => c.a === V.yo || c.b === V.yo), ahora = () => Date.now(), empezado = c => new Date(c.inicio) <= ahora(), soyA = c => c.a === V.yo, rival = c => soyA(c) ? c.b : c.a;
  const marca = (r, c) => r.m === 'nadie' ? 'Sin puntos' : `${r.ga} - ${r.gb}${r.m === 'jugado' || r.m === 'decidido' ? '' : ' (' + (r.m === 'no vino' ? 'no se presentó' : 'sin jugar') + ')'}`;
  function filaCruce(c) { const g = [0, 0]; for (const r of Object.values(c.res)) { g[0] += r.ga; g[1] += r.gb; } const n = Object.keys(c.res).length; return `<div class="cruce ${c.a === V.yo || c.b === V.yo ? 'tu' : ''}"><span>${nom(c.a)}</span><b>${n ? ['ida', 'vuelta', 'directo'].map(t => c.res[t] ? c.res[t].m === 'nadie' ? 'x' : c.res[t].ga + '-' + c.res[t].gb : '·').join('  ') : 'vs'}</b><span>${nom(c.b)}</span></div>`; }
  function miCruce(c) {
    const m = soyA(c) ? 'ida' : 'vuelta', o = soyA(c) ? 'vuelta' : 'ida', r = nom(rival(c)), d = c.res.directo, pend = !d && !c.revisar; let h = `<div class="nota"><b>Jornada ${c.j}: contra ${r}</b><p>Tu partido y el suyo, hasta el ${fechaL(c.limite)}.</p></div>`;
    h += c.res[m] ? `<div class="linea"><span>Tu partido</span><b>${marca(c.res[m])}</b></div>` : `<button class="gordo" data-l="juega" data-x="${c.id}">Jugar mi partido<small>${c.veces ? 'Última oportunidad' : 'Contra su equipo, que lo mueve la máquina'}</small></button>`;
    h += `<div class="linea"><span>El de ${r}</span><b>${c.res[o] ? marca(c.res[o]) : 'Pendiente'}</b></div>`;
    if (d) return h + `<div class="linea"><span>En directo</span><b>${marca(d)}</b></div>`;
    if (c.revisar) return h + '<p class="nota">El directo está por decidir: los dos móviles no han enviado lo mismo. Lo resolverá quien lleva la liga.</p>';
    if (c.parte) return h + '<p class="nota">Tu resultado del directo ya está enviado. Falta que llegue el de tu rival.</p>';
    const mia = c.propuesta && c.de === V.yo, suya = c.propuesta && !mia, pasa = c.fecha && new Date(c.fecha) < ahora() - 18e5, F = c.fecha && !pasa;
    h += `<div class="nota"><b>En directo, los dos a la vez. Vale 6 puntos</b><p>${F ? 'Quedáis el ' + fechaL(c.fecha) + '.' : pasa ? 'La hora acordada ya pasó. Todavía podéis jugarlo hasta el ' + fechaL(c.limiteD) + '.' : 'Falta poner fecha, antes del ' + fechaL(c.limiteD) + '.'}</p>${mia ? `<p>Has propuesto el ${fechaL(c.propuesta)}. Falta que conteste.</p>` : suya ? `<p><b>${r} propone el ${fechaL(c.propuesta)}.</b></p>` : ''}</div>`;
    h += `<div class="fila">${suya ? `<button class="mio" data-l="acepta" data-x="${c.id}">Aceptar</button>` : ''}<button data-l="propon" data-x="${c.id}">${suya || F ? 'Otra fecha' : 'Proponer fecha'}</button>${F && !c.aplazado && new Date(c.fecha) > ahora() ? `<button data-l="aplaza" data-x="${c.id}">Aplazar</button>` : ''}</div><button class="gordo b2" data-l="sala" data-x="${c.id}">Entrar al vestuario<small>Para jugar en directo cuando estéis los dos</small></button>`;
    return h;
  }
  const PEST = ['Jornada', 'Tabla', 'Calendario', 'Goles'];
  const dentro = () => {
    if (!V.liga) return `<p class="nota">Estás dentro. La liga todavía no ha empezado: en cuanto arranque, aquí verás contra quién te toca.</p><h3>Equipos</h3><div class="lista">${V.equipos.map(e => ficha(e, '')).join('')}</div>`;
    const seg = `<div class="seg" role="radiogroup">${PEST.map((n, i) => `<button role="radio" data-l="pest" data-x="${i}" aria-checked="${i === pest}">${n}</button>`).join('')}</div>`; let h = '';
    if (pest === 0) { const l = mios().filter(empezado), fal = l.filter(c => Object.keys(c.res).length < 3), ult = l[l.length - 1], ac = Math.max(0, ...V.cruces.filter(empezado).map(c => c.j)), des = V.liga.estado === 'jugando' && !l.some(c => c.j === ac) ? `<p class="nota">Jornada ${ac}: esta semana descansas.</p>` : ''; h = V.liga.estado === 'acabada' ? `<div class="nota"><b>Liga acabada</b><p>Gana ${nom(tablaDe(V)[0].id)}.</p></div>` + (ult ? filaCruce(ult) : '') : des + (fal.length ? fal.map(miCruce).join('') : ult && ult.j === ac ? '<p class="nota">Ya has jugado todo lo de esta jornada.</p>' + filaCruce(ult) : ''); }
    else if (pest === 1) h = `<table class="tabla"><tr><th></th><th>Equipo</th><th>PJ</th><th>G</th><th>Dif.</th><th>Pts</th></tr>${tablaDe(V).map((f, i) => `<tr class="${f.id === V.yo ? 'tu' : ''}"><td>${i + 1}</td><td>${nom(f.id)}</td><td>${f.pj}</td><td>${f.g}</td><td>${f.gf - f.gc > 0 ? '+' : ''}${f.gf - f.gc}</td><td><b>${f.pts}</b></td></tr>`).join('')}</table>`;
    else if (pest === 2) { const js = [...new Set(V.cruces.map(c => c.j))]; h = '<p>Se ve la ida, la vuelta y el directo.</p>' + js.map(j => { const l = V.cruces.filter(c => c.j === j); return `<h3>Jornada ${j}, hasta el ${fechaL(l[0].limite)}</h3>${l.map(filaCruce).join('')}`; }).join(''); }
    else { const l = goleadoresDe(V); h = l.length ? `<table class="tabla"><tr><th></th><th>Jugador</th><th>De</th><th>Goles</th></tr>${l.map((g, i) => `<tr class="${g.id === V.yo ? 'tu' : ''}"><td>${i + 1}</td><td>${esc(banda(g.id).jugadores[g.i].nombre)}</td><td>${nom(g.id)}</td><td><b>${g.n}</b></td></tr>`).join('')}</table>` : '<p class="nota">Todavía no ha marcado nadie.</p>'; }
    return seg + `<div class="lista ancha">${h}</div>`;
  };
  const ficha = (e, bs) => { const b = A.monta(e.banda, 'v' + e.id); return `<div class="eqL"><button class="eq" data-l="ver" data-x="${e.id}"><i style="--a:${b.color};--b:${b.color2}"></i><b>${esc(e.apodo)}</b><small>${esc(b.nombre)}</small></button>${bs}</div>`; };
  const abajo = () => `<div class="fila"><button data-l="recarga">${cargando ? 'Cargando' : 'Actualizar'}</button><button data-l="equipo">Mi equipo</button></div>`, jefe = () => yo() ? '<button data-l="admin">Llevar la liga</button>' : '';
  const vistas = {
    liga() {
      let h = cab('Liga', dentroYa() && K.apodo ? `<b>${esc(K.apodo)}</b>` : '') + (fallo ? `<p class="nota" role="status">${esc(fallo)}</p>` : '') + (K.aviso ? `<p class="nota" role="status">${esc(K.aviso)}</p>` : '');
      const que = '<p>Juegas contra el resto de equipos por jornadas. Cada cruce son tres partidos: el tuyo, el de tu rival y uno en directo entre los dos.</p>';
      if (!yo()) return h + que + '<p class="nota">Para jugar la liga hay que entrar con tu cuenta de la app. Así tu equipo te espera en cualquier móvil.</p><button class="gordo" data-l="cuenta">Entrar con mi cuenta<small>Si no tienes, la creas ahí mismo</small></button>';
      if (sinEquipo) return h + que + `<label>Tu apodo en la liga<input id="lA" maxlength="14" autocomplete="off" autocapitalize="words" value="${esc(K.apodo || '')}"></label><p>Es lo que verán los demás. No pongas tu nombre real.</p><button class="gordo" data-l="apunta">Apuntarme<small>Con mi equipo: ${esc(A.mio().n)}</small></button><button data-l="crear">Cambiar mi equipo antes</button>${jefe()}`;
      if (!V) return h + `<p class="nota">${cargando ? 'Buscando la liga' : 'No se ha podido cargar.'}</p>` + abajo();
      if (V.pendiente) return h + '<p class="nota">Tu equipo está en la lista. En cuanto lo acepten, podrás entrar.</p>' + abajo() + jefe();
      return h + dentro() + abajo() + jefe();
    },
    ligaAdmin() {
      const h = cab('Llevar la liga').replace('data-a="inicio"', 'data-l="vuelve"'); if (!AD) return h + `<p class="nota" role="status">${esc(fallo || 'Cargando')}</p>`; const pe = AD.pendientes;
      return h + `<div class="lista ancha">${AD.dudas.map(d => { const c = AD.cruces.find(x => x.id === d.cruce); return `<div class="nota"><b>Directo por decidir: ${nomA(c.a)} contra ${nomA(c.b)}</b><p>${(d.partes || []).map(p => `${nomA(p.de)} dice ${p.ga} - ${p.gb}`).join('. ') || 'Ninguno ha enviado resultado'}.</p><button data-l="decide" data-x="${c.id}">Poner el resultado</button></div>`; }).join('')}
        <h3>${pe.length ? 'Quieren entrar' : 'Nadie espera para entrar'}</h3>${pe.map(e => ficha(e, `<div class="fila"><button class="mio" data-l="si" data-x="${e.id}">Aceptar</button><button data-l="no" data-x="${e.id}">Rechazar</button>${e.banda.dos ? `<button data-l="dossier" data-x="${e.id}">Dossier</button>` : ''}</div>`)).join('')}
        <h3>Dentro: ${AD.equipos.length}</h3>${AD.equipos.map(e => ficha(e, `<div class="fila"><button data-l="fuera" data-x="${e.id}">Quitar</button></div>`)).join('')}</div>` + (AD.liga && AD.liga.estado === 'jugando' ? `<p class="nota">${esc(AD.liga.nombre)}, en marcha. ${AD.cruces.reduce((n, c) => n + Object.keys(c.res).length, 0)} de ${AD.cruces.length * 3} partidos.</p>` : `<button class="gordo" data-l="empieza" ${AD.equipos.length < 2 ? 'disabled' : ''}>Empezar la liga<small>${AD.equipos.length < 2 ? 'Hacen falta al menos dos equipos' : AD.equipos.length + ' equipos, una jornada por semana'}</small></button>`);
    },
  };
  const nomA = id => esc(AD.equipos.find(e => e.id === id)?.apodo || '¿?');
  const adm = async (que = 'ver', id = null, datos = {}) => { try { AD = await pide('admin', { p_que: que, p_id: id, p_datos: datos }); fallo = ''; if (V && dentroYa()) carga(true); } catch (e) { if (AD) return mal(e); fallo = e.message === 'No tienes permiso.' ? 'Entra antes en Cuenta con tu usuario de administrador y el código de verificación, y vuelve aquí.' : e.message; } pinta(); };

  // ---------- botones ----------
  const cr = x => V.cruces.find(c => c.id === +x), local = d => new Date(d - new Date(d).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  function pideFecha(c, que) {
    const tope = new Date(c.limite).getTime() + 7 * 864e5 - 36e5, min = Math.ceil((ahora() + 9e5) / 9e5) * 9e5, def = Math.min(tope, new Date(new Date(min).setHours(20, 0, 0, 0)) > min ? new Date(min).setHours(20, 0, 0, 0) : min + 864e5);
    caja(`<h2>${que === 'aplaza' ? 'Aplazar' : 'Proponer fecha'}</h2><p>${que === 'aplaza' ? 'Solo puedes aplazar por tu cuenta una vez en este cruce. Propón otra fecha.' : c.fecha ? 'La fecha de ahora sigue valiendo hasta que tu rival acepte esta.' : 'Tu rival tendrá que aceptarla.'}</p><input type="datetime-local" id="lF" aria-label="Día y hora" value="${local(def)}" min="${local(min)}" max="${local(tope)}"><p id="lE" role="status"></p>`, [['Enviar', async () => { const f = new Date($('lF').value); if (isNaN(f)) { $('lE').textContent = 'Elige día y hora.'; return; } try { await pide('fecha', { p_llave: K.llave, p_cruce: c.id, p_que: que, p_fecha: f.toISOString() }); cierra(); carga(true); } catch (e) { $('lE').textContent = e.message; } }], ['Cancelar', cierra]]);
  }
  async function entrar() { K.apodo = $('lA').value.trim(); try { await busca({ p_apodo: K.apodo, p_banda: conDossier(A.mio()) }); sinEquipo = false; delete K.aviso; guarda(); fallo = ''; V = null; carga(); } catch (e) { fallo = e.message; pinta(); } }
  const conDossier = b => ({ ...b, ...A.dossier() ? { dos: A.dossier() } : {} });
  const clics = {
    pest: x => { pest = +x; A.pinta(); }, recarga: () => { delete K.aviso; guarda(); carga(); }, admin: () => { AD = null; fallo = ''; A.ir('ligaAdmin'); adm(); }, vuelve: () => { visto = null; fallo = ''; A.ir('liga'); carga(true); },
apunta: entrar, cuenta: () => A.puente().cuenta(), crear: () => A.editar(),
    equipo: () => caja(`<h2>Cambiar mi equipo</h2><p>En la liga juegas con el equipo que enviaste. ¿Lo cambio por el que tienes ahora, ${esc(A.mio().n)}?</p>`, [['Cambiarlo', async () => { try { await pide('cambia', { p_llave: K.llave, p_banda: A.mio() }); cierra(); carga(true); } catch (e) { mal(e); } }], ['Dejarlo igual', cierra]]),
    ver: x => { const v = A.vista() === 'ligaAdmin' ? AD : V, e = [...v.equipos, ...v.pendientes || []].find(q => q.id === +x); visto = e && A.monta(e.banda, 'v' + e.id + JSON.stringify(e.banda).length); A.pinta(); },
    acepta: async x => { try { await pide('fecha', { p_llave: K.llave, p_cruce: +x, p_que: 'acepta' }); carga(true); } catch (e) { mal(e); } }, propon: x => pideFecha(cr(x), 'propon'), aplaza: x => pideFecha(cr(x), 'aplaza'),
    juega: x => { const c = cr(x); caja(`<h2>Contra ${nom(rival(c))}</h2><p>${c.veces ? 'Ya lo empezaste una vez y no se guardó el resultado. Si lo dejas otra vez, lo pierdes 3 a 0.' : 'Cuenta para la liga y solo vale una vez. Si lo dejas a medias, tendrás una única oportunidad más.'}</p>`, [['A jugar', async () => { try { const n = await pide('empieza', { p_llave: K.llave, p_cruce: c.id }); if (!n) { cierra(); return carga(true); } A.jugar({ m: 'liga', k: 0, cruce: c.id, a: banda(V.yo), b: banda(rival(c)), niv: 1.5, meta: 5, t: 150, regla: '', soyA: soyA(c), can: c.j }); } catch (e) { mal(e); } }], ['Ahora no', cierra]]); },
    sala: x => sala(cr(x)),
    si: x => adm('acepta', +x), no: x => caja('<h2>¿Rechazar este equipo?</h2><p>Se borra su petición. Podrá volver a apuntarse.</p>', [['Rechazar', () => { cierra(); adm('rechaza', +x); }], ['Cancelar', cierra]]),
    fuera: x => caja(`<h2>¿Quitar a ${nomA(+x)}?</h2><p>No podrá volver a apuntarse con esa cuenta.</p>`, [['Quitar', () => { cierra(); adm('fuera', +x); }], ['Cancelar', cierra]]),
    dossier: x => { const e = AD.pendientes.find(q => q.id === +x); caja(`<h2>Dossier de ${esc(e.apodo)}</h2><textarea readonly rows="10" id="lD"></textarea>`, [['Copiar', () => { $('lD').select(); navigator.clipboard?.writeText(e.banda.dos).catch(() => {}); }], ['Cerrar', cierra]]); $('lD').value = e.banda.dos; },
    empieza: () => caja(`<h2>Empezar la liga</h2><p>Se sortea el calendario con los ${AD.equipos.length} equipos aceptados. Después no se pueden añadir más hasta la siguiente.</p><input id="lN" maxlength="40" value="Liga del barrio" aria-label="Nombre de la liga">`, [['Empezar', () => { const n = $('lN').value; cierra(); adm('empezar', null, { nombre: n }); }], ['Todavía no', cierra]]),
    decide: x => { const c = AD.cruces.find(q => q.id === +x); caja(`<h2>Resultado del directo</h2><div class="fila"><label>${nomA(c.a)}<input id="lX" inputmode="numeric" maxlength="2"></label><label>${nomA(c.b)}<input id="lY" inputmode="numeric" maxlength="2"></label></div><p>Con 0 a 0, ninguno suma.</p><p id="lE" role="status"></p>`, [['Guardar', () => { const a = $('lX').value, b = $('lY').value; if (!/^\d+$/.test(a) || !/^\d+$/.test(b) || a === b && +a) { $('lE').textContent = 'Pon los goles de los dos, sin empate.'; return; } cierra(); adm('decide', c.id, { ga: +a, gb: +b }); }], ['Cancelar', cierra]]); },
  };

  // ---------- directo ----------
  const lee = id => { try { const e = JSON.parse(localStorage.getItem('reydelcano-directo')); return e && e.cruce === id ? e.est : null; } catch (x) { return null; } };
  function corta() { clearInterval(lat); lat = 0; enSala = false; cual = null; const r = red; red = null; r?.cierra(); }
  async function sala(c) {
    corta(); cual = c; enSala = true; pintaSala('Entrando al vestuario');
    const mira = async () => { try { const r = await pide('presente', { p_llave: K.llave, p_cruce: c.id }); if (cual !== c) return; c.esta = r.rival; if (!red) abre(c, r.sala); else if (!red.M) pintaSala(); } catch (e) { if (cual !== c || red?.M) return; if (/conexión/.test(e.message)) return pintaSala(e.message); corta(); mal(e); carga(true); } };
    await mira(); if (cual === c) lat = setInterval(mira, 10000);
  }
  function abre(c, clave) {
    red = new Directo({ abre: A.puente().abre, turno: A.puente().turno, sala: clave, jefe: soyA(c), est: lee(c.id), cambia: () => { if (red && cual === c) red.M ? espera() : pintaSala(); }, guarda: est => { try { localStorage.setItem('reydelcano-directo', JSON.stringify({ cruce: c.id, est })); } catch (e) {} },
      empieza: est => { enSala = false; A.jugar({ m: 'directo', k: 0, cruce: c.id, a: banda(V.yo), b: banda(rival(c)), niv: 1.4, meta: 5, t: 150, regla: '', soyA: soyA(c), can: c.j, red }, est); } });
    pintaSala();
  }
  function pintaSala(aviso) {
    if (!enSala) return; const c = cual, r = nom(rival(c)), si = red?.hay, ellos = si && red.rival.listo, h = !red ? aviso || 'Entrando al vestuario' : aviso ? aviso : !red.dentro ? 'Conectando' : red.cola && A.puente().aviso ? A.puente().aviso(red.cola) : si ? ellos ? `${r} está listo.` : `${r} está en el vestuario.` : c.esta ? `${r} está entrando.` : `${r} todavía no ha llegado. Deja esta pantalla abierta.`;
    caja(`<h2>Vestuario</h2><p>Contra ${r}, los dos a la vez. Gana quien llegue antes a 5 goles o vaya por delante a los dos minutos y medio.</p><p class="nota" role="status">${h}</p>${red && (!si || red.cola) && A.puente()?.apoyo ? `<p class="apoyo">${A.puente().apoyo()}</p>` : ''}${red && red.est ? `<p>Seguís donde lo dejasteis: ${red.est.goles.join(' a ')}.</p>` : ''}`, [[red && red.listo ? 'Esperando a tu rival' : 'Estoy listo', () => { if (red && !red.listo) { red.listo = true; A.pantalla(); red.late(); pintaSala(); } }], ...A.puente()?.invita && !si ? [['Avisar a mi rival', async () => { const q = await A.puente().invita(String(c.id)); if (cual === c && !red?.M && q === 'copied') pintaSala('Enlace copiado. Pégaselo a tu rival.'); }]] : [], ['Salir del vestuario', () => { corta(); cierra(); carga(true); }]]);
  }
  function espera() { if (red.espera) caja(`<h2>Se ha cortado</h2><p>Esperando a que vuelva ${nom(rival(cual))}. El marcador está guardado.</p>`, [['Seguir esperando', () => {}], ['Salir y seguir otro día', () => { corta(); A.menu('liga'); carga(true); }]]); else if ($('capa').querySelector('h2')?.textContent === 'Se ha cortado') cierra(); }
  // Final de un partido de liga: manda el resultado, siempre contado desde el equipo A.
  function fin(m, c) {
    const v = l => c.soyA ? l : [l[1], l[0]], [ga, gb] = v(m.goles), args = { p_cruce: c.cruce, p_ga: ga, p_gb: gb, p_goles: v(m.tantos) };
    if (c.m === 'directo') { try { localStorage.removeItem('reydelcano-directo'); } catch (e) {} }
    manda(c.m === 'directo' ? 'directo' : 'resultado', args).then(() => carga(true), () => { fallo = 'No hay conexión. El resultado está guardado y se enviará al volver.'; });
    return { txt: c.m === 'directo' ? 'El directo vale 6 puntos. El resultado cuenta cuando llegue el de los dos móviles.' : 'Resultado enviado a la liga.', bs: [['Volver a la liga', () => { corta(); A.menu('liga'); carga(true); }]] };
  }
  return { invitado: x => { cita = +x || 0; visto = null; A.ir('liga'); carga(); }, vistas, fin, corta, carga, clic: d => clics[d.l]?.(d.x), fondo: () => visto, abre: () => { visto = null; A.ir('liga'); carga(); }, resumen: () => !yo() ? 'Entra con tu cuenta' : !dentroYa() ? 'Apúntate con tu equipo' : V && V.pendiente ? 'Esperando a que te acepten' : V && V.liga ? V.liga.nombre : 'Tu apodo: ' + (K.apodo || ''), get red() { return red; }, get V() { return V; } };
}
if (typeof module !== 'undefined') module.exports = { tablaDe, goleadoresDe };
