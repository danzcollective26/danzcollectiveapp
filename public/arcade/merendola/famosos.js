// Merendola Blindada: los famosos. Superhéroes, gente de los libros de historia y vecinos, todos en broma y con diseño propio.
'use strict';
// Se ganan jugando: cada uno entra en el equipo al acabar su episodio, y con todas las estrellas sale su versión dorada
const FAMOSOS = [
  P('zanahorios', 'Zanahorios', 'blanca', { muni: 0, voz: 0, baile: 0 }, 'Hoy no me apartas al borde.', '¡Y sin postre!', '¡Me han pelado!'),
  P('paraguas', 'Capitán Paraguas', 'gambin', { muni: 7, voz: 1, baile: 1 }, 'Puedo estar así todo el día.', 'Tápate, que llueve.', '¡Se me ha vuelto del revés!'),
  P('pantera', 'Pantera de Barrio', 'kiko', { muni: 14, voz: 0, baile: 2 }, '¡Barrio para siempre!', 'De aquí no pasa ni el bus.', '¿Quién tiene mis llaves?'),
  P('troncoso', 'Troncoso', 'blanca', { muni: 6, voz: 0, baile: 3 }, 'Aquí todo esto era campo.', 'De tal palo, tal astilla.', '¡Que me quedo en serrín!'),
  P('mapachin', 'Mapachín Averías', 'kiko', { muni: 14, voz: 3, baile: 1 }, 'Son cincuenta por mirarlo.', 'Eso ya venía roto.', '¡Está en garantía!'),
  P('extrarradio', 'Dr. Extrarradio', 'gambin', { muni: 7, voz: 1, baile: 1 }, 'Recalculando diagnóstico…', 'Reposo y dos rotondas.', '¡Me he pasado la salida!'),
  P('bocachancla', 'El Bocachancla', 'kiko', { muni: 11, voz: 0, baile: 2 }, 'Somos… muy de playa.', '¡Chanclazo!', '¡Se me ha roto la tira!'),
  P('pulpo', 'Dr. Pulpo a Feira', 'pura', { muni: 3, voz: 1, baile: 3 }, 'Ocho manos y una receta.', 'Con pimentón y al plato.', '¡Me habéis dejado duro!'),
  P('tutankamion', 'Tutankamión', 'blanca', { muni: 15, voz: 0, baile: 3 }, 'Vehículo largo y faraónico.', 'Descargado en el museo.', '¡Maldición de la ITV!'),
  P('cleopatata', 'Cleopatata', 'gambin', { muni: 0, voz: 2, baile: 1 }, 'Un reino y ración grande.', 'Frito quedas.', '¡Mi salsa! ¡Mi reino!'),
  P('bonaparche', 'Bonaparche', 'pura', { muni: 8, voz: 1, baile: 0 }, 'Con un ojo me sobra.', 'Conquistado y remendado.', '¡Otra vez Waterloo no!'),
  P('cesar', 'Ensalada César', 'gambin', { muni: 1, voz: 0, baile: 0 }, 'Llegué, vi y aliñé.', 'Alea iacta picatoste.', '¿Tú también, lechuga?'),
  P('gengiscan', 'Gengis Can', 'kiko', { muni: 0, voz: 0, baile: 2 }, '¡Todo esto lo he meado yo!', 'Conquistado. Buen chico yo.', '¡Auuu! ¡Al veterinario no!'),
  P('juana', 'Juana del Arca', 'blanca', { muni: 6, voz: 2, baile: 1 }, '¡Subid de dos en dos!', 'De tu especie ya hay dos.', '¡Hombre al agua!'),
  P('davinci', 'Leonardo da Pinchos', 'pura', { muni: 12, voz: 1, baile: 1 }, 'Lo inventé antes de comer.', 'Obra maestra. Con palillo.', '¡Era solo un boceto!'),
  P('mozarte', 'DJ Mozarte', 'pura', { muni: 4, voz: 2, baile: 2 }, 'Esto lo pinché con cinco años.', 'Final en re mayor.', '¡Me saltó la aguja!'),
  P('cunado', 'El Cuñado', 'blanca', { muni: 5, voz: 1, baile: 0 }, 'Yo eso te lo hago por la mitad.', 'Te lo dije.', '¡Era el tanque, no yo!'),
  P('zapatilla', 'Madre Zapatilla', 'pura', { muni: 10, voz: 2, baile: 2 }, '¡Como vaya yo y lo encuentre…!', '¿Ves como te caías?', '¡A mí no me contestes!'),
  P('guiri', 'Guiri Gamba', 'gambin', { muni: 3, voz: 1, baile: 3 }, 'Con esta crema no me quemo.', '¡Olé mi crema solar!', '¡Me quemo! ¡Me quemo!'),
  P('becario', 'El Becario', 'kiko', { muni: 8, voz: 3, baile: 0 }, '¿Esto cuenta como prácticas?', '¿Me lo ponéis en el currículum?', 'Se lo digo a mi tutor.')
];
{
  const O = { zanahorios: 'furia', paraguas: 'aguanta', pantera: 'corre', troncoso: 'cura', mapachin: 'recarga', extrarradio: 'vista', bocachancla: 'cerca', pulpo: 'recarga', tutankamion: 'embiste', cleopatata: 'frena', bonaparche: 'furia', cesar: 'carga', gengiscan: 'embiste', juana: 'aguanta', davinci: 'carga', mozarte: 'compas', cunado: 'furia', zapatilla: 'cerca', guiri: 'dulce', becario: 'corre' };
  for (const p of FAMOSOS) { p.poder = O[p.id]; p.famoso = true; p.cara = 'caras/' + p.id + '.webp'; }
}
// Episodios: tres misiones y la última siempre es un combate de los de toda la vida
const EPI_FAMOSOS = {
  zanahorios: ['La verdura apartada', `Operación pelador|Con el pelador en mi mano nadie me pela. Y ya que estoy, me llevo las cucharas.|sigilo|c|1||5
Guerra al postre|Si no hay magdalenas, alguien me mirará a mí.|magdalenas|p|2|troncoso,mapachin|14
El último del plato|El Capitán Paraguas me apartó al borde. Hoy repite ración.|duelo|p|2|paraguas|3`],
  paraguas: ['Alerta por lluvia', `Todos bajo techo|Caen chuzos. Aguanta el tipo y el paraguas.|aguanta|p|1|bocachancla,mapachin,pulpo|45
Que no se moje la tarta|No se moja. No se toca. No se negocia.|defiende|c|2|zanahorios,troncoso,mapachin|60
Hoy no escampa|Zanahorios lleva aquí desde el desayuno. Yo también.|duelo|j|2|zanahorios|3`],
  pantera: ['El rey del bloque', `Las llaves del barrio|Cinco juegos de llaves tirados por ahí. Sin despertar a la vecina.|sigilo|b|1||5
Carrera de portales|Del bazar a la plaza en doce aros. Yo salgo el último.|carrera|f|2|gengiscan,mapachin,guiri|12
Esa plaza es mía|El Bocachancla ha aparcado en mi sitio.|duelo|b|2|bocachancla|3`],
  troncoso: ['El árbol de la plaza', `Mi sombra es mía|Llevo aquí desde 1870 y ese plato ha estado siempre a mi sombra. Ocupadlo.|batalla|p|1|zanahorios,cesar,juana|50
¡Viene el rodillo!|El rodillo es primo mío, pero no atiende a razones. ¡Corred, que yo tengo raíces!|huida|f|2
A garrotazos|En mis tiempos esto se arreglaba en la plaza. Que vengan todos juntos.|derribos|p|2|zanahorios,bonaparche,juana|8`],
  mapachin: ['Presupuesto sin compromiso', `Piezas de segunda mano|No es robar. Es reciclar sin avisar.|roba|j|1|cunado,becario,paraguas|2
Entrega urgente|El motor va en el carro. Si se cae, ya venía así.|escolta|f|2|pantera,gengiscan,bocachancla
La garantía|El Cuñado dice que él lo arregla por la mitad. Con cinta.|duelo|f|2|cunado|3`],
  extrarradio: ['La cuarta salida', `Doce rotondas|Tengo una urgencia al otro lado de la M-40. Desde el martes.|carrera|f|1|tutankamion,guiri,pantera|12
Operación salida|El navegador dice que siga recto. Detrás viene un rodillo.|huida|j|2
Segunda opinión|El Doctor Pulpo receta pimentón. Yo, media vuelta donde sea posible.|duelo|e|2|pulpo|3`],
  bocachancla: ['Primera línea de playa', `Plantar la toalla|Toda la arena, de nuestro color. Madrugamos. Los dos.|pintar|p|1|guiri,paraguas,pulpo
Hora punta en el chiringuito|Todos quieren mesa y nadie ha reservado.|oleadas|b|2||4
Ni un chanclazo más|Madre Zapatilla juega en mi terreno: el calzado.|duelo|p|3|zapatilla|3`],
  pulpo: ['Receta con ocho manos', `Punto de cocción|Tres sustos en agua hirviendo. No te quedes dentro.|aguanta|c|1|cleopatata,cesar,becario|45
Que no se enfríe|El plato de madera va en el carro. Sin él no es a feira.|escolta|f|2|guiri,bocachancla,gengiscan
Doctor contra Doctor|Extrarradio no terminó la carrera. Se pasó la salida.|duelo|c|2|extrarradio|3`],
  tutankamion: ['Vehículo largo', `La pirámide en ruta|Llevo una pirámide desmontada. Faltan las instrucciones.|escolta|f|1|gengiscan,pantera,bonaparche
Peaje maldito|Cañones a los lados y no llevo suelto. Adelante.|avanza|f|2
Prioridad faraónica|Cleopatata dice que el Nilo es de sentido único.|duelo|p|2|cleopatata|3`],
  cleopatata: ['Reina de la freidora', `Baño de salsa|Yo me baño en salsa y el suelo también.|pintar|c|1|cesar,tutankamion,guiri
La patata real|Es de la familia. Aun así, pásala.|patata|b|2|cesar,bonaparche,juana,tutankamion
Mi reino, mi ración|César quiere compartir el plato. Las reinas no compartimos.|duelo|c|2|cesar|3`],
  bonaparche: ['A ojo', `Puntería de un solo ojo|Ocupad el plato. Con un ojo ya lo veo mío.|batalla|j|1|cesar,gengiscan,juana|50
Paso de los Alpes|El suelo está helado y mi caballo se ha dado la vuelta.|carrera|j|2|gengiscan,cesar,juana|10|hielo
Esta la gano|Todos dicen Waterloo. Yo digo revancha.|puntos|f|3|cesar,gengiscan,juana|60`],
  cesar: ['Llegué, vi y aliñé', `Hasta el último picatoste|Quien controle el huerto controla el Imperio.|pintar|p|1|bonaparche,cleopatata,guiri
Las legiones de la nevera|Cuatro oleadas de verdura. ¡En tortuga!|oleadas|c|2||4
¿Tú también, Becario?|Le pedí un café y me trajo una daga. De plástico, pero daga.|derribos|c|2|becario,bonaparche,cleopatata|8`],
  gengiscan: ['El imperio del hueso', `Marcar territorio|El plato es mío. Lo sé porque huele a mí.|batalla|p|1|mapachin,pantera,troncoso|50
¡La pelota!|¡LA PELOTA! ¡LA PELOTA! ¡LA PELOTA!|futbol|j|2|mapachin,pantera|3
La gran muralla de sofás|Bonaparche no me deja subir. Ya veremos.|duelo|j|2|bonaparche|3`],
  juana: ['De dos en dos', `Suben los animales|El elefante viaja en el carro. La jirafa ya ha sacado la cabeza.|escolta|f|1|gengiscan,mapachin,bocachancla
Cuarenta días de diluvio|Bueno, cuarenta y cinco segundos, que la jirafa se marea. Y a oscuras.|aguanta|j|2|paraguas,pulpo,bocachancla|45|noche
Plazas agotadas|Gengis Can se ha comido la lista de pasajeros. Y al que la llevaba, casi.|duelo|p|2|gengiscan|3`],
  davinci: ['El pincho de Vitruvio', `Perspectiva con palillo|El centro del plato es la proporción áurea. Que no lo pise nadie más.|batalla|e|1|mozarte,cunado,guiri|50
La última merienda|Trece a la mesa y una sola tarta. Defiéndela mientras la pinto.|defiende|p|2|mozarte,cunado,guiri|60
Duelo de genios|Mozarte cree que lo suyo es arte. Lo suyo es ruido.|duelo|e|2|mozarte|3`],
  mozarte: ['Sesión en re mayor', `Obertura|Dispara a compás. Mi peluca vibra a 128.|compas|b|1|davinci,extrarradio|6
Minueto en el plato|Tres bailes en tres platos. Con reverencia.|bailes|e|2|cleopatata,davinci,bonaparche|3
Cierre de sala|Todos piden otra. Que se la ganen.|puntos|b|2|davinci,extrarradio,cunado|60`],
  cunado: ['Trae, que yo sé', `Barbacoa controlada|Las brasas las llevo yo. Tú aplasta magdalenas.|magdalenas|p|1|becario,guiri|14
Tiro al blanco de feria|El plato está trucado. Aun así me llevo el peluche.|batalla|b|2|becario,guiri,mapachin|50
Garantía de cuñado|Mapachín cobra por mirar. Yo miro gratis.|duelo|p|2|mapachin|3`],
  zapatilla: ['Como vaya yo', `¿Y esa habitación?|Todo por el suelo. Subid al plato, que voy a pasar la escoba.|batalla|j|1|becario,cunado,bocachancla|50
Luces fuera|He apagado la luz a las diez. El que siga despierto, friega.|derribos|j|2|becario,cunado,bocachancla|6|noche
La chancla y la zapatilla|El Bocachancla dice que lo suyo vuela más. Ay, hijo.|duelo|c|2|bocachancla|3`],
  guiri: ['Sol y paella', `Ruta turística|Diez aros, diez fotos. En todas sale mi dedo.|carrera|f|1|cunado,pulpo,tutankamion|10
Sin crema|Cuarenta y cinco segundos al sol del mediodía. Ya estoy hecho.|aguanta|p|2|bocachancla,cunado,pulpo|45
La última tumbona|Todos la quieren y mi toalla llegó antes.|derribos|p|2|bocachancla,cunado,zapatilla|8`],
  becario: ['Contrato en prácticas', `Tres cafés y un sobre|Recoge cinco cucharas sin que te pidan otra cosa.|sigilo|e|1||5
La patata caliente|El marrón es del departamento. De cualquiera menos el mío.|patata|c|2|cunado,cesar,mapachin,extrarradio
Reunión de cinco minutos|Lleva tres horas. De aquí se sale luchando.|derribos|e|2|cunado,cesar,extrarradio|8`]
};
