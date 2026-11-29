# Batería de mejoras ARCADANZ — 28/11/2026

**Estado:** propuesta, con un primer bloque ya implementado en la rama `claude/arcade-premium`. Esa rama reúne #97, #99, #101 y #102.

**Cómo se evaluó:**
- El **jugador virtual** (`npm run jugador-virtual`) jugó los 8 juegos en un Pixel 7 simulado, con vídeo y capturas.
- Se compararon con juegos del sector y se revisaron reseñas y opiniones de jugadores (fuentes al final).
- Los FPS medidos son simulados y no equivalen a un móvil físico.

## Lectura del jugador virtual

| Juego | Arranca | Errores | FPS simulados | Observación |
|---|---|---|---|---|
| Jack | ✓ | 0 | 61 | El tablero cuadrado deja mucho espacio vertical vacío. Solo se podía deslizar sobre el tablero. |
| Groove Ninja | ✓ | 0 | 60 | Sólido. «Party over» claro. |
| Collecta · contra la máquina | ✓ | 0 | 59 | El bot pierde la ronda muy pronto: hay que revisar la curva inicial. |
| Collecta · Persecución | ✓ | 0 | 23 | El código consume poco; el coste es de dibujo gráfico por software. Pendiente de móvil real. |
| DANZPORTER | ✓ | 0 | 2 | 3D por software en el navegador de pruebas. Pendiente de móvil real. |
| SEIS | ✓ | 0 | 60 | Mesa nueva correcta. Vinilo rallado se ve bien (mano a ciegas). |
| NomeNoConEso | ✓ | 0 | 60 | Se juega entero. Un bot al azar agota el rollo enseguida: el castigo está bien calibrado. |
| Idle Studio | ✓ | 0 | 60 | **Fallo:** la vista previa del personaje era invisible (sin tamaño en CSS). |

## Mejoras generales (todos los juegos)

Ordenadas por impacto.

1. **Pantalla de resultados común y premium.**
   - El contenido: puntos con cuenta ascendente, récord personal con sello «NUEVO», 1–3 estrellas por objetivos y una frase de Yeppo.
   - Botones: «Otra» en un toque (lo primero) y «Biblioteca».
   - Por qué: Snake, Fruit Ninja y los idle coinciden en que el bucle de reintento corto es lo que engancha.
2. **Feedback compartido (juice)** con `feel/juice.ts`:
   - micro-pausa al acertar, partículas, vibración corta y sonido;
   - siempre con un límite para no tapar la jugada (la literatura avisa de que el exceso de juice oculta las mecánicas).
3. **Primera partida guiada en todos.** SEIS y NomeNoConEso ya la tienen. Jack, Groove, Collecta y DANZPORTER necesitan una tarjeta de 1–3 pasos, solo la primera vez, con botón «?».
4. **Retos diarios con progreso** (el Yeppo Challenge hoy es solo texto): 3 retos al día por juego, en local, sin premios reales. Los retos temporizados aumentan las visitas diarias.
5. **Ajustes comunes de juego:**
   - sonido, vibración y calidad gráfica (automática, alta o baja);
   - zurdo o diestro;
   - tamaño de los controles.
6. **Calidad automática** en Phaser y Three: bajar resolución, sombras y partículas si un móvil va a menos de 45 FPS sostenidos.
7. **Jugador virtual en CI:** ejecutarlo en cada PR y adjuntar vídeos, para detectar regresiones visuales antes de pedirte pruebas.
8. **Coherencia visual:** misma tipografía de marcador, mismos botones de pausa y salir, mismo estilo de pantalla de pausa y mismo sistema de colores por jugador (P1 lima, P2 rosa).

## Juego por juego

### 1. La que has liao, Jack (Snake)
- **Referencias:** Snake clásico, Google Snake, Snake.io.
- **Qué funciona en el género:** un solo gesto, zonas de deslizar grandes, ritmo que pasa de planificar a reflejos, y reintento inmediato.
- **Hecho hoy:** se puede deslizar en toda la zona de juego (no solo en el tablero), marcador grande con brillo y aviso inicial «Desliza en cualquier parte».
- **Propuestas:**
  - Gráfico: suelo de club con luces que reaccionan al comer; cable con brillo al crecer; manzana con un pequeño destello al aparecer.
  - Estructura:
    - modos de Google Snake: velocidad, varias manzanas, «portal» y paredes que aparecen;
    - fantasma de tu mejor partida;
    - mantener pulsado 1 s para pausar;
    - vibración corta al comer.
  - Usar el espacio vacío para la racha y el siguiente objetivo.

### 2. Groove Ninja (Fruit Ninja)
- **Referencia:** Fruit Ninja. Su diseñador explica que la zona de impacto es más grande que la fruta y menor en las bombas, y que el corte se orienta según la trayectoria del dedo.
- **Propuestas:**
  - Gráfico: las mitades del vinilo se separan según el ángulo del corte; estela más gruesa en los combos; destello y micro-pausa en los multicortes.
  - Estructura:
    - zona de impacto generosa en los vinilos y estricta en los rojos;
    - combo visible con número grande en el punto del corte;
    - modo «Zen» de 90 s sin rojos;
    - medalla por sesión.

### 3. DANZ Collecta · Arena / contra la máquina (Bomberman)
- **Referencias:** Super Bomberman R, Bomberman móvil.
- **Lo que dicen los jugadores:** los Bomberman táctiles fracasan por los controles (Volcano Party tuvo que añadir una cruceta virtual). Lo que se valora: local con amigos y pulido.
- **Propuestas:**
  - Estructura:
    - curva de la máquina: primera ronda más lenta y sin perseguir;
    - mejoras visibles con icono y nombre;
    - muerte súbita con la pista que se cierra («cierre de pista»), muy en el tono de Collecta;
    - la cruceta deja paso a la casilla siguiente (asistencia de giro).
  - Gráfico: explosión en cruz con onda, escombros, sacudida leve y vibración; aviso de fin de ronda a los 10 s.

### 4. DANZ Collecta · Persecución (pilla-pilla)
- **Propuestas:**
  - Estructura: power-ups (zapatillas, confeti que ciega y factura doble), mapa que cambia en cada ronda y contador grande de «marrón» encima de quien lo lleva.
  - Gráfico: estela de polvo al esprintar y cámara que se acerca en el último pillado.
- **Rendimiento:** medir en tu móvil. Si va lento, bajar la resolución interna y quitar el suavizado.

### 5. DANZPORTER (kart)
- **Referencia:** Mario Kart Tour. Las críticas se centraron en un derrape difícil de ajustar, en que el giro no responde si no deslizas desde el centro y en la falta de multijugador.
- **Propuestas:**
  - Estructura:
    - aceleración automática opcional;
    - derrape con nivel de ajuste;
    - zona de giro que responde en todo el lado izquierdo;
    - fantasma en contrarreloj;
    - objetos con nombre de club.
  - Gráfico: humo de derrape con color por nivel, marcas en el asfalto y destello de turbo.
  - Calidad automática en móviles lentos.

### 6. SEIS (UNO)
- **Referencia:** UNO! móvil.
- **Lo que gusta:** partidas rápidas, temporizador de turno y emoticonos.
- **Lo que molesta:** sensación de trampa, presión para pagar, colecciones que estorban y controles imprecisos.
- **Propuestas:**
  - Gráfico: la carta vuela de la mano a la mesa y el rival enseña la suya al jugarla; destello de color al cambiar el color.
  - Estructura:
    - temporizador de turno opcional;
    - 4 emoticonos de Yeppo;
    - partida rápida a 5 cartas;
    - mostrar de dónde viene cada carta robada (transparencia: nada de «está trucado»).

### 7. NomeNoConEso (Papers, Please)
- **Referencia:** Papers, Please. Funciona porque las reglas se endurecen cada día, porque hay presión entre ser rápido y cumplir, y por las consecuencias visibles.
- **Propuestas:**
  - Estructura:
    - noches 2–5, cada una con una regla nueva (lista de invitados, pulsera VIP, aforo por zonas, prohibido el disfraz);
    - un «parte de la noche» entre noches con titulares de humor;
    - personajes que vuelven y recuerdan lo que hiciste.
  - Gráfico: portada definitiva y transición de noche a amanecer.

### 8. DANZ Idle Studio (idle/tycoon)
- **Referencia:** Egg, Inc. Se valoran las mejoras y que el juego avise con honestidad del tope offline. Se critica un inicio lento y feo, y los muros de temporizadores largos.
- **Hecho hoy:** el personaje se ve en un escenario con foco, más los selectores con estilo de juego (antes era un formulario con la vista previa invisible).
- **Propuestas:**
  - ganancias offline con un tope claro;
  - un primer minuto muy rápido;
  - pedidos con objetivos cortos;
  - evitar esperas largas.

## Revisión general de la app (seguridad, funcionamiento, diseño)

Lista inicial; se amplía en el siguiente bloque.
- **Seguridad:**
  - mantener las RPC de puntuación con verificación en el servidor (la clasificatoria de SEIS ya lo exige);
  - aplicar la migración de SEIS solo con tu autorización;
  - revisar los avisos de seguridad de Supabase (`get_advisors`) antes de cada fusión con base de datos.
- **Funcionamiento:** el jugador virtual en CI evitará regresiones.
- **Diseño:** sistema común de marcadores, pausas y resultados (puntos 1 y 8 de las mejoras generales).

## Orden de trabajo propuesto

1. Hecho: rama de integración, jugador virtual, Jack, Idle y SEIS.
2. **Hecho (29/11):**
   - Primera partida guiada en Jack, Groove, Collecta (Arena y Persecución) y DANZPORTER. Se muestra solo la primera vez y se fuerza con `?guia=1`.
   - Pantalla de resultados común (`ArcadeResults`) estrenada en Jack. Pendiente: llevarla a Collecta, DANZPORTER y SEIS, y añadir juice compartido.
3. Groove y Collecta: zona de impacto, combo, muerte súbita y curva de la máquina.
4. DANZPORTER: aceleración automática, derrape y calidad automática.
5. NomeNoConEso: noches 2–5.
6. SEIS: animaciones y emoticonos.
7. Idle: bucle de mejoras.

## Fuentes
- Fruit Ninja, entrevista de diseño: <https://readwrite.com/lessons-from-fruit-ninja/>
- *Juice* y game feel: <https://arxiv.org/abs/2011.09201v1>, <https://Www.wikipedia.org/wiki/Game_feel>
- UNO! móvil, opiniones: <https://justuseapp.com/en/app/1344700142/uno/reviews>, <https://www.pocketgamer.com/uno-smartphone/review/>
- Papers, Please: <https://www.gamedeveloper.com/design/designing-the-bleak-genius-of-i-papers-please-i->, <https://gamestudies.org/1701/articles/morrissette>
- Bomberman táctil: <https://www.pocketgamer.com/bomberman-touch-2-volcano-party/review>, <https://www.pocketgamer.com/bomberman-touch-2-volcano-party/bomberman-touch-2-volcano-party-iphone-1-5-update-adds-virtual-d-pad>
- Mario Kart Tour, controles: <https://www.nintendolife.com/reviews/mobile/mario_kart_tour>, <https://www.pocketgamer.com/mario-kart-tour/review/>
- Snake en móvil: <https://dev.to/shaishav_patel_271fdcd61a/play-snake-in-your-browser-free-no-download-touch-controls-on-mobile-2bb7>
- Idle / Egg, Inc.: <https://www.pocketgamer.biz/egg-inc-idle-games-gold-standard/>, <https://www.gameanalytics.com/blog/making-a-hit-idle-game-eight-lessons-from-kolibri-games>

## Revisión de seguridad, 29/11 (solo lectura)

- **Supabase, seguridad:**
  - 7 tablas con RLS activado y sin políticas (`danz_private.*` y `danz_event_access_codes`). Es el patrón esperado: ningún cliente lee esas tablas directamente y solo se accede mediante RPC del servidor. Sin acción.
  - Aviso: la **protección contra contraseñas filtradas** está desactivada.
    - Se activa en Supabase → Authentication → Attack Protection: <https://supabase.com/dashboard/project/ttgehdknhnrxtddxpknc/auth/protection>
    - Según la documentación de Supabase es una función del plan Pro. Solo afecta a quien entra con contraseña; los enlaces mágicos, Google y Apple no la usan.
- **Supabase, rendimiento:** 12 índices sin uso. Se debe al poco tráfico; conservarlos.
- **Frontend:**
  - `npm audit` de producción: 0 vulnerabilidades.
  - Sin `dangerouslySetInnerHTML`.
  - Sin claves de servicio en el código del cliente.
