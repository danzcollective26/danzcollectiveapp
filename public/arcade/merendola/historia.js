// Merendola Blindada: modo historia. La gran merendola (doce misiones que regalan piezas) y un episodio por personaje.
'use strict';
const CAPS = [['picnic', 'Alguien se lleva la merienda'], ['cocina', 'El rastro de las peladuras'], ['juguetes', 'La guarida de Zanahorios']];
// tipo: [objetivo, texto]. foes y pals: [piloto, base de serie o tanque a piezas]. gana: piezas; extra: premio por las tres estrellas
const MISIONES = [
  { c: 0, n: 'Se acabó la siesta', by: 'juanfranela', t: 'Gengis Can y Brocolón se han colado en el picnic. Échalos de la mesa.', k: 'derribos', q: 4, s: 150, lv: 'facil', foes: ['gengiscan', 'brocolon'], pals: 1, gana: ['w:donuts', 'g:agua'], extra: 'a:molinillo' },
  { c: 0, sitio: 'club', n: 'Baila en su plato', by: 'luismisil', t: 'Cuando caiga uno, para encima de su plato y baila. Que se entere toda la pista.', k: 'bailes', q: 3, s: 150, lv: 'facil', foes: ['guiri', 'momirollo', 'bocachancla'], pals: 2, gana: ['t:magdalena', 'p:chicle'], extra: 'a:sombrilla' },
  { c: 0, sitio: 'juguetes', n: 'Lluvia dulce', by: 'chichabass', t: 'Caen magdalenas del cielo. Aplástalas antes de que alguien se lleve la mitad.', k: 'magdalenas', q: 16, s: 90, lv: 'facil', foes: ['mapachin', 'guiri'], pals: 1, gana: ['g:batidora', 'p:menta'], extra: 'a:vela' },
  { c: 0, n: 'Brocolón se crece', by: 'bauldozer', t: 'Se ha comido toda la verdura y ahora es enorme. Dale por detrás.', k: 'jefe', q: 1, s: 180, lv: 'normal', jefe: ['brocolon', 750, 1.5, { h: 'kiko', t: 'kiko', g: 'rodillo' }], foes: ['momirollo'], pals: 2, gana: ['h:pato', 'p:mostaza'], extra: 'a:globo' },
  { c: 1, n: 'Ocupa la encimera', by: 'ron007', t: 'El rastro acaba en la nevera. Ocupad el plato y disimulad.', k: 'batalla', q: 60, s: 150, lv: 'facil', foes: ['nigiri', 'cubito', 'pulpo'], pals: 2, gana: ['w:limones', 'g:lapiz'], extra: 'a:cuchara' },
  { c: 1, n: 'Al ritmo del grifo', by: 'chichabass', t: 'Dispara justo cuando el aro se cierra sobre la mira. Escucha la gota.', k: 'compas', q: 5, s: 120, lv: 'facil', foes: ['pulpo', 'nigiri', 'momirollo'], pals: 1, gana: ['t:cubo', 'p:cielo'], extra: 'a:altavoz' },
  { c: 1, sitio: 'furgoneta', n: 'Aguanta el hervor', by: 'monolito', t: 'Vienen tres. Ninguno está en la lista. Aguanta la puerta.', k: 'aguanta', q: 50, vidas: 5, s: 50, lv: 'normal', foes: ['cubito', 'nigiri', 'pulpo'], pals: 1, gana: ['g:rodillo', 'w:vinilos'], extra: 'p:regaliz' },
  { c: 1, n: 'El Conde descongelado', by: 'cosanostra', t: 'El Conde tiene la llave y cero carisma. Una toma y a casa.', k: 'jefe', q: 1, s: 180, lv: 'normal', jefe: ['cubito', 820, 1.4, { h: 'micro', t: 'dado', g: 'lapiz' }], foes: ['nigiri'], pals: 2, gana: ['h:micro', 't:dado'], extra: 'a:banderin' },
  { c: 2, n: 'Motín de juguetes', by: 'jokannon', t: 'Zanahorios me ha revuelto a los juguetes. Quitadles el plato y los reimprimo.', k: 'batalla', q: 60, s: 180, lv: 'medio', foes: ['mapachin', 'gomialien', 'tenedor'], pals: 2, gana: ['h:coche', 'p:uva'], extra: 'a:flamenco' },
  { c: 2, n: 'Conga en la alfombra', by: 'juanfranela', t: 'Hoy se baila hasta el final. Si los juguetes se pican, se pasan a nuestro bando.', k: 'batalla', q: 80, s: 180, lv: 'medio', foes: ['momirollo', 'mozarte', 'cunado'], pals: 2, gana: ['g:trompeta', 't:pinata'], extra: 'p:rosa' },
  { c: 2, sitio: 'estudio', n: 'Sin refuerzos', by: 'leonidas', t: 'Hoy el ejército eres tú. Los otros trescientos tenían ensayo.', k: 'derribos', q: 5, s: 180, lv: 'normal', foes: ['nigiri', 'tenedor'], pals: 0, gana: ['w:juguete', 'p:tomate'], extra: 'p:acido' },
  { c: 2, n: 'El rey de la nevera', by: 'alpixel', t: 'Nadie lo quiere en su plato y se ha quedado con el de todos. Devuélvelo a su cajón.', k: 'jefe', q: 1, s: 210, lv: 'fuerte', jefe: ['zanahorios', 1650, 1.6, { h: 'micro', t: 'pinata', g: 'rodillo', p: 'uva' }], foes: ['cubito', 'brocolon'], pals: 2, gana: ['h:bloques', 'p:oro', 'x:zanahorios'], extra: 'a:bola' }
];
// La batalla corta que sale sola tras la primera misión: enseña el plato que se mueve y el último baile
// Los retos tienen tres escalones; «Normal» y «Muy picante» usan el más cercano
const nv = l => ({ medio: 'normal', fuerte: 'dificil' })[l] || l;
const PRIMERA = { tipo: 'primera', i: 0, n: 'Tu primera batalla', by: 'luismisil', k: 'batalla', q: 50, s: 150, sitio: 'cocina', lv: 'facil', foes: ['gengiscan', 'guiri', 'momirollo'], pals: 2 };
const piezaDe = s => { const [t, k] = s.split(':'); return t === 'x' ? ['Personaje', 'Zanahorios'] : [PIEZAS[t][0], PIEZAS[t][1][k].n]; };
const donde = {}; MISIONES.forEach((m, i) => { m.tipo = 'camp'; m.i = i; m.sitio = m.sitio || CAPS[m.c][0]; for (const g of m.gana) donde[g] = [i, false]; donde[m.extra] = [i, true]; });

// ---------- Episodios ----------
// Cada misión: nombre | texto | reto | sitio p,c,j,e,b,f | nivel 1-3 | rivales (o jefe) | cantidad | locura (hielo, mini, noche)
// La última es siempre un enfrentamiento de los de toda la vida contra su rival de la historia
const EPIS = {}, AJUSTE = { leonidas4: { vidas: 5 }, monolito4: { vidas: 5 }, paraguas1: { tarta: 1450 } };   // retoques de una misión suelta: episodio y número, contando desde cero
const EPI = {
  juanfranela: ['El hilo perdido', `La percha vacía|Alguien ha robado el ovillo con el que coso el escenario. Sigue el hilo, pero agáchate.|avanza|p|1
Hilvanar a oscuras|Las agujas buenas están en la cocina y hay focos por todas partes. Ni un ruido.|sigilo|c|1||4
Carrera de medias|Quien cruce antes los aros se queda con la tela. No corras: vuela.|carrera|j|2|mapachin,guiri,pantera|10
A medida del gigante|Momirollo se ha enrollado con mi ovillo y ha crecido cuatro tallas. Hay que meterle el bajo.|jefe|j|2|momirollo
La última puntada|Momirollo quiere la revancha, cara a cara. Le queda grande.|duelo|p|2|momirollo|3`],
  chichabass: ['Se fue el bajo', `Prueba de sonido|Sin bajo no hay fiesta. Dispara a compás y despiertas los altavoces.|compas|e|1|mozarte,cubito|6
Derrama la mezcla|Pinta el estudio de salsa. Que se vea la onda.|pintar|e|1|mozarte,cunado,guiri
El rodillo del bajón|Alguien ha soltado el rodillo de amasar. Suena grave porque viene hacia ti.|huida|j|2
Bafle a domicilio|El carro lleva mi subwoofer. Si lo rompen, bailamos en silencio.|escolta|p|2|mozarte,cubito,bocachancla
Batalla de graves|DJ Mozarte y su orquesta contra los nuestros. Sube eso.|puntos|e|2|mozarte,extrarradio,cubito|60`],
  jokannon: ['Impresión fallida', `Calibrando la boquilla|Unas dianas para ajustar el pulso. Capa a capa, colega.|dianas|j|1||10
Soporte vital|La tarta es una pieza de veinte horas. Que nadie la mueva de la cama.|defiende|c|1|davinci,mapachin,nigiri|50
Piezas de recambio|Tienen mi bobina naranja en su base. Voy, la cojo y vuelvo.|roba|j|2|mapachin,cubito,davinci|2
Todo a escala|He impreso a todos en pequeño y ahora no hay quien les acierte.|derribos|e|2|troncoso,gomialien,guiri|8|mini
A la primera, sin soportes|Leonardo da Pinchos dice que lo hecho a mano es mejor. Que lo demuestre.|duelo|j|2|davinci|3`],
  luismisil: ['Cuenta atrás', `Tres, dos, uno…|Diez aros antes que Gomialien. YEEEEEPOOOO.|carrera|p|1|gomialien,extrarradio,guiri|10
Lluvia de meteoritos|Son magdalenas, pero caen igual. Aplástalas todas.|magdalenas|c|1|gomialien,extrarradio|14
Zona de lanzamiento|Los cañones no me dejan llegar a la rampa. De escondite en escondite.|avanza|j|2
Fuga de combustible|El suelo está helado y no frena nadie. Aguanta en pie.|aguanta|c|2|gomialien,extrarradio,cubito|45|hielo
Impacto confirmado|Gomialien contra el misil. Solo uno se queda con el cielo.|duelo|b|2|gomialien|3`],
  mike: ['Lo compro todo', `Inversión inicial|Ellos tienen la tarta y yo tengo prisa. Negocio redondo.|roba|f|1|cunado,bonaparche,mapachin|2
Cucharas de oro|Cinco cucharas y ningún testigo. No preguntes el precio.|sigilo|j|2||5
Transporte de fondos|Ese carro vale más que tu tanque. Escóltalo hasta la caja.|escolta|c|2|cunado,bocachancla,nigiri
Patata financiera|El que la tenga cuando explote pierde la inversión.|patata|b|2|bonaparche,cunado,cleopatata,cesar
Lo que vale tu derrota|Bonaparche quiere comprar mi equipo. Le vamos a dar el cambio.|derribos|b|2|bonaparche,cunado,cleopatata|8`],
  ron007: ['Licencia para merendar', `Expediente Cuchara|Entrar, coger cinco cucharas, salir. Ni visto ni merendado.|sigilo|c|1||5
Campo de tiro|El laboratorio me ha dado balas nuevas. Hay que probarlas en dianas.|dianas|c|1||12
Persecución en alfombra|Si cruzan los aros antes que yo, se escapan con el dossier.|carrera|j|2|extrarradio,nigiri,pantera|12
Medianoche en el picnic|Han apagado la luz. Enciende los faros y no te fíes de las lechugas.|derribos|p|2|extrarradio,nigiri,cubito|6|noche
Caso archivado|El Doctor Extrarradio llegó tarde a mi revisión. Tres años tarde.|duelo|b|3|extrarradio|3`],
  cosanostra: ['La familia del montaje', `Toma uno|Los figurantes no saben caerse. Enséñales, que grabamos.|derribos|e|1|nigiri,guiri,cunado|6
Escena de acción|Cañones a los lados y tú por el medio. Sin dobles.|avanza|c|2
Travelling|Mi cámara va en el carro. Que no tiemble el plano.|escolta|j|2|nigiri,bocachancla,cunado
Plano general|Quiero todo el suelo de nuestro color. Dirección de arte.|pintar|e|2|bocachancla,cunado,nigiri
Y… ¡corten!|El Bocachancla quería mi papel. Se lo vamos a dar entero.|puntos|e|2|bocachancla,nigiri,cunado|70`],
  leonidas: ['Hoy cenamos en la pista', `Trescientos picatostes|Vienen por oleadas. Tres, y ni un paso atrás.|oleadas|p|1||3
El paso estrecho|Un desfiladero, cañones y una capa roja. Mi terreno.|avanza|p|2
Copa del sello|Hoy ficho a quien meta más goles.|futbol|j|2|tenedor,bonaparche|3
El escudo es la tarta|Esa tarta es disco de oro. Defiéndela como tal.|defiende|e|2|tenedor,bonaparche,juana|60
¡Esto es DANZ!|Sir Tenedor trae a su ejército. Nosotros traemos ganas.|derribos|p|3|tenedor,bonaparche,brocolon|9`],
  bauldozer: ['Montaje y desmontaje', `Entrega de material|El carro va cargado de estructura. Ábrele camino.|escolta|p|1|brocolon,mapachin,tutankamion
Rodillo sin freno|Se ha soltado la apisonadora. Por aquí no era.|huida|c|1
Mano de pintura|El cliente lo quiere todo azul. Y lo quería para ayer.|pintar|f|2|tutankamion,troncoso,brocolon
Demolición controlada|Troncoso ha echado raíces en el escenario y sigue creciendo. Hay que desmontarlo con cuidado.|jefe|f|2|troncoso
Hecho a medida|Troncoso ha vuelto a su talla y pide un mano a mano.|duelo|f|2|troncoso|3`],
  tomyhawk: ['Corte limpio', `Afilar el hacha|Doce dianas. Al centro, como en la feria.|dianas|p|1||12
Leña al hielo|Han helado la cocina. Derrápales encima.|derribos|c|2|cubito,momirollo,paraguas|6|hielo
El trozo grande|La tarta la reparto yo. Tráela a casa.|roba|f|2|cubito,nigiri|2
Patata al corte|Pásala antes de que se cueza. Rápido y sin mirar.|patata|p|2|cubito,nigiri,cesar,cleopatata
Corte final|El Conde Cubito dice que no se derrite por nadie. Ya veremos.|duelo|f|3|cubito|3`],
  monolito: ['Tú no entras', `Control de acceso|La tarta está en la lista. Los demás, no.|defiende|j|1|gomialien,bocachancla,mapachin|50
Se cuela gente|Vienen por oleadas y todos dicen que conocen al DJ.|oleadas|b|1||4
Sala oscura|Se ha ido la luz en mitad del turno. Aguanta la puerta.|aguanta|b|2|aguazombi,momirollo,cubito|45|noche
El invitado enorme|Aguazombi no cabe por la puerta. Explícaselo.|jefe|b|2|aguazombi
Hoy no|Aguazombi trae refuerzos. Derecho de admisión.|derribos|b|3|aguazombi,momirollo,gomialien|9`],
  alpixel: ['Error 404: merienda', `Nivel de prueba|Todos en miniatura. No es un bug, es una feature.|derribos|j|1|becario,gomialien,guiri|7|mini
Rellenar el lienzo|Cada casilla cuenta. Pinta más píxeles que ellos.|pintar|e|2|becario,davinci,cunado
Modo pelota|He programado un partido. La física es casi correcta.|futbol|c|2|becario,gomialien|3
Antivirus|El rodillo borra todo lo que toca. Y te está tocando.|huida|p|3
Rival no encontrado|El Becario sí te ha encontrado. Reinícialo.|duelo|e|3|becario|3`],
  gambin: ['Alta mar de mantel', `Abordaje|Su tarta, mi bodega. ¡Icen el mantel!|roba|p|1|guiri,nigiri,pulpo|2
Entre dos fuegos|Fuertes a babor y a estribor. ¡Avante a cubierto!|avanza|c|2
A la plancha|El Capitán Paraguas dice que el capitán es él. Solo hay una gorra.|duelo|c|2|paraguas|3`],
  brocolon: ['Verdura con carácter', `Brocolón aplasta|Magdalenas malas. Brócoli bueno. Aplasta.|magdalenas|c|1|cunado,cleopatata|14
Brocolón contra muchos|Vienen por oleadas. Brocolón tiene hambre.|oleadas|p|2||4
Come verdura|El Cuñado nunca prueba la guarnición. Hoy sí.|duelo|p|2|cunado|3`],
  cubito: ['Una noche muy fría', `Vuelo nocturno|Solo salgo cuando se apaga la nevera. Seis bocados.|derribos|c|1|pantera,mapachin,nigiri|6|noche
Pista de hielo|He congelado los aros. Usted primero, por favor.|carrera|e|2|juana,paraguas,guiri|10|hielo
Día de descongelar|Madre Zapatilla quiere limpiar el congelador. Conmigo dentro.|duelo|c|2|zapatilla|3`],
  momirollo: ['¿Queda papel?', `El rollo gigante|Mi primo viene rodando. No es cariñoso.|huida|c|1
La tumba del rollo|Aguanta en la oscuridad. Es mi salón.|aguanta|e|2|aguazombi,cubito,nigiri|45|noche
Te dejo sin rollo|Tutankamión y yo discutimos quién es más momia.|duelo|c|2|tutankamion|3`],
  nigiri: ['Silencio y wasabi', `El camino del arroz|Que no te vean. Que no te huelan.|sigilo|c|2||5
Doce cortes|Doce dianas. Respira. Suelta.|dianas|p|2||12
Honor en la tabla|Sir Tenedor no sabe usar palillos. Lección final.|duelo|e|3|tenedor|3`],
  aguazombi: ['Hambre de guacamole', `Levantarse tarde|Cereeebros. Bueno, vale, tartas.|roba|p|1|cesar,guiri,becario|2
Plaga|Esta vez los que vienen en oleadas son los vivos.|oleadas|b|2||4
Se me ha ido el hueso|Gengis Can lo encontró y no me lo devuelve.|duelo|p|2|gengiscan|3`],
  gomialien: ['Venimos en plan merienda', `Primer contacto|Los terrícolas juegan con una esfera. Imitarlos.|futbol|p|1|gengiscan,guiri|2
Abducción silenciosa|Recoger cinco muestras metálicas. Evitar los focos.|sigilo|e|2||5
Mi casa… teléfono|Mapachín tiene nuestra antena. La vende por piezas.|duelo|f|2|mapachin|3`],
  tenedor: ['En guardia, servilleta', `La justa|Quien antes cruce los aros será armado caballero.|carrera|p|1|juana,bonaparche,guiri|10
El santo pastel|Está en su castillo. Hay que traerlo tres veces.|roba|j|2|cesar,juana|3
Pinchado con honor|Brocolón es lo más parecido a un dragón que hay en la mesa. Al menos es verde.|duelo|p|3|brocolon|3`]
};
const BASEK = { batalla: [80, 180], oleadas: [3, 300], avanza: [100, 210], huida: [100, 150], escolta: [100, 190], carrera: [10, 130], roba: [2, 180], defiende: [50, 60], dianas: [10, 60], sigilo: [5, 160], patata: [4, 180], pintar: [1e9, 80], futbol: [3, 180], duelo: [3, 170], red: [3, 180], redeq: [8, 200], redfut: [3, 180], redsal: [1e9, 80], derribos: [6, 170], bailes: [3, 170], magdalenas: [14, 90], compas: [6, 110], puntos: [60, 150], aguanta: [45, 45], jefe: [1, 190] };
// Monta una misión completa a partir de lo mínimo
function reto(k, o = {}) {
  const [q, s] = BASEK[k], R = RETOS[k], m = { k, q, s, lv: 'normal', foes: [], pals: R.pals ?? (k === 'aguanta' ? 1 : 2), vidas: R.vidas, sitio: 'picnic', tipo: 'libre', n: '', ...o };
  if (k === 'aguanta' || k === 'defiende') m.s = m.q; if (k === 'aguanta') m.vidas = 4; if (k === 'jefe' && m.foes.length) { m.jefe = [m.foes[0], { facil: 480, normal: 580, dificil: 750 }[nv(m.lv)], 1.5]; m.foes = []; m.pals = 2; } return m;
}
Object.assign(EPI, EPI_FAMOSOS);
for (const id in EPI) EPIS[id] = { n: EPI[id][0], m: EPI[id][1].split('\n').map((l, i, a) => { const [n, t, k0, s, lv, f, q0, mod] = l.split('|'), bat = i === a.length - 1 && (k0 === 'puntos' || k0 === 'derribos'), k = bat ? 'batalla' : k0, q = bat ? 0 : q0; return reto(k, { n, t, sitio: { p: 'picnic', c: 'cocina', j: 'juguetes', e: 'estudio', b: 'club', f: 'furgoneta' }[s], lv: ['facil', bat ? 'medio' : 'normal', bat ? 'normal' : 'dificil'][lv - 1], foes: f ? f.split(',') : [], ...(+q ? { q: +q } : {}), mod, by: id, tipo: 'ep', ep: id, i, final: i === a.length - 1, ...AJUSTE[id + i] }); }) };

// ---------- Reto del día ----------
// Sale de la fecha de Madrid: la misma misión, el mismo piloto y el mismo tanque para todo el mundo
const DIARIO = { derribos: [7, 120], bailes: [4, 150], magdalenas: [16, 90], compas: [6, 110], carrera: [10, 120], roba: [2, 160], dianas: [12, 60], sigilo: [5, 150], avanza: [100, 200], huida: [100, 140], jefe: [1, 170], duelo: [3, 160], futbol: [3, 170], oleadas: [4, 260], defiende: [50, 50] };
const hoy = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d), dias = f => Math.round(Date.parse(f + 'T12:00:00Z') / 864e5);
function delDia(f) {
  const n = dias(f); let x = (n * 2654435761) >>> 0; const az = m => { x = Math.imul(x ^ x >>> 15, 2246822519) + 0x9e3779b9 >>> 0; return (x ^ x >>> 13) % m; }, saca = l => l.splice(az(l.length), 1)[0];
  const ks = Object.keys(DIARIO), k = ks[(n * 7) % ks.length], [q, s] = DIARIO[k], sitio = Object.keys(ESCENA)[(n * 5 + Math.floor(n / 12)) % 6], pil = EQUIPO[(n * 5) % EQUIPO.length], l = FAMOSOS.map(p => p.id), foes = Array.from({ length: RETOS[k].foes ?? 3 }, () => saca(l)), mod = az(4) || k === 'avanza' || k === 'huida' ? undefined : ['mini', 'noche', 'hielo'][az(3)];
  return reto(k, { q, s, sitio, lv: 'normal', foes, mod, tipo: 'diario', dia: f, pil: pil.id, tanque: pil.tank, n: 'Reto del ' + f.slice(8) + '/' + f.slice(5, 7), ...(k === 'duelo' ? { rival: (p => ({ p, L: serie(p.tank) }))(FAMOSOS.find(p => p.id === foes[0])) } : {}) });
}

// ---------- Lo que se dice ----------
// Grito del especial, uno por piloto: vale con cualquier tanque
const ESP = {
  juanfranela: '¡Puntada doble!', chichabass: '¡Que vibre el mantel!', jokannon: '¡Relleno al cien!', luismisil: '¡Tres, dos, YEPOOO!', mike: '¡Esto te lo cobro!', ron007: 'Esto no ha pasado.', cosanostra: '¡Efectos especiales!', leonidas: '¡Fírmame esto!', bauldozer: '¡Quita, que maniobro!', tomyhawk: '¡Tronco va!', monolito: '¿Nombre y apellidos?', alpixel: '¡Truco activado!',
  gambin: '¡Todo a babor!', brocolon: '¡BROCOLÓN TIENE FIBRA!', cubito: 'Cierre usted la nevera.', momirollo: '¡Doble capa!',
  nigiri: 'El arroz no avisa.', aguazombi: 'Estoy en mi punto.', gomialien: '¡Sonríe, terrícola!', tenedor: '¡Por el segundo plato!'
};
// Al derribar, los del colectivo tienen tres frases y no repiten la última
const REMATE = {
  juanfranela: ['Te queda grande.', 'Te he cogido el bajo.', 'Sin vuelta ni botones.'], chichabass: ['Fuera de tempo.', 'Te has quedado sin graves.', 'Baja tú, que yo subo.'], jokannon: ['A la primera, sin soportes.', 'Pieza defectuosa.', 'Se te ha ido la capa.'], luismisil: ['¡Impacto confirmado!', '¡YEPO y a otra cosa!', 'Has despegado tú.'],
  mike: ['Quédese con el cambio.', 'Rebajado.', 'Te lo descuento.'], ron007: ['Archivado.', 'Nunca estuviste aquí.', 'Expediente cerrado.'], cosanostra: ['Y… ¡corten!', 'Esa toma es buena.', 'Sales en los créditos.'], leonidas: ['Hoy cenamos en la pista.', 'Fuera del sello.', 'Te falta ensayo.'],
  bauldozer: ['Hecho a medida.', 'Desmontado y al camión.', 'Eso no iba ahí.'], tomyhawk: ['Corte final.', 'Al centro, como en la feria.', 'Astillas.'], monolito: ['Hoy no.', 'Con esas ruedas, no.', 'Mañana tampoco.'], alpixel: ['Rival no encontrado.', 'Te falta una actualización.', 'Cerrar sin guardar.']
};
// Zanahorios comenta cada misión principal ganada
const PULLA = [['zanahorios', 'Disfrutad la merienda. A mí, como siempre, al borde.'], ['zanahorios', '¿Bailando sobre los platos? Apuntado.'], ['zanahorios', 'Dieciséis magdalenas. Y de zanahoria, ninguna.'], ['zanahorios', 'Brocolón era lo sano. Lo malo soy yo.'], ['zanahorios', 'La nevera es mía. Hasta el cajón de abajo.'], ['zanahorios', '¿Y ese grifo abierto? Salvajes.'], ['zanahorios', 'Habéis aguantado. Yo aguanto desde 2019 en ese cajón.'], ['cubito', 'Tomad la llave. Él no recibe visitas.'], ['zanahorios', 'Mis juguetes iban por orden de tamaño.'], ['zanahorios', '¿Una conga? ¿Y nadie me avisa?'], ['zanahorios', 'Menuda fiesta. Y yo sin invitación.'], ['zanahorios', 'Es que nadie me invitó.']];
const CIERRE = ['juanfranela', 'Pues siéntate, que sobra tarta.'];
