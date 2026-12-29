// Merendola Blindada: modo historia. La gran merendola (doce misiones que regalan piezas) y un episodio por personaje.
'use strict';
const CAPS = [['picnic', 'Alguien quiere guardar la merienda'], ['cocina', 'El rastro del táper'], ['juguetes', 'La guarida del Marqués']];
// tipo: [objetivo, texto]. foes y pals: [piloto, base de serie o tanque a piezas]. gana: piezas; extra: premio por las tres estrellas
const MISIONES = [
  { c: 0, n: 'Se acabó la siesta', by: 'juanfranela', t: 'Patuco y Brocolón se han colado en el picnic. Échalos de la mesa.', k: 'derribos', q: 4, s: 150, lv: 'facil', foes: ['patuco', 'brocolon'], pals: 1, gana: ['w:donuts', 'g:agua'], extra: 'a:molinillo' },
  { c: 0, n: 'Baila en su plato', by: 'luismisil', t: 'Cuando caiga uno, para encima de su plato y baila. Que se entere todo el mantel.', k: 'bailes', q: 3, s: 150, lv: 'facil', foes: ['purpurina', 'momirollo', 'patuco'], pals: 2, gana: ['t:magdalena', 'p:chicle'], extra: 'a:sombrilla' },
  { c: 0, n: 'Lluvia dulce', by: 'chichabass', t: 'Caen magdalenas del cielo. Aplástalas antes de que las metan en un táper.', k: 'magdalenas', q: 16, s: 90, lv: 'facil', foes: ['astrogato', 'patuco'], pals: 1, gana: ['g:batidora', 'p:menta'], extra: 'a:vela' },
  { c: 0, n: 'Brocolón se crece', by: 'bauldozer', t: 'Se ha comido toda la verdura y ahora es enorme. Dale por detrás.', k: 'jefe', q: 1, s: 180, lv: 'normal', jefe: ['brocolon', 750, 1.5, { h: 'kiko', t: 'kiko', g: 'rodillo' }], foes: ['momirollo'], pals: 2, gana: ['h:pato', 'p:mostaza'], extra: 'a:globo' },
  { c: 1, n: 'Ocupa la encimera', by: 'ron007', t: 'El rastro acaba en la nevera. Ocupad el plato y disimulad.', k: 'puntos', q: 60, s: 150, lv: 'normal', foes: ['nigiri', 'cubito', 'robotijo'], pals: 2, gana: ['w:limones', 'g:lapiz'], extra: 'a:cuchara' },
  { c: 1, n: 'Al ritmo del grifo', by: 'chichabass', t: 'Dispara justo cuando el aro se cierra sobre la mira. Escucha la gota.', k: 'compas', q: 5, s: 120, lv: 'facil', foes: ['robotijo', 'nigiri', 'momirollo'], pals: 1, gana: ['t:cubo', 'p:cielo'], extra: 'a:altavoz' },
  { c: 1, n: 'Aguanta el hervor', by: 'monolito', t: 'Vienen cuatro. Ninguno está en la lista. Aguanta la puerta.', k: 'aguanta', q: 50, vidas: 5, s: 50, lv: 'normal', foes: ['cubito', 'nigiri', 'robotijo', 'purpurina'], pals: 1, gana: ['g:rodillo', 'w:vinilos'], extra: 'p:regaliz' },
  { c: 1, n: 'El Conde descongelado', by: 'cosanostra', t: 'El Conde tiene la llave y cero carisma. Una toma y a casa.', k: 'jefe', q: 1, s: 180, lv: 'normal', jefe: ['cubito', 680, 1.4, { h: 'micro', t: 'dado', g: 'lapiz' }], foes: ['robotijo', 'nigiri'], pals: 2, gana: ['h:micro', 't:dado'], extra: 'a:banderin' },
  { c: 2, n: 'Motín de juguetes', by: 'jokannon', t: 'El Marqués me ha liado a los juguetes. Diez al suelo y los reimprimo.', k: 'derribos', q: 10, s: 180, lv: 'normal', foes: ['robotijo', 'astrogato', 'purpurina', 'brocolon'], pals: 2, gana: ['h:coche', 'p:uva'], extra: 'a:flamenco' },
  { c: 2, n: 'Conga en la alfombra', by: 'juanfranela', t: 'Seis bailes. Si los juguetes se pican, se pasan a nuestro bando.', k: 'bailes', q: 6, s: 180, lv: 'normal', foes: ['momirollo', 'servilleta', 'patuco'], pals: 2, gana: ['g:trompeta', 't:pinata'], extra: 'p:rosa' },
  { c: 2, sitio: 'estudio', n: 'Sin refuerzos', by: 'leonidas', t: 'Hoy el ejército eres tú. Los otros trescientos tenían ensayo.', k: 'derribos', q: 5, s: 180, lv: 'normal', foes: ['nigiri', 'astrogato'], pals: 0, gana: ['w:juguete', 'p:tomate'], extra: 'p:acido' },
  { c: 2, n: 'El Marqués del Táper', by: 'alpixel', t: 'Quiere archivar la fiesta en un táper. Haz clic en la tapa. Fuerte.', k: 'jefe', q: 1, s: 210, lv: 'normal', jefe: ['marques', 950, 1.6, { h: 'micro', t: 'pinata', g: 'rodillo', p: 'uva' }], foes: ['cubito', 'brocolon'], pals: 2, gana: ['h:bloques', 'p:oro', 'x:marques'], extra: 'a:bola' }
];
const piezaDe = s => { const [t, k] = s.split(':'); return t === 'x' ? ['Personaje', 'Marqués del Táper'] : [PIEZAS[t][0], PIEZAS[t][1][k].n]; };
const donde = {}; MISIONES.forEach((m, i) => { m.tipo = 'camp'; m.i = i; m.sitio = m.sitio || CAPS[m.c][0]; for (const g of m.gana) donde[g] = [i, false]; donde[m.extra] = [i, true]; });

// ---------- Episodios ----------
// Cada misión: nombre | texto | reto | sitio p,c,j,e,b,f | nivel 1-3 | rivales (o jefe) | cantidad | locura (hielo, mini, noche)
// La última es siempre un enfrentamiento de los de toda la vida contra su rival de la historia
const EPIS = {};
const EPI = {
  juanfranela: ['El hilo perdido', `La percha vacía|Alguien ha robado el ovillo con el que coso el escenario. Sigue el hilo, pero agáchate.|avanza|p|1
Hilvanar a oscuras|Las agujas buenas están en la cocina y hay focos por todas partes. Ni un ruido.|sigilo|c|1||4
Carrera de medias|Quien cruce antes los aros se queda con la tela. No corras: vuela.|carrera|j|2|patuco,purpurina,astrogato|10
A medida del gigante|Momirollo se ha enrollado con mi ovillo y ha crecido cuatro tallas. Hay que meterle el bajo.|jefe|j|2|momirollo
La última puntada|Momirollo quiere la revancha, cara a cara. Le queda grande.|duelo|p|2|momirollo|3`],
  chichabass: ['Se fue el bajo', `Prueba de sonido|Sin bajo no hay fiesta. Dispara a compás y despiertas los altavoces.|compas|e|1|robotijo,cubito|6
Derrama la mezcla|Pinta el estudio de salsa. Que se vea la onda.|pintar|e|1|tostator,robotijo,nuggetzilla
El rodillo del bajón|Alguien ha soltado el rodillo de amasar. Suena grave porque viene hacia ti.|huida|j|2
Bafle a domicilio|El carro lleva mi subwoofer. Si lo rompen, bailamos en silencio.|escolta|p|2|tostator,cubito,patuco
Batalla de graves|Tostator y su banda contra los nuestros. Sube eso.|puntos|e|2|tostator,robotijo,cubito|60`],
  jokannon: ['Impresión fallida', `Calibrando la boquilla|Unas dianas para ajustar el pulso. Capa a capa, colega.|dianas|j|1||10
Soporte vital|La tarta es una pieza de veinte horas. Que nadie la mueva de la cama.|defiende|c|1|robotijo,tostator,nigiri|50
Piezas de recambio|Tienen mi bobina naranja en su base. Voy, la cojo y vuelvo.|roba|j|2|tostator,cubito,robotijo|2
Todo a escala|He impreso a todos en pequeño y ahora no hay quien les acierte.|derribos|e|2|patuco,astrogato,purpurina|8|mini
A la primera, sin soportes|Robotijo dice que lo hecho a mano es mejor. Que lo demuestre.|duelo|j|2|robotijo|3`],
  luismisil: ['Cuenta atrás', `Tres, dos, uno…|Diez aros antes que Astrogato. YEEEEEPOOOO.|carrera|p|1|astrogato,gomialien,kiko|10
Lluvia de meteoritos|Son magdalenas, pero caen igual. Aplástalas todas.|magdalenas|p|1|gomialien,astrogato|14
Zona de lanzamiento|Los cañones no me dejan llegar a la rampa. De escondite en escondite.|avanza|j|2
Fuga de combustible|El suelo está helado y no frena nadie. Aguanta en pie.|aguanta|c|2|astrogato,gomialien,cubito|45|hielo
Impacto confirmado|Astrogato contra el misil. Solo uno se queda con el cielo.|duelo|b|2|astrogato|3`],
  mike: ['Lo compro todo', `Inversión inicial|Ellos tienen la tarta y yo tengo prisa. Negocio redondo.|roba|f|1|patuco,palillo,croasan|2
Cucharas de oro|Cinco cucharas y ningún testigo. No preguntes el precio.|sigilo|j|2||5
Transporte de fondos|Ese carro vale más que tu tanque. Escóltalo hasta la caja.|escolta|c|2|palillo,patuco,nigiri
Patata financiera|El que la tenga cuando explote pierde la inversión.|patata|b|2|patuco,croasan,palillo,churlock
Lo que vale tu derrota|Croasán quiere comprar mi equipo. Le vamos a dar el cambio.|derribos|b|2|croasan,palillo,patuco|8`],
  ron007: ['Licencia para merendar', `Expediente Cuchara|Entrar, coger cinco cucharas, salir. Ni visto ni merendado.|sigilo|c|1||5
Campo de tiro|El laboratorio me ha dado balas nuevas. Hay que probarlas en dianas.|dianas|c|1||12
Persecución en alfombra|Si cruzan los aros antes que yo, se escapan con el dossier.|carrera|j|2|churlock,nigiri,purpurina|12
Medianoche en el picnic|Han apagado la luz. Enciende los faros y no te fíes de las lechugas.|derribos|p|2|churlock,nigiri,cubito|6|noche
Caso archivado|Churlock sabe demasiado. Uno de los dos sale con esmoquin.|duelo|b|3|churlock|3`],
  cosanostra: ['La familia del montaje', `Toma uno|Los figurantes no saben caerse. Enséñales, que grabamos.|derribos|e|1|nigiri,palillo,patuco|6
Escena de acción|Cañones a los lados y tú por el medio. Sin dobles.|avanza|c|2
Travelling|Mi cámara va en el carro. Que no tiemble el plano.|escolta|j|2|nigiri,cactusbill,palillo
Plano general|Quiero todo el suelo de nuestro color. Dirección de arte.|pintar|e|2|cactusbill,palillo,nigiri
Y… ¡corten!|Cactus Bill quería mi papel. Se lo vamos a dar entero.|puntos|e|2|cactusbill,nigiri,palillo|70`],
  leonidas: ['Hoy cenamos en la pista', `Trescientos picatostes|Vienen por oleadas. Tres, y ni un paso atrás.|oleadas|p|1||3
El paso estrecho|Un desfiladero, cañones y una capa roja. Mi terreno.|avanza|p|2
Copa del sello|Hoy ficho a quien meta más goles.|futbol|j|2|tenedor,croasan|3
El escudo es la tarta|Esa tarta es disco de oro. Defiéndela como tal.|defiende|p|2|tenedor,croasan,nuggetzilla|60
¡Esto es DANZ!|Sir Tenedor trae a su ejército. Nosotros traemos ganas.|derribos|p|3|tenedor,croasan,brocolon|9`],
  bauldozer: ['Montaje y desmontaje', `Entrega de material|El carro va cargado de estructura. Ábrele camino.|escolta|p|1|brocolon,cactusbill,patuco
Rodillo sin freno|Se ha soltado la apisonadora. Por aquí no era.|huida|c|1
Mano de pintura|El cliente lo quiere todo azul. Y lo quería para ayer.|pintar|f|2|cactusbill,nuggetzilla,brocolon
Demolición controlada|Nuggetzilla se ha subido al escenario. Hay que desmontarlo con cuidado.|jefe|f|2|nuggetzilla
Hecho a medida|Nuggetzilla ha vuelto a su talla y pide un mano a mano.|duelo|f|2|nuggetzilla|3`],
  tomyhawk: ['Corte limpio', `Afilar el hacha|Doce dianas. Al centro, como en la feria.|dianas|p|1||12
Leña al hielo|Han helado la cocina. Derrápales encima.|derribos|c|2|reinapolo,cubito,momirollo|6|hielo
El trozo grande|La tarta la reparto yo. Tráela a casa.|roba|f|2|reinapolo,cubito,nigiri|2
Patata al corte|Pásala antes de que se cueza. Rápido y sin mirar.|patata|p|2|reinapolo,nigiri,cubito,palillo
Corte final|Reina Polo dice que no se derrite por nadie. Ya veremos.|duelo|f|3|reinapolo|3`],
  monolito: ['Tú no entras', `Control de acceso|La tarta está en la lista. Los demás, no.|defiende|j|1|gomialien,patuco,astrogato|50
Se cuela gente|Vienen por oleadas y todos dicen que conocen al DJ.|oleadas|b|1||4
Sala oscura|Se ha ido la luz en mitad del turno. Aguanta la puerta.|aguanta|b|2|aguazombi,momirollo,cubito|45|noche
El invitado enorme|Aguazombi no cabe por la puerta. Explícaselo.|jefe|b|2|aguazombi
Hoy no|Aguazombi trae refuerzos. Derecho de admisión.|derribos|b|3|aguazombi,momirollo,gomialien|9`],
  alpixel: ['Error 404: merienda', `Nivel de prueba|Todos en miniatura. No es un bug, es una feature.|derribos|j|1|gomialien,robotijo,purpurina|7|mini
Rellenar el lienzo|Cada casilla cuenta. Pinta más píxeles que ellos.|pintar|e|2|gomialien,tostator,robotijo
Modo pelota|He programado un partido. La física es casi correcta.|futbol|c|2|gomialien,robotijo|3
Antivirus|El rodillo borra todo lo que toca. Y te está tocando.|huida|p|3
Rival no encontrado|Gomialien sí te ha encontrado. Reinícialo.|duelo|e|3|gomialien|3`],
  pura: ['La receta secreta', `¿Quién ha tocado mi masa?|Tres tarteras vacías y migas hacia el pasillo. Voy a mirar.|sigilo|c|1||4
Repartir la merienda|El carro lleva croquetas para todos. Que no enfríen.|escolta|p|2|patuco,tostator,palillo
A la mesa todos|Tostator dice que las hace mejor. Con lo limpia que lo tenía.|duelo|c|2|tostator|3`],
  kiko: ['Sin freno', `¿Cuál es el freno?|He pisado un pedal y han aparecido aros. ¡Pío!|carrera|p|1|purpurina,patuco,astrogato|10
El huevo rodante|Algo muy grande rueda detrás. No es mamá.|huida|p|2
Pío, pío, pam|Patuco se ríe de mis alas. Verás.|duelo|p|2|patuco|3`],
  blanca: ['Leche entera', `Rumiar el terreno|Sin prisa. Pintamos el prado y luego la siesta.|pintar|p|1|nuggetzilla,croasan,cactusbill
La merienda no se toca|He tardado toda la mañana en esa tarta.|defiende|p|2|croasan,nuggetzilla,palillo|55
Mala leche|Croasán quiere mojarse en mí. No hay taza para los dos.|puntos|p|2|croasan,nuggetzilla,palillo|60`],
  gambin: ['Alta mar de mantel', `Abordaje|Su tarta, mi bodega. ¡Icen el mantel!|roba|p|1|palillo,nigiri,patuco|2
Entre dos fuegos|Fuertes a babor y a estribor. ¡Avante a cubierto!|avanza|c|2
A la plancha|Palillo dice que el capitán es él. Solo hay un sombrero.|duelo|c|2|palillo|3`],
  brocolon: ['Verdura con carácter', `Brocolón aplasta|Magdalenas malas. Brócoli bueno. Aplasta.|magdalenas|c|1|nuggetzilla,reinapolo|14
Brocolón contra muchos|Vienen por oleadas. Brocolón tiene hambre.|oleadas|p|2||4
Come verdura|Nuggetzilla nunca prueba la guarnición. Hoy sí.|duelo|p|2|nuggetzilla|3`],
  patuco: ['Me quejaré por escrito', `Mi bañera, mis normas|¡Cuá! ¡Han llevado mi pelota a su portería! ¡Devuélvanla!|futbol|j|1|tostator,croasan|2
Patata de la discordia|¡Que no es mía! ¡Cógela tú!|patata|c|2|croasan,churlock,palillo,purpurina
Hoja de reclamaciones|Le he escrito a Croasán diez cartas. Ahora voy en persona.|duelo|e|2|croasan|3`],
  servilleta: ['Ninguna mancha escapará', `Vertido en la mesa|Pintan todo de rojo. Pues yo, de azul limpio.|pintar|c|1|nuggetzilla,aguazombi,brocolon
Rescate en el pasillo|Se oye a alguien al fondo. Hay cañones, pero también servilletas.|avanza|j|2
Limpio y doblado|Aguazombi va dejando rastro. Se acabó.|derribos|f|2|aguazombi,nuggetzilla,brocolon|8`],
  robotijo: ['Agua fresca activada', `AUTODIAGNÓSTICO|PUNTERÍA AL 40 %. SE REQUIEREN DIANAS.|dianas|c|1||10
SUMINISTRO HÍDRICO|EL CARRO TRANSPORTA HIELO. NO DERRAMAR.|escolta|j|2|cactusbill,tostator,cubito
FUGA CONTROLADA|CACTUS BILL NO BEBE NUNCA. CORREGIR.|duelo|p|2|cactusbill|3`],
  cubito: ['Una noche muy fría', `Vuelo nocturno|Solo salgo cuando se apaga la nevera. Seis bocados.|derribos|c|1|robotijo,patuco,nigiri|6|noche
Pista de hielo|He congelado los aros. Usted primero, por favor.|carrera|c|2|reinapolo,purpurina,astrogato|10|hielo
Frío contra frío|Reina Polo ocupa mi cajón del congelador.|duelo|c|2|reinapolo|3`],
  purpurina: ['Brilla o aparta', `Desfile de purpurina|Baila en cada plato. Con brillo.|bailes|b|1|patuco,momirollo,brocolon|3
Galope arcoíris|Doce aros y una sola melena ganadora.|carrera|p|2|astrogato,kiko,servilleta|12
Arcoíris en tu cara|Sir Tenedor dice que los unicornios no existen.|duelo|b|2|tenedor|3`],
  momirollo: ['¿Queda papel?', `El rollo gigante|Mi primo viene rodando. No es cariñoso.|huida|c|1
La tumba del rollo|Aguanta en la oscuridad. Es mi salón.|aguanta|c|2|aguazombi,cubito,nigiri|45|noche
Te dejo sin rollo|Aguazombi y yo discutimos quién da más miedo.|duelo|c|2|aguazombi|3`],
  astrogato: ['Miau, Houston', `Objetos voladores|Cucharas orbitando. Un salto y a la caja de arena.|sigilo|j|1||4
Baja gravedad|El suelo resbala como la Luna. Seis ratones.|derribos|j|2|gomialien,purpurina,patuco|6|hielo
Tirado de la mesa|Gomialien ha aterrizado en mi cojín.|duelo|j|2|gomialien|3`],
  nigiri: ['Silencio y wasabi', `El camino del arroz|Que no te vean. Que no te huelan.|sigilo|c|2||5
Doce cortes|Doce dianas. Respira. Suelta.|dianas|p|2||12
Honor en la tabla|Sir Tenedor no sabe usar palillos. Lección final.|duelo|e|3|tenedor|3`],
  marques: ['Todo al táper', `Cerrado al vacío|La tarta es mía. La vuestra también.|roba|c|2|servilleta,brocolon,pura|2
Conservas|Que nadie se acerque a mi colección.|defiende|j|2|servilleta,robotijo,pura|60
La venganza del Marqués|La Capitana Servilleta me rayó la tapa. Imperdonable.|derribos|f|3|servilleta,pura,brocolon|9`],
  nuggetzilla: ['Ciudad rebozada', `Pisotear|¡GRRR! Magdalenas. ¡GRRR! Pies.|magdalenas|j|1|robotijo,patuco|14
Monstruo suelto|Le disparan desde los tejados. A Nuggetzilla le da igual. Casi.|avanza|j|2
Duelo de titanes|Brocolón también es grande. Solo cabe uno en la ciudad.|duelo|j|2|brocolon|3`],
  reinapolo: ['El reino del congelador', `Suéltalo|Todo el suelo, helado y de mi color.|pintar|c|1|tostator,cactusbill,kiko|0|hielo
La corte de hielo|Cuatro oleadas de calor. Abanicadme.|oleadas|c|2||4
Me da igual el calor|Tostator ha entrado en mi reino a doscientos grados.|duelo|c|2|tostator|3`],
  tostator: ['He vuelto. Con pan.', `Objetivo localizado|ESCÁNER: DOCE DIANAS. TOSTAR.|dianas|j|1||12
Día del molde|EL CARRO LLEVA AL ÚLTIMO PAN INTEGRAL. PROTEGER.|escolta|c|2|pura,croasan,robotijo
Hasta la vista|CROASÁN: MODELO MÁS HOJALDRADO. ELIMINAR.|duelo|c|2|croasan|3`],
  aguazombi: ['Hambre de guacamole', `Levantarse tarde|Cereeebros. Bueno, vale, tartas.|roba|p|1|churlock,servilleta,cactusbill|2
Plaga|Esta vez los que vienen en oleadas son los vivos.|oleadas|b|2||4
Se me ha ido el hueso|Churlock lo encontró y no me lo devuelve.|duelo|p|2|churlock|3`],
  gomialien: ['Venimos en plan merienda', `Primer contacto|Los terrícolas juegan con una esfera. Imitarlos.|futbol|p|1|patuco,kiko|2
Abducción silenciosa|Recoger cinco muestras metálicas. Evitar los focos.|sigilo|p|2||5
Mi casa… teléfono|Astrogato tiene nuestra antena.|duelo|f|2|astrogato|3`],
  palillo: ['El tesoro de la aceituna', `Aceitunas a estribor|Doce tiros, doce aceitunas. ¡Apunten!|dianas|p|1||12
La patata del pirata|Está maldita. Que se la quede otro.|patata|f|2|gambin,nigiri,patuco,cubito
Hombre a la sopa|Gambín y yo, una tabla y un mar de caldo.|duelo|c|2|gambin|3`],
  churlock: ['Elemental, querido café', `La pista del azúcar|Cinco cucharas en la escena del crimen. Sin testigos.|sigilo|p|1||5
El sospechoso huye|Corre en círculos. Clásico.|carrera|c|2|patuco,nigiri,palillo|12
Caso cerrado|Todo apunta al Conde Cubito. Tiene la coartada fría.|duelo|e|2|cubito|3`],
  cactusbill: ['Este mantel es pequeño', `Tiro al bote|Diez dianas antes de que ruede la bola de paja.|dianas|p|1||10
Asalto a la diligencia|Llevo la merienda al pueblo y hay forajidos.|escolta|p|2|palillo,nuggetzilla,patuco
Solo ante el pinchazo|Al mediodía. Sir Tenedor. Una calle.|duelo|p|2|tenedor|3`],
  croasan: ['La campaña del desayuno', `Conquistar la encimera|¡El plato es nuestro! ¡Mantequilla o muerte!|puntos|c|1|tenedor,tostator,pura|50
Cruzar el desfiladero|Nos esperan con cañones. A mí, la guardia hojaldrada.|avanza|p|2
Mi Waterloo|Sir Tenedor. Otra vez. Esta la gano.|derribos|f|3|tenedor,tostator,brocolon|8`],
  tenedor: ['En guardia, servilleta', `La justa|Quien antes cruce los aros será armado caballero.|carrera|p|1|croasan,purpurina,cactusbill|10
El santo pastel|Está en su castillo. Hay que traerlo tres veces.|roba|j|2|croasan,reinapolo,nuggetzilla|3
Pinchado con honor|Nuggetzilla es lo más parecido a un dragón que hay en la mesa.|duelo|p|3|nuggetzilla|3`]
};
const BASEK = { oleadas: [3, 300], avanza: [100, 210], huida: [100, 150], escolta: [100, 190], carrera: [10, 130], roba: [2, 180], defiende: [50, 60], dianas: [10, 60], sigilo: [5, 160], patata: [4, 180], pintar: [1e9, 80], futbol: [3, 180], duelo: [3, 170], red: [3, 180], redeq: [8, 200], redfut: [3, 180], redsal: [1e9, 80], derribos: [6, 170], bailes: [3, 170], magdalenas: [14, 90], compas: [6, 110], puntos: [60, 150], aguanta: [45, 45], jefe: [1, 190] };
// Monta una misión completa a partir de lo mínimo
function reto(k, o = {}) {
  const [q, s] = BASEK[k], R = RETOS[k], m = { k, q, s, lv: 'normal', foes: [], pals: R.pals ?? (k === 'aguanta' ? 1 : 2), vidas: R.vidas, sitio: 'picnic', tipo: 'libre', n: '', ...o };
  if (k === 'aguanta' || k === 'defiende') m.s = m.q; if (k === 'aguanta') m.vidas = 4; if (k === 'jefe' && m.foes.length) { m.jefe = [m.foes[0], { facil: 480, normal: 580, dificil: 750 }[m.lv], 1.5]; m.foes = []; m.pals = 2; } return m;
}
Object.assign(EPI, EPI_FAMOSOS);
for (const id in EPI) EPIS[id] = { n: EPI[id][0], m: EPI[id][1].split('\n').map((l, i, a) => { const [n, t, k, s, lv, f, q, mod] = l.split('|'); return reto(k, { n, t, sitio: { p: 'picnic', c: 'cocina', j: 'juguetes', e: 'estudio', b: 'club', f: 'furgoneta' }[s], lv: ['facil', 'normal', 'dificil'][lv - 1], foes: f ? f.split(',') : [], ...(+q ? { q: +q } : {}), mod, by: id, tipo: 'ep', ep: id, i, final: i === a.length - 1 }); }) };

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
  pura: '¡Toma, para el camino!', kiko: '¿Este botón qué hace?', blanca: '¡Muuucho cuidado!', gambin: '¡Todo a babor!', brocolon: '¡BROCOLÓN TIENE FIBRA!', patuco: '¡Exijo un responsable!', servilleta: '¡Doblez de justicia!', robotijo: 'CHORRO MÁXIMO.', cubito: 'Cierre usted la nevera.', purpurina: '¡Más brillo, más!', momirollo: '¡Doble capa!', astrogato: 'Uy, se me ha caído.',
  nigiri: 'El arroz no avisa.', marques: '¡Esto me lo guardo!', nuggetzilla: '¡GRRR… extracrujiente!', reinapolo: '¡Cerrad esa puerta!', tostator: 'MODO DESCONGELAR.', aguazombi: 'Estoy en mi punto.', gomialien: '¡Sonríe, terrícola!', palillo: '¡Aceitunas a cubierta!', churlock: '¡Lo deduje mojando!', cactusbill: '¡Sin abrazos, forastero!', croasan: '¡Caballería, a untar!', tenedor: '¡Por el segundo plato!'
};
// Al derribar, los del colectivo tienen tres frases y no repiten la última
const REMATE = {
  juanfranela: ['Te queda grande.', 'Te he cogido el bajo.', 'Sin vuelta ni botones.'], chichabass: ['Fuera de tempo.', 'Te has quedado sin graves.', 'Baja tú, que yo subo.'], jokannon: ['A la primera, sin soportes.', 'Pieza defectuosa.', 'Se te ha ido la capa.'], luismisil: ['¡Impacto confirmado!', '¡YEPO y a otra cosa!', 'Has despegado tú.'],
  mike: ['Quédese con el cambio.', 'Rebajado.', 'Te lo descuento.'], ron007: ['Archivado.', 'Nunca estuviste aquí.', 'Expediente cerrado.'], cosanostra: ['Y… ¡corten!', 'Esa toma es buena.', 'Sales en los créditos.'], leonidas: ['Hoy cenamos en la pista.', 'Fuera del sello.', 'Te falta ensayo.'],
  bauldozer: ['Hecho a medida.', 'Desmontado y al camión.', 'Eso no iba ahí.'], tomyhawk: ['Corte final.', 'Al centro, como en la feria.', 'Astillas.'], monolito: ['Hoy no.', 'Con esas ruedas, no.', 'Mañana tampoco.'], alpixel: ['Rival no encontrado.', 'Te falta una actualización.', 'Cerrar sin guardar.']
};
// El Marqués comenta cada misión principal ganada
const PULLA = [['marques', 'Disfrutad la merienda. Os queda poca.'], ['marques', '¿Bailando sobre los platos? Apuntado.'], ['marques', 'Dieciséis magdalenas sin guardar. Qué dolor.'], ['marques', 'Brocolón era lo sano. Lo malo soy yo.'], ['marques', 'La nevera es mía. Lo pone en la etiqueta.'], ['marques', '¿Y ese grifo abierto? Salvajes.'], ['marques', 'Os guardo para el jueves.'], ['cubito', 'Tomad la llave. Él no recibe visitas.'], ['marques', 'Mis juguetes iban por orden de tamaño.'], ['marques', '¿Una conga? ¿Y nadie me avisa?'], ['marques', 'Menuda fiesta. Y yo sin invitación.'], ['marques', 'Es que nadie me invitó.']];
const CIERRE = ['juanfranela', 'Pues siéntate, que sobra tarta.'];
