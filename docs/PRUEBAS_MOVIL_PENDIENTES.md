# Pruebas en móvil pendientes — lista agrupada

Creada el 30/11/2026 por decisión del propietario: mientras no tenga tiempo, la
IA prueba todo lo que puede (pruebas internas, compilación, Playwright a tamaño
móvil, partidas automáticas, capturas) y **solo** deja aquí lo que necesita un
teléfono físico. Se hace todo en una sesión, cuando el propietario pueda.

Reglas de la lista:

- Una línea = una comprobación física concreta, con el resultado esperado.
- Lo ya verificado por la IA se indica para no repetirlo.
- Nada se fusiona en `main` sin que el propietario marque el bloque como bueno.
- Al terminar una sesión, anotar ✅ / ❌ y un comentario corto; la IA corrige y
  vuelve a añadir solo lo que falle.

## Sesión 1 — lista actual (unos 30–35 minutos)

**Un solo enlace para todo:** https://danzcollectiveapp-git-integration-ad4d1b-danzcollectiveapp-5608.vercel.app/test
(PR #110, integración de #103 y #105–#109). Los enlaces de cada PR de abajo siguen
valiendo si se prefiere probar un bloque aislado.

### 1. Groove · Scratch — PR #103 (CI 8/8 en verde)

Vista previa: https://danzcollectiveapp-git-feature-gro-145c5c-danzcollectiveapp-5608.vercel.app/test
→ Groove Ninja → SCRATCH SESSION.

Ya verificado por la IA: 294 pruebas internas, 84 de navegador de Groove y
biblioteca, partida completa automática en 375×812, 320×568 y 844×390 (16
frases, 0 vidas perdidas, 0 errores) y capturas revisadas.

- [ ] Arrastrar el disco con el dedo: el gesto se reconoce sin que la página se desplace.
- [ ] La pista de notas se lee a la distancia normal del móvil, también al sol o con poco brillo.
- [ ] El aviso PRONTO/TARDE ayuda a corregir (opinión).
- [ ] Desde el segundo 40 (CHIRP RUN, SÍNCOPA, FLARE CORTO): ¿divertido o demasiado difícil? (opinión).
- [ ] Con Funky Fiesta o WTHIMH sonando, el gesto «PERFECTO» coincide con lo que se oye.
- [ ] Movimiento fluido, sin tirones visibles, durante toda la sesión.

### 2. Propuestas visuales recomendadas (elegidas el 30/11: J1, G1, A1, P1, K1)

Tablero: https://claude.ai/artifact/Wudb3wegZYLiZi4bm4aYR3. Cada bloque está en su
propio PR borrador. Ya verificado por la IA en todos: compilación, pruebas internas,
pruebas de navegador del juego y capturas a 375×812 y 844×390 sin errores.

**J1 · Jack — PR #105.** https://danzcollectiveapp-git-feature-jac-46c237-danzcollectiveapp-5608.vercel.app/test → Jack.
- [ ] En vertical aparece la marquesina (nivel, cable, caras) y se leen bien las caras pequeñas.
- [ ] El brillo bajo el cable acompaña sin tirones al girar rápido.

**G1 · Groove — PR #106.** https://danzcollectiveapp-git-feature-gro-cd5d45-danzcollectiveapp-5608.vercel.app/test → Groove → VINYL CUT.
- [ ] Un corte con el dedo por el centro del vinilo muestra «PERFECTO» y el aro; uno por el borde, no.
- [ ] Con combo alto (×3–×4) el público salta y aparece «¡EL PÚBLICO SE ANIMA!» (la IA no logró capturarlo).
- [ ] Sin tirones con muchos cortes seguidos.

**A1 · Arena — PR #107.** https://danzcollectiveapp-git-feature-are-193bc6-danzcollectiveapp-5608.vercel.app/test → Collecta → Arena.
- [ ] La factura de ronda se lee bien en vertical.
- [ ] En los últimos 15 s, el oscurecimiento de bordes no impide ver a los jugadores (con brillo bajo también).

**P1 · Persecución — PR #108.** https://danzcollectiveapp-git-feature-cha-fc7650-danzcollectiveapp-5608.vercel.app/test → Collecta → Persecución.
- [ ] Al pillar, la factura vuela al otro jugador y se entiende quién la lleva.
- [ ] Las baldosas de color bajo cada jugador y las zonas VIP no se confunden con obstáculos.

**K1 · DANZPORTER — PR #109.** https://danzcollectiveapp-git-feature-kar-d360b8-danzcollectiveapp-5608.vercel.app/test → DANZPORTER.
- [ ] **Fluidez** con gradas, público y reflejos (la IA solo probó WebGL por software). Si va peor, probar la calidad baja.
- [ ] Las franjas de color en los cascos ayudan a distinguir los karts.

### 3. Rondas 2 y colores (misma vista previa única)

- [ ] Jack (#112): cada ambiente de nivel se lee bien; el pulso del cable no molesta.
- [ ] Groove (#113): el velo al pulso y el marco FEVER no cansan la vista; vinilo de resultado.
- [ ] Arena (#114): la onda expansiva se ve al explotar un disco (no capturada por la IA).
- [ ] Persecución (#115): el foco de seguridad se distingue con brillo bajo.
- [ ] DANZPORTER (#116, #117): colores vivos en tu pantalla, líneas de velocidad, chispas al derrapar y fluidez.

### 4. Ronda 3 (misma vista previa única, salvo Manager Heist)

- [ ] Groove (#118): la cabina renderizada se ve nítida y no estorba a los vinilos; fluidez.
- [ ] DANZPORTER (#119, #120): público botando al pasar, pantalla LED, confeti al cruzar la meta, podio, vallas y escenario DJ; fluidez en GPU real.
- [ ] Collecta (#121): cada modo se siente distinto; la entrada animada no molesta; la luz de alarma de Contra la máquina con brillo bajo.
- [ ] DROP DEFENSE (#122): tocar placas es cómodo; dificultad (la simulación gana con 7/15 de aforo).
- [ ] SEIS (#123, ya incluido en la vista previa única desde el 01/12): partida rápida y personalidades de los rivales.
- [ ] Manager Heist (#124): https://danzcollectiveapp-git-feature-hei-2b8141-danzcollectiveapp-5608.vercel.app/test?seccion=arcade&juego=manager-heist → se distinguen las salas, el alcance de los agentes y el botín.

### 5. Pulido del 01/12 (misma vista previa única)

- [ ] Podio de DANZPORTER sin marcos heredados; números de escalón nítidos.
- [ ] Onda expansiva de Arena más visible en el móvil.
- [ ] Etiquetas de personalidad de SEIS con el color de cada rival.
- [ ] Humo de derrape de color en DANZPORTER: la IA no pudo activarlo en captura automática; comprobar al derrapar.

### 6. Ronda 4 (misma vista previa única)

- [ ] DROP DEFENSE (#125): las torres y los colados renderizados se distinguen a simple vista; el suelo no se confunde con las placas.
- [ ] SEIS (#126): el tapete y los dorsos con la flor; los avatares de los rivales; la animación de reparto no molesta; caben 7 cartas sin cortarse.

### 7. Resto de la ronda 4

- [ ] Collecta (#127): el escenario de cada modo se ve detrás del tablero y no resta legibilidad a marcador y mandos.
- [ ] DANZPORTER (#128): en ÚLTIMO SERVICIO, la pista se ve bien de noche; farolas, faros y láseres; fluidez en calidad alta y en auto.
- [ ] Manager Heist (#129): https://danzcollectiveapp-git-feature-hei-2b8141-danzcollectiveapp-5608.vercel.app/test?seccion=arcade&juego=manager-heist es la vista previa antigua; la de #129 sale en el PR. Los personajes se distinguen entre sí.

### 8. Bloques 1–4 de la auditoría

- [ ] #130–#132 (vista previa de #132, que incluye 1 y 2): login con Google, cámara del estudio de cabezones, instalar la app, la pantalla de marca al abrir y que la radio no tape a Yeppo.
- [ ] Pegar el enlace de DANZ en WhatsApp o Instagram y ver la tarjeta con la marca (tras publicar).
- [ ] DANZPORTER (#133): las chispas cambian a azul, naranja y morado al mantener el derrape, y el turbo se nota más largo.
- [ ] DROP DEFENSE (#134): el botón ×2 acelera y vuelve a ×1.

### 9. Resto del bloque 4 (vista previa única)

- [ ] Groove (#135): Ajustes → Sincronía de audio → MEDIR CON 8 CLICS, con y sin auriculares Bluetooth. Después, en Scratch Session, los giros a tiempo salen PERFECTO y se ve el desvío en ms.
- [ ] Jack (#136): modo RETO DEL DÍA, marca HOY y no pide iniciar sesión ni abre la competición.
- [ ] DROP (#134): el botón de Mike muestra el nivel y sube tras cada uso.

### 10. Navegación en 5 destinos y Noches (#137, vista previa del PR)

- [ ] La barra INICIO · NOCHES · MÚSICA · ARCADE · TÚ se lee bien y cada pestaña lleva a su sitio.
- [ ] Tú abre pasaporte, puntos, fotos, DANZFLOR y cuenta; la pestaña TÚ queda marcada.
- [ ] Noches sin datos muestra «Pronto anunciamos la próxima noche»; tras aplicar la migración y añadir una noche, aparece en Inicio y en Noches.
- [ ] Ficha: entradas, Me apunto, calendario y compartir en el móvil.
- [ ] Un enlace antiguo (?seccion=pasaporte) sigue abriendo su sección.

### 11. DANZ CLASH F0 (rama `feature/danz-clash-f0`, vista previa del PR)

Abrir `/test` → DANZ CLASH. Personajes provisionales (siluetas con iniciales).

- [ ] Contra la máquina en horizontal: moverse, saltar, agacharse; GOLPE, adelante+GOLPE, abajo+GOLPE; ESPECIAL y sus variantes; DROP con la barra llena.
- [ ] Bloqueo: mantener atrás para bloquear; agachado contra barridos. Se siente justo y legible.
- [ ] AL BEAT: el metrónomo se oye; golpear a tiempo muestra «AL BEAT!» y llena más el HYPE.
- [ ] Dos personas en el mismo móvil en horizontal: cada una su mitad; pulsar a la vez no bloquea al otro; flechas y joystick por jugador.
- [ ] Girar el móvil, bloquearlo o cambiar de app pausa y suelta los controles; continuar funciona.
- [ ] Fluidez (sin tirones) en una ronda completa; sin desplazamiento accidental de la página.
- [ ] Opinión: ritmo, dificultad de la CPU (fácil/normal/difícil) y legibilidad de los golpes.

### 13. TEKNO K.O. rehecho (vista previa del PR, 24/12)

- [ ] En 3D va fluido y nítido una ronda entera en LA NOCHE, EL ESTUDIO y LA PUERTA, también en vertical, sin calentar el móvil.
- [ ] Los 12 luchadores en 3D se parecen a su persona y sus golpes se leen bien.
- [ ] La pareja en 3D del menú cambia al elegir, sin tirones.
- [ ] RETO DEL DÍA: sale la misma pelea en dos móviles, y COMPARTIR abre el menú del teléfono.
- [ ] VER EL FINAL tras el ARCADE se lee entero en vertical y en horizontal.
- [ ] ASPECTO RETRO se ve pixelado y va fluido.
- [ ] ARCADE: ganar pasa al siguiente, perder deja el mismo rival, y al cerrar y volver sigue donde estaba.
- [ ] Las seis lecciones de ENTRENAMIENTO salen con el dedo.
- [ ] Repetir un solo botón pierde contra DIFÍCIL; mezclar golpes, bloquear y castigar gana.
- [ ] CORTE (atrás justo antes del golpe) sale con el dedo; doble toque adelante corre.
- [ ] Los luchadores se ven vivos y la pausa no estorba.
- [ ] La base techno acompaña y no cansa; SONIDO la apaga.
- [ ] Dos personas en el mismo móvil: flechas y joystick por separado.

Bloque 1 (28/12, vista previa del PR):

- [ ] El sonido se oye fuerte y claro por el altavoz del móvil, sin petar con volumen alto.
- [ ] La vibración acompaña (Android) y se apaga en AJUSTES.
- [ ] Deslizar el pulgar entre GOLPE y ESPECIAL no deja golpes sin salir.
- [ ] AJUSTES en la pausa: cambiar tamaño, lado y transparencia se nota al volver, con cuenta atrás de 3.
- [ ] Girar el móvil al empezar no abre la pausa.
- [ ] Con `&medir=1` al final de la dirección, los FPS se quedan cerca de 60 en LA NOCHE.
- [ ] ONLINE entre dos móviles con la misma versión: la pelea va igual en los dos.

Bloque 2 (28/12, vista previa del PR):

- [ ] Primera vez (ventana de incógnito): la clase se entiende sin explicaciones y dura cerca de un minuto.
- [ ] El ARCADE sube de dificultad sin saltos; tras dos derrotas aparece QUE AFLOJE UN POCO.
- [ ] Tras bloquear un golpe fuerte da tiempo a responder.
- [ ] En el suelo, un toque atrás rueda y un toque abajo espera, sin que salga por accidente.
- [ ] GOLPES en la pausa se lee entero en horizontal y en vertical.

Bloque 3 (28/12, vista previa del PR):

- [ ] Se distingue a los 12 por la silueta y la forma de pegar, y se parecen a su persona.
- [ ] La regla de cada luchador se entiende en el menú y se nota peleando.
- [ ] La presentación se salta con un toque y las frases de las seis parejas rivales se leen.
- [ ] El segundo salto de LUISMÍSIL y la carrera de ALPIXEL salen con el dedo.
- [ ] OPERACIÓN BAFLE se ve igual que antes.

Bloque 4 (28/12, vista previa del PR):

- [ ] COMPARTIR tras ganar abre el menú del teléfono con la imagen y el enlace, y llega bien a WhatsApp e Instagram.
- [ ] El enlace recibido en otro móvil enseña el K.O. y TE TOCA CONTRA… empieza la pelea.
- [ ] PANTALLA GRANDE en un ordenador o una tele con dos mandos: entrar, elegir, pelear y que el ganador se quede.
- [ ] La pantalla no se apaga en una hora de PANTALLA GRANDE y el equipo no se calienta.
- [ ] Los doce luchadores nuevos se parecen a cada persona y van fluidos, también con capa, melena y hacha (`&medir=1` enseña los FPS).
- [ ] El público y los tres escenarios se ven bien y no distraen de la pelea.
- [ ] La pelea empieza sin esperas largas con datos móviles (cada luchador pesa unos 0,5 MB).

## Build de integración 07–10/12 — DANZ PINBALL (mesa 1) y TEKNO K.O.

**Enlace:** https://danzcollectiveapp-git-integration-64ce07-danzcollectiveapp-5608.vercel.app/test
(rama `integration/movil-20261207`).

### DANZ PINBALL · Mesa 1 EL ANTRO

Ya verificado por la IA: 11 pruebas internas del motor y las reglas, entre ellas
300 tiros a toda velocidad contra los flippers sin que ninguno los atraviese,
tiros apuntados a la rampa y al baño, lanzador, guardarropa, 24 bolas de un bot sin
atascos, misiones, multibola, 2 jugadores y desbloqueo. También 2 pruebas de navegador
y una partida automática en Pixel 7 (vertical y horizontal): unos 59 fps en Chromium
con la CPU ×4, sin tareas largas ni errores. No es una medida en un teléfono real.

- [ ] Tocar la mitad izquierda y la derecha mueve cada flipper al instante, también a la vez; al soltar baja.
- [ ] LANZAR: mantener y soltar; con más carga la bola sube más. A veces cae por las calles D-A-N-Z.
- [ ] Con el flipper izquierdo se sube a la CABINA (derecha); con el derecho, la vuelta al BAÑO (izquierda).
- [ ] La bola nunca atraviesa un flipper ni una pared, aunque se golpee muy rápido.
- [ ] Marcador LED legible; los mensajes se desplazan sin tapar los puntos demasiado tiempo.
- [ ] Empujes: el tercero avisa y el cuarto hace TILT (los flippers se apagan hasta la siguiente bola).
- [ ] 2 jugadores: el turno pasa en cada bola y al final dice quién gana.
- [ ] Girar el móvil, bloquearlo o cambiar de app pausa y suelta los flippers.
- [ ] En horizontal: el marcador a la izquierda, la mesa en el centro y LANZAR a la derecha; cada mitad de la pantalla mueve su flipper.
- [ ] Opinión: dificultad de EL ANTRO (debe ser la mesa fácil), ritmo y si el objetivo para AMAZONIA (BACKSTAGE + 250.000) es razonable.

## Atasco de PR abiertos (para decidir, no para probar todavía)

A 30/11/2026 hay 30 PR abiertos, la mayoría borradores. La IA no pedirá probarlos
uno a uno; propone agruparlos así y solo traer a esta lista los grupos ya
integrados y en verde:

### 12. DROP DEFENSE: menú común y tres noches (vista previa del PR)

- [ ] Al abrir DROP DEFENSE sale el menú común con la portada; CAMBIAR deja elegir NOCHE TRANQUILA, NOCHE DE SÁBADO o LLENO TOTAL y se recuerda al volver.
- [ ] NOCHE TRANQUILA se gana con holgura; LLENO TOTAL pide mejorar casi todo. El récord de cada noche aparece en el menú.
- [ ] Tocar placas pequeñas en el móvil acierta a la primera (zona de toque más grande).
- [ ] ← MENÚ y Esc pausan; desde la pausa se puede volver al menú o seguir.

| Grupo | PR | Estado CI | Propuesta |
| --- | --- | --- | --- |
| Groove | #103, #47, #69, #88 | #103 y #88 en verde; #47 y #69 con fallos | #47 se solapa con #103 (notas anticipadas): cerrar #47 si se aprueba #103. Integrar #88/#69 en una sola rama probada. |
| DANZPORTER | #89, #90, #92, #93, #94, #95, #96 | Los del 27/11 en verde; #70 y #80 con fallos | Una sola rama de integración (opción K3 del tablero) antes de pedir prueba. |
| Collecta / Jack / Yeppo / fotos (correcciones táctiles del 23/11) | #78, #79, #81, #82, #84, #68 | CI relanzada el 30/11 tras actualizar con main | #77, #71, #80 y #70 cerrados (ya estaban en main). Revisar la nueva CI antes de pedir prueba. |
| Juegos nuevos | #102 SEIS, #101 NOMENOCONESO, #86, #85, #57, #52 | #102 y #101 en verde; el resto con fallos o antiguos | Pendiente de prioridad del propietario: no se tocan sin indicación. |
| Intros y presentación | #99, #51, #55 | #99 en verde | Revisar junto con las propuestas visuales. |
| Mantenimiento y documentación | #73, #74, #97, #64 | Mixto | Revisión de la IA; sin prueba física. |

## Historial de sesiones

| Fecha | Bloques probados | Resultado | Seguimiento |
| --- | --- | --- | --- |
| — | — | — | — |

### DROP DEFENSE en 3D (vista previa del PR, 24/12)

- [ ] El tablero 3D va fluido en la oleada 10, también a ×3, y el móvil no se calienta.
- [ ] Las placas se aciertan con el dedo en vertical y en horizontal.
- [ ] Se distingue a cada colado en la estampida y en LLENO TOTAL.
- [ ] CAMBIAR → ARCADE RETRO enseña el tablero anterior.
- [ ] Al salvar una noche, SEGUIR EN AFTER HOURS continúa con lo montado.
