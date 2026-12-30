# DANZ Idle Studio

El juego ya está en este repositorio. No es una tarjeta vacía.

- Código: `src/arcade/idle` (economía) y `src/arcade/idle/studio` (gráficos nuevos)
- **Sustituido en la biblioteca por EL LOCAL** (decisión del propietario, 27/12/2026; ver más abajo). Sigue abriéndose con
  `?seccion=arcade&juego=idle-studio` y conserva las partidas guardadas.
- Identificador: `idle-studio`
- Los avisos de progreso llevan `claim: false`. Este juego no concede DANZPOINTS.

## Versión hotel isométrico (diciembre 2026)

La parte gráfica se ha rehecho desde cero como un «hotel de píxeles» para el móvil:

- Una nave isométrica con nueve espacios: Música, Envíos, Moda, Vídeo, Los Primos, Sello,
  Seguridad, Cocina y Sala. Los cerrados se ven a oscuras con cinta de obra y su candado.
- Todo se dibuja en código (`studio/pixel.ts`, `furni.ts`, `avatar.ts`, `room.ts`): no hay
  imágenes de otros juegos. Estilo propio con la flor DANZ, el verde lima de ARCADANZ y las
  camisetas reales (Tracks & Cocktails, Club House, Disco Culture).
- Tocas un puesto y tu personaje camina hasta él y trabaja solo. Si sales del espacio, la mesa
  para (o sigue el encargado si ya lo hay). Cada nivel trae muebles nuevos (`studio/layout.ts`).
- El equipo del colectivo aparece en su puesto al 30 y al 60 (Luitzmi, Chicharro, Roncero,
  Juanfran, Cosa, Alpi, Mike, Jokano, León, Tomy) y habla con bocadillos. Sol vive en la
  Cocina, Taro (American Bully) y Amanda en la Sala, Mono en Seguridad. Amanda termina la toma que dejas a medias desde Sala Nv6.
- La rata entra por la puerta de Seguridad cada minuto. Si la tocas antes de que llegue, la echas;
  si no, Mono (con su equipo) tiene la probabilidad de siempre de pararla.
- Pantalla completa propia (por encima de Yeppo), cámara que sigue al personaje, arrastrar para
  mirar, pellizcar o botones +/− para el zoom.

La economía (`idle-engine.ts`, `idle-config.ts`, encargos, productos, guardado) no ha cambiado y
las partidas guardadas siguen valiendo. El prototipo anterior queda en
`DanzIdleStudioPrototipo.tsx` sin usar, para poder volver atrás.

La paleta oficial de la app sigue siendo la de ARCADANZ. Conservar la flor y el wordmark.

## Capa de enganche (revisión frente a juegos del sector)

Va en una clave aparte (`danz-idle-meta-v1`, `studio/meta.ts`) para no tocar la partida:

- Ganar fuera: al volver, "Mientras no estabas" con los Loops ganados (tope 2–8 h según Envíos).
- Monedas que vuelan al contador, contador rodante y "+X/MIN" real del último minuto.
- Mejorar ×1 / ×10 / Máx con lo que ganas en cada compra. Hitos ×2 ventas en Nv 10, 25 y 50.
- Sonido sintetizado propio por zona (no usa canciones del colectivo), se apaga en Tú.
- Vida en la sala: repartidor que se lleva las cajas, visitas del equipo, paquetes entre zonas.
- Día y noche según la hora del móvil. Tareas diarias. Colección de 19 piezas. Color de pared.
- Gira (Nv 60 de Música): reinicia el estudio en otro sitio con +50 % para siempre.
- Las ratas tardan más al principio y dan Loops si las echas tú.
- Cámara: dentro de una sala se acerca sola para verla grande; al cruzar a otra sala se aleja y
  vuelve a acercarse al llegar. Si el jugador usa +/− o pellizca, se respeta su zoom en esa sala;
  ◎ devuelve la cámara automática.

## Ritmo, primera partida y colección

- Coste de subir: `0,4 × base × L × 1,05^(L−1)` (barato al principio, más caro arriba). Calidad de
  producto: normal hasta Nv 10, buena desde 11, top desde 31. Se ajustó con
  `node scripts/sim-idle-studio.ts`: Moda abre hacia el minuto 8, Sello hacia el 23 y la primera
  gira llega hacia la hora y media de juego activo (con Repartidor y Cocina) (sin contar lo ganado fuera). La prueba
  `tests/idle-studio-pacing.test.ts` avisa si un cambio rompe ese ritmo.
- Primera partida guiada: una mano pixel señala grabar, cobrar en Envíos y mejorar. Se puede saltar
  y desaparece en cuanto se mejora algo.
- La colección tiene un dibujo pixel por puesto (disco, camiseta, claqueta, trofeo, sello).
- En Estudio, «¿Algo falla?» manda fallos o ideas a la bandeja privada de Yeppo (sección arcade).

## Puestos de apoyo, Repartidor y logros

- Cocina: +4 % a todo lo que se cobra en Envíos y a lo ganado fuera, por nivel (Nv 8 → +32 %).
- Sala: cada visita que entra al estudio deja propina. Crece con el nivel de la Sala y con la
  calidad del mejor producto.
- Seguridad: la rata tarda 1,5 s más en llegar por nivel (9 s de base), más tiempo para tocarla.
- La ficha de cada puesto muestra su efecto y qué gana al mejorar. Los ×2 de los hitos solo se
  enseñan en los puestos que fabrican.
- Repartidor: con Envíos Nv 25 llega alguien que empaqueta y cobra solo en cuanto hay 1 producto
  en el estante. Si tú vas a Envíos, coges tú los mandos. Su llegada se celebra igual que un ×2.
- Logros: 13 retos para siempre (fabricar, cobrar cajas, echar ratas, propinas, abrir todo, la
  colección, la primera gira…), en la hoja Tareas. Premio en Loops del juego, nunca DANZPOINTS.

## Gira, fan VIP e historial

- Cuando se abre todo, el panel «Siguiente paso» apunta a la gira (Música Nv 60). Al llegar dice
  «¡Gira lista!» y al tocarlo sale una pantalla con el local nuevo, el multiplicador y qué te quedas
  (colección, logros, look, pared) y qué empieza de cero (Loops, niveles, estante).
- Fan VIP: desde que Moda está abierta, cada 2,5–4,5 min aparece una estrella «VIP · tócame» durante
  12 s. Si la tocas, Envíos y propinas valen ×2 durante 1 minuto. Sin anuncios ni compras.
  Hay un logro por atender a 5.
- En Estudio, «Tu historial» suma piezas, cajas, mejoras, ratas, propinas, fans VIP, giras y logros.

## Encargos y locales de gira

- Los encargos cuentan cualquier pieza del puesto pedido y suman entre cajas (antes tenía que ir
  todo en la misma caja y con el producto de Nv 1, y al subir Música se quedaba en «0/4 USB»).
  El premio sube con la calidad del producto. Tras los 5 de historia llegan rondas que se repiten
  y piden un poco más cada vez. A la app solo se avisan los 5 de historia (`order-filled`).
- Cada local de gira tiene su fondo pixel: Ibiza (sol, mar y palmeras), Sótano (ladrillo y
  bombillas) y Azotea (ciudad con ventanas encendidas).

## Revisión de robustez (diciembre 2026)

- La partida ya no se pierde al pasar de mil millones de Loops (antes el guardado se daba por roto
  y se empezaba de cero). Tope de 10^15 y números cortos: 2,5MM (mil millones) y 5B (billones).
- `tests/idle-studio-longrun.test.ts` juega 3 giras con la simulación y comprueba cada minuto que la
  partida se guarda y se vuelve a leer igual, y que cada gira es igual o más rápida.
- Cocina, Sala y Seguridad ya no tienen un «trabajo» falso: su botón es «Ir a…» y su efecto va solo.
- Al abrirse un espacio nuevo sale su aviso con lo que aporta (y gana al aviso de «Nv X»).
- Los fondos de gira que no se mueven se pintan una vez por tamaño de pantalla.
- Revisado en iPhone SE, iPad horizontal y escritorio: en pantallas estrechas la ficha plegada y la barra de abajo ya no se cortan.

## Decorar el estudio

- Cada sala abierta tiene **2 rincones de adorno** (18 en total), pegados a la pared del fondo. Se calculan solos (`studio/deco.ts`): nunca tapan un puesto, un sitio del equipo o de las visitas, y se comprueba que, con todos ocupados, ninguna baldosa se queda sin camino (test `tests/idle-studio-deco.test.ts`).
- En **Estudio → Decorar** eliges sala, rincón y adorno. Hay 24 adornos de 300 a 400K Loops (planta, cuenco y cama de Taro, puf, cajas de pizza, palmera, sintetizador, neón flor DANZ, máquina arcade, jukebox, lámparas, vinilos, altavoz, tocadiscos, discos de oro y platino, vitrina, maniquí, 3 maniquís con las camisetas reales Tracks & Cocktails, Club House y Disco Culture, la Yepo Bag en su perchero y el Yepo Swim Short en su percha, marcados «Merch real»). La bolsa es color hueso y el bañador, negro. Cambiarlo cuesta el precio del nuevo; quitarlo es gratis.
- Es solo estética: no da producción. Hay un logro por decorar 6 rincones.
- La decoración se guarda en `danz-idle-meta-v1` (`deco`) y **se conserva al irse de gira**, igual que el look y la pared.

## Revisión a fondo (13 dic)

- Premio de logros: como mínimo lo que da una tarea del día ahora (sube con Música y con el puesto del logro en la lista), para que no se queden en 60 Loops a media partida.
- Con el aviso de «Has vuelto», la ventana de gira o la guía abiertos no llegan ratas ni fans VIP (antes podía romperse un puesto mientras leías el aviso).
- Vista general (zoom alejado): sin nombres del equipo y los textos que suben no se pisan.
- Móvil en horizontal: el zoom se calcula también por la altura.
- Seguridad ordenada por precio; camiseta oscura con contorno en «Tú»; salas de Decorar en el mismo orden que Puestos.

## Finde DANZ y foto para compartir

- **Finde DANZ** (`isFinde`/`findeExtra` en `studio/meta.ts`): del viernes a las 18:00 al domingo a medianoche, con la hora del móvil, lo que se cobra en Envíos y las propinas suben un 50 %. Se ve una chapa rosa «FINDE ×1,5» y un aviso al entrar. No da DANZPOINTS.
- **Compartir foto** (Estudio → «Compartir foto de tu estudio», `studio/postcard.ts`): hace una postal 1080×1350 con lo que se ve del estudio, nivel de Música, espacios y piezas. En el móvil abre el menú de compartir del sistema; donde no se puede, la descarga. No sube nada a ningún sitio por su cuenta.

## Reparto (dic 2026)

- Vero, Lux y Pepe se van. Entran **Amanda** y **Taro**. (Bhanba se probó y se quitó: solo queda Taro.)
- **Taro** (American Bully color crema, mancha blanca en la cara, pecho y patas blancos, orejas cortadas) vive en el sofá de la Sala.
- **Amanda** (bajita) aparece en la Sala desde el Nv 6 y termina la toma que dejas a medias.
- Taro pasea por el estudio: va a verte, saluda al equipo y vuelve al sofá. Si lo tocas le das un mimo (corazón y sonido). Hay logro por mimarlos 10 veces y otro por poner 3 piezas de merch real.
- Los perros se dibujan a mano en píxel a partir de fotos (las fotos no se suben al repo). Llevan collar del colectivo.

## Revisión experta externa (dic 2026)

Se pasó el juego a un revisor simulado (diseñador de apps y de juegos idle). Aplicado:
- Guía: el paso 3/3 lleva primero a Música (antes mostraba la mejora de Envíos y no cumplía el objetivo).
- Los bocadillos ya no se meten bajo el panel de «Siguiente paso».
- El equipo de Seguridad sube de precio con el estudio y el texto explica qué hace Mono (+8 % por pieza).
- Premios de tareas y logros con cifras redondas; la tercera tarea del día paga el doble que la primera.
- «Cobra en Envíos» dice cuántas cajas tienes en vez de una barra «4/30» que parecía una meta.
- «¡Gira lista!» avisa si queda algún espacio sin abrir.
- El panel de «Siguiente paso» se pliega a título y barra tras 8 s sin cambios.
- Barra de abajo con iconos; el «+X/min» es la media de 3 minutos; miniaturas de merch enseñan la prenda.
Ideas de retención: la racha semanal ya está hecha (ver abajo). Las tres ideas de retención están hechas (ver abajo).

## Revisión gráfica experta (dic 2026)

Informe completo en la carpeta del proyecto (revision-grafica-experta.md). Aplicado ya (las 3 de "un día"):
- Zoom con píxeles enteros (múltiplo de 2 cuando el cambio es pequeño): los píxeles ya no tiemblan.
- Contorno oscuro de 1 px en todos los muebles, como en los personajes.
- Luz pixelada: charcos de luz en 3 escalones con borde duro, aplastados como el suelo y recortados a su sala.
Segunda tanda aplicada (dic 2026), toda la lista:
- Caras de muebles planas por bandas (color base y franja oscura junto al suelo), sin degradados.
- Tabiques bajos entre espacios con un hueco de paso en medio de cada tramo.
- Plantas y palmera con hojas dibujadas (mitad clara, mitad oscura y nervio).
- Sombra de contacto dura: un rombo plano semitransparente.
- Más detalle en altavoz (patas, woofer con anillos, tweeter, puerto), puf (tambor y capitoné), vitrina (postes, tapa y reflejo) y sofá (patas, cojines separados y cojín lima).
- Pilastras en la pared donde empieza cada espacio y luz del techo en dos bandas planas.
- Forjado grueso con franja de marca; la cámara centra la nave entre el panel de meta y las pestañas.
- Objetos de un espacio cerrado como silueta de un solo color.
- Partículas con la paleta de la marca (lima dominante, rosa DANZ, hueso y violeta).

### Consulta: ¿salas más grandes? (dic 2026)
El experto no recomienda agrandar las salas: el agobio venía del zoom, de las salas vecinas compitiendo, del texto encima y de las luces. Aplicado:
- Dentro de una sala, velo oscuro (45 %) sobre todo lo de fuera.
- Zoom de sala con más aire (máx. 2,2× dpr, encuadre al 72 % del ancho).
- Un solo bocadillo a la vez; el nombre de la sala en la que estás ya no se pinta.
- El hueco de paso de cada tabique se coloca en baldosas sin muebles.
- Luces al 65 % de intensidad.

### Racha semanal (dic 2026)
Cada día de lunes a viernes que se abre el estudio suma +10 % al Finde DANZ (base +50 %, máximo +100 %). Se ve en Tareas (L M X J V) y en la chapa FINDE. La semana empieza el lunes (hora del móvil) y se guarda en la meta (`week`). Solo afecta a Loops del juego, nunca a DANZPOINTS. En la vista general ya no se pinta el icono ♪ de los puestos que trabajan: solo ⬆ (mejora pagable) y ⚠ (roto).

### Pedido del día y recuerdos de gira (dic 2026)
- **Pedido del día:** cada día alguien del equipo (Luitzmi en Música, Roncero en Moda, Cosa en Vídeo, Mike en Los Primos, León en Sello) pide de 6 a 16 piezas de su puesto. Se acepta en Tareas y desde ese momento hay 20 minutos; cuentan las piezas de ese puesto que se cobran en Envíos. Premio: tres veces una tarea del día, en Loops. Si se pasa el plazo, se pierde y al día siguiente hay otro.
- **Recuerdos de gira:** tres por local (Estudio, Ibiza, Sótano, Azotea), 12 en total. Se ganan al llegar a Nv 10, 25 y 50 en cualquier puesto mientras estás en ese local. Se ven en Estudio, debajo de la colección. Logro nuevo: «Consigue 4 recuerdos de gira» (obliga a salir de gira al menos una vez).
- Nada de esto da DANZPOINTS.

### Repaso de diseño (dic 2026)
- Puestos: cada espacio lleva su propio icono (disco, camiseta, claqueta, trofeo, sello, sofá, escudo, caja, regalo) y el estado va en una chapita (⬆ mejora pagable, llave roto, rayo trabajando).
- Cabeceras de las hojas con icono.
- Candado dibujado en píxeles en vez de emoji en las etiquetas de espacios cerrados; las píldoras ya no se salen por el borde de la pantalla.
- Pelo: nuevo tono platino. El equipo sigue usando los 5 tonos de siempre.

### Segunda revisión experta del juego entero (dic 2026, nota 7/10)
Diagnóstico: la escena funciona; resta el HUD (tapaba ~45 % de la pantalla), varios objetivos compitiendo y textos que se pisaban. Aplicado:
- El panel «Siguiente paso» se pliega a una línea a los 4 s (el encargo queda como chip a la derecha); tocarlo plegado lo despliega. Se oculta mientras hay una hoja abierta.
- La chapa FINDE pasa a ser una etiqueta bajo el contador de Loops, fuera de la escena.
- Textos flotantes: sin duplicados, como mucho tres a la vez y nunca por encima del panel.
- Racha: el día de hoy lleva borde y el texto dice «+10 % al Finde por cada día… Ahora: +X %».
- Puestos: el espacio del objetivo se marca en ámbar.
Pendiente (de su lista): ingreso por minuto en cada puesto y en el botón de mejora, «Tienes» en Seguridad, pistas en la colección y saltar al rincón desde Estudio. Descartado por ahora: renombrar «Él / Ella».

## Remate de la segunda revisión (ingreso por minuto y pistas)

- Puestos: cada puesto que fabrica muestra sus Loops por minuto a ritmo completo (gira y Cocina incluidas, `stationRate` en `studio/meta.ts`).
- Mejorar: la lista «Qué ganas» enseña «Al minuto X → Y» cuando la mejora lo sube. Si el ritmo ya está al tope, no se muestra y manda el siguiente hito ×2.
- Seguridad: las piezas que lleva Mono salen marcadas y las que no alcanzas, en gris con «faltan X».
- Colección y recuerdos: en vez de «?», cada hueco dice el nivel que lo desbloquea.
- Decorar: al elegir un rincón la cámara va a ese espacio.
- Objetivo plegado: ya no se parte el texto cuando hay encargo activo.

## Tercera revisión experta (7,5/10) y economía

El experto dice que la interfaz ya no frena; lo que falta es la economía. Aplicado:

- **Niveles que siempre suman.** `saleMultiplier(level)` = hitos ×2 × (1 + 2 % por nivel). La duración de cada trabajo baja hasta el suelo de 1,4 s hacia el Nv 40 (antes en el Nv 15–20). Así cada mejora sube el «Al minuto».
- **Coste por nivel ×1,06** (antes ×1,05) para compensar. Simulación (ahora también compra Cocina): primera gira a los 84 min, Sello abre a los 18 min.
- **Puestos nuevos con nivel.** Un puesto que fabrica nace al 40 % de tu mejor puesto (con Música Nv 25, Moda abre en Nv 10).
- **Seguridad con precio real.** El equipo de Mono escala con el coste de Música (≈ 2–8 min de ingreso), y al principio cuesta lo de siempre.
- **Objetivo con alcance.** «Sube Vídeo a Nv 8 y abre Los Primos» si te llega; si no, hasta donde llegas.
- **Hitos legibles.** La barra del hito dice «faltan N» y en Puestos sale «×2 en N niveles» cuando faltan 3 o menos.
- **Etiquetas del mundo** ya no se ven a través de la hoja, la ficha ni los avisos (recorte en `controller.ts`, `covers`).
- Tests nuevos: `tests/idle-studio-economy.test.ts`.

Descartado a propósito: agrandar salas, más pestañas o monedas, más sistemas de retención, bajar el suelo de 1,4 s, hitos ×3.

## Hacia el 9: cuarta revisión experta

Lista del experto para pasar de 7,5 a 8,5–9, toda aplicada:

1. **Sin tramo vacío.** El primer fichaje de cada puesto llega al Nv 15 (antes 30); coste ×1,075 por nivel. La simulación mide el hueco más largo sin nada nuevo (hito, fichaje, mueble o puesto): 4,8 min. Primera gira: 66 min.
2. **Volver compensa.** Fuera trabajan al 11 % tu mejor mesa y cada puesto con equipo; tope base 4 h (hasta 8 con Envíos). 8 h fuera ≈ 25 min de juego en cualquier punto (test). Tareas dice cuánto junta el estudio por hora.
3. **Cada local cambia una regla.** Ibiza: Envíos ×1,5 sin extra de Cocina. Sótano: rata el doble de veces pero paga ×5. Azotea: propinas ×3. Gira +0,3 por vuelta (antes +0,5); desde la gira 1, Música arranca en Nv 6 con la Cocina abierta. Ritmo: gira 2 en 44 min, gira 4 en 35.
4. **Ruta de giras.** En Estudio: 4 locales sellados y 3 recuerdos en cada uno. Completa = pared de oro.
5. **Respuesta al toque.** Mantener pulsado Mejorar compra nivel a nivel (400 ms y luego de 120 a 60 ms), con el tono subiendo. Los muebles se estiran al mejorar, las ventas seguidas suben de tono la moneda (hasta 7 semitonos) y los hitos ×2 dan un destello. Todo respeta «reducir movimiento».
6. **Gira clara.** El objetivo dice «A N niveles de la gira» desde el Nv 50; el modal enseña ventas antes → después, la regla del local y que Música arranca en Nv 6.
7. **Primeros minutos.** Paso 4/4 de la guía: «Sube Música a Nv 8: se abre Moda» (sin bloquear avisos). La primera rata de tu vida llega a los 3 minutos.
8. **Lectura.** Más contraste en la colección y en los puestos cerrados; etiquetas del mundo que no se cortan bajo paneles.

### Ajustes tras la nota 8,3

- Puertas más seguidas: Moda abre con Música Nv 6 (min 3), Vídeo con Moda Nv 6, Los Primos con Vídeo Nv 6 y Sello con Los Primos Nv 6. Coste ×1,076; gira +0,25 por vuelta. Simulación: gira 1 en 68 min (hueco máx. 5 min), gira 2 en 46, gira 4 en 38. Test: Moda ≤ 5 min y gira 2 en 45–60.
- Ficha plegada en móvil: sin rótulo y con el nivel debajo del nombre, sin cortes; objetivo plegado a dos líneas en pantallas de 360.
- Las cifras por puesto dicen «/min a tope». Tocar los Loops del HUD abre el desglose: ahora (media de 3 min), a tope y fuera por hora.
- Nota del experto tras estos ajustes: **8,5/10**. Para el 9+ pide medir fps en móviles reales y pruebas con 5 jugadores.
- Bocadillos de Taro sin asteriscos.
- Rendimiento (Chromium sin GPU, 360×640 a 2×): el trabajo de dibujo en JS es ~1,3 ms por fotograma; los ~49 fps vienen del rasterizado por software del contenedor. Falta medirlo en un móvil real.

## EL EDIFICIO: Idle Studio desde cero (26/12/2026, en prueba)

Prueba anterior a EL LOCAL. No comparte código, economía ni partida con el hotel isométrico.

- Código: `src/arcade/edificio`. Entrada: `?seccion=arcade&juego=idle-edificio` y `/test`. No sale en
  la biblioteca.
- Partida propia: `danz-idle-edificio-v1`. Sin DANZPOINTS ni servidor. Los Loops no tienen valor real.
- **Idea:** un edificio abierto por delante, en 3D, que crece planta a planta: Envíos, Música, Moda,
  Vídeo, Los Primos, Sello y Azotea. En el móvil cada sala ocupa todo el ancho.
- **Economía** (`engine.ts`, `floors.ts`): cada planta deja cajas junto al montacargas, el montacargas
  las baja y la furgoneta paga. Si el montacargas se queda corto hay que mejorar Envíos. Tocar una sala
  adelanta trabajo y sube el hype; al 100 % se suelta el DROP (×4 durante 14 s). Pasa un disco de oro
  que se puede cazar. Fuera se gana la mitad, hasta 8 h. Niveles 10, 25 y 50: muebles o gente nueva y ×2.
  Con la Azotea a nivel 10 se va de gira (Madrid, Ibiza, Berlín) y todo vale ×3.
- **Dibujo:** todo se modela por código (`sculpt.ts`, `rooms.ts`, `cast.ts`). La luz de cada sala se
  calcula una vez en segundo plano (`bake.ts`, `bake.worker.ts`) y se guarda en la geometría, así el
  móvil no calcula sombras. Tres focos aparte dejan que el DROP repinte la luz en directo. Las caras
  siguen el aspecto del equipo en TEKNO K.O. Si el móvil no llega, baja la resolución.
- **Sonido:** música sintetizada propia; cada planta añade un instrumento. Empieza apagada.
- Pruebas: `tests/edificio.test.ts` y `tests/e2e/edificio.spec.ts`.

## EL LOCAL: Idle Studio tipo hotel (27/12/2026)

El propietario probó EL EDIFICIO y dijo que «se siente como si no tuvieras que hacer absolutamente nada». Pidió el
estilo de los juegos de hotel: mejorar estaciones y a las personas que trabajan en ellas, sin plantas apiladas.

- Código: `src/arcade/hotel`. Entrada: biblioteca de ARCADANZ (ocupa el sitio del
  Idle Studio de píxel), `?seccion=arcade&juego=idle-local` y `/test`. El antiguo queda en su enlace, con sus partidas.
- Partida propia: `danz-idle-local-v1`. Sin DANZPOINTS, sin servidor y **sin ganancias fuera del juego**.
- **Una sola planta** con pasillo: Puerta, Envíos, Música, Moda, Vídeo, Los Primos, Sello, Azotea, Tienda, Radio, Recreativos y Sala.
- **Bucle** (`engine.ts`): mueves a tu personaje (pulgar en cualquier sitio, o flechas), recibes en la Puerta, llevas
  cajas de Envíos a los puestos, atiendes desde la marca, pisas el dinero para cobrarlo y lo gastas.
- **Regla de diseño:** el dinero se queda en el suelo hasta que lo pisas y la caja se llena. Con todo al nivel 10 y todos
  contratados, media hora sin tocar nada da 0. Lo vigila `tests/hotel.test.ts`.
- **Mejoras:** puesto (10 niveles; más precio, 2.º cliente al 3 y 3.º al 7, muebles al 3, 6 y 10), persona (contratar y 10
  niveles) y tú (piernas, brazos, imán). Las personas se duermen tras varios trabajos hasta que pasas a despertarlas.
- **Tensión:** los clientes pierden la paciencia y bajan las estrellas, que deciden cuánta gente llega. Cada minuto y
  pico entra un VIP que solo se fía de ti y paga ×8. El DROP paga ×3 durante 12 s y despierta a todos.
- **Precios:** `local.ts`. `tests/hotelBot.ts` juega solo para ajustarlos: abre la primera sala hacia el minuto 3 y las doce
  entre los 35 y los 55 minutos según cómo gaste. Una persona tarda bastante más.
- **Estética propia (27/12):** el propietario aprobó la mecánica («Esto mola, es la idea») y pidió «menos copia de esos
  juegos a nivel gráfico». Las salas llevan los colores reales de cada cosa, algo más suaves y con un toque del color de la sala («los colores más naturales»), y superficies limpias (la trama de puntos se quitó el mismo día: «el acabado sobre las salas es raro»);
  la gente es una pegatina a todo color con borde y proporciones de adulto; el suelo es un almacén con cinta y nombres
  estarcidos; los Loops son flores de seis pétalos; rótulos y botones son tiras de papel sin esquinas redondas.
  Código: `ink.ts` (tintas), `stencil.ts` (suelo), `props.ts` (piezas sueltas), `newRooms.ts` (salas nuevas).
- **Contenido (27/12, «Métele mucho más contenido»)**, datos en `more.ts` y pantalla en `Board.tsx`:
  - Siete sucesos, uno cada vez y ninguno se resuelve solo: apagón, rata, Baul en todas partes, paquete de Luismi,
    imposible de León, trato de Alpi y autobús.
  - Tablón: tres encargos siempre distintos, 24 discos (+3 % cada uno), 8 piezas de decoración que se ven en el local,
    24 premios y gira por seis ciudades (cada una paga un 60 % más).
- **Cinco mejoras (27/12, «Sí, empieza con el 1 y haz todas»):**
  1. **Un gesto por sala** (`gestures.ts`, `Hands.tsx`): doce juegos de un dedo y pocos segundos (pase falso, cajas
     frágiles, ritmo, prenda, encuadre, capas, firma, copa, cambio, dial, botones y secuencia). Son opcionales: quien no
     toca atiende como antes; quien lo borda cobra hasta 2,6 veces más, y la racha suma. Al ponerte en una marca libre,
     el primero de la cola va contigo, así siempre hay a quién atender. Empiezan tras las cinco primeras metas.
  2. **Equipo con carácter** (`team.ts`): cada persona tiene una habilidad y una pega, y se pueden cambiar de sala (fuera
     de la suya van un 15 % más despacio). Textos escritos a partir de las bromas del colectivo, **sin aprobar**.
  3. **Seis noches especiales** (`NIGHTS` en `more.ts`): tres minutos con su regla, trofeo en la entrada y +5 % para
     siempre la primera vez. Perder no quita nada. Se empiezan desde el Tablón.
  4. **A tu gusto** (`looks.ts`, `me.ts`, `Choose.tsx`): piel, pelo, ropa (Club House, Disco Culture y Tracks & Cocktails
     son camisetas de la tienda), pintura y suelo de cada sala, y mover la decoración.
  5. **Ciudades distintas** (`cities.ts`): Ibiza con paseo y playa (el sol cansa a un lado), Berlín (DROP de 20 s que deja
     al equipo cansado), Tokio (la gente llega en tren), México (más propina y el doble de VIP) y Nueva York (nadie
     duerme, el doble de sucesos).
  - `&muestra=madrid|ibiza|berlin|tokio|mexico|nuevayork` abre un local ya montado para verlo. No se guarda ni toca la
     partida (`sample.ts`).
- **Portada:** «La noche», elegida por el propietario el 27/12 entre tres, dibujada con las figuras del juego. Sale al cargar.
- **Dibujo** (`scene.ts`, `parts.ts`, `bubbles.ts`): reutiliza salas, luz y figuras de `src/arcade/edificio` con paredes
  bajas (`makeLow`). Las salas de la derecha son un espejo. Figuras y movimientos comunes en `edificio/people.ts`.

Sin tarjeta gráfica (`src/arcade/edificio/software.ts`), los dos en 3D dibujan a media resolución y sin suavizado: va el triple de rápido. En un móvil normal no cambia nada. Para capturas nítidas, `&nitido`.

En El Local nadie de la cola ni de las salas se cansa hasta que el jugador atiende a su primer cliente: quien está aprendiendo no se queda con la sala vacía.

### Los cinco bloques del examen (30/12/2026, PR 226, publicar aprobado por el propietario)

El propietario eligió «Los cinco bloques» tras el examen del equipo de especialistas. Todo sigue la regla de que parado no se gana nada.

- **Partida a salvo** (`save.ts`): copia de reserva, aviso si la partida está dañada (la dañada se guarda aparte), una sola
  ventana escribe a la vez y la otra se queda quieta. El DROP y la noche en marcha sobreviven a recargar. Si el móvil
  suelta el 3D, el juego se para, guarda y ofrece volver a cargar.
- **Pausa** con cualquier panel abierto; el foco entra, se queda y vuelve. Las hojas caben siempre (horizontal incluido).
  Los avisos salen de uno en uno. Se abre sin conexión también por enlace (`scripts/service-worker.js`).
- **Tu cliente es tuyo:** el equipo ya no termina al que estás atendiendo.
- **Economía** (`GROWTH`, `STEP`, `cityCost` en `engine.ts`), medida con `tests/hotelBot.ts`: quien mejora con cabeza abre las doce
  salas en 34 a 40 minutos; quien solo ahorra no llega en tres horas. Cada ciudad dura de 21 a 33 minutos de bot.
  Antes: ahorrar tardaba 36 minutos y mejorar 62, y las ciudades bajaban de 31 a 4.
- **Estrellas:** bajan con esperas y sustos. Con cuatro o más vienen más VIP y las noches pagan más, pero la gente aguanta menos.
- **Gira:** pide diez clientes en la Sala, da un disco propio de cada ciudad (30 en total) y dice qué se pierde.
- **Gestos** con tres dificultades (salas al 4 y al 8). «Clava el ritmo» va a 124 BPM y espera al compás de la canción.
- **La noche de hoy** (`dailyNight`): una de las seis noches con una pega, igual para todos y distinta cada día. Paga el doble y
  cada tres da un disco. No jugarla no quita nada.
- **Sonido** (`sound.ts`, sin archivos de audio): música y efectos por separado y recordados, una pista por sala, escala propia
  por ciudad y mezcla para altavoz de móvil. Medido, no escuchado.
- **Foto del local** (`photo.ts`), «Cómo se juega» y «Algo falla» en «Tú». La foto no sale del móvil hasta compartirla.
- **Espectáculo:** focos, público y golpe de cámara en el DROP (quieto si se pide menos movimiento), dos objetos de cada ciudad
  en cada sala y frases de cada persona al llegar y al dormirse (`SAYS` en `team.ts`, **sin aprobar**).
- **Sin hacer:** medición anónima (necesita un sí aparte) y bajar el número de dibujos por imagen.
