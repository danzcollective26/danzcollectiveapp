# DANZ Collective — revisión general y registro de pendientes

**Actualización:** 16 de noviembre de 2026, Europe/Madrid.
**Propósito:** mantener en un lugar las peticiones del propietario, las entregas
comprobadas, lo pendiente y lo aplazado. Este es el registro general vigente;
las especificaciones antiguas siguen siendo referencias históricas.

## 1. Primero: trabajo de Arena con Gemini

- [Memoria completa de Arena DANZ](https://chatgpt.com/library?file_id=libfile_453f366222a081918786ed22444eea9d&account_id=personal).
- [Kit de Arena con código, recursos y pruebas](https://chatgpt.com/library?file_id=libfile_00b6adffda688191b9f5cb66a86485ce&account_id=personal).
- Subir el ZIP a Gemini y usar el mensaje de inicio incluido en la memoria.
- Cuando vuelva el resultado, revisar el ZIP y adaptar únicamente Arena en una
  rama; conservar los cambios posteriores de Jack, Groove, cuenta, radio y app.
- El kit es la instantánea de Arena de `14cc38d` (PR 27), no una copia completa
  de la app ni una entrega de Gemini ya integrada.

## 2. Cómo leer los estados

| Estado | Significado |
| --- | --- |
| Publicado | Hay entrega incorporada a la app; se indica evidencia. No equivale a prueba física de todos los dispositivos. |
| Parcial | Existe una base, pero faltan requisitos concretos enumerados. |
| Pendiente | Trabajo acordado o conservado en la hoja de ruta sin implementación completa. |
| Por comprobar | Hay código o constancia histórica; falta confirmar el funcionamiento actual concreto. |
| Aplazado | Decisión explícita de no dedicarle trabajo ahora. |
| Externo | El propietario puede desarrollarlo en otra IA; la integración aquí sigue pendiente. |

P0 = incidencia o fiabilidad prioritaria; P1 = siguiente desarrollo; P2 = fase
posterior. Una prioridad orienta el orden, no promete una fecha.

## 3. Prioridad inmediata y siguiente trabajo

Solicitud posterior del 16/11: **feature/premium-feel**, con commits separados
y PR. PF01: transiciones/haptics/esqueletos; PF02: carga progresiva, miniaturas
y favoritas; PF03: Yeppo menos intrusivo y celebración de sellos confirmados.
Implementación y validación en revisión, sin presentarla como publicada en main.
Detalle: `PREMIUM_FEEL_2026-11-16.md`. Scratch continúa conservado en PR 47,
con CI 239 correcto, separado de esta rama.

| ID | Petición | Estado comprobado | Siguiente acción / cierre |
| --- | --- | --- | --- |
| R01 | Entregar primero la memoria y kit para Gemini | Entregado; archivos existentes comprobados | Enlaces reenviados al inicio de la respuesta; esperar el ZIP de retorno para integrarlo. |
| R02 | Revisar intensivamente lo hablado para no perder tareas | Revisión completada; seguimiento permanente | Conversaciones, traspasos, código y publicaciones contrastados; mantener este registro y sus estados. |
| S01 | Quitar los recuadros extraños alrededor de Snake y rostros | Publicado y verificado, PR 29 | Retirados borde/fondo de cabeza, aro y animación heredada de sombra rectangular; comprobados recogida, giro y móvil. |
| G01 | Continuar mejoras de Jack y Groove | Parcial; primera entrega publicada | Cerrar S01; conservar optimización y especiales. Completar pendientes específicos G02–G07, sin afirmar que todo está terminado. |
| A01 | Arena con estética propia y duelo 1vs1 | Beta local publicada; mejora gráfica externa preparada | Gemini continúa el módulo; revisar arte, mapas y controles antes de integrarlo. |
| J09 | Persecución, dentro de DANZ Collecta | Beta local implementada y validada en CI 180; publicado y verificado, PR 30 | Captura/cambio de roles, obstáculos, sprint y dos mandos enfrentados. Mantener el arte de personajes beta separado del acabado definitivo. |
| J10 | DANZPORTER (antes DANZ Kart Mini) | Carrera local, conducción y cámaras publicadas, PR 35–41 | Tres modos, dos circuitos, piezas, daños, boxes, vista Rally y primera persona. CI 225: 246 internas, 552 de navegador y 16 offline correctas. GPU y móvil físico en T01; online y contenidos adicionales separados. |
| PF01 | Sensación de app instalada, galería y Yeppo | Implementado en rama, no publicado | Ver sección 23. Falta prueba en teléfono físico. No cierra M02, M03, M08 ni M10. |

## 4. Lo ya publicado que debe conservarse

| Área | Base comprobada | Evidencia principal |
| --- | --- | --- |
| Compartir la app | PWA en `https://danzcollectiveapp.vercel.app`; prueba en `/test` | Proyecto Vercel `danzcollectiveapp`, producción READY al iniciar esta revisión. |
| Biblioteca ARCADANZ | Jack, Groove y Collecta; Arena y Persecución se eligen dentro de Collecta | PR 26 y PR 30; apertura inmersiva, retorno a modos y biblioteca, `/test` y enlaces directos. |
| Portadas | Jack y Groove conservan las exactas aprobadas; Collecta incorpora «Día de cobro» | PR 26 y PR 30; imágenes completas y copias móviles optimizadas. No regenerarlas ni intercambiar protagonistas. |
| Snake / Jack | Clásico, 19×19, 12 recorridos, giro inmediato, cola de giros, mando opcional, pausa y flor; 10 hojas de 3 expresiones | `src/snake.ts`, `src/arcade/SnakeCells.tsx`, `src/content/collective.json`, pruebas de Snake. |
| Competición de Snake | Tickets, repetición de movimientos validada en servidor y ranking; correo e Instagram verificados | `useSnakeCompetition.ts`, migraciones y `ARCADANZ_COMPETICION_2026-11-12.md`. El replay no impide por sí solo todos los bots. |
| Groove | Vinyl Cut, Scratch Session y modo experimental Destrucción; Combo Disc ×2 y Split Disc añadidos | PR 28; motores separados. Puntuación local de Groove, sin premios competitivos integrados. |
| Yeppo | Guía local, buzón privado, preferencias, tres paseos, contacto con tarjetas y cierre fijo de 44 px | PR 24–26; `src/yeppo/`. No es IA generativa ni personaje 3D. |
| Instagram oficial | Enlace de vinculación corregido a **@danz.collective** | PR 28; perfiles individuales de artistas conservados. |
| Arena | Duelo local 1vs1, discos, cajas, cadenas, mejoras y rondas; acceso biblioteca y `/test` | PR 27. No tiene todavía salas online ni rival IA. |
| Galería | Borradores persistentes, publicación por tandas, álbum de publicadas, visor y descarga del original | `src/admin/GalleryAdmin.tsx`, `src/cloud/PrivateGallery.tsx`; incidencias Android resueltas según confirmación del propietario. |
| Radio | Interfaz general activable, minimizable, lista y aviso de tema; seis temas configurados | `src/music/`; la disponibilidad real de cada audio requiere comprobación aparte. |
| DANZFLOR | Catálogo de lectura con variantes/tallas y enlaces externos; respaldo local e imágenes sin marcos | `src/shop/`, `docs/DANZFLOR_CATALOGO.md`. Sigue opción C. |
| Administración | Base autenticada con MFA, eventos/códigos, lotes y buzones | `src/admin/`; no equivale a delegación completa o bandeja única de moderación. |

**Punto de referencia comprobado:** `main` estaba en
`2a8b6fdf33de2019bbeb4ce749cf09d9e9bf92eb` (PR 28). Esa entrega registró
191 pruebas internas, 462 escenarios de navegador y 12 offline. Son resultados
de esa versión, no pruebas nuevas de esta revisión.

## 5. Las diez mejoras aceptadas, con lo que falta

| ID | Mejora | Estado real y siguiente paso |
| --- | --- | --- |
| M01 | Acceso Google/Apple/correo y recuperación | Parcial. Google/correo existen; Apple y matriz Android/iPhone, navegadores integrados y recuperación requieren cierre. Comprobar alta nueva y 200 altas concentradas en ensayo; no confundirlo con el acceso de una cuenta existente. |
| M02 | Fotos rápidas en red móvil | Parcial. Hay carga diferida/paginación; las miniaturas independientes, tiempos/datos de álbum grande y una tanda real grande siguen pendientes. No reducir originales silenciosamente. |
| M03 | Buscador, filtros y favoritas | Pendiente de completar. Mantener filtros por evento/fecha y búsqueda sin ampliar permisos; favoritos y búsqueda unificada no constan completos. |
| M04 | Pases y pasaporte fiables | Parcial. Hay pase local y canje; recuperación por correo/entre navegadores y resiliencia avanzada siguen pendientes. El trabajo nuevo en QR se mantiene aparcado. |
| M05 | DANZPOINTS claros y auditables | Parcial. Saldo, reservas y evidencias existen; faltan reglas posteriores al piloto, catálogo de premios, existencias, canje y cola durable de resultados. |
| M06 | Arcade más visual, accesible y fluido | Parcial. PR 34 añade materiales a Jack, rig de Groove y suelo/personajes de Collecta. Base, portadas aprobadas y marcos compactos conservados. Medir en móviles físicos. |
| M07 | Armas diferentes y Groove menos repetitivo | Parcial. Tres armas de corte y ocho del modo Destrucción son ámbitos distintos. Revisar equilibrio, feedback y variedad; faltan música/BPM reales y competición. Trazo Club y efectos suaves locales incorporados en el bloque de PR 30. |
| M08 | Yeppo vivo y poco intrusivo | Parcial. Tres paseos y contacto real publicados; conservar identidad, opt-in y movimiento reducido. IA generativa/3D siguen siendo fases distintas. |
| M09 | Administración más ágil | Parcial. Hay administración y buzones; falta bandeja unificada con prioridades, moderación de fotos y seguimiento trazable. |
| M10 | PWA sólida | Parcial. Instalación y shell offline con pruebas; validar Android/iPhone físicos, recuperación, accesibilidad, observabilidad y procedimiento de rollback. |

## 6. Juegos: pendientes concretos

### Jack

| ID | Pendiente | Prioridad / dependencia |
| --- | --- | --- |
| S01 | Integración visual sin marcos, conservando el cable continuo y caras atenuadas | Completado y publicado en PR 29; CI y navegador conectado correctos. |
| S02 | Ampliar el reparto hacia unas 30 personas | P2; hay 10 hojas de 3 expresiones, no 30 personas. Material autorizado e identificación pendientes. |
| S03 | Tres vidas por nivel y desbloqueos persistentes de Laberinto | Pendiente histórico; diseñar versión de práctica sin alterar silenciosamente la competición validada. |
| S04 | Infinite y Power como modos independientes | Diferibles; el último laberinto infinito actual no equivale a todos los conceptos históricos. Classic sigue sin poderes. |
| S05 | Tutorial inicial breve e interactivo | Pendiente; no contar una frase de controles como tutorial jugable completo. |
| S06 | Resultado competitivo recuperable tras cerrar/recargar | Pendiente; el reintento en memoria no es una cola durable. |

### Groove Ninja

| ID | Pendiente | Estado / siguiente acción |
| --- | --- | --- |
| G02 | Oleadas según BPM aproximado del tema real | Publicado PR 46: reloj del audio, oleadas y Scratch a 127 BPM aproximados. CI 235: 267 internas, 582 navegador y 16 offline correctos. Acceso privado y revisión pública comprobados. |
| G03 | Funky Fiesta y WTHIMH para Groove | Publicado PR 46: ambos MP3 privados, sesión comprobada y enlaces de 120 s; acceso público rechazado. CI y revisión pública correctos; no hay archivos de audio en GitHub. |
| G04 | Scratch con desafío rítmico entretenido tipo Guitar Hero | Parcial; mejora implementada en rama `feature/groove-rhythm-g04-g07`, no publicada (30/11/2026). Pista de notas en movimiento hacia una línea fija con 3 pulsos de anticipación, aviso «DESPUÉS: …» y juicio PRONTO/TARDE por gesto; puntuación por frase sin cambios. 294 pruebas internas, 84 de navegador de Groove/biblioteca y capturas a 375×812, 320×568 y 844×390 correctas; 8 pruebas de `groove-music.spec.ts` fallan igual en `main` en este PC (reproducción de MP3). Falta prueba táctil en móvil físico, aprobación del propietario y beatmap ligado a la canción real. |
| G05 | Cortes dirigidos arriba/abajo y secuencias | Publicado y verificado PR 43 (2ac95f3c): cuatro sentidos reales, secuencias numeradas de dos/tres vinilos y +300 al completarlas. CI 230: 253 internas, 564 navegador y 16 offline correctas; capturas y apertura pública revisadas. T01 conserva pruebas físicas. |
| G06 | Estilos de corte desbloqueables localmente | Trazo Club a los 20 cortes y preferencias persistentes implementados y comprobados. No modifica alcance, puntuación, vidas ni duración. Publicado y verificado, PR 30. |
| G07 | Variación de cabina, armas y multicortes | Parcial. Cabina detallada, feedback, efectos suaves y cosméticos comprobados; música/BPM real y evaluación de diversión a lo largo de una sesión siguen pendientes. Scratch (rama `feature/groove-rhythm-g04-g07`, no publicada): tres frases nuevas solo en la fase final (CHIRP RUN, SÍNCOPA, FLARE CORTO; 4–6 gestos, entradas a contratiempo) y ciclo sin repeticiones seguidas. Falta valorar la diversión en una sesión real en móvil. |
| G08 | Ranking/competición online de Groove | Pendiente; no usar puntuación local como resultado verificado ni conceder DANZPOINTS desde el cliente. |

### Catálogo y trabajo externo

| ID | Juego / encargo | Estado |
| --- | --- | --- |
| A01 | Arena DANZ inspirado en Bomberman | Beta local publicada; memoria/kit entregados; pulido gráfico y siguientes mapas por integrar al recibir Gemini. |
| A02 | Arena online desde dos móviles | Pendiente: salas, autoridad, tick, latencia, reconexión y resultados validados. No implementar una simulación de online. |
| J09 | Persecución de DANZ Collecta | Beta local implementada: un minuto, capturas/cambio de papeles, obstáculos y sprint. CI de juego, multitoque, orientación y offline correctos; publicado y verificado, PR 30. |
| J10 | DANZ Kart Mini | Beta local publicada PR 34; acabado 3D publicado PR 35. Tres modos, dos circuitos. Validación WebGL/móvil en T01/T04; objetos, atajos y online posteriores. |
| DC02 | DANZ CLASH F0 (lucha 1 vs 1 del estudio) | Implementado en la rama `feature/danz-clash-f0` (PR borrador), no publicado ni aprobado. Motor determinista a 60 Hz con datos de fotograma, bloqueo alto/bajo, agarres, proyectil, armadura, invulnerabilidad, HYPE, AL BEAT (120 BPM, solo HYPE, sin daño extra) y DROP; CPU fácil/normal/difícil que solo ve el estado visible con retardo; entrenamiento con cajas de golpe; duelo local en un móvil (una mitad por jugador, flechas o joystick por jugador); metrónomo sintetizado, sin música protegida. Personajes provisionales (Chicharro y Roncero como siluetas con iniciales, sin parecido). Pruebas: 16 unitarias del motor, 3 e2e ×3 dispositivos, auditoría emulada Pixel 7 (`scripts/audit-clash-mobile.mjs`). Sin prueba en móvil físico. Siguiente: prueba del propietario en `/test` → F1 con fotos y permiso de cada persona (DC01). |
| TK01 | TEKNO K.O. (nuevo nombre de DANZ CLASH): plantilla de 12 personas reales del estudio | Definidos los 12 luchadores el 06/12 (puesto, estilo, aspecto, 2 especiales, defensa, DROP, frases y colores) en `docs/TEKNO_KO_PERSONAJES.md`. Permiso de todas las personas; sin cigarrillos; fotos fuera del repositorio. No implementado. | 07/12: los 12 diseños 3D aprobados; el esqueleto común está en `tekno-ko/scripts/tk_rig.py`. Juego renombrado en el código: textos visibles «TEKNO K.O.», nueva ruta `juego=tekno-ko` y la antigua `danz-clash` conservada; build, 348 pruebas unitarias y 9 Playwright correctos, sin probar en móvil. Portada: 3 retratos arcade de prueba; faltan 9 porque se agotó la cuota anónima de Hugging Face (el propietario pondrá su `HF_TOKEN`). Siguiente: retratos, fondo y montaje de la portada; después las animaciones y los sprites. 24/12: combate, CPU, animación, escenarios, marcador y sonido rehechos en una PR nueva con las 72 poses de la PR 147; probado en navegador, sin móvil físico, sin aprobar ni publicar. Segunda ronda en la misma PR 172: escenarios en 3D, aspecto RETRO, modo ARCADE de 11 rivales y lecciones guiadas. Tercera ronda (25/12), misma PR: los 12 luchadores en 3D, final propio por luchador y RETO DEL DÍA. Detalle en `docs/ARCADANZ_ROADMAP.md`. 28/12: el propietario eligió los cuatro bloques de la revisión de expertos en orden; los bloques 1 (golpes, sonido, mandos y fallos), 2 (primera clase, dificultad, defensa y ayudas), 3 (cuerpos, movimiento, regla propia y rivalidades de los 12) y 4 (repetición por enlace, imagen para compartir y pantalla grande) están hechos en la PR 203, sin publicar. 29/12, misma PR: los doce luchadores esculpidos con ocho caras, público y escenarios nuevos y portada y carteles repetidos; falta el visto bueno del propietario. |
| E01 | Idle Studio | Externo/concepto aprobado; sigue «Próximamente». Puestos de música, moda, vídeo/diseño e impresión 3D, niveles y mejoras. Recibir proyecto de la otra IA antes de duplicarlo. El vídeo del estudio ya fue recibido como referencia privada. |
| E02 | Plataformas desarrollado en Grok | Externo. Recibir ZIP completo; adaptación mínima, conservando arte, motor, niveles, física, controles, audio y progreso. |
| E03 | DANZ Rush Party | Concepto histórico pendiente: exploración cenital tipo GTA 2D + pruebas tipo Mario Party. No descartarlo ni confundirlo con Arena. |
| J01–J08 | Pinball, Break the Beat, Yeppo Invaders, Flor Blocks, Pong Collective, Backstage Maze, DANZ Dominó y Memoria de la Crew | Ideas conservadas; sin prototipo incorporado. Orden posterior a los tres juegos priorizados. Pong admite duelo local; Dominó/Memoria pueden ser por turnos. |

## 7. App, fotos, cuenta y comunidad

| ID | Trabajo por cerrar | Estado / condición de cierre |
| --- | --- | --- |
| F01 | Moderación y solicitudes de retirada | Pendiente completo: motivo, identidad del solicitante, prioridad normal/sensible, ocultación preventiva, revisión y notificación privada al administrador. Tablas/cuarentena no equivalen al flujo. |
| F02 | «Aquí salgo yo», etiquetas y privacidad | Pendiente: aprobación y controles independientes de Instagram, etiquetas, visibilidad y búsqueda. |
| F03 | Likes, comentarios e interacción de álbum | Pendiente como ampliación; moderación y permisos antes de publicación. |
| F04 | Subida grande y reanudación | Parcial: lotes/reintento por archivo; comprobar 600 JPG, interrupción y reselección. No prometer carga continua en segundo plano. |
| F05 | Recuperación de galerías locales | Pendiente de restauración completa probada. Git conserva código; no los Blob de IndexedDB ni toda la fototeca de Storage. |
| F06 | Guardado Android e Instagram Stories | Guardado/descarga confirmados por usuario. No reabrir el error de 0 bytes como actual. Verificar específicamente ruta de Stories, versión y Meta App ID antes de afirmar que la vía directa concreta está operativa. |
| F07 | iPhone | Pendiente de prueba física de instalación, guardado/compartir, sesión y offline. No hay equivalente nativo iOS incorporado. |
| C01 | Acceso y correo para asistentes | Parcial; confirmar configuración y entregabilidad actuales sin leer secretos ni enviar cientos de correos de prueba. |
| C02 | Apple | Pendiente de configuración de proveedor/titular y prueba de alta; no mostrarlo como activo si no lo está. |
| C03 | Pases recuperables y enviados por email | Parcial/pendiente. El pase anónimo local depende del navegador; falta la recuperación completa acordada. QR artísticos no son requisito de este cierre. |
| C04 | Privacidad y perfil editable | Parcial. Nombre/alias e Instagram existen; completar foto y controles independientes de búsqueda, etiquetas y visibilidad. |
| AD01 | Delegación administrativa por funciones | Parcial: comprobación de permisos existe; falta gestión completa de asignaciones desde UI y su auditoría. |
| AD02 | Recuperación MFA y operaciones críticas | MFA existe; falta procedimiento y UI de recuperación/retirada de factores verificados. |
| AD03 | Bandeja única | Buzones de Yeppo/ideas existen; unir incidencias, contenido sensible, prioridad, estados y seguimiento. |
| CO01 | Equipo sin duplicar DJs | Aplazado a material. Recuperar `work/equipo-pendiente-2026-11-12`; faltan nombres/perfiles de otros cinco integrantes. Reutilizar identidad de DJs entre secciones. |
| CO02 | Identidad visual definitiva | Material pendiente: tipografía/paleta oficiales. Mantener BN/acento flexible y logos aprobados; evitar marcos de colores en artistas. |
| CO03 | Enlace para el colectivo | Entregado: URL pública actual. Revisión mediante cuenta normal; no conceder administración para probar. |

## 8. Música y DANZFLOR

| ID | Requisito | Estado / siguiente acción |
| --- | --- | --- |
| MU01 | Hilo general con activar/desactivar y ventana discreta | Interfaz implementada. En esta revisión se inició Sashi Mixed en producción, con tiempo avanzando y sin error de audio; Just a Feeling cargó metadatos. Verificar individualmente los seis temas completos y qué temas faltan; no contar un título como reproducción acreditada. |
| MU02 | Temas asignados al hilo general | Sashi Mixed, Bacalaik, Rush Ön Me, Promiscuous, Caramelo y Just a Feeling figuran en `playlist.ts`. Funky Fiesta fue pedido también para el hilo general y no figura en esa lista: pendiente explícito. |
| MU03 | Música de Groove | Funky Fiesta y WTHIMH asignados al juego. Groove conserva acompañamiento sintetizado; conexión real pendiente (G02/G03). |
| MU04 | Información tema/DJ en directo y reconocimiento | Futuro. Metadatos autorizados de radio no equivalen a Shazam. |
| MU05 | Reconstrucción de canción por capas | Aplazada hasta recibir stems; un WAV completo no son pistas separadas. |
| SH01 | Catálogo DANZFLOR recortado y sincronizado | Base de lectura incorporada. Verificar PNG/alpha por recurso: CSS no elimina un fondo de la fotografía. |
| SH02 | Gestión Shopify y puntos por compra | Pendiente. Storefront de lectura no conecta pedidos/clientes ni resuelve el acceso del titular mediante passkey. Mantener registro manual de compras mientras tanto. |
| SH03 | Comprar dentro de la app | Preparación futura bajo opción C; no añadir checkout, pagos o suscripciones como parte de esta revisión. |
| SH04 | Lista de deseos, tallas y avisos de drops | Propuesta conservada N09; pendiente. |

## 9. Puntos, premios y fases posteriores

| ID | Petición | Estado / regla que debe conservarse |
| --- | --- | --- |
| P01 | Calibración de premios de Snake | Base actual: podio semanal Clásico 50/25/10; máximo 3 semanas premiadas seguidas y 20 al año. Máximo anual de primeros 1.000, equivalente al sello de asistencia piloto. No volver a la propuesta de 200 puntos. |
| P02 | Asistencia, compras y DANZERS | Piloto 13/11/2026: asistencia 1.000; ropa 5/euro, máximo 600/evento. Faltan reglas posteriores, clases/actividades/DJs/colaboradores; no extrapolar automáticamente. |
| P03 | Premios y canje | Pendiente: niveles, catálogo, existencias, caducidad y canje QR/código individual. Familias: entradas, ropa, barra, VIP, digital y colaboradores. Nuevos QR aplazados. |
| P04 | Verificación de Instagram | Implementada con revisión manual y correo DANZ confirmado; no es OAuth Meta. Puntos reservados hasta verificar. Evitar cuello de botella al escalar. |
| P05 | Moneda visible, ahorro y gasto | Moneda y monedero publicados PR 34 sobre saldo disponible/reservado existente. Vista anónima comprobada. Pendientes catálogo/precios/canje real (P03) e historial transaccional; sin operaciones o saldo ficticios. |
| N01 | Yeppo con IA generativa real | Propuesta/fase posterior. Hoy guía local; falta backend, permisos mínimos, límites y evaluación de una opción gratuita útil. No activar costes por defecto. |
| N02 | Mi DANZ | Propuesta: historial privado de fiestas, sellos, favoritas y logros. Pendiente. |
| N03 | Misiones colectivas | Propuesta. Los retos locales de Yeppo no son misiones validadas ni conceden premios. |
| N04 | DANZ Radar | Propuesta de agenda unificada y recordatorios de fiestas/DJs/colaboradores; no confundir un archivo calendario con agenda completa. |
| N05 | Muro de la fiesta | Propuesta, moderación y privacidad pendientes. |
| N06 | Recompensas sorpresa por evento | Propuesta; condicionada a reglas, existencias y canje seguro. |
| N07 | Mi equipo y retos amistosos | Propuesta posterior, consentimiento y resultados validados. |
| N08 | DANZ Radio Live | Propuesta posterior; MU04. |
| N09 | Wishlist y avisos de drops | Propuesta posterior; SH04. |
| N10 | Aftermovie interactivo | Propuesta posterior con materiales finales autorizados; relacionado con Moments. |
| EV01 | Notificaciones por categorías | Pendiente: galerías, eventos, descuentos y juegos, con preferencias independientes. |
| EV02 | Concursos, sorteos y torneos de evento | Pendiente de reglas y operación; no presentar el ranking semanal como todos estos formatos. |
| MO01 | DANZ Moments Studio | Aplazado tras el prototipo principal: detección de temas, sincronización multicámara, selección/revisión y edición híbrida. Originales, cámaras, borradores y editor solo para administración/colaboradores autorizados; asistentes solo finales publicados según permisos del evento. |
| T01 | Pruebas Android/iPhone reales | Pendientes FPS, batería, comodidad multitoque, orientación y audio. Emulación de tamaños no sustituye dispositivo físico. |
| T02 | Complementos/documentación | Context7 antes de juegos/Yeppo; consultar conexiones pertinentes, herramientas gratuitas primero. Una conexión autenticada no demuestra que todas sus funciones o diseños estén disponibles. |
| T03 | Auditoría y `/test` | Mantener ruta accesible, controles táctiles, reduced-motion, pausa y lista de mejoras aplicadas/propuestas en cada entrega importante. |
| T04 | Recuperar la ejecución de pruebas de navegador y offline | Cerrado el 16/11: CI 224 y 225 ejecutan y pasan sus cuatro jobs. CI 225: 246 pruebas internas, 184 escenarios en cada uno de escritorio/tableta/móvil y 16 offline, sin reintentos fallidos. Chromium local sigue sin poder crear socket; se usa CI y navegador conectado. La GPU y el teléfono físico pertenecen a T01. No se cambian costes ni protecciones. |

## 10. Lo expresamente aplazado

- **Nuevos QR artísticos:** conservar `future/qr-art-hugging-face`; no activarlos,
  investigar generación nueva ni desplazar Arcade por ellos hasta que el usuario
  los necesite. No confundir esta decisión con borrar los pases ya existentes.
- **Stems/canciones por capas:** esperar material apropiado.
- **Equipo:** esperar nombres/perfiles, conservando la rama existente.
- **Online y 3D:** fases separadas; evaluar Phaser/Kaplay para juegos nuevos y
  Three.js/React Three Fiber para un eventual Yeppo 3D. No migrar lo que funciona
  por cambiar de librería.
- **Compras dentro de DANZ:** sigue catálogo opción C, sin costes nuevos activados.

## 11. Contradicciones y huecos detectados en esta revisión

1. El documento de 30 ideas aún decía que faltaba integrar portadas: corregido;
   ya están en PR 26.
2. Ese documento llamaba Pilla-Pilla a tocar apariciones: corregido para respetar
   la petición posterior de persecución y cambio de papeles.
3. Documentación del 12/11 llama a Snake de seis laberintos o sin competición;
   el código actual tiene doce y competición. No usar esas frases como estado actual.
4. El informe antiguo decía que la radio no existía; ahora hay interfaz y seis
   pistas configuradas. Sigue pendiente comprobar los bytes de audio y temas ausentes.
5. El requisito de BPM real y cosméticos de Groove seguía pendiente después de
   Combo/Split. Queda visible con IDs propios.
6. Los tres nuevos juegos aprobados no sustituyen ni completan Idle Studio,
   plataformas de Grok o Rush Party históricos.
7. Hay un fallo visual nuevo tras una entrega con tests en verde. Se añade una
   comprobación específica de transparencia, bordes y animación; una cifra global
   de tests no demuestra por sí sola que el diseño guste o esté bien integrado.
8. Recuperar un error Android antiguo como pendiente ignoraría la confirmación
   del propietario. Se separa de las comprobaciones concretas aún no acreditadas.

## 12. Evidencia de la revisión inicial y mantenimiento

Fuentes revisadas: conversaciones disponibles hasta la petición actual;
traspasos del 9/11, informe para Grok del 12/11 (música y limitaciones), memoria
de Arena del 15/11; `AGENTS.md`, las dos hojas de ruta, documentación de fotos,
cuentas, tienda, competición, Idle y administración; componentes y pruebas actuales;
GitHub PR 26–28 y estado de Vercel.

La revisión no afirma haber leído chats no recuperados, inspeccionado credenciales,
validado proveedores externos con usuarios reales o medido un teléfono físico.
Las funciones sin evidencia suficiente se conservan como parciales/por comprobar.

Para continuar: leer este registro, seleccionar el primer pendiente ejecutable,
anotar nuevas peticiones, actualizar su estado con evidencia y conservar lo
aplazado. Los datos/materiales que falten bloquean únicamente su tarea.

### Cierre de esta entrega

- Memoria y kit de Gemini entregados y comprobados.
- Corrección S01 publicada en `2a5483f8169da78a54825488139279aa362513b5` (PR 29).
  Vercel confirmó producción READY (`dpl_5zXEq6h7PxdKeGjRJe7JHbR8owXU`) y el
  navegador conectado verificó el resultado en la URL pública de `/test`.
- CI 176 sobre el código `9bac7bad`: build, 191 pruebas internas, 465 de navegador
  (155 por tamaño) y 12 offline correctas: 668 comprobaciones. Build local y
  19 pruebas de reglas de Snake también correctos. No son mediciones físicas.
- Registro general creado y reglas de seguimiento añadidas a `AGENTS.md`.
- Radio: comprobado inicio de Sashi Mixed con tiempo avanzando y sin error de
  audio; Just a Feeling cargó metadatos. No se da por escuchados todos los temas.
- Auditoría: `AUDITORIA_SNAKE_Y_CONTINUIDAD_2026-11-15.md`.
- Próximo bloque de desarrollo: Yeppo Pilla-Pilla local, sin duplicar el trabajo
  de Arena que el propietario continúe en Gemini; Groove mantiene G02–G08 visibles.


## 13. Peticiones posteriores — Collecta, controles y Groove

Esta sección prevalece sobre las filas históricas cuando cambia la estructura
de juegos. La portada fue mostrada y el propietario pidió «Implémentala».

| ID | Petición / decisión | Estado actual | Prioridad / siguiente paso |
| --- | --- | --- | --- |
| DC01 | Una entrada DANZ Collecta con Arena y Persecución (antes Pilla-Pilla independiente) | Publicado y verificado, PR 30 | Cerrado: biblioteca, modos, retorno y enlaces directos comprobados. |
| DC02 | Portada «Día de cobro» con la cara y el humor de seguridad/facturas | Aprobada y publicada en biblioteca, modos y `/test`; móvil 600×800, 200.798 bytes | Cerrado: encuadre completo y entrega online/offline comprobados. |
| DC03 | Arena contra la máquina | Beta local publicada y revisada, PR 32 | Último turno: rival real con rutas, previsión de cadenas y escape. Regresión completa recuperada en CI 224/225; teclado con joystick comprobado en público. T01 conserva la prueba física. |
| DC04 | Lore y protagonista dentro de Collecta | Lore PR 31 y primer sprite humano ilustrado PR 34 publicados | Encargado y Yeppo con dos poses. Conservar portada exacta; fidelidad de retrato y arte definitivo siguen parciales. |
| A03 | Mandos de 1vs1 en extremos opuestos desde el punto de vista de cada persona | Publicado y verificado en Arena y Persecución | Cerrado en emulación y navegador; rotación, multitoque y pausa correctos. T01 conserva la prueba física. |
| J09 | Pilla-Pilla como Persecución de Collecta | Beta local publicada y verificada: 60 s, obstáculos, captura/cambio de roles y sprint | Cerrado: navegador/Canvas 2D, pausa, salida y offline comprobados. |
| G06 | Cosméticos locales de Groove sin ventaja competitiva | Trazo Club a los 20 cortes y preferencias persistentes publicados y verificados | Cerrado: desbloqueo jugando, persistencia y foco comprobados en CI. |
| G07 | Gráficos, opciones y funcionamiento de Groove con las herramientas nuevas | Cabina detallada y ajuste de efectos suaves publicados y verificados | Auditoría y regresiones de corte/armas/tiempo completas. G02/G03/G08 siguen pendientes. |

Verificación local actual: 205 pruebas internas correctas. El resultado previo de
668 comprobaciones pertenece a la entrega de Snake; no acredita este código.
Auditoría y evidencia de publicación: `AUDITORIA_COLLECTA_Y_GROOVE_2026-11-15.md`.


### Cierre de Collecta y Groove — PR 30

- Portada aprobada «Día de cobro» publicada. Una entrada Collecta reúne Arena
  y Persecución; sus mandos siguen el punto de vista de personas enfrentadas.
- Persecución local publicado y probado: 60 s, obstáculos, captura/cambio de
  papeles, sprint, pausa, salida y uso sin conexión. J09 deja de ser pendiente
  de prototipo; DC04 conserva el acabado de personajes/lore como trabajo distinto.
- Groove: cabina detallada, efectos suaves y Trazo Club persistente publicados;
  G06 completado para la versión local. Música/BPM y ranking mantienen su estado.
- CI 181, código `33ac292e`: 205 pruebas internas + 486 de navegador + 14 offline
  = **705 comprobaciones correctas sin reintentos**, además de build.
- Integración main: `ae4c838db05a27e1adae4ff07c0c896c09e37051`, PR 30.
  Vercel producción READY: `dpl_DXk5CgXTHEM4nNqFyXTbjyLgoZTY`.
- Navegador conectado: portada completa visible, partida de Persecución iniciada,
  P1 movido, pausa y retorno a modos correctos en la URL pública.
- Auditoría: `AUDITORIA_COLLECTA_Y_GROOVE_2026-11-15.md`. Los cambios de cierre
  posteriores solo actualizan documentación, sin cambiar el ejecutable validado.
- Siguiente tarea de Collecta: **DC03, Arena contra la máquina**. Online sigue
  pendiente. Se conservan todos los demás bloques, QR aplazados y entregas externas.


## 14. Lore de Collecta y joystick — nueva prioridad del propietario

El propietario solicita más personalidad alrededor del lore del último juego y
sus modos, y controles estilo joystick. Esto pasa a ser el bloque activo antes
de continuar DC03; el rival contra la máquina conserva su lugar en el registro.

| ID | Petición | Estado actual | Siguiente acción |
| --- | --- | --- | --- |
| DC05 | Personalizar Collecta y sus modos con el lore de seguridad/cobro | Publicado y revisado manualmente, PR 31 | Cierre de pista y Pasa el marrón: encargado/crew, factura y sello de trámite. Portada conservada y textos compactos comprobados. |
| A04 | Joystick táctil opcional y enfrentado para cada persona | Publicado PR 31; regresión de tres tamaños ejecutada y correcta en CI 224/225 | Dos joysticks, tercer dedo para disco/sprint, pausa, cancelación y rotación comprobados en navegador. Teléfono físico en T01. |
| DC04 | Protagonista humano dentro de las partidas | Parcial, con primer sprite humano ilustrado publicado PR 34 | Encargado original con dos poses; falta acabado definitivo/fidelidad de retrato. No se generan ni sustituyen las portadas aprobadas. |

Conservar las rutas actuales y la portada exacta aprobada. No cambia la física
de colisiones, las rondas, capturas, duración ni puntuación de los motores.
El joystick de Arena elige una dirección de casilla; el de Persecución usa
movimiento libre, diagonal y velocidad proporcional al desplazamiento.
Auditoría: `AUDITORIA_COLLECTA_LORE_JOYSTICK_2026-11-15.md`.


### Cierre de lore y joystick — PR 31

- Publicado en `3fea5cb0740a465c8c738ecdca7b3381a7739080`. Producción Vercel
  READY: `dpl_DB97o26nPtSGXPW6TaXTAgZD69ZD`. Navegador público: lore y elección
  de mandos visibles; Persecución iniciada, P1 movido (110 → 290), pausa y retorno
  correctos. La selección de ambos joysticks queda conservada.
- Build y **211 pruebas internas correctos**. Preview revisado con el juego real
  en Arena 320×568 y 390×844 y Persecución 844×390: movimiento de P1/P2 desde
  lados opuestos, mandos de 96×96, disco/sprint, pausa y vuelta al centro.
  Preferencias conservadas tras recargar. Página repetible: `/test-collecta-layouts.html`.
- **Verificación incompleta:** CI 184/185 termina antes de ejecutar pasos, sin
  logs de jobs. Chromium local no puede crear socket. Los escenarios nuevos
  de dos dedos + acción, cancelación/rotación y offline están escritos pero
  pendientes de ejecución. Las 705 comprobaciones de PR 30 son históricas.
- Auditoría: `AUDITORIA_COLLECTA_LORE_JOYSTICK_2026-11-15.md`. No se afirma
  medición de FPS, batería o dispositivo físico.
- Seguimiento: T04 para CI, T01 para móviles físicos, DC03 para IA rival y DC04
  para personajes humanos. Online, música/BPM, Kart, QR aplazados y retorno de
  Gemini mantienen sus estados.


## 15. Arena contra la máquina — Último turno (DC03, PR 32)

**Publicado y comprobado:** `df97f67643faeea6a04bb467a9d94f36bfb2a70f`.
Vercel producción READY: `dpl_4h9beU62i7z1gogKrgffd2KxiSRt`.

- Tercer modo de Collecta, con un mando P1 derecho, flechas/joystick y teclado.
  El rival de la crew usa la física real: proyecta discos y cadenas, busca
  refugios, rompe flightcases y persigue al encargado. No necesita servicios nuevos.
- Primero en ganar tres rondas, 60 segundos cada una. Mismo daño propio, límites
  de movimiento y capacidad; no se concede puntuación competitiva desde el cliente.
- Build y **219 pruebas internas correctos**. Ocho pruebas nuevas de rival:
  determinismo, pausa, peligro, cadenas, rechazo de discos sin escape, ocho
  semillas y cadencias de 16/33/50 ms y variables. Perfil del host: 200 decisiones,
  media 0,30 ms y p95 1,17 ms. No son medidas de móvil o FPS.
- Revisión manual del juego real en 320×568, 390×844 y 844×390: joystick 96×96
  sin girar, humano y rival se mueven, disco, teclado humano, pausa y siguiente
  ronda. En horizontal se amplió la pista hasta 381×312 con el mando lateral.
- La crew ganó una ronda sin entradas humanas. Volver a Collecta y abrir el 1vs1
  recupera los dos mandos; el modo individual no expone un mando P2.
- Producción: entrada desde Collecta, joystick mueve P1 de 1,1 a 4,1, crew de
  9,7 a 3,7, pausa y retorno/reinicio comprobados. `/test` conserva el acceso.
- **Automatización bloqueada:** CI 189 (`43751292360`) falla antes de ejecutar
  pasos; los cuatro jobs carecen de logs. Escenarios de navegador/offline nuevos
  escritos, pendientes de ejecución. T04 sigue abierto; no se afirma que hayan pasado.
- Auditoría: `AUDITORIA_COLLECTA_SOLO_2026-11-15.md`. La portada aprobada y
  los personajes beta se conservan. DC03 queda cerrado como beta local; DC04
  (sprites humanos), T01 (teléfonos físicos), T04, online, Groove/música/BPM,
  Kart y retorno de Gemini conservan sus estados. QR sigue aplazado.


## 16. Marcos de todos los juegos — A05

Petición: el marco exterior ocupa demasiado. Publicado en PR 33,
`e981c8dc567047ed137056744268d71ee4e17585`. Vercel producción READY:
`dpl_2o4AJoSkBXo6HoB4yaq5XEQ8jNqo`.

- Bordes de 1 px ajustados al tablero real; márgenes inmersivos de 4 px o
  el área segura del dispositivo. Se retiran sombras y rellenos decorativos
  en Jack, Groove (Vinyl, Scratch y Destrucción) y los tres modos de Collecta.
- Se mantienen las proporciones y coordenadas del motor. El fondo sobrante
  queda fuera del borde del tablero; no se estira ni recorta el juego.
- Destrucción también reduce el margen de página en móvil y adapta su título.
  Los controles de dirección conservan 44×44 y los duelos su perspectiva opuesta.
- Build y diff-check correctos. Revisión manual del juego real en 320×568,
  390×844 y 844×390. Persecución inicia, activa sprint y pausa correctamente.
  Producción: inicio/pausa de solo, título de Destrucción y `/test` revisados.
  Auditoría y tamaños: `AUDITORIA_MARCOS_ARCADE_2026-11-15.md`.
- CI 193 termina antes de ejecutar pasos: cuatro jobs sin steps ni logs.
  Automatización de navegador/offline pendiente en T04; no se afirma una prueba
  de teléfono físico, FPS o batería. No se añaden dependencias ni bucles de resize.
- A05 queda cerrado para esta presentación adaptable. El resto de pendientes,
  DC04, T01, T04, música/BPM, online, Kart y retorno de Gemini, conserva su estado.


## 17. Gráficos, DANZ Kart Mini y moneda visible — publicado PR 34

El propietario pide mejorar todos los gráficos y desarrollar ya Kart (M06/J10).
Como inciso, quiere DANZPOINTS como moneda visible, para ahorrar y gastar (P05).

- J10: primera beta local publicada en PR 34, `92564a94`. Crew Race contra tres
  rivales, Contrarreloj con mejor sesión local y duelo con mandos enfrentados;
  dos circuitos, tres vueltas, derrape cargado, impulso, freno y colisiones.
- M06: cable Jack con materiales/conector; cabinas Groove/Destrucción con rig
  y altavoces; suelo iluminado y sprites ilustrados de encargado/Yeppo en
  Collecta. Se conservan portadas exactas, motores existentes y marcos compactos.
- P05: moneda gráfica y monedero implementados sobre el saldo real existente;
  se separa disponible/reservado. Catálogo, precios, historial transaccional y
  canje real quedan pendientes en P03/P05. No inventar saldo ni compras de prueba.
- Build y 227 pruebas internas correctos, ocho nuevas de Kart. Producción READY
  `dpl_G8Bn74WQx1LjqLhbtDUQ2kXWtd5C`; revisión pública de Kart, Collecta, Jack,
  Groove y monedero. El monedero se revisa anónimo, sin iniciar una cuenta ajena.
  La corrección posterior `e84c48f3` ajusta la etiqueta DERRAPE al mando lateral.


## 18. Kart premium — ampliación solicitada el 16/11

Se implementa el acabado 3D de la carrera local tras la petición del
propietario. Three.js, recursos CC0 de asfalto, kart y escenario propios, cámaras,
sonido original, minimapa, ajustes de calidad y podio. Se conserva la física
probada y el modo 2D compatible. Ver `KART_PREMIUM_2026-11-16.md`.
Build y 229 pruebas internas pasan. Auditoría de geometría con render CPU: se
corrigen solapamientos de curvas, parrilla y garaje; agrupación de piezas por
material. WebGL desactivado en el navegador conectado: fallback 2D comprobado,
sin afirmar prueba de la GPU. Publicado en PR 35; T01/T04 abiertos.
La moneda visible P05 y el monedero de PR 34 se conservan; P03/canjes reales e
historial transaccional siguen pendientes. Online y QR mantienen sus estados.

### Cierre PR 35 — 16/11/2026

- Código publicado: `50eb18d7e4f7bae1eeeae0c2392944c3513d0faa`; producción
  READY `dpl_D78kxanrTCTboqnFrpBT2JgdKpL2`, alias público confirmado.
- Build y 229 pruebas internas correctos. CI 201 repite cuatro jobs fallidos sin
  steps ni logs; no se afirma automatización de navegador/offline ejecutada.
- Revisión pública: acceso directo a Kart, salida a pista, livery Petrol, duelo
  en Backstage, mandos enfrentados en 844×390, menú 320×568 con inicio accesible,
  monedero anónimo y actualización normal de la PWA. Preview también comprobó
  pausa sin avance y cambio de gráficos sin perder modo/circuito ni duplicar canvas.
- WebGL desactivado en este navegador: se prueba la vista compatible automática;
  el modelo y trazados 3D se revisan con render CPU separado. GPU, audio escuchado,
  FPS, batería y multitoque de Android/iPhone conservan T01/T04.
- Captura de producción: modo compatible 2D, no presentarla como captura de 3D.
  El render de `docs/audits/kart-premium-geometry-review.webp` es auditoría de
  geometría en Blender/Cycles, con materiales/iluminación aproximados.
- El alcance local incluye tres modos, dos circuitos, derrape/impulso, física,
  bot, mandos opuestos, preferencias, podio y récords. Objetos, atajos, fantasma,
  repetición y online siguen pendientes, sin reabrir la entrega local.
- P05 conserva moneda/monedero; catálogo, precios, canjes e historial siguen
  pendientes. No cambia la política de QR, música, fotos ni retorno de Gemini.

## 19. DANZPORTER — ampliación del propietario, 16/11

El nombre definitivo es **DANZPORTER**, aprobado después de proponer alternativas
con guiños a Taxi Driver, Transporter y el colectivo. El propietario aprueba la
portada generada con su nueva foto: conservar exactamente esa imagen.

| ID | Petición | Estado / siguiente paso |
| --- | --- | --- |
| K01 | Nombre y portada propios de DANZPORTER | Publicados PR 36, e0a3a359. Imagen aprobada integrada, build y preview revisados; producción READY. Rutas antiguas conservadas. |
| K02 | Acelerador/freno y más control | Publicado PR 37, dc5fe5e8: gas manual, freno hasta detenerse, inercia, giro suavizado, auto opcional y teclado. |
| K03 | Daños de los vehículos y boxes | Publicado PR 37, dc5fe5e8: daño por impacto de cierre, degradación, reparación en carril separado y grúa con penalización; visuales 3D/2D. |
| K04 | Personalizar karts y pilotos; piezas con características | Publicado PR 37, dc5fe5e8: tres chasis × seis ruedas, color libre, tres pilotos y estadísticas reales. Disponible para ambos jugadores. Sin gastar DANZPOINTS ni inventar compras. |
| K05 | Personalización del circuito | Publicado PR 37, dc5fe5e8: Muelle DANZ, Último servicio y Crew Paddock; materiales/luces/paleta en 3D y compatible. |
| A06 | Horizontal y mandos mayores donde tenga utilidad real | Publicado PR 37: Kart 112 px; Collecta horizontal 108 px/flechas 48 px/acción 56 px donde cabe; Groove controles 48–52 px y pausa al girar. Jack conserva su geometría cuadrada. |

Las peticiones previas de app, fotos, música, puntos, entregas externas y QR
aplazados mantienen sus estados. T01/T04 siguen pendientes con sus límites.

### Mecánicas de DANZPORTER — validación interna y conectada

Build y 240 pruebas internas pasan. Diez pruebas nuevas cubren pedales, daño,
resistencia, boxes, recuperación, pausas y récords por piezas; se amplía la prueba
de migración de preferencias. Simulación de las 18 combinaciones en dos circuitos:
36/36 carreras completas, tiempos 41,983–51,533 s, 5,483 s de CPU del host.
No son FPS de un móvil ni un resultado competitivo o humano.

La portada aprobada se conserva. PR 37, dc5fe5e8, está publicado; producción
READY dpl_DxeWwfqsggzAE9AxdKcTvWXF9w3r. Revisión preview del juego real en
390×844, 320×568 y 844×390: garaje persistente, piezas independientes en duelo,
gas/freno táctiles y teclado, daño por choque, pausa sin avance, calidad sin
perder estado ni duplicar canvas, entrada/salida de boxes y mandos enfrentados.
Collecta inicia con flechas de 48 px; Groove inicia/pausa con armas de 52 px.

Geometría 3D y boxes revisados por CPU, 498 objetos exportados, iluminación
aproximada. WebGL desactivado en el navegador conectado: no equivale a prueba
GPU, móvil físico, FPS, batería o audio escuchado (T01). CI 207 de PR 37 repite
cuatro jobs sin steps ni logs; navegador/offline automatizados siguen en T04.
Los escenarios escritos no se cuentan como ejecutados. Rotación física y
multitoque simultáneo siguen pendientes.

La comprobación pública detectó el garaje largo detrás de la cabecera en
horizontal. PR 38, 49a55708, limita el panel al espacio real y mantiene scroll
e inicio accesibles. Preview comprobada en escritorio y 320×568: cabecera hasta
y48, panel desde y54 y margen inferior 10 px. Ver
DANZPORTER_CONDUCCION_2026-11-16.md para cierre público final.

### Cierre público de DANZPORTER — PR 36, 37 y 38

- Nombre y portada exacta aprobados integrados; imagen 720×960 cargada en público.
- PR 37: gas, freno, piezas, daño, boxes y ambientes publicados y revisados.
- PR 38: `49a5570816fe06ed48d957d8425806a24de9eda7`, producción READY
  `dpl_21m1nYH7Bto3eNNYpXVeNweVJGJB`. Garaje largo bajo la cabecera comprobado
  en la URL pública; sesión de Contrarreloj con boxes, retorno al 100%, pausa,
  salida y reapertura correctos, sin sumar vueltas por entrar a reparar.
- Último build correcto; 68 archivos del shell y revisión de scroll/áreas útiles.
  Las 240 pruebas internas de mecánica y la batería 36/36 siguen vigentes.
- CI 209 también tiene cuatro jobs fallidos sin pasos ni logs. No se presenta
  navegador/offline automatizado como ejecutado; no se modifica la seguridad,
  facturación ni configuración del proyecto para sortearlo. T01/T04 abiertos.
- K01–K05 y A06 quedan publicados para su alcance local. Permanecen T01/T04,
  contenidos adicionales/online, P03/P05 transaccional, música/BPM, fotos,
  moderación, administración y retorno externo de Gemini con sus estados previos.

## 20. Menús de consola y pantalla completa — nueva petición del 16/11

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| A07 | Menús seleccionables y desplazables como un videojuego clásico | Publicado PR 39, 49f571e5: selección central con flechas, deslizamiento y teclado; páginas de jugar, garaje, circuito, ajustes y ayuda. Identidad DANZ y portadas exactas conservadas. |
| A08 | Todos los juegos a pantalla completa e información más comedida | Publicado PR 39, 49f571e5: sesión inmersiva al abrir, solicitud nativa en gesto, continuidad entre modos, Destrucción adaptable y ayuda secundaria. Preview revisado en tres tamaños; este navegador rechaza fullscreen nativo y mantiene CSS completo. T01 conserva prueba física. |

No se copian logos o recursos de Crash Team Racing: la referencia es la forma de
seleccionar, con arte y nombres propios de DANZ. Las peticiones anteriores y los
límites de T01/T04 se conservan. Evidencia y publicación al cerrar este bloque.

### Nueva dirección gráfica de DANZPORTER

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| K06 | Acabado cercano a la referencia de Rush Rally Origins enviada por el propietario | Publicado PR 41, 11868c04: isométrica diagonal cercana, suelo con textura procedural, vegetación instanciada e iluminación menos plástica. Mundo DANZ y recursos originales; circuito y simulación conservados. Geometría CPU revisada; GPU física pendiente T01. |
| K07 | Opción de primera persona | Publicado y verificado en público PR 41: perspectiva 3D y compatible por software, volante, giro relativo y minimapa. Cambio en pausa sin perder tiempo, piezas ni salud; preferencia conservada, duelo con pista compartida. CI 225 correcta y revisión pública 320×568, 390×844 y 844×390. |

### Validación y regresión de menús

PR 39 publicado, producción READY `dpl_BDqBrYLwLve881Vey1ooTtHDsUfj`. Build
y 242 pruebas internas correctas. Auditoría conectada de 390×844, 320×568 y
844×390: carruseles, swipe, garaje P1/P2, salida, pausa y juegos reales.

CI 215 ya ejecuta pasos y permite observar regresiones: selectores antiguos,
retorno de Destrucción y navegación offline de Kart/solo. PR 40 corrige el
retorno (comprobado en preview) y la lista pública del worker, manteniendo
rechazo de tokens/fotos/callbacks. CI 218: 16/16 offline pasan y móvil ejecuta 178 escenarios (175 correctos;
tres selectores antiguos de Jack, ajustados en f66abe2e). La mecánica del kart
se prueba en 2D compatible, separada del coste de GPU por software del runner.
Ese resultado es histórico. El cierre siguiente recoge la ejecución final.

### Cierre de menús, cámaras y regresión — PR 40/41

- PR 40: `56a065722fe35e664f77cc9e38a33ddfda37d04d`. CI 224 pasa
  build, pruebas internas, 546 escenarios de navegador y 16 offline.
- PR 41: `11868c0400fb10fb05fd8cebe178bd8a65008090`. Producción READY
  `dpl_CHucH5XqQwHZfL2XLTvWdrkFRa7h`, alias público confirmado.
- CI 225: **246 internas, 552 de navegador (184 por tamaño) y 16 offline**,
  todos correctos. Los 31 archivos modificados coinciden por hash con la copia
  local revisada. Las dos pruebas de layout se separan por tamaño y miden antes
  de jugar: antes la crew ganaba durante la medición, a los 4,2 s; el mando
  funcionaba. Se conserva la comprobación del movimiento y tercer dedo reales.
- Navegador público: primera persona, gas/velocidad y un canvas comprobados
  en 320×568 y 844×390; menú, preferencia y duelo revisados en 390×844.
  No hay desborde en los tres tamaños.
  En 320 los cuatro botones miden 44 px. Cambio a pista completa en pausa
  conserva 9.541 ms, `sprint:endurance` y salud 0,796. Duelo fuerza pista
  compartida; volver a carrera recupera la primera persona guardada.
- Mejoras cerradas: retorno de Destrucción al menú Groove, rutas públicas
  offline, menús desplazables, cámaras y revisión automatizada T04. La portada
  exacta aprobada, piezas, daño, boxes y récords se conservan.
- Límites: el navegador conectado usa compatible 2D; no acredita GPU, FPS,
  batería, audio escuchado, pantalla completa nativa ni multitoque físico.
  T01 sigue pendiente. La revisión automática bloqueó la preview privada al
  redirigir a Vercel; se verificó la publicación pública, sin alterar accesos.
- App, música/BPM, fotos, puntos/canjes, moderación y retornos externos
  conservan sus estados. QR continúa aplazado.


## 21. Groove — cortes dirigidos y secuencias (G05), 16/11

Publicado y verificado en PR 43: flechas con sentido arriba/abajo/izquierda/derecha,
vinilos numerados en orden, indicación del siguiente objetivo y bonus local de
300 al cerrar cada secuencia. Dos objetivos primero; tres en el tramo final.
Un gesto incorrecto conserva el vinilo y permite reintentar; si cae una secuencia
pendiente, se retira entera y cuesta una vida, sin objetivos bloqueados.
El hielo no sustituye una secuencia que sigue en vuelo. Pausa conserva el avance.

Teclado: elegir sentido con flechas, después 1–4 del rótulo CUT. El corte con
ratón/tacto acumula pequeños desplazamientos, para responder también a un
trazo lento. Menús, portadas, Scratch, Destrucción y `/test` conservados.
Música/BPM real (G02/G03), evaluación larga G04/G07, competición G08, puntos,
fotos, administración, entregas externas y QR conservan sus estados.

CI 230 del código 6373360: build, 253 internas, 564 escenarios de navegador
(188 por escritorio/tableta/móvil) y 16 offline, todos correctos sin reintentos
fallidos. Capturas 390×844, 320×568 y 844×390 revisadas: sentido/números legibles,
siguiente objetivo diferenciado por forma, sin recorte ni desborde y controles
principales de 44 px. Producción READY dpl_5ycDvToiYvTxBDCUGPuApGFr9f5U,
merge 2ac95f3c214ea0887e5b019449a76e4ec5b1793f, alias público comprobado.

Revisión pública: ayuda actualizada, siete cortes/1.250 puntos/cinco vidas y
primera secuencia ↑/↓ observados; salida correcta a biblioteca desde /test.
Tacto en ambos sentidos, orden, bonus y pausa comprobados con el juego real en
CI. Auditoría y capturas en GROOVE_CORTES_DIRIGIDOS_2026-11-16.md.
Chromium local no puede abrir socket y la preview privada fue bloqueada por la
política del navegador; se verifican CI y publicación pública sin cambiar
accesos. No acredita teléfono físico, FPS, batería ni audio oído.

## 22. Groove — música protegida autorizada, 16/11

El propietario autoriza publicar el código y reproducir Funky Fiesta y WTHIMH
con acceso protegido, sin botón de descarga y sin subir los audios a GitHub.
Se sustituye la propuesta anterior de incluir MP3 en el repositorio público.
No se promete impedir toda extracción o grabación de una reproducción autorizada.

Publicado en PR 46: selector, reloj media, oleadas/Scratch a 127 BPM aproximados,
pausa, cancelación, errores, retorno a Ensayo y récord por tema/modo. El servidor
valida la sesión y firma solo dos archivos fijos durante 120 segundos. Los enlaces
se preparan antes de pulsar JUGAR para conservar el gesto de reproducción móvil.
Ensayo sigue disponible sin cuenta y offline; Funky también se añade a la radio.

Los dos MP3 ya se han subido al bucket privado y se ha comprobado que sus URLs
públicas son rechazadas. Destino contrastado con la configuración de la app
publicada y el proyecto Supabase existente. Sin MP3, originales, tokens o enlaces
firmados en Git, localStorage o precaché. 267 internas y build correctos.
Backend, CI y revisión pública completados; cierre en
GROOVE_MUSICA_PROTEGIDA_2026-11-16.md. T01, G04/G07, G08, puntos, fotos,
administración, entregas externas y QR conservan su estado.


### Cierre de música protegida — PR 46

Publicado: `4b6e0082dc39ea9d05240f9bb60fac3e4f317d0b`. Código probado
`e448d25bf47566cb1767569e16e7088adf195c48`; árbol idéntico al checkout revisado.
Producción READY `dpl_2hyyE5QNx8z96f47ZZaHw5SqcA8G`, alias público verificado.
CI 235 (`43917167919`): **267 internas, 582 de navegador —194 por tamaño— y
16 offline correctos**, sin reintentos fallidos. Los seis escenarios de música
protegen sesión, reproducción, pausa/silencio, Scratch, selección, fallos y radio.
El audio de CI es un fixture original sintetizado, no los masters del propietario.

Backend real: los dos MP3 privados, URLs públicas rechazadas; sesión válida
obtiene respuestas 206 de audio/mpeg. Sin sesión/JWT inválido devuelve 401;
rutas/TTL alterados, 400; otro origen, 403. Cuenta de prueba retirada (0
restantes), acceso de esa cuenta ya borrada rechazado y auxiliar de preparación
cerrado. Ningún audio, token o enlace firmado se incorpora a GitHub.

Revisión pública desde /test: selector Funky/WTHIMH/Ensayo, restricción de sesión
y ensayo sin cuenta comprobados. Partida de ensayo real, fin de sesión y ajustes
funcionan; cambiar tema restaura cinco vidas y 60 s. Controles de 44 px mínimo
y sin desborde horizontal. Se corrige la alineación del carrusel dentro del
panel de ajustes por especificidad CSS; no modifica motor ni acceso.

G02/G03 cerrados para este alcance; G04/G07 conserva beatmap musical editado y
evaluación prolongada de diversión. T01 sigue en teléfonos físicos, audio oído,
GPU/FPS y batería. G08, DANZPOINTS, fotos, administración y retornos externos
conservan su estado; QR continúa aplazado.

## 23. Sensación premium — shell, galería y Yeppo (PF01), 16/11

Implementado en `feature/premium-feel`. No está publicado. Build local
correcto y 258 pruebas internas en verde, incluidas las de transición,
favoritos, gestos y silencio de audio. No hay prueba de teléfono físico,
vibración real, FPS ni audio oído.

- Shell: View Transitions al pulsar una sección, con cambio inmediato si el
  navegador no las soporta, si hay movimiento reducido o si hay partida de
  arcade. El atrás del navegador sigue inmediato para no pisar un pase.
  Vibración corta solo donde existe `navigator.vibrate`. Esqueletos en
  galerías, pasaporte y cargas perezosas. Barra fija, áreas seguras, sin
  rebote de desplazamiento y color de tema oscuro.
- Galería: marco reservado y aparición con desenfoque, visor con
  deslizamiento, pellizco, doble toque y cierre hacia abajo. Favoritas en
  `localStorage` de este navegador. No hay miniaturas de servidor ni
  búsqueda unificada: M02 y M03 siguen parciales.
- Yeppo: el lanzador señala en vez de bailar, las respuestas con destino
  apuntan y el paseo espontáneo es menos frecuente. El paseo pedido a
  propósito se conserva. Sellos, niveles de Jack y favoritas tienen un
  tono muy bajo y partículas, con el interruptor SONIDOS del pie. El
  silencio de Groove sigue siendo el suyo. M08 sigue parcial: no hay IA
  generativa ni Yeppo 3D.

QR artístico no se ha tocado. Portadas aprobadas, sin cambios.
La música protegida de Groove y el carrusel de ajustes publicados en main se conservan.

## 24. DANZPORTER — cabezones y «Crea tu cabezón», 17/11

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| K08 | Cabezones en los karts, con la escala y el bamboleo de un piloto premium | Implementado en `feature/kart-bigheads`. Cabeza a 2,12× el torso, por encima del chasis y más ancha que el cockpit. Inclinación, squash y estiramiento solo con la matriz. Pilotos de serie incluidos. No publicado. |
| K09 | Crea tu cabezón: 1–3 fotos, dibujo reconocible y piloto seleccionable | Implementado en la misma rama. Consentimiento en español, cámara o archivo, inflado y guardado local. El dibujo de dispositivo siempre funciona. La caricatura remota y la copia en cuenta siguen apagadas. No publicado. |

La migración `supabase/migrations/20261117120000_kart_custom_heads.sql` está en el
repositorio y **no se ha aplicado** al proyecto alojado. Hasta aplicarla, no hay
fila ni bucket `kart-heads`.

Igual con `supabase/migrations/20261213120000_kart_custom_horns.sql` (claxon grabado
con el micro en DANZPORTER): **aplicada el 20/12** y verificada (bucket privado, RLS, 8 políticas). Bucket privado `kart-horns` de 48 KB por clip (2 s)
y tabla `kart_horns` con RLS de fila propia. 

Igual con `supabase/migrations/20261214120000_kart_ghost_shares.sql` (fantasmas de amigos en
contrarreloj): **aplicada el 20/12** por el propietario en el editor SQL y verificada. Tabla `danz_private.kart_ghost_shares` sin acceso directo y cuatro
funciones (`kart_ghost_share`, `kart_ghost_fetch`, `kart_ghost_mine`, `kart_ghost_unshare`). Se guarda
solo trayectoria, tiempo, color y un alias escrito por la persona; código de 6 letras, sin listado,
caduca a 30 días y se borra con la cuenta. Hasta aplicarla, el panel avisa de que aún no está activo.
Revisada el 15/12: el código sale de `extensions.gen_random_bytes` (crea `pgcrypto` si falta), valida
circuito y tiempo con error 22023, exige unas muestras acordes al tiempo y limita el tamaño a 200 KB.
Probada en un Postgres 16 local con un esquema `auth` simulado; sigue **sin aplicar** en el proyecto alojado.

Secreto del estudio, solo en la Edge Function `generate-kart-head`, nunca en Vite:

- `KART_HEAD_API_KEY`
- `KART_HEAD_API_URL` (`https://`, contrato `{ prompt, images }` → `{ image }`)

Sin los dos, la función responde `available: false` y no llama a ningún
proveedor. No hay un servicio de pago elegido. El detalle está en
`supabase/functions/generate-kart-head/README.md`.

Rutas: `/?seccion=arcade&juego=kart` y
`/?seccion=arcade&juego=kart&estudio=cabezon`. Desde el móvil,
`/test?seccion=arcade&juego=kart&estudio=cabezon`.

Lo deslizante de las barreras laterales de main se conserva. T01 sigue en
teléfono físico, GPU y FPS medidos. QR sigue aplazado.

## 21. SEIS — petición del propietario, 16/11

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| SE01 | Juego de cartas SEIS en ARCADANZ, contra 1-3 IA, con la regla SEIS y las especiales cerradas | Implementado en la rama de revisión. Motor puro con pruebas, mesa móvil, biblioteca, `/test` y premio validado en servidor. No publicado. Falta la revisión del PR y la prueba de teléfono físico (T01). |

La práctica local no suma DANZPOINTS. El premio de 10 puntos solo sale si el
servidor rejuega la partida. QR artísticos, música protegida, fotos y el resto
de pendientes conservan su estado.

## SEIS — mesa premium (28/11/2026, rama `claude/seis`)

- Estado: implementado y probado en local (npm test 303/303; Playwright SEIS + biblioteca 30/30 en escritorio, tableta y móvil). Pendiente: prueba táctil del propietario en el móvil.
- Integra la rama de la PR #50 y rediseña solo la interfaz; el motor no cambia.
  - Mesa con tapete, rivales con abanico de cartas y turno iluminado.
  - Yeppo en bocadillo y guía de turno.
  - Montón con el color que manda.
  - Cartas con iconos; al primer toque se explica qué hace la carta y al segundo se juega.
  - Tutorial de 3 pasos y botón «?».
  - Más frases de Yeppo.
- La partida clasificatoria necesita aplicar la migración `20261116193000_danz_seis.sql` (no aplicada). La práctica funciona sin cuenta.

## SEIS — cartas pro y tablero (SE-PRO, 12/12/2026)

- Petición: cartas más pro y más fáciles de distinguir, tablero más atractivo.
- Estado: implementado y probado en local (npm test 361/361; Playwright SEIS 9/9 en escritorio, tableta y móvil). Pendiente: prueba táctil del propietario en el móvil.
- Solo cambia la interfaz; el motor, las reglas y el premio no cambian.
  - Cada color tiene tono, forma y textura propios (negro ★ con marco dorado, lima ●, rosa ◆, violeta ▲, agua ⬢), en las esquinas y en el selector de color.
  - El valor va en una galleta de vinilo central; 6 y 9 subrayados; esquina inferior girada.
  - Especiales oscuras con borde de cinco colores e iconos propios en SVG; color por tipo (rosa ataque, lima ayuda, oro cambio de color) y brillo holográfico en la carta de la mesa.
  - Mesa: mazo apilado, órbita animada con el sentido del juego, halo del color que manda y viñeta.
  - Marca DANZ (petición 12/12): la flor DANZ enmarca el valor de cada carta normal y el logotipo «Danz Collective» aparece en todas las caras y en el dorso.
  - Móviles bajos: el panel de información pasa a solo texto para que el tablero no se monte sobre la guía (fallo previo en 360×640).

## SEIS — dorso, especiales con humor y pasa el móvil (SE-FUN, 13/12/2026)

- Petición del propietario (13/12): dorso con «Danz Collective» entero y «Seis in the morning»; especiales con mucha más gracia; modo pasa el móvil para varios jugadores, con la mano tapada hasta que la pide su dueño y castigo para quien destape cartas ajenas. Castigo elegido: **Multa del portero** (roba 2 y pierde su próximo turno).
- Estado: implementado y probado en local (npm test 365/365; Playwright SEIS 12/12 en escritorio, tableta y móvil). Pendiente: prueba táctil con varias personas en un móvil real.
- Online sigue sin hacer: necesita sala en tiempo real y validación en servidor; queda como siguiente fase.
  - Dorso: flor, logotipo completo y «Seis in the morning» en cursiva, en el color del dorso desbloqueado.
  - Especiales: 14 personajes con cara (vasos que brindan, altavoz cabreado, resaca con bolsa de hielo, Jack gordo…), animación en la mesa y una frase con chiste cuando caen y en su ficha.
  - Pasa el móvil (2-4 personas, sin IA ni DANZPOINTS): cortina a pantalla completa con «QUIÉN → A QUIÉN», botón «SOY …» que hay que mantener pulsado, etiqueta «MANO DE …» y botón «¡Me las han destapado!» para multar a quien miró. Motor: `createHotseat`, `nameOf`, acción `x<asiento>`; la partida en solitario y su repetición en servidor no cambian.

## SEIS — revisión del sector y sensación al jugar (SE-JUICE, 13/12/2026)

- Petición del propietario (13/12): revisión a fondo comparando con juegos de cartas de móvil y de mesa, opinión y propuestas. Entregada como documento «SEIS: revisión a fondo y propuestas de mejora» (Claude Docs). No tocar la portada: la hace el propietario con otra herramienta.
- Implementado ahora (prioridades 1-3 del documento): sonido generado en el navegador y vibración por jugada (carta, especial, robar, cambio de color, SEIS, olvido y victoria) con botón 🔊/🔇 en la mesa (`danz-seis-muted`, respeta también el silencio general); carta que vuela al montón desde tu mano o desde arriba con giro propio y temblor en las especiales; onda y tinte del tapete al cambiar de color; pantalla «¡SEIS!» con flor y luces de cinco colores; gallo «SEIS IN THE MORNING… y tú dormido» al callarse el SEIS. Lógica en `src/arcade/seis/feel.ts` (`diffTable`), sin cambiar el motor ni la repetición en servidor.
- Estado: probado en local (npm test 368/368; Playwright SEIS 12/12; build correcto; capturas de fiesta, gallo y onda). Pendiente: comprobar sonido y vibración en un móvil real (no probado en dispositivo).
- SE-SOCIAL (13/12, «Sigamos»): premios de broma en la pantalla final (Coleccionista de marrones, Alma de la fiesta, DJ del cambio de color, Se durmió con el SEIS, Multa del portero del año, Garganta de oro); recados con emoji al pasar el móvil que ve quien recibe; presentación de cada especial la primera vez que cae en este navegador (`danz-seis-met-v1`), que pausa la mesa hasta pulsar «¡Encantado!». Probado en local (npm test 369/369; Playwright SEIS 12/12; build correcto).
- SE-HOUSE y SE-DAILY (13/12, «Adelante»): reglas de casa activables solo en práctica y pasa el móvil (`withRules`, `state.rules`; la partida con premio y su repetición en servidor no las usan). «Ronda encadenada»: un Doble Jack o Jack Gordo se puede devolver con otro y la ronda se suma; robar se come la ronda. «Barra libre»: robar hasta poder jugar (máx. 12). «Me cuelo» se descartó porque todas las cartas son únicas y en pasa el móvil obligaría a quitar el móvil fuera de turno. Reto del día: misma semilla para todo el mundo según la fecha de Madrid, 2 rivales, nivel normal, sin reglas de casa; guarda intentos y mejor victoria (`danz-seis-daily-v1`) y permite copiar el resultado. Probado en local (npm test 375/375; Playwright SEIS 12/12; build correcto).
- SE-FELT (13/12, «Sigamos, me parece bien todo»): «Mesa básica» como regla de casa (solo cambio, flor blanca, doble Jack, Jack Gordo, Drop y Jack cruzado; las demás especiales salen del mazo y se reponen las manos con cartas normales). Tapetes Previa, Pista (luces de club) y Seis in the morning (amanecer rosa) desbloqueables a las 0, 2 y 5 victorias, en la pestaña ESTILO (antes DORSO), clave `danz-seis-felt-v1`. Los menús generales se corrigen en otro hilo; aquí no se tocó ArcadeMenu. Probado en local (npm test 376/376; Playwright SEIS 12/12; build correcto).
- SE-PAIRS (13/12, «sigamos»): parejas 2 contra 2 en pasa el móvil con 4 jugadores (J1+J3 lima contra J2+J4 rosa, sentados en frente; gana la pareja de quien vacía la mano; en partida rápida gana la pareja con menos cartas). Etiquetas «TU PAREJA / RIVAL» en la mesa. Motor: `createHotseat(seed, names, teams)`, `partnerOf`, `pairName`; sin efecto en solitario ni en el servidor. Probado en local (npm test 377/377; Playwright SEIS 12/12; build correcto).
- SE-TANDA (13/12, «Haz las 2, 3 y 4 y luego las demás»): vitrina de 12 logros de broma en la pestaña LOGROS (`danz-seis-logros-v1`; con 6 se desbloquea el dorso ORO); los rivales de la IA reaccionan con bocadillo propio según su carácter (cuando les atacan, cuando les quedan dos, al cantar SEIS o al dormirse; solo pantalla, el motor y la repetición no cambian); reglas de casa «Cambio de pareja» (un 6 normal permite cambiar la mano entera con otra persona; fase `swap`, acción `k<asiento>`/`k-`) y «La casa elige» (rondas con marcador; quien gana elige la regla de la siguiente); música de fondo generada en el navegador (sin audios ni temas protegidos), apagada por defecto, con un único botón que alterna solo sonido / sonido y música / silencio; botón «📸 COMPARTIR» que crea una imagen 1080×1350 con el resultado y los premios (compartir del móvil o descarga). Pantalla final con desplazamiento para que quepa todo. Probado en local (npm test 381/381; Playwright SEIS 12/12; build correcto; imagen generada en navegador sin cabeza). Pendiente: probar música, vibración y compartir en un móvil real.
- Pendiente aparte: online con amigos (sala en tiempo real con código y validación en servidor). Propuesto como bloque propio.

## MANAGER HEIST — extracción y bluff (MH01), 16/11

Implementado en `feature/manager-heist`. No está publicado. Es un MVP jugable
dentro de ARCADANZ, no el diseño completo. Portada de marcador de posición en
SVG, sin logo nuevo. Sin DANZPOINTS. Récord local `danz-manager-heist-record-v1`.

- Hecho: vista cenital, dos afters (estudio: técnicos y crew; terraza: managers
  y bouncers), tres botines, EXTRAER con canal interrumpible, aguante de 3,
  PARTY OVER, alianza de 45 s, traición, bluff distinto por facción, humo,
  resacas al bajar la música, cierre a los 6 minutos, pausa al ocultar o girar,
  audio solo tras el gesto de entrar, controles táctiles y teclado.
- El marcador de una extracción es botín × tiempo restante (con un extra de
  riesgo) × pactos o traiciones. Morir o quedarse dentro no guarda récord.
- Aplazado: PvP y modo mixto, más facciones, loot de rescate y audio logs,
  powers hacia Vinyl Survivors, extracciones múltiples móviles salvo el taxi
  de la terraza, arte final del propietario.
- Siguiente: prueba en teléfono físico, arte aprobado y, si se pide, el resto
  de facciones. No activar QR artístico en esta entrega.

### MH02 — Heist integrado sobre main (02/12/2026, rama `feature/heist-integrado`)

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| MH02 | Reunir MVP, MH1 y H-ART (#52 → #124 → #129) sobre el main publicado | Integrado y probado en local. Entrada 07 de la biblioteca junto a SEIS y DROP; Idle Studio pasa a 08 y el contador a 08 juegos. El modo sin conexión guarda el arte de Heist y abre `?juego=manager-heist`. No publicado. |
| MH03 | Mapa a pantalla completa en el móvil | Hecho. La vista ya no es fija de 9×7 casillas: en vertical crece hasta 9×13 (el mapa entero de alto) y en horizontal gana columnas, sin franjas negras. Se centra cuando la vista cubre el mapa. Reglas, radios de visión y luz sin cambios. |

Evidencia local:
- `npm run build` correcto; `npm test` 343/343.
- Playwright: Heist, biblioteca, SEIS, DROP y clasificación 69/69 en escritorio, tableta y móvil. PWA 16/16 con 2 workers. Con más workers, dos pruebas sin conexión agotan su espera de 5 s por carga local (sin conexión con el cambio; pasan solas).
- Auditoría `node scripts/audit-heist-mobile.mjs` (Chromium sin interfaz, Pixel 7, CPU ×4): 60 fps de media, p95 16,7 ms, 0 tareas largas, reloj y jugador avanzan, sin desbordamiento horizontal ni errores de consola. No es una medida de teléfono físico.

Prueba en el móvil (T01), pendiente del propietario:
1. ARCADE → MANAGER HEIST → ENTRAR AL AFTER. El mapa debe llenar el recuadro sin bandas negras.
2. Mover con el joystick, coger botín y EXTRAER cuando se abra la salida.
3. ALIAR, TRAICIÓN, BLUFF y HUMO: que respondan al toque y no hagan scroll.
4. Girar el móvil: debe pausarse; al volver, el mapa se reajusta.
5. Bloquear y desbloquear la pantalla a mitad de partida: pausa y sin sonido.

Propuestas aún abiertas: ronda de 3 minutos (requiere reescalar los tiempos del motor) y portada final aprobada (sigue el SVG provisional).

## Build de integración para móvil — 07/12/2026

- Rama `integration/movil-20261207` (desde `main`), con: TEKNO K.O. (F0 + renombre), Manager Heist, rescate de Yeppo en cuenta y pinball TWO HANDS JOKANO. Conflictos resueltos de forma aditiva; pinball añadido a `/test` y al service worker.
- Verificado: `npm run build`, `npm test` (363/363), Playwright de pinball, TEKNO K.O., Heist, `/test` y biblioteca (42/42 en serie; en paralelo hay fallos intermitentes de carga en TEKNO K.O.). Preview Vercel abierta en vista móvil emulada: `/test`, pinball jugable, TEKNO K.O. y biblioteca sin errores de consola.
- Sin probar: dispositivo físico, táctil real, FPS. No se ha tocado `main` ni fusionado PRs.
- Siguiente acción: prueba del propietario en el móvil con la preview.
- 07/12 (tarde): el propietario seguía viendo TEKNO K.O. con siluetas. Integrados los 7 retratos cel-shading como sprites recortados (`public/arcade/tekno-ko/`, ~40 KB cada uno) y caras en selección y marcador. Plantilla jugable con nombres aprobados: JUANFRANELA, CHICHA-BASS, JOKANNON, LUISMÍSIL, M$M, RON007 y MONOLITO, con especiales de la biblia de personajes; los otros 5 aparecen bloqueados como «Próximamente». Animación por recorte (agacharse, inclinación, estela de golpe, destello al recibir, brillo del DROP); aún no hay sprites por fotograma. Ids internos `chicharro`/`roncero` conservados. Retratos todavía pendientes de aprobación formal; equilibrio de movimientos sin revisar en partida real.
- 08/12: el propietario detectó luchadores mezclados: la foto usada para M$M era la de BAULDOZER (y al revés). Fotos intercambiadas fuera del repositorio; M$M queda bloqueado hasta regenerar su retrato con la foto correcta (cuota ZeroGPU agotada hasta ~10:00). «Otro nivel» pedido: animaciones reales, escenarios, pantallas arcade y especiales visibles. Hecho: selección estilo arcade (12 casillas, vista VS de cuerpo entero, elegir P1/rival), pantalla VS al empezar con frase de cada luchador, corte de DROP con la cara, K.O. grande, escenarios «La noche» (cabina DANZ, focos, público que bota al ritmo) y «El estudio» (mesa de música, maniquí, impresora 3D), proyectiles propios (alfileres, cerilla, misil, billetes) y un DROP visual por luchador (perro con ovillo, ondas de bajo, puño impreso gigante, misil, confeti, mirilla de Lista negra). Pendiente: retratos de M$M, BAULDOZER, COSA NOSTRA, LEÓNIDAS, TOMYHAWK y ALPIXEL; poses dibujadas por luchador para animación real.
- 10/12: comprobadas las 12 fotos fuera del repositorio: `mesm.jpg` ya es Mike y `bauldozer.jpg` es Bau; los 6 retratos que había en el juego corresponden a su persona (el único mal era el antiguo de M$M, ya retirado). Generados en el PC del propietario los retratos de M$M (foto correcta), BAULDOZER, LEÓNIDAS, TOMYHAWK y ALPIXEL; recortados por el contorno blanco y añadidos como jugables con especiales de la biblia de personajes, proyectiles (hacha, píxel muerto) y DROP visual propio. CHICHA-BASS recortado de nuevo: el pantalón blanco salía transparente. COSA NOSTRA salió apaisado y sin piernas (la foto es una captura girada); repetido con `tk_cosa.py` sobre un recorte vertical (semilla 7, con zapatos) y añadido como jugable (pesado: Cláusula, Fotocopa, Toma falsa y DROP AfterMovie). Los 12 del estudio ya son jugables. Animación por piezas: cada retrato se corta en pierna trasera, pierna delantera, torso, cabeza y puño, que giran en cadera, cintura y cuello (guardia que respira, pasos alternos, agacharse abriendo piernas, salto encogido, barrido y patada con la pierna, puño que sale disparado, cabeza hacia atrás al recibir, caída con rebote, estela fantasma, polvo al aterrizar). En el menú y la VS los retratos respiran, la cara elegida rebota y un brillo cruza las tarjetas. Verificado: build, `npm test` (353/353) y Playwright de TEKNO K.O. 9/9 en escritorio, tableta y móvil emulados; sin probar en móvil real. Pendiente: aprobación de los retratos nuevos y equilibrio de los 5 luchadores nuevos en partida real.

## Peticiones del 08/12/2026 — pinball v2, duelos y Heist

| ID | Petición | Estado | Siguiente acción |
| --- | --- | --- | --- |
| MH03 | Quitar Manager Heist de todos lados y guardarlo como idea | Hecho el 08/12: retirado de la biblioteca, `/test`, rutas, service worker, retos de Yeppo y pruebas en `integration/movil-20261207`; PR 140 cerrado sin fusionar. El código sigue en la rama `feature/heist-integrado` | Ficha en [Banco de ideas](BANCO_DE_IDEAS.md) |
| ID01 | Guardar en un sitio las ideas posibles o buenas que no se usaron | Hecho: [Banco de ideas](BANCO_DE_IDEAS.md) | Añadir cada idea apartada allí |
| PB02 | Pinball «de verdad»: estilo mesa clásica de PC con panel de marcador, con salas reales del colectivo | Decidido el 08/12: una mesa por sala. **10/12: implementado en la rama `claude/project-thread-8ntuxl` (preview de Vercel), pendiente de prueba del propietario en el móvil.** Entrada «DANZ PINBALL» con selector de salas: Mesa 1 **El Antro** (barra, cabina, bola de espejos, láseres, pista que late a 126 BPM; letras B-P-M, modo HORA PUNTA); Mesa 2 **Amazonia** (Amazonia Club, Alcalá: lianas, cascada en la rampa, 4 tótems, banco de 5 dianas, cueva del jaguar que guarda la bola y enciende letra, flipper alto; letras A-M-Z, modo FIEBRE DE LA SELVA, más pendiente). Two Hands Jokano queda como mesa extra. Panel DMD naranja, física a 240 Hz en subpasos, rangos BRONCE/PLATA/ORO por mesa y desbloqueo (PLATA en El Antro = 400.000 abre Amazonia; `/test` o `?mesas=todas` abre todas). Sonido sintetizado (golpes, flippers, lanzador, beat de club con el BPM de cada mesa) con botón SONIDO, y 4 misiones por mesa (100.000 una vez por sesión). Multiball de 3 bolas con puntos dobles al completar las letras por segunda vez; vibración corta en flippers y golpes donde el móvil la admite. Corregidas trampas de bola (outlanes cerrados del prototipo, hueco sling–guía, diana plana) | Prueba del propietario en el móvil. 10/12 noche: el propietario envió dos fotos de Amazonia; arte rehecho con sus elementos (bolas de pinchos naranjas como bumpers, columnas pintadas de neón en los postes, murales de hojas magenta/verde, parquet, relieve verde en los carriles, cabina con pantalla AMAZONIA entre plantas y truss con cabezas móviles, bola de espejos, barra). Fotos de referencia guardadas fuera del repositorio. 11/12: el propietario vio el 2D «cutre» y eligió **mesa en 3D con perspectiva**. Hecho: three.js dibuja mueble, cabezal con letrero de la sala, tiras LED, raíles cromados, slings, bumpers 3D (bolas de pinchos en Amazonia), columnas de neón, dianas que caen, flippers con volumen, bolas de espejos y bola cromada con reflejos y sombras, con cámara inclinada que se ajusta a la pantalla; la física Matter y el tablero pintado (como textura) no cambian. Calidad adaptativa (si va lento baja resolución y sombras); `?vista=2d` conserva la vista plana. 11/12: el propietario avisa de que las palas no se accionan al pulsar. Antes los flippers solo respondían a toques invisibles en cada mitad de la mesa (eventos pointer de React). Ahora hay botones grandes ◀ FLIPPER / ▶ FLIPPER abajo, que se iluminan al pulsar, y el toque se lee con eventos táctiles nativos por dedo (dos dedos a la vez, se sueltan al perder el foco); tocar cada mitad de la mesa sigue funcionando. Comprobado con toques emulados de Pixel 7 en botones, mitades, dos dedos y ratón. Riesgo: los botones ocupan la barra inferior; reversión: revertir el commit. 11/12 madrugada: el propietario confirma que las palas responden, pero el juego va demasiado rápido y la bola se sale mucho. Medido con partidas automáticas: el 100 % de las bolas perdidas caía por los pasillos exteriores (la bola bajaba pegada a la pared desde los carriles laterales). Cambios: el juego corre al 80 % de velocidad (los flippers mantienen su rapidez), guías de retorno bajo los carriles laterales que llevan la bola a la pala, paredes de los pasillos interiores acortadas para que no formen bolsillo, y flippers algo más cortos (56) para que la bola no se quede parada entre las dos puntas. Tras el cambio, 0 salidas laterales y ningún atasco en El Antro y Amazonia. Riesgo: más fácil; si sobra, se puede reabrir un pasillo o subir la velocidad (GAME_SPEED en table.ts). 11/12 madrugada (2): el propietario pide que las mesas se compliquen al avanzar, con animaciones. Hecho: 4 niveles por partida, que suben con letras completas, bancos de dianas y modos (LEVELS en scoring.ts). Cada nivel acelera el juego (80 → 86 → 92 → 100 %), acorta el ball save (8 → 7 → 6 → 4 s), sube el ritmo de la música y paga un 25 % más. En el nivel 2 se abre el pasillo izquierdo, en el 3 los dos y sale una diana móvil que cruza el centro (EL PORTERO en El Antro, EL MONO LOCO en Amazonia, JOKANO en la extra), más rápida en el 4. Para que sea justo, los pasillos abiertos tienen kickback (devuelve la bola una vez; se recarga al subir de nivel o pasando por el carril interior de ese lado). Animaciones: cartel «SUBES DE NIVEL», destello, anillo de neón por la mesa, guías que se hunden, diana que aparece girando, flecha de kickback y vibración; con movimiento reducido solo se funde el cartel. Pruebas: `?nivel=3` con todas las mesas abiertas. Partidas automáticas sin atascos en todos los niveles. Riesgo: niveles 3-4 exigentes; se afinan en LEVELS. 12/12: el propietario pide «el siguiente nivel» (leído como la mesa 3) y se le pregunta qué sala real va. Mientras tanto, Mesa 3 **La Nave** provisional (nave industrial rave: hormigón, contenedores, truss con estrobos, pared LED que hace de ecualizador; letras N-A-V, modo RAVE TOTAL, diana móvil EL SEGURATA; se abre con PLATA en Amazonia) con la mecánica nueva: **rampa elevada de alambre en 3D**. La bola que entra por la boca hacia arriba sube, recorre la rampa por encima de la mesa sin chocar y baja al carril del flipper derecho (15.000, cuenta como rampa para cadena, mini jackpot y bonus; misión de 3 rampas; cada 3 rampas suman al nivel). Geometría de la rampa compartida entre física y 3D (`rampGeometry` en tables.ts), reutilizable en cualquier mesa. Cuando el propietario diga la sala real, se redibuja el arte y se mantiene la mecánica. 12/12 (2): el propietario ve la mesa «polígonos unidos» y pide el realismo del pinball de Windows 98. Hecho: tableros repintados con Canvas 2D a doble resolución (`paint.ts`: degradados, focos de luz, sombras suaves bajo cada pieza, lentes de insertos con brillo, madera con veta, parquet, hormigón, contenedores, grano de impresión); en 3D, arco liso en una pieza, raíles y cajas redondeados, slings con tres postes cromados y goma blanca, tapas de bumper impresas con estrella, dianas de letra impresas y madera del mueble con veta. Rendimiento: en la prueba sin GPU baja algo (≈13-20 → 11-16 fps; no representativo de un móvil); la calidad adaptativa sigue activa. 12/12 (3): el pinball pasa a llamarse **JOKANO2HANDS** (biblioteca, /test, carga y cabecera). Portada con el estilo de las aprobadas y la foto de Jokano: pendiente de la foto (en el repositorio solo está la versión dibujada de TEKNO K.O.) y de cómo generarla. Portada subida por Codex e integrada con el nombre de la portada, **TwoHandsJokano**. 12/12 (4): el propietario aprueba El Antro y Amazonia y no lo siguiente; pide pulir esas dos antes de seguir. Hecho: La Nave y la mesa extra (EL AFTER) quedan como borrador, solo visibles en `/test` o `?mesas=todas`; en la versión normal solo salen El Antro y Amazonia. Pulido: cabezal 3D con arte propio de cada sala (ladrillo y láseres en El Antro, hojas en Amazonia), delantal 3D bajo los flippers con tarjetas de reglas impresas y silueta de público, y dianas abatibles con la cara impresa. Partidas automáticas sin atascos en las dos mesas. Riesgo: ninguno en la física; reversión: revertir el commit. 13/12: el propietario pide 3 propuestas gráficas de cero inspiradas en pinball bien valorados (máquina real tipo Pinball FX / Williams, pixel art vertical tipo Demon's Tilt / Xenotilt, cartel de fiesta 2.5D) y elige **máquina real**. Primer paso en El Antro: cabezal completo a la vista con Jokano recortado de la portada aprobada, marco cromado y brillo; cristal sobre la mesa que solo suma reflejos; bombillas cálidas de iluminación general en los laterales; cabina de DJ en 3D con dos discos DANZ que giran, mezclador con medidores al ritmo, altavoces que bombean y seis láseres que barren la mesa; puntos de luz de la bola de espejos girando sobre la mesa. Amazonia recibe el cabezal, el cristal y las bombillas. Si el móvil va lento, la calidad adaptativa quita también cristal y bombillas. Riesgo: más carga gráfica (sin GPU en la prueba: ≈12-18 → ≈10 fps); reversión: revertir el commit. 13/12 (2): el propietario pide «más pro». Hecho: resplandor (bloom) en las partes iluminadas, reflejos del cromo con franjas de color de la sala, laterales y barra delantera de acero cepillado con tornillos, tablero con menos brillo propio para que se note la luz. La calidad adaptativa baja por pasos: primero quita el resplandor; si sigue lento, resolución, sombras, cristal y bombillas. 13/12 (3): el pinball usa el menú previo común de ARCADANZ (ArcadeLobby, PR 155): portada a pantalla completa, JUGAR AHORA con la última mesa jugada y CAMBIAR con las mesas (miniatura, récord, bloqueo) y el sonido. Sustituye a la lista «ELIGE SALA». Test e2e del pinball adaptado. 13/12 (4), vuelta a fondo pedida por el propietario (sin mergear): jaguar 3D en la cueva de Amazonia (ojos que se encienden y sacudida al tragarse la bola), diana móvil con forma de portero en El Antro y de mono en Amazonia, pequeña sacudida de cámara en golpes fuertes (no con movimiento reducido), menú de pausa y fin de sesión como hoja inferior con el estilo del menú común. 14/12: al propietario le gustan el jaguar y las dianas móviles y pide mejorarlos. Jaguar con cabeza tras la cueva, hocico, nariz, bigotes, colmillos, pupilas de gato y rosetas; portero más grande con brazos cruzados, cuello blanco y pinganillo; mono con ojos, sonrisa, brazos arriba y cola; las dos figuras se inclinan hacia la cámara y se balancean. Test e2e: espera de la mesa 3D subida a 15 s (en el contenedor sin GPU tarda más en arrancar). 15/12: el propietario pide un análisis experto de la parte gráfica (documento «Análisis gráfico del pinball TwoHandsJokano»). Primeras mejoras de ese análisis, pendientes de su decisión: los modos cambian la luz de toda la sala (baja la luz blanca, bombillas y LED al ritmo), insertos de plástico abombado con bisel cromado que se encienden con letras, dianas y ritmo, cristal sobre la pista de baile de El Antro, slings y faldas de bumper translúcidas. El tablero ilustrado queda a la espera de fotos o ilustraciones. 15/12 (2): el propietario elige empezar las mejoras 1 a 4. Tablero con acabado de mesa usada: brillo gastado por donde rueda la bola (delante de los flippers, carriles, tiro central y órbita), arañazos finos en el barniz; en El Antro, plantilla DANZ gastada en el suelo, cinta americana con cable y cercos de vaso junto a la barra; en Amazonia, sombras de hojas sobre el parquet. 15/12 (3): el propietario ve los cambios «idénticos y cutres». Cambio grande: cámara más baja (inclinación 1,08 → 0,96 rad) para que se note el volumen; tablero de El Antro y Amazonia lleno de arte como un tablero impreso: rayos de color desde el escenario, tramado de puntos, aro de escenario con luces alrededor de los bumpers, carriles exteriores e interiores pintados con contorno negro y luces de paso, flechas de luz hacia cada carril; láseres de la cabina más cortos para que no salgan del mueble. 15/12 (4): "que la mesa se vea aún más pro": plásticos impresos elevados sobre postes cromados con tornillos encima de los slings y de las guías superiores (DANZ/SELVA, BAÑOS/CABINA, RÍO/COPAS) y flashers de cúpula que se encienden con slings, pops, kickback, rampa y saucer. 15/12 (5): «sigamos». Flippers con la cara impresa (franja de la sala y tres lentes) y tuerca cromada en el eje; delantal más alto con placa central TWOHANDSJOKANO en neón, tornillos cromados y franja de luz que destella en los modos. 19/12: el propietario siente las dos mesas «la misma con 2 cosas cambiadas». Cada sala pasa a ser su propia máquina, sin tocar la física: El Antro con mueble negro lacado con filetes rosa y morado, metal oscuro, tubo de neón en el arco que late con la música y altavoces con barra de neón sobre el cabezal; Amazonia con mueble verde con hojas, todo el metal en latón, enredadera con hojas en el arco, corona de hojas sobre el cabezal, flippers naranjas con goma lima, plásticos con hojas y tablero impreso propio (frondas, lianas, aro de enredadera en los tótems, carriles verdes y naranjas, flechas de hoja) en lugar de los rayos y el tramado de El Antro. Luz general rosada en El Antro y cálida en Amazonia. 19/12 (2): el propietario pide mesas a pantalla completa sin el cartel de arriba (irrelevante y repetido), tipografías distintas y estructuras menos parecidas y más complejas. Hecho: sin cabezal en 3D; cabecera en una sola fila (salir, marcador DMD con el nombre de la sala, pausa); la cámara se inclina más en pantallas altas para que la mesa llene el alto. Tipografías libres empaquetadas con la app (funcionan sin conexión): El Antro con Monoton (neón) y Bebas Neue; Amazonia con Luckiest Guy y Fredoka; se usan en el tablero, plásticos, dianas, tapas de bumper, delantal y tarjetas. Estructura: Amazonia gana **la liana**, rampa elevada de alambre con enredadera y hojas (de la boca del centro izquierda, por arriba, al flipper derecho; misión «Sube 3 veces por la liana» en lugar de encadenar 5 tiros). El Antro gana **la cabina del DJ** (agujero a la derecha con cartel CABINA que guarda la bola y enciende letra; misión «Entra 2 veces en la cabina del DJ» en lugar de encadenar 3 tiros) y un **flipper pequeño** a la izquierda bajo la barra (botón izquierdo). Las dos mesas tienen un **spinner** 3D en el carril izquierdo. Comprobado: partidas automáticas sin atascos en niveles 1 y 3; la liana y la cabina se alcanzan con tiros dirigidos desde los flippers. Riesgo: la liana pide un tiro preciso desde el flipper derecho. 20/12: vuelta a fondo pedida por el propietario, revisada por un experto en videojuegos (sin mergear). Reglas: skill shot (la letra encendida mientras la bola espera; 75.000 si se acierta en 5 s), bloqueo de bolas en las mesas con agujero (las letras encienden el lock, dos visitas a la cabina o a la cueva arrancan el multiball), jackpots crecientes en cada tiro grande durante el multiball (el tercero enciende el Super Jackpot), bola extra al cumplir 3 misiones y modo final por mesa (AFTER HASTA EL AMANECER / LA SELVA ARDE: todo ×3 durante 45 s, tras un multiball, un modo completado y 3 series de letras). Ball save con relanzado automático (SHOOT AGAIN) y salvado corto. Marcador DMD de puntos de verdad (128×32, letra de puntos dibujada en código) con avisos grandes para jackpots, multiball, skill shot, bloqueo y nivel. Empuje con dirección (◀ EMPUJE ▶). Vibración distinta por evento. Mesa más grande: la cámara recorta los raíles exteriores y se inclina más en pantallas altas. Arreglos visuales: pista de baile iluminada con marco cromado, poste central con goma blanca y tapa, dianas de letra más altas e inclinadas con la letra arriba, sin flashers en las guías superiores, alambre de la rampa más grueso, láseres más suaves, columnas de Amazonia más bajas, tarjetas del delantal con dos líneas legibles y sin el brillo blanco que tapaba el nombre de la mesa. Sonido: golpe de bobina en flippers, bumpers, slings y agujeros; viento en órbitas y rampas; la música baja durante los jackpots. Luces: apagón y estroboscopio al empezar el multiball. Miniaturas del menú rehechas. Pruebas: 360 tests, e2e del pinball y partidas automáticas sin atascos en niveles 1 y 3. 20/12 (2): "Sigamos" tras la vuelta del experto → propuestas 1 y 3 hechas en la rama: carriles laterales por mesa (El Antro órbita + TERRAZA; Amazonia lado derecho abierto para la liana) y carriles de arriba V-I-P / S-O-L con cambio de carril y multiplicador de bonus hasta ×5. Sin mergear. 21/12: "vamos con la mesa 3, más grande y con esta temática. La sala se llama Shangó" (3 fotos: luz naranja, cegadoras LED, cabina Pioneer, letrero DanzCollective, faroles) → La Nave pasa a SHANGÓ (borrador): rampa RAYO, TAMBOR central con lock, 3 faroles como bumpers, mini pala, carriles L-E-D, cabina con platos, haces naranjas, fuentes Bungee + Oswald (OFL). Ciudad pendiente. Sin mergear. **24/12, «Rehazlos con opus 5.6»:** las tres mesas rehechas en la rama: tablero mate sin velo gris, rampas en curva, dianas de letras grandes y textos que caben; ilustración propia (vinilo gigante en El Antro, cara de jaguar en Amazonia, público con las manos arriba y muro LED con rayo en Shangó); recorridos distintos (B-P-M en la pared derecha, tótems a la derecha en Amazonia, dos rampas cruzadas RAYO y TRUENO con premio RELÁMPAGO en Shangó). Cambia mesas ya aprobadas: pendiente de probar en móvil; la versión anterior queda en el commit dc8d4e5. **25/12, «Aún se puede mejorar gráficamente»:** dibujo del tablero a 1,5 veces más resolución y separado de las luces, suavizado de bordes, quitado el resplandor que quemaba la mitad de abajo en calidad alta, colores sin lavar, dianas y farolillos con dibujo, esquinas del arco y carril del lanzador ilustrados. La calidad baja por pasos y la resolución es lo último que se toca; `?calidad=alta` la fija para comparar. **25/12, escalada de tamaño y dificultad.** Petición del propietario: «Mucho mejor. Las mesas se sienten como iguales , no hay escalada de dificultad o tamaño. Esto debería ser como te digo». El Antro sigue en una pantalla; Amazonia crece un tercio (río, dos bumpers y una pala a media altura) y Shangó una mitad (segunda planta con sus dos palas, trampilla y las rampas como subida). La cámara sigue la bola. Cada mesa tiene más velocidad, menos ball save, un hueco mayor entre palas y pasillos laterales abiertos antes (Amazonia uno y Shangó los dos desde el nivel 1). El selector muestra plantas y estrellas de dificultad. Arreglado de paso: con el pasillo izquierdo abierto (nivel 3) casi toda bola recién lanzada caía por él, ahora hay deflectores; y una compuerta impide que la bola vuelva al carril de salida. En simulación, segundos por bola en nivel 1: 22 / 21 / 18 a la misma velocidad de reloj. Pendiente: visto bueno en móvil. **25/12, jefes de mesa.** El propietario pide seguir («Sigue»). Amazonia tiene un caimán que nada por el río (3 golpes) y Shangó una bola de fuego en el escenario (5 golpes, más rápida). Al vencerlos pagan 50.000 por golpe, encienden el Super Jackpot y vuelven a los 25 s con un golpe más; son misión en cada mesa. Zonas vacías pintadas: orilla con flores en Amazonia y altavoz gigante en Shangó. El Antro abre ahora el pasillo derecho en el nivel 4. Si el teléfono no puede dibujar el 3D, la mesa se abre en 2D en vez de quedarse en negro. Segundos por bola en simulación: nivel 1, 25 / 23 / 15; nivel 3, 17 / 14 / 15. Pendiente: visto bueno en móvil. **26/12, visto bueno para publicar.** El propietario responde «Si» a publicar El Antro, Amazonia y Shangó. La rama se junta con `main` y sustituye el pinball anterior (ficha en el banco de ideas). Shangó deja de ser borrador; Amazonia se abre con PLATA en El Antro y Shangó con PLATA en Amazonia. El After sigue en borrador, solo en `/test`. 28/12: el propietario pide buscar herramientas útiles para el pinball y consultar por separado a los expertos que tendría un estudio. Hecho con diez consultas independientes; informe en https://claude.ai/artifact/1TVyae3rK8UPjnaXaobqGM. No se instala ni se cambia nada del juego hasta que elija bloque. **28/12, «Hagamos todo» (los cinco bloques de la consulta a 10 expertos), sin publicar:** (1) reglas: los jackpots pagan siempre que toca, salvabolas una vez por bola, el TILT se enfría, el modo se abre con la 1.ª, 3.ª, 5.ª… tanda de dianas y las cuentas atrás paran en pausa; (2) física: palas que giran igual a cualquier velocidad de pantalla, rebotes con ángulo y fin del vaivén infinito entre las gomas de EL ANTRO; (3) marcador que dice a qué tirar, flecha por tiro (naranja modo, blanca jackpot, azul bloqueo), guía de la primera partida, ajustes de sonido, efectos, vibración y ahorro, cuenta atrás al volver y final con lo que falta; (4) 3D: piezas quietas unidas (de 452/548/636 órdenes de dibujo a unas 180/220/180), sin destellos rápidos, recuperación si el móvil quita los gráficos; (5) sonido por mesa hecho por código, retos por enlace y próxima noche al acabar. Mesas abiertas con PLATA o con tres misiones. ORO sube a 2,5 M / 3 M / 2,5 M y SHANGÓ baja BRONCE y PLATA a 200.000 y 700.000. Las puntuaciones viejas de la clasificación son de las reglas anteriores. 30/12: el dueño pidió volver a enseñárselo a los expertos (9 simulados, media 6,2, techo realista 8,8) y eligió «Física, fallos y puntos». Hecho, SIN publicar hasta que lo pruebe: (1) física: paredes que devuelven la bola (Matter las dejaba a cero), bola redonda, palas que aceleran y apuntan según dónde esté la bola, bola sujeta que sale al soltar, rampas que piden velocidad; cabina de El Antro movida para que la TERRAZA se pueda meter; (2) fallos: soltar LANZAR en el borde no empuja, pedir la guía no borra la partida, volver en la cuenta atrás regresa a la pausa, salir pide confirmación, aviso si la mesa no carga, dedo mantenido en la cuenta atrás, avisos importantes que no se pierden, enlaces de reto sin conexión; (3) puntos: golpes hasta ×10 y premios que no se multiplican entre sí, SUPER en las rampas de Amazonia y Shangó, 10 s de bola salvada en multiball, modo final con 2 multiball, 4 juegos de letras y 1 modo, ORO a 4,5 M / 3,5 M / 3 M y reto de la semana sumando partidas. Las marcas antiguas no son comparables; reiniciar o no la clasificación lo decide el dueño. El dueño decidió reiniciar la clasificación del pinball al publicar (30/12) y pidió otra consulta a los expertos sobre la versión nueva: 9 simulados, media 6,8. Encontraron fallos en ella, corregidos antes de publicar: los 10 s de bola salvada no actuaban en el juego real, un toque en EMPUJE podía contar dos veces, la bola podía quedarse posada en la punta del carril BAÑOS y se arrastraba al soltarla. Bloque «Sonido y momentos grandes» del segundo informe (30/12, por recomendación de Claude, el dueño aún no lo ha elegido): la música se oye entre 5 y 11 dB más con un altavoz de móvil simulado, los premios suenan uno tras otro en vez de perderse, cada familia tiene su voz, y jackpot, Super, multiball, jefe, modo y final lanzan una onda de luz por la mesa. El dueño decidió juntarlo con el PR 217 (30/12); sin publicar ni probar en móvil. Botones de abajo (30/12, el dueño: «son mega cutres así»): rehechos como botones de máquina con el color de cada sala, pala dibujada que se mueve, LANZAR con medidor de carga y EMPUJE con tres luces; las palas ya no cambian de tamaño. Ordenó publicarlo todo después de cambiarlos. Pedir nombre y fotos de las salas siguientes |
| DU01 | Juegos contra el rival: billar, minigolf y otras variedades agrupadas | Propuesto: entrada única «DANZ DUELOS» con billar, minigolf, air hockey y dardos; luego shuffleboard, basket, hundir la flota | Elegir orden; núcleo de física compartido; duelo en el mismo móvil por turnos o simultáneo desde extremos opuestos; online solo cuando se pruebe |

## DANZ PINBALL · Mesa 1 EL ANTRO (PB02), 10/12/2026

Implementado en `integration/movil-20261207`. No está publicado en `main`.

- **Antes:** prototipo TWO HANDS JOKANO (Phaser + Matter, gráficos básicos, la bola podía atravesar los flippers).
- **Ahora:** DANZ PINBALL, una mesa por sala. **Mesa 1 EL ANTRO** (un antro genérico):
  - Arte propio en Canvas 2D: cabina, pared de ladrillo, pista de baile, barra con 4 vasos, cola del baño, guardarropa, neón DANZ y MONOLITO en la puerta.
  - Motor de física propio con subpasos: ninguna bola ni punta de flipper avanza más de 0,3 radios por paso, así que la bola no los atraviesa.
  - Marcador de puntos LED (128×32).
  - Cinco misiones (LA PUERTA, LA BARRA, COLA DEL BAÑO, PIDE UN TEMA, ALTAVOCES A TOPE) con rangos de PÚBLICO a HEADLINER. Al completarlas se enciende «Cierre de pista», una multibola de 2 bolas con jackpots; después vuelve una vuelta más dura.
  - Kickback de MONOLITO, focos que salvan la bola, cambio de calles D-A-N-Z con los flippers, empujes y TILT.
  - 1 o 2 jugadores por turnos.
- **Mesa 2 AMAZONIA CLUB:** aparece bloqueada con su objetivo: en EL ANTRO, llegar a BACKSTAGE (3 misiones) y 250.000 puntos en la misma partida. Cuando se desbloquea dice «en obras», porque **falta construirla**: necesita fotos y detalles reales de la sala.
- **Progreso local:** récord y mesas desbloqueadas en `danz-pinball-progress-v1`. Sin DANZPOINTS.
- **Verificado:**
  - `npm run build`.
  - `npm test`: 360/360.
  - Playwright de pinball y biblioteca: 27/27.
  - Auditoría con Chromium emulando un Pixel 7: unos 59 fps con la CPU ×4, p95 16,8 ms, 0 tareas largas y 0 errores en vertical, horizontal y movimiento reducido. No es un teléfono físico.
- **Pendiente:**
  - Prueba en el móvil (lista en `docs/PRUEBAS_MOVIL_PENDIENTES.md`).
  - Fotos y detalles de Amazonia Club para la mesa 2, y la lista de las siguientes salas.
  - Sonido de la mesa.

## MIKE&MONEY · prueba jugable Madrid y Pekín (MM01), 11/12/2026

Implementado en la rama `claude/project-thread-i7xker`. No está publicado en `main`.

- **Decisiones del propietario (10–11/12):** el juego se llama **MIKE&MONEY**. Es un shooter de un solo personaje con oleadas de enemigos que le rodean y atacan por los lados (tipo «rogue» de oleadas). Mike (M$M) es el protagonista y por ahora el único personaje; más adelante se desbloquearán otros. La historia: ciudades famosas del mundo invadidas por **zombis molestos**. Primero **Madrid** y luego **Pekín**. Los zombis siempre graciosos, la dificultad sube y los jefes finales son más difíciles que los normales. Las salas (El Antro, Amazonia) son solo del pinball, no de este juego.
- **Qué hay:** motor propio en Canvas 2D (`src/arcade/mike/`), igual que el pinball: se evaluó Phaser, pero un motor propio pesa unos 47 kB, carga aparte y se puede probar en Node.
  - Movimiento con joystick flotante (toca y arrastra en cualquier parte) o WASD/flechas. Mike dispara solo.
  - 7 armas del mundo de M$M (fajo, lluvia de billetes, cadena dorada, monedas, impresora, maletín, guardaespaldas) y 5 extras; 6 huecos y nivel 5. Al subir de nivel se elige 1 de 3.
  - DROP «Lo compro todo» con barra que se llena al eliminar zombis.
  - Zombis: pesado, «¿me prestas 5 €?» (te quita dinero), del palo selfi (dispara flashes), patinete, excursión con guía, mochila gorda; en Madrid «¿me haces una foto?» (te deja posando); en Pekín ciclista del timbre y taichí. Oleadas especiales: anillo que se cierra, estampidas y excursiones.
  - Jefes: Madrid, El Turista Perdido (2:30) y EL TAPÓN DE LA M-30 (5:00). Pekín, La Guía del Banderín (3:00) y EL DRAGÓN DE PAPEL (6:00), con cuerpo de 12 segmentos y petardos avisados en el suelo.
  - Pekín tiene más vida, velocidad y cantidad de zombis que Madrid. En la prueba las dos ciudades están abiertas (`TEST_OPEN_ALL`); el juego final abre Pekín al ganar Madrid.
  - Récord local en `danz-mike-money-v1`. Sin DANZPOINTS; el dinero es de broma.
- **Verificado:** `npm run build`; `npm test` 371/371 (10 nuevas del motor, incluida una prueba de equilibrio con un bot que esquiva: gana Madrid 2 de 3 veces y aguanta menos en Pekín); Playwright de MIKE&MONEY, biblioteca, `/test` y pinball 36/36; auditoría Chromium Pixel 7 con CPU ×4: 59–60 fps, p95 16,8 ms, 0 errores. No es un teléfono físico.
- **Pendiente:** prueba en el móvil y opinión de dificultad; sonido; lingotes y mejoras permanentes; más personajes y ciudades.

### MM02 · MIKE&MONEY · revolución gráfica (11/12/2026)

- **Petición:** «Funciona, pero vamos a por una revolución gráfica».
- **Estado:** implementado y probado en el emulador (rama `claude/project-thread-i7xker`, PR #148). Pendiente de la aprobación del propietario en el móvil.
- **Cambio:** personajes cartoon en vista 3/4 con paso animado (Mike con su cara aprobada de TEKNO K.O., zombis distintos por tipo, guardaespaldas), ciudad de noche con un mapa de luces (farolas, farolillos, kiosco, metro, pagoda, halo alrededor de Mike), suelos de adoquín y losas con detalles, monumentos dibujados con más detalle, estelas de billetes, chispas, humo y confeti al caer los zombis, bocadillos de cómic y un cartel de presentación de cada jefe. El Tapón y el Dragón de Papel se han redibujado.
- **Rendimiento:** los personajes y el mobiliario se pintan una vez en imágenes y después se copian; el suelo se pinta en un lienzo aparte y la noche en una capa a un tercio de la resolución. Si el móvil no llega a unos 48 fps, el juego baja solo a calidad ligera (menos píxeles, menos brillos y menos partículas).
- **Pruebas:** `npm run build`, `npm test` (371/371) y Playwright de mike, biblioteca y `/test` en escritorio, tableta y móvil (30/30). Pixel 7 emulado con la CPU 4 veces más lenta: 59–60 fps, con la calidad ligera activada; sin limitar la CPU, 60 fps en calidad completa. Sin errores. No se ha probado en un móvil físico.
- **Siguiente acción:** el propietario lo prueba en el móvil y dice qué ajustar.

### MM03 · MIKE&MONEY · acabado premium (11/12/2026)

- **Petición:** «Va cogiendo forma, dale otra mejora mucho más premium a los gráficos».
- **Estado:** implementado y probado en el emulador (PR #148). Pendiente de que el propietario lo pruebe en el móvil.
- **Cambio:**
  - Personajes con contorno de pegatina, luz de borde cálida y sombra fría. Caminan en 8 fotogramas y se ven más grandes.
  - Capa de resplandor fundida con el modo «screen». Las farolas se reflejan en los charcos, hay niebla nocturna y, en el aire, polvo dorado en Madrid y luciérnagas y chispas de farolillo en Pekín.
  - Los bordes del mapa tienen tejados y fachadas con ventanas iluminadas.
  - Los zombis salen girando al caer.
  - HUD con el retrato de Mike y su nivel, barras con brillo, contador de dinero que salta y botón DROP que brilla cuando está listo.
  - Se ha cambiado una mancha roja del suelo de Pekín por un motivo dorado, para que nadie la lea como sangre.
- **Pruebas:**
  - `npm run build`, `npm test` (371/371) y Playwright de mike y `/test` (9/9).
  - Pixel 7 emulado sin limitar la CPU: 60 fps en calidad completa.
  - Con la CPU 4 veces más lenta: 58–59 fps, porque el juego pasa solo a calidad ligera.
  - No se ha probado en un móvil físico.

### MM04 · MIKE&MONEY · tercera mejora gráfica (11/12/2026)

- **Petición:** «Vamos bien, pero se puede mejorar más».
- **Estado:** implementado y probado en el emulador (PR #148). Pendiente de que el propietario lo pruebe en el móvil.
- **Cambio:**
  - Las farolas proyectan sombras alargadas de Mike y los zombis y les tiñen del color de su luz.
  - La cámara se adelanta un poco hacia donde camina Mike.
  - Al disparar sale un destello.
  - El DROP suelta una lluvia de billetes por toda la pantalla y la explosión del maletín lanza monedas y humo.
  - Al subir de nivel hay un anillo dorado con confeti.
  - Las cartas de mejora llevan iconos dibujados de cada arma y extra.
- **Pruebas:**
  - `npm run build`, `npm test` (371/371) y Playwright de mike y `/test` (9/9).
  - Pixel 7 emulado sin limitar la CPU: 60 fps en calidad completa.
  - Con la CPU 4 veces más lenta: 57–58 fps, en calidad ligera automática.
  - No se ha probado en un móvil físico.

### MM05 · MIKE&MONEY · personajes 3D toon (12/12/2026)

- **Petición:** el propietario eligió «3D toon desde Blender» en la tarjeta de estilo gráfico.
- **Estado:** primera versión implementada y probada en el emulador (PR #148). Pendiente de que el propietario la pruebe en el móvil.
- **Cambio:**
  - Mike, el guardaespaldas y los 10 zombis se modelan en Blender, con `bpy` 5.3.1 y renderizado Cycles en CPU dentro del servidor. El PC del propietario no estaba conectado y no hizo falta.
  - Sombreado toon de tres bandas con una luz fija, luz de borde cálida y contorno de casco invertido. Cada personaje tiene un paso de 8 fotogramas en vista 3/4.
  - Los scripts están en `scripts/mike-money-3d/` (`build_sprites.py` y `pack_atlas.py`). La hoja resultante es `public/arcade/mike-money/cast-3d-v1.webp` (1024×1848, 333 KB) y está en la precaché sin conexión.
  - El juego usa los personajes dibujados en código mientras carga la hoja y los cambia en cuanto llega.
  - Mike sigue el diseño de M$M de TEKNO K.O. (camiseta blanca, vaqueros oscuros, cadena con medalla, reloj, pelo despeinado y barba corta), pero el modelo es nuevo: el `.blend` de M$M está en el PC del propietario.
- **Pruebas:**
  - `npm run build`, `npm test` (371/371) y Playwright de mike y `/test` (9/9).
  - Pixel 7 emulado sin limitar la CPU: 60 fps.
  - Con la CPU 4 veces más lenta: 57–59 fps, en calidad ligera automática.
  - No se ha probado en un móvil físico.
- **Siguiente acción:** el propietario lo revisa. Si se quiere la cara exacta de M$M, hay que conectar el PC y reutilizar su modelo. Los jefes (Tapón y Dragón) siguen dibujados en código.

### MM06 · MIKE&MONEY · Mike con el modelo real de M$M (12/12/2026)

- **Petición:** el propietario conectó su PC para usar el modelo de M$M de TEKNO K.O. como Mike.
- **Estado:** implementado y probado en el emulador (PR #148). Pendiente de que el propietario lo pruebe en el móvil.
- **Cambio:**
  - Se leyó en solo lectura `Documentos/danz-blender/tekno-ko/tekno-ko-mesm-v1.blend` y su `tk_rig.py`. El `.blend` no se sube al repositorio. No se copiaron fotos.
  - `scripts/mike-money-3d/mike_tekno.py` monta el esqueleto común de TEKNO K.O., anima un paso de 8 fotogramas y lo renderiza con la misma cámara 3/4 que el resto del reparto.
  - Para que se lea en el móvil: cabeza ×1,5, contorno más grueso y cara girada un poco hacia la cámara. El borde de la camiseta (`MK_hem`) se oculta porque dejaba manchas blancas.
  - La hoja pasa a `cast-3d-v2.webp` para que el móvil no use la antigua guardada en caché.
- **Ajuste del mismo día:** el propietario vio la postura rarísima y pidió que moviera las piernas. Se rehízo el paso: brazos relajados junto al cuerpo, rodilla doblada en la pierna que avanza y recta en la de apoyo, cadera y pecho que contrarrotan, zapatillas planas bajo los tobillos y cuerpo más de perfil para que se vea la zancada, con la cara girada hacia la cámara.
- **Segundo ajuste («lo más fino que puedas»):** pesos del esqueleto rehechos con el cálculo por calor de Blender, cada pierna y cada brazo solo en sus propios huesos, preservación de volumen y una subdivisión para suavizar las curvas. Zancada más larga, cuerpo más de perfil (la cara sigue mirando a cámara) y ancla de los pies fija para que la zapatilla de delante no se salga de la celda.
- **Pruebas:** `npm run build`, `npm test` (371/371), Playwright de mike y `/test` (9/9). Con la CPU 4 veces más lenta: 55–56 fps. No se ha probado en un móvil físico.
- **Cómo revertir:** volver a renderizar la fila `mike` con `build_sprites.py --only mike` y empaquetar.

### MM07 · MIKE&MONEY · última vuelta: jefes 3D y Mike en reposo (12/12/2026)

- **Petición:** «Dale una última vuelta pero así muchísimo mejor».
- **Estado:** implementado y probado en el emulador (PR #148). Pendiente de que el propietario lo pruebe en el móvil.
- **Cambio:**
  - Los dos jefes de ciudad pasan a 3D toon con el mismo sombreado, contorno y cámara que el reparto (`scripts/mike-money-3d/build_bosses.py`, hoja `bosses-3d-v1.webp`, 91 KB):
    - El Tapón de la M-30: coche amarillo con matrícula M-30 y un zombi que asoma por el techo; se vuelve rojo con faros enfadados al embestir. Las ruedas giran.
    - El Dragón de papel: cabeza con mandíbula que se abre, bigotes y cuernos dorados; los segmentos del cuerpo son farolillos dorados y rojos con patitas que andan.
  - Mike tiene una fila de reposo (8 fotogramas, respira y mira a cámara) cuando no se mueve, en vez de quedarse congelado a mitad de paso.
  - La hoja del reparto pasa a `cast-3d-v3.webp` (con la fila `mikeidle`) para que el móvil no use la caché antigua. Las dos hojas están en la precaché sin conexión.
  - Si una hoja no carga, el juego sigue dibujando los jefes y a Mike como antes.
  - No se subió la resolución de las hojas: el lienzo del juego ya limita la densidad a 1,5 y las hojas coinciden con ella; subirla solo gastaría memoria.
- **Pruebas:**
  - `npm run build`, `npm test` (371/371), Playwright de mike y `/test` (9/9).
  - Escena de jefe con la CPU 4 veces más lenta (incluye simular la partida en la página de prueba): Madrid 40 fps y Pekín 37 fps con los jefes 3D, frente a 36 y 28 fps con los jefes dibujados en código.
  - No se ha probado en un móvil físico.
- **Cómo revertir:** volver a `cast-3d-v2.webp` y quitar las ramas `bossesReady()` de `render.ts`.

### MM08 · MIKE&MONEY · ciudad en 3D toon (12/12/2026)
- **Petición:** "Sigsmos" (seguir mejorando MIKE&MONEY).
- **Antes:** farolas, árboles, fuente, estatua, pagoda, terrazas, quiosco, boca de metro, puerta y bicis se dibujaban con formas de código 2D.
- **Cambio:**
  - Modelados en Blender con el mismo estilo toon que Mike, zombis y jefes (`scripts/mike-money-3d/build_props.py`).
  - Empaquetados en un atlas `public/arcade/mike-money/props-3d-v1.webp` (53 KB) con su manifiesto `src/arcade/mike/props3d.ts`.
  - `render.ts` los dibuja con sombra. Se mantienen la onda del agua de la fuente y las luces de farolas y farolillos.
  - La muralla sigue en 2D. Si el atlas no carga, se usa el dibujo anterior.
  - El atlas se añade al precache offline.
- **Riesgos:** las colisiones no cambian (mismos círculos y rectángulos). El tamaño visual de algunos props puede no coincidir al píxel con su caja de choque.
- **Pruebas:**
  - `npm run build`, `npm test` (371/371), Playwright de mike y `/test` (9/9).
  - Auditoría con la CPU 4 veces más lenta: Madrid 59 fps y Pekín 59 fps, sin errores.
  - No se ha probado en un móvil físico.
- **Cómo revertir:** quitar la llamada a `prop3d()` en `bakedObstacle` de `render.ts`.

### MM09 · MIKE&MONEY · calles, cámara y zombis variados (13/12/2026)
- **Petición:** "Me siguen sin gustar mucho los graficos".
- **Antes:**
  - El suelo era un único patrón dibujado en código.
  - La cámara estaba lejos y la noche oscurecía mucho la escena.
  - Todos los zombis comunes llevaban la misma camiseta.
- **Cambio:**
  - Baldosas 3D renderizadas en Blender (`scripts/mike-money-3d/build_ground.py`, `ground-3d-v1.webp`, 42 KB): adoquín, acera de tacos, asfalto, losas y ladrillo.
  - Dos avenidas en cada sentido con acera, bordillo, asfalto, líneas y pasos de cebra.
  - Farolas y farolillos alineados en las aceras. Terrazas, quioscos, árboles y murallas ya no caen en la calzada; la boca de metro se ha movido fuera de la avenida.
  - Cámara un 15 % más cerca, noche más clara y cuatro colores de camiseta para el zombi común.
- **Riesgos:** cambia la colocación de obstáculos (los mapas son distintos a los anteriores).
- **Pruebas:**
  - `npm run build`, `npm test` (371/371), Playwright de mike y `/test`.
  - Auditoría con la CPU 4 veces más lenta: unos 57–58 fps.
  - No se ha probado en un móvil físico.
- **Cómo revertir:** revertir el commit. Si solo se quiere quitar el suelo nuevo, basta con no cargar `ground-3d-v1.webp`: vuelve el patrón anterior.

### MM10 · MIKE&MONEY · lugares, situaciones y leyendas de cada ciudad (13/12/2026)
- **Petición:**
  - "Mete cosas icónicas de cada ciudad"
  - "Mete bastantes cosas, situaciones, lugares y leyendas urbanas de la ciudad"
- **Cambio:**
  - **Lugares 3D de Madrid:** Puerta de Alcalá, Cibeles (sustituye a la fuente genérica), churrerías, casa del Ratoncito Pérez y Casa de las Siete Chimeneas.
  - **Lugares 3D de Pekín:** Templo del Cielo, leones guardianes junto a las puertas rojas, puestos de baozi y Muro de los Nueve Dragones. El atlas pasa a `props-3d-v2.webp` (135 KB).
  - **Situaciones:** cada oleada especial tiene nombre y cartel.
    - Madrid: Rebajas en Preciados, Selfis en la Plaza Mayor, Excursión al Prado, Patinetes por la Gran Vía, Cola de churros en San Ginés, Ruta de leyendas y Atasco en la Castellana.
    - Pekín: Hora punta en el metro, Ciudad Prohibida, Tai chi al amanecer, Hora punta en bici, Gran Muralla, Año Nuevo Chino y Repartidores.
    - Se añade una oleada nueva en Madrid (Plaza Mayor, segundo 110).
  - **Leyendas:** al acercarse a un lugar aparece su historia.
    - Ratoncito Pérez: deja billetes.
    - Cibeles, los leones y el baozi: curan un poco.
    - Templo del Cielo: muro del eco y billetes.
    - Nueve Dragones: el dragón de madera.
    - Oso y Madroño y Puerta de Alcalá: frases propias.
    - La dama de blanco flota sobre el tejado de las Siete Chimeneas.
  - Nuevo test de lugares, leyendas y obstáculos fuera de la calzada. Al pasarlo se movió la pagoda, que pisaba la avenida.
- **Riesgos:**
  - La oleada nueva de Madrid y los regalos de las leyendas cambian algo el equilibrio.
  - En la auditoría con la CPU 4 veces más lenta los fps bajaron a unos 50–53 (antes 57–58), con mucha variación entre pasadas.
- **Pruebas:**
  - `npm run build`, `npm test` (372/372), Playwright de mike y `/test` (9/9) y auditoría sin errores.
  - No se ha probado en un móvil físico.
- **Cómo revertir:** revertir el commit.

### MM11 · MIKE&MONEY · pasear por la ciudad: barrios, calles y más lugares (13/12/2026)
- **Petición:** "mete todo lo que puedas para que se sienta como moverse por esa ciudad en parte".
- **Cambio:**
  - **Barrios:** cada ciudad tiene 9 barrios con nombre y un cartel al entrar.
    - Madrid: Malasaña, Gran Vía, Salamanca, Palacio y Debod, Puerta del Sol, El Retiro, Lavapiés, La Latina · El Rastro y Atocha.
    - Pekín: Torre del Tambor, Tiananmén, Sanlitun, Houhai, Qianmen, Wangfujing, Hutongs, Templo del Cielo y Parque Beihai.
  - **Calles:** nombres pintados en las avenidas.
    - Madrid: Gran Vía, Calle de Toledo, Calle de Bailén y Paseo del Prado.
    - Pekín: Chang'an Jie, Qianmen Dajie, Gulou Dajie y Wangfujing Dajie.
  - **Lugares 3D nuevos:**
    - Madrid: reloj de la Puerta del Sol, estanque del Retiro con barcas, Palacio de Cristal, Templo de Debod, Felipe III, bar de bocatas de calamares y puestos del Rastro.
    - Pekín: Puerta de Tiananmén (sin retratos), Torre del Tambor, lago Houhai, portones de hutong, mesas de mahjong, carro de tanghulu y rickshaws.
    - Atlas `props-3d-v3.webp` (228 KB).
  - **Mapa:**
    - Cada barrio pone sus propios puestos y mobiliario.
    - Los lugares se han recolocado por barrio: la Puerta de Alcalá junto al Retiro, la Cibeles más al este, el Templo del Cielo al sur y la muralla en los bordes.
  - **Leyendas nuevas:** campanadas de Sol, el caimán del estanque, los huesos del caballo de Felipe III, el Rastro, Debod, el tambor, Houhai, el mahjong, el tanghulu y los patios de hutong.
- **Riesgos:**
  - Los mapas cambian por completo de distribución.
  - En la auditoría con la CPU 4 veces más lenta: Madrid entre 49 y 56 fps y Pekín 51 fps, con variación entre pasadas.
- **Pruebas:**
  - `npm run build`, `npm test` (372/372), Playwright de mike y `/test` (9/9).
  - No se ha probado en un móvil físico.
- **Cómo revertir:** revertir el commit.

### MM12 · MIKE&MONEY · escala y color: ciudad grande, Mike más pequeño, atardecer cálido (13/12/2026)
- **Petición:** "lo sigo viendo muy cutre… un personaje con un color lavado… los edificios se ven demasiado [pequeños], el personaje se ve demasiado grande".
- **Antes:** los monumentos medían lo mismo que su modelo base, Mike se dibujaba a 0,94, la luz era una noche violeta (36 %) con niebla oscura y los atlas salían sin corrección de color.
- **Cambio:**
  - **Escala:** los monumentos, edificios, puestos, farolas y árboles crecen entre 1,1 y 1,55 veces (tabla `GROW` en `cities.ts`), también en su colisión. Los que tocarían una avenida se empujan dentro de su manzana. El dibujo 3D escala con ellos.
  - **Personajes:** Mike se dibuja a 0,8, los zombis un 12 % más pequeños y el guarda a 0,6. Las cajas de impacto no cambian.
  - **Luz:** atardecer cálido: velo 14 %, niebla rosada suave, viñeta más ligera y el suelo con luz dorada y el asfalto menos negro.
  - **Color:** todos los atlas se corrigen al empaquetar (`grade.py`): más saturación y contraste; Mike lleva además contorno de tinta. Nuevos nombres: `cast-3d-v4`, `bosses-3d-v2`, `props-3d-v4`, `ground-3d-v2`.
- **Riesgos:** los mapas tienen menos hueco libre; la muralla de Pekín crece solo 1,1 para caber en su manzana.
- **Pruebas:** `npm run build`, `npm test` (372/372), Playwright de mike y `/test` (9/9). Auditoría con la CPU 4 veces más lenta: Madrid 52,6 fps y Pekín 52,2 fps. No probado en un móvil físico.
- **Revertir:** deshacer el commit de MM12.

### MM13 · MIKE&MONEY · más simpático: rebote, viñetas cómic y más camisetas (13/12/2026)
- **Petición:** "Ahí mucho mejor. Sigamos" (seguir con lo de que no era llamativo ni simpático).
- **Antes:** los zombis se deslizaban sin rebote, las bajas normales soltaban 3 confetis y los zombis comunes tenían 4 camisetas.
- **Cambio:**
  - Los zombis andan dando saltitos; la sombra se queda en el suelo y se encoge con el salto.
  - Al caer un zombi a veces sale una viñeta cómic (¡PAF!, ¡ZAS!, ¡PUM!, ¡BOING!…), siempre en los grandes; como mucho 2 a la vez (4 con jefes).
  - Más confeti en cada baja (7) y 6 colores de camiseta.
- **Riesgos:** una sombra más por zombi; con el modo de movimiento reducido no hay saltitos ni animación de la viñeta.
- **Pruebas:** `npm run build`, `npm test` (372/372), Playwright de mike y `/test` (9/9). Auditoría con la CPU 4 veces más lenta: Madrid 53-56 fps, Pekín 53 fps. No probado en un móvil físico.
- **Revertir:** deshacer el commit de MM13.

### MM14 · MIKE&MONEY · KO cartoon, combos y polvo al correr (13/12/2026)
- **Petición:** "sigue añadiendo cosas así porque está empezando a molar".
- **Antes:** el zombi caído daba un saltito y desaparecía en 0,45 s; no había contador de racha; Mike corría sin polvo.
- **Cambio:**
  - **KO cartoon:** el zombi sale despedido lejos de Mike en arco, girando, con su sombra y tres estrellitas dando vueltas (0,8 s).
  - **Combo:** a partir de 5 bajas seguidas (menos de 2,5 s entre una y otra) sale "x5 COMBO" a la derecha, con su barra de tiempo. A 10, 25, 50 y 100 sale una viñeta: ¡EN RACHA!, ¡IMPARABLE!, ¡LEYENDA! y ¡MIKE&MONEY!
  - **Polvo:** nubecillas en los talones de Mike mientras corre.
- **Riesgos:** con el modo de movimiento reducido no hay KO volando ni polvo (como antes).
- **Pruebas:** `npm run build`, `npm test` (372/372), Playwright de mike y `/test` (9/9). Auditoría con la CPU 4 veces más lenta: Madrid 54,8 fps, Pekín 54,6 fps. No probado en un móvil físico.
- **Revertir:** deshacer el commit de MM14.

### MM15 · MIKE&MONEY · billetes jugosos y reacciones de Mike (13/12/2026)
- **Petición:** la misma ("sigue añadiendo cosas así").
- **Antes:** los billetes del suelo solo flotaban; al cogerlos salía una moneda; Mike no reaccionaba a los golpes.
- **Cambio:**
  - Los billetes del suelo destellan cada 2 s (no en calidad baja).
  - Al recogerlos sale "+N €" sobre Mike; los que coges seguidos se suman en un único número (dorado desde 10 €). Es dinero ficticio del arcade.
  - Al recibir un golpe Mike suelta una viñeta (¡AY!, ¡UF!, ¡EH!, ¡OYE!), como mucho una cada 1,4 s; con menos del 30 % de vida le saltan gotas de sudor.
  - El evento `pickup` del motor lleva ahora el valor del billete.
- **Riesgos:** más dibujo en la capa de interfaz. Auditoría con la CPU 4 veces más lenta en dos pasadas: Madrid 52-55 fps, Pekín 50 fps (antes del cambio, 52 y 52 en la misma máquina).
- **Pruebas:** `npm run build`, `npm test` (372/372), Playwright de mike y `/test` (9/9). No probado en un móvil físico.
- **Revertir:** deshacer el commit de MM15.

### MM16 · MIKE&MONEY · calle viva: palomas y tráfico (13/12/2026)
- **Petición:** "Adelante" (la tanda propuesta: gente de la calle, palomas o coches).
- **Antes:** las avenidas y plazas estaban vacías salvo zombis y mobiliario.
- **Cambio:**
  - Nuevo `src/arcade/mike/street.ts`, solo decorativo: no toca el estado del juego ni el daño.
  - **Palomas:** 16 bandadas por ciudad que picotean. Al acercarse Mike salen volando lejos de él y vuelven a su sitio cuando se ha ido.
  - **Tráfico:** 3 coches por carril en las 8 calzadas, circulando por la derecha. En Madrid, taxis blancos con franja roja y coches de colores; en Pekín, taxis rojos y amarillos. Frenan si Mike está en su carril o tienen otro coche delante, y pitan con una viñeta (¡PIII!, ¡MEEEC!, ¡PI-PI!, ¡APARTA!).
  - Coches y palomas se dibujan una vez y se reutilizan; en calidad baja hay como mucho 5 coches en pantalla y sin luz de faros.
- **Riesgos:** los coches son lo que más cuesta. En la auditoría con la CPU 4 veces más lenta: Madrid 46-48 fps y Pekín 44-50 fps. En esta sesión la referencia sin la calle dio 49 y 47 fps, con mucha variación entre pasadas. Los zombis atraviesan los coches porque son decorado.
- **Pruebas:** `npm run build`, `npm test` (373/373, con un test nuevo de palomas, carriles, frenada y pitido), Playwright de mike y `/test` (9/9). No probado en un móvil físico.
- **Revertir:** deshacer el commit de MM16.

### MM17 · MIKE&MONEY · coches a escala (13/12/2026)
- **Petición:** "Cuida la proporción".
- **Antes:** los coches medían 60×30 unidades, más o menos lo que mide Mike de alto (unas 85).
- **Cambio:**
  - Los coches miden 150×60 unidades, unas 1,8 veces la altura de Mike, y ocupan su carril (a 32 del centro de la avenida).
  - Frenan desde más lejos, mantienen más distancia y los faros iluminan más.
  - Palomas, farolas (unas 2 veces Mike), quioscos y puestos se han revisado con la misma regla y se quedan como estaban.
- **Riesgos:** auditoría ruidosa en esta máquina con la CPU 4 veces más lenta: Madrid 42-53 fps y Pekín 45 fps.
- **Pruebas:** `npm run build`, `npm test` (373/373), Playwright de mike y `/test` (9/9). No probado en un móvil físico.
- **Revertir:** deshacer el commit de MM17.

### MM18 · MIKE&MONEY · pantalla previa con el menú común de ARCADANZ (13/12/2026)
- **Petición:** del hilo de menús. El propietario eligió un menú previo común para ARCADANZ (`ArcadeLobby`, PR 155 ya en main) y se pide usarlo en MIKE&MONEY.
- **Antes:** una tarjeta propia de Mike con el texto, las dos ciudades como botones y JUGAR.
- **Cambio:**
  - Se ha mezclado main en la rama.
  - Al entrar se ve el arte a pantalla completa (una escena de Madrid con la horda, sacada del propio juego) y un JUGAR AHORA con la última ciudad jugada o elegida (guardada en este navegador).
  - CAMBIAR abre el panel con Madrid y Pekín: miniatura, país, lema, jefe y récord.
  - "?" muestra cómo jugar.
  - La pausa y la pantalla de resultado siguen como estaban.
  - Recursos nuevos (precacheados): `lobby-madrid-v1.webp` (93 KB) y dos miniaturas de 160 px.
- **Riesgos:** el texto largo de la historia pasa a la ayuda "?".
- **Pruebas:** `npm run build`, `npm test` (373/373), Playwright de mike, `/test` y biblioteca (30/30). El e2e de Mike usa ahora JUGAR AHORA y elige Pekín desde CAMBIAR. No probado en un móvil físico.
- **Revertir:** deshacer el commit de MM18.

### MM19 · MIKE&MONEY · vuelta a fondo (11:00): imán, jefe de Madrid y sonido (13/12/2026)
- **Petición:** encargo programado a las 11:00: "continua mejorando todo lo que veas posible, dale una vuelta a fondo… sin mergear nada".
- **Auditoría:** partida en móvil simulado y simulaciones del motor de 90 s y de 8 min.
  - En Madrid los zombis mueren lejos y los billetes se quedaban en el suelo: 45 s jugando en nivel 1 y con 0 €.
  - El jefe de Madrid duraba unos 2,5 minutos.
  - El juego no tenía ningún sonido.
- **Cambio:**
  - **Imán de billetes:** base de 95 a 135. En la simulación de 90 s, Madrid pasa de nivel 1 a nivel 5-6.
  - **El Tapón de la M-30:** vida de 2600 a 2100. Pekín (ciudad 2) se queda más difícil.
  - **Sonido sintetizado** (`audio.ts`, sin grabaciones ni descargas):
    - Golpes, bajas y explosiones.
    - "Ka-ching" que sube de nota al encadenar billetes.
    - Daño, subida de nivel, DROP, jefe, situación, leyenda, victoria y derrota.
    - Bocinas de los coches.
    - Bucle funky a 112 BPM (bombo, palmas, charles y bajo) que se acelera con el jefe.
    - Se suspende en pausa o en los menús y está limitado para que una horda no sature.
    - Interruptor SONIDO en el panel CAMBIAR y en la pausa, guardado en este navegador.
- **Riesgos:** el sonido empieza al pulsar JUGAR AHORA, porque los navegadores móviles lo exigen. El volumen y la mezcla no se han oído en un móvil real.
- **Pruebas:**
  - `npm run build`, `npm test` (373/373), Playwright de mike y `/test` (9/9).
  - Prueba en Chromium de todos los sonidos: sin errores y con un pico de 0,47 (sin saturar).
  - No probado en un móvil físico.
- **Revertir:** deshacer el commit de MM19.

### MM20 · MIKE&MONEY · caja fuerte con tragaperras (13/12/2026)
- **Petición:** la misma vuelta a fondo (ideas nuevas).
- **Antes:** los jefes intermedios solo soltaban billetes y agua.
- **Cambio:**
  - Los jefes intermedios (El Turista Perdido y La Guía del Banderín) sueltan una caja fuerte. El zombi mochilero la suelta a veces (8 %).
  - Al cogerla te da 1, 2 o 3 mejoras gratis (¡PREMIO!, ¡DOBLE!, ¡JACKPOT!) sin parar la partida.
  - Un cartel tipo tragaperras gira y se para rodillo a rodillo mostrando cada mejora, con lluvia de monedas, confeti y sonido de máquina.
  - Si ya no quedan mejoras, cura 25 de vida.
- **Riesgos:** con dos cajas a la vez solo se ve el cartel de la última, aunque se aplican las dos.
- **Pruebas:** `npm run build`, `npm test` (374/374, con un test nuevo de la caja), Playwright de mike y `/test` (9/9). Captura con una caja forzada solo para la prueba; ese cambio no está en el código. No probado en un móvil físico.
- **Revertir:** deshacer el commit de MM20.

### MM21 · MIKE&MONEY · pantalla de resultado nueva (13/12/2026)
- **Petición:** la misma vuelta a fondo (menús más claros y con gracia).
- **Antes:** al acabar salía la tarjeta antigua: una línea de datos, el párrafo de historia, la lista de ciudades y el texto largo de controles.
- **Cambio:** cuatro casillas grandes (tiempo, nivel, zombis, € de broma), una frase graciosa según ganes o pierdas, cinta «¡NUEVO RÉCORD!» (con el récord anterior) o «PRIMER RÉCORD», iconos de las armas usadas y botones OTRA VEZ / IR A siguiente ciudad / REPETIR / MENÚ (vuelve al lobby). La historia y las ciudades ya están en el lobby.
- **Riesgos:** ninguno en la partida; solo cambia la vista de resultado. La pausa queda igual.
- **Pruebas:** build, `npm test` 374/374, Playwright mike + test-lab 9/9, captura móvil 390×844 con una derrota forzada temporalmente (ya quitada). Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM21.

### MM22 · MIKE&MONEY · Mike con estilo, más gracia y cosas típicas (14/12/2026)
- **Petición:** «Más gracias y cosas típicas estarían bien, y que el muñeco tenga un estilo molón así se ve un poco cutre».
- **Antes:** Mike llevaba sudadera blanca, vaqueros y zapatillas blancas con sombras grises (se veía lavado). Los zombis tenían frases genéricas y Mike no hablaba.
- **Cambio:**
  - Mike (mismo modelo TEKNO K.O., se renderiza con `mike_tekno.py --style cool`): gafas de sol negras con montura dorada y brillo, sudadera morada, pantalón negro, zapatillas rojas con suela blanca y sombras teñidas de violeta. Conserva barba, pelo y cadena de oro. `--style plain` vuelve al look original.
  - Frases de zombi propias de cada ciudad (`CITY_QUIPS`, 35 % de las veces): caña, Bonometro, Bernabéu, «en mis tiempos esto era campo»; en Pekín «¡Ni hao!», pato laqueado, pagar con QR…
  - Mike también habla (`MIKE_LINES`, máximo una frase cada 7 s): al subir de nivel, cada 60 € recogidos y con poca vida.
  - Puestos típicos con su frase: churrería (cura), terraza y quiosco en Madrid; rickshaw y bicis compartidas en Pekín. Comparten una pausa de 18 s para no saturar.
  - Situaciones nuevas: «TERRACEO: ¿ME INVITAS A UNA CAÑA?», «SAN ISIDRO: ¡TODOS DE CHULAPOS!», «INFLUENCERS EN WANGFUJING» y «MERCADO NOCTURNO: ¡REGATEA!».
  - Portada del menú regenerada con el Mike nuevo (`lobby-madrid-v2.webp`).
- **Riesgos:** más oleadas en momentos concretos (dos situaciones extra por ciudad). Sin cambios en vida, daño ni jefes.
- **Pruebas:** build, `npm test` (nuevo test de frases y de la pausa entre puestos), Playwright mike + test-lab 9/9, capturas en vivo 390×844 y simulación de 150 s por ciudad. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM22 (o volver a renderizar con `--style plain`).

### MM23 · MIKE&MONEY · marcador, bocadillos y billetes (15/12/2026)
- **Petición:** «Mejor así. Sigamos viendo qué mejorar».
- **Antes:** el marcador usaba la cara antigua de TEKNO K.O.; «N ZOMBIS» se partía en dos líneas; al recoger billetes podía salir «+-2 €» (el evento llevaba el valor en negativo); las leyendas largas se salían de la pantalla y varias salían a la vez.
- **Cambio:** cara nueva de Mike para el marcador (`face-v1.webp`, renderizada con `mike_tekno.py --portrait`), contadores en una sola línea, el evento de recogida lleva el valor positivo, los bocadillos se parten en dos líneas y no se salen de la pantalla, y entre dos leyendas pasan al menos 4 s. La cara de TEKNO K.O. no se toca.
- **Riesgos:** ninguno en reglas; solo menos leyendas seguidas.
- **Pruebas:** build, `npm test` 376/376 (nuevo test del valor de recogida), Playwright mike + test-lab 9/9, capturas de Madrid, Pekín y los jefes. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM23.

### MM24 · MIKE&MONEY · mapa más grande y primera tanda de la revolución gráfica (15/12/2026)
- **Petición:** «Haz más grande el mapa para que esté más repartido todo pero me gusta. Quiero una revolución gráfica».
- **Antes:** mapa de 2400 con avenidas en 600/1800; todo el suelo era adoquín o losa; sin edificios en las manzanas; luciérnagas en Pekín.
- **Cambio:**
  - Mapa de 3600 (×1,5) con avenidas en 900/2700. Los monumentos mantienen su sitio relativo (`spread()`), y hay más puestos, árboles, farolas, charcos, palomas y coches para llenar el espacio.
  - Parques: El Retiro y Debod (Madrid), Houhai y Beihai (Pekín) son césped con seto, caminos de arena y una arboleda. Losetas nuevas `cesped` y `albero` renderizadas en Blender (`ground-3d-v3.webp`).
  - Filas de casas 3D en el lado norte de cada avenida y en el borde superior, con la fachada a la calle: en Madrid bar, churrería y farmacia con contraventanas verdes y balcones; en Pekín casas de ladrillo gris con columnas rojas, puertas con clavos dorados, aleros y farolillos (`props-3d-v5.webp`).
  - Luz: resplandor de atardecer dorado en Madrid y anochecer azul con nevada suave en Pekín.
- **Pendiente de decisión:** la tarjeta pregunta si seguir por este camino, pasar a 3D real (Three.js) o a pixel art. Este bloque es la opción recomendada.
- **Riesgos:** las filas de casas son obstáculos (se pasa por los huecos). Rendimiento con CPU ×4 parecido al anterior (Madrid ~48 fps, Pekín ~43 fps, con ruido entre ejecuciones).
- **Pruebas:** build, `npm test` 376/376, Playwright mike + test-lab 9/9, auditoría de fps y capturas de parques, casas y nieve. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM24.

### MM25 · MIKE&MONEY · revisión de un experto externo simulado y mejoras aplicadas (15/12/2026)
- **Petición:** «asegúrate de que no hay nada que mejorar, preséntalo ante un analista experto externo simulado, un verdadero diseñador app y de videojuegos con conocimientos expertos».
- **Antes:** la regla `.mike-stats` de la pantalla de resultado (MM21) también se aplicaba al marcador y lo partía en cuatro columnas; «← ARCADE» sacaba de la partida de un toque; las tarjetas de subida de nivel aceptaban el toque que venía del joystick; el jefe se veía pequeño; solo Mike tenía contorno de tinta; los primeros segundos estaban vacíos.
- **Cambio:**
  - Revisión independiente (simulada) sobre 14 capturas; informe en `/mnt/project-files/mike-money/informe-experto-mm25.md`.
  - Marcador arreglado (la rejilla del resultado pasa a `.mike-recap-stats`). Reloj «JEFE 4:58» / «¡JEFE!».
  - «← ARCADE» durante la partida abre la pausa; «ABANDONAR LA CIUDAD» pide un segundo toque.
  - Las tarjetas de nivel ignoran toques durante 350 ms; sin atajos de teclado en pantallas táctiles.
  - Cámara algo más alejada (divisor 300000 → 340000; 380000 bajaba Madrid a ~37 fps con CPU ×4).
  - Contorno de tinta en todo el reparto (`cast-3d-v5.webp`, `bosses-3d-v3.webp`); charcos y motas más suaves; billetes disparados más grandes y con estela.
  - Jefes más grandes con anillo rojo pulsante; el taxi del Tapón un 45 % mayor.
  - DROP más pequeño y translúcido mientras carga; Mike aparece fuera de la placa del KM 0 y hay 3 zombis desde el inicio.
  - Pausa con ciudad, tiempo y nivel; el resultado dice cuánto faltaba para el jefe.
- **Riesgos:** con la cámara más alejada se ve más mapa y hay más que dibujar; medido igual que antes (Madrid ~49 fps, Pekín ~44 fps con CPU ×4, servidor de desarrollo, con ruido).
- **Pruebas:** build, `npm test` 376/376, Playwright mike + test-lab 9/9, auditoría de fps, capturas antes/después de partida, pausa y jefes. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM25.

### MM26 · MIKE&MONEY · segunda tanda del informe del experto (15/12/2026)
- **Petición:** la misma que MM25 («asegúrate de que no hay nada que mejorar…»), siguiendo con lo que quedó propuesto.
- **Antes:** los billetes del suelo se confundían con el adoquín; las frases dichas junto a Mike tapaban al personaje; «VIDA 100» se leía mal sobre la barra rosa; las mejoras pasivas no decían cuánto mejoraban; el degradado del cielo se creaba en cada fotograma.
- **Cambio:**
  - Aro blanco que respira bajo cada billete (dorado en los grandes).
  - Las frases que salen a menos de 70 px de Mike suben por encima de su cabeza.
  - Texto de vida en blanco con contorno oscuro.
  - Mejoras con números: reloj +8 % cadencia, zapatillas +8 % velocidad, imán +30 % alcance, inversión +12 % daño, agua +20 vida máxima y cura 30 (son los valores reales del motor).
  - El degradado del cielo se guarda y solo se rehace al cambiar tamaño o ciudad.
- **No aplicado:** ocultar el título durante la partida (la cabecera la marcan los botones y no ganaba espacio), flechas fuera de pantalla y nombres de armas en el resultado; quedan en el informe.
- **Riesgos:** ninguno de jugabilidad; solo textos y dibujo.
- **Pruebas:** build, `npm test` 376/376, Playwright mike + test-lab 9/9, auditoría CPU ×4 (Madrid ~56 fps, Pekín ~51 fps, con ruido) y capturas de subida de nivel y partida. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM26.

### MM27 · MIKE&MONEY · flechas de grupos fuera de pantalla y objetos en 3D toon (15/12/2026)
- **Petición:** «Hazlo» (sobre lo que quedaba del informe del experto: flechas fuera de pantalla y unificar el estilo gráfico).
- **Antes:** solo el jefe tenía flecha en el borde; los billetes, el billete dorado, el agua, la impresora y la caja fuerte eran dibujos planos de canvas, con un estilo distinto al reparto 3D.
- **Cambio:**
  - Flecha verde en el borde cuando hay 4 o más zombis fuera de pantalla en una de 8 direcciones (a menos de 900 unidades); crece con el número. Se desactiva con movimiento reducido.
  - Cinco objetos nuevos modelados en Blender con el mismo sombreado toon y contorno (`build_props.py`: billete, billete_oro, agua, impresora, caja), empaquetados en `props-3d-v6.webp`. Si el atlas no carga, se dibujan los planos de antes.
- **No incluido:** la dirección gráfica general sigue pendiente de la tarjeta de decisión.
- **Riesgos:** atlas de objetos algo mayor (320 KB). Fps parecidos (Madrid ~48, Pekín ~46 con CPU ×4).
- **Pruebas:** build, `npm test` 376/376, Playwright mike + test-lab 9/9, auditoría de fps y capturas de billetes. Las flechas no salieron en las capturas (no se formó un grupo de 4 fuera de pantalla); la lógica está revisada pero no vista en pantalla. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM27.

### MM28 · MIKE&MONEY · opinión gráfica sincera del experto (5/10) y sus mejoras (15/12/2026)
- **Petición:** «Sigue con lo siguiente. Pregúntale al experto si a nivel gráfico le gusta de verdad».
- **Veredicto del experto (simulado):** 5/10 global; el suelo de ladrillo es el protagonista, el banner tapa el centro, los impactos se ven poco, el HUD parece una web y hay varias tipografías. Informe en `/mnt/project-files/mike-money/opinion-grafica-experto.md`.
- **Antes:** losetas con mucho contraste y repetición visible; banner de situación/jefe como franja negra en el centro; Impact/Arial mezcladas (Impact no existe en Android); campo de juego en un marco con bordes; nieve y motas muy visibles.
- **Cambio:**
  - Losetas de pavimento con el contraste a ~55 % y la saturación a ~72 %, más una capa de manchas grandes y claros de sol que rompe la repetición (asfalto y césped sin tocar).
  - Aro morado y sombra de contacto bajo Mike (mismo tamaño, por la proporción pedida antes).
  - Destello de golpe más fuerte (0,55 → 0,85) y pequeño temblor de pantalla en cada combo múltiplo de 10.
  - Banner de situación y de jefe como píldora arriba del campo de juego (2,6 s).
  - Tipografía única: Lilita One (SIL OFL 1.1, gratuita, subconjunto latino de 10 KB autoalojado en `public/fonts/`, licencia incluida) en HUD, cartas, combos, bocadillos y banners.
  - Campo de juego de borde a borde, sin marco; botones superiores en píldora translúcida.
  - Nieve de Pekín y motas de Madrid más pequeñas y suaves.
- **Riesgos:** la fuente nueva añade 10 KB al precache; en el primer arranque sin caché se ve la fuente de reserva hasta que carga.
- **Pruebas:** build, `npm test` 376/376, Playwright mike + test-lab 9/9, auditoría CPU ×4 (Madrid ~54 fps, Pekín ~54 fps, con ruido) y capturas. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM28.

### MM29 · MIKE&MONEY · dragón legible, Pekín cálido y segunda opinión del experto (15/12/2026)
- **Petición:** «Mola, sigamos».
- **Antes:** el dragón jefe de Pekín se dibujaba bajo los edificios, con el cuerpo amontonado; Pekín se veía gris sobre gris; los bocadillos eran anchos y el cartel de barrio podía pisar el de situación.
- **Cambio:**
  - Dragón: vuela por encima de tejados y personajes (cuerpo y luego cabeza), un 30 % más grande, sombra desplazada en el suelo y cuerpo que sigue a la cabeza por distancia (cada 7 unidades), así no se amontona al girar.
  - Pekín: losas y ladrillo con tinte rojo cálido y más color; brillo de cielo rojizo en vez de azul.
  - Bocadillos con ancho máximo 180 (antes 230); el cartel de barrio espera a que se vaya el de situación o jefe.
- **Segunda opinión del experto (simulado):** global 6/10 (antes 5). Interfaz 7, efectos 6, personajes 6,5. Sigue señalando la perspectiva mezclada (coches vectoriales vistos desde arriba y fachadas de frente) y el tamaño de los personajes.
- **No aplicado:** agrandar a Mike (se pidió cuidar la proporción) y volver a renderizar los coches en Blender (trabajo grande; propuesto).
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, auditoría CPU ×4 (Madrid ~48 fps, Pekín ~52 fps; una primera medida dio 40/42 por ruido) y capturas del dragón y de Pekín. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM29.

### MM30 · MIKE&MONEY · personajes un 20 % más grandes (15/12/2026)
- **Petición:** elegido en la tarjeta «¿Hacemos a Mike y los zombis un 20 % más grandes, como pide el experto?» → «Un 20 % más grandes».
- **Antes:** Mike a escala 0,8, zombis a (r/14)·0,72, escoltas a 0,6.
- **Cambio:** constante `CHAR = 1.2` en `render.ts` que multiplica el dibujo de Mike, zombis, escoltas y turistas de los jefes. Las colisiones y radios del motor no cambian. Las frases que salen junto a Mike suben a 98 unidades sobre él para no taparle la cabeza.
- **Riesgos:** se ve algo más lleno; el área de golpe es la misma que antes, así que un zombi puede parecer que roza a Mike sin hacerle daño.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, auditoría CPU ×4 (Madrid ~54 fps, Pekín ~56 fps) y captura antes/después. Sin prueba en móvil físico.
- **Revertir:** poner `CHAR = 1` o deshacer el commit de MM30.

### MM31 · MIKE&MONEY · coches en 3D toon (16/12/2026)
- **Petición:** «Sigamos» (siguiente punto del experto: perspectiva mixta por los coches vectoriales planos).
- **Antes:** coches dibujados en canvas vistos desde arriba, sin el sombreado ni el contorno del resto.
- **Cambio:** 8 coches modelados en Blender (`build_props.py`, `car_model`): taxi blanco con franja roja y luz verde y tres particulares en Madrid; taxis rojo y amarillo y dos particulares en Pekín. Tres vistas cada uno: lateral (se refleja al ir a la izquierda), de frente y de espaldas, con la misma cámara de 28°, sombreado toon y contorno. Atlas `props-3d-v7.webp` (412 KB). Si el atlas no carga, se dibujan los coches planos de antes.
- **Riesgos:** atlas de objetos 92 KB mayor. Rendimiento con CPU ×4 dentro del ruido habitual (Madrid 35–48 fps, Pekín 42–43 fps en dos medidas).
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, auditoría de fps y capturas de avenidas en Madrid y Pekín. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM31.

### MM32 · MIKE&MONEY · barra superior compacta y golpes con más impacto (19/12/2026)
- **Petición:** «Sigamos» (siguientes puntos del experto: la barra superior ocupaba ~14 % de la pantalla y los impactos se notaban poco).
- **Antes:** durante la partida, cabecera con título de 22 px, subtítulo de ciudad y botones de 44 px; retrato de 46 px. Al golpear, solo un destello; al morir, humo y confeti.
- **Cambio:**
  - Mientras juegas (y en la subida de nivel): título a 18 px, sin subtítulo (la ciudad sigue en la pausa), botones de 40 px, retrato de 40 px y menos separación. Menú, pausa y resultado no cambian.
  - Golpe: el zombi se aplasta (1,15 × 0,86) durante el destello. Con movimiento reducido se mantiene el destello sin aplastar.
  - Muerte: aro blanco rápido y dos billetes que saltan, además del humo y el confeti.
  - Los aros se dibujan en la capa del mundo y ya no obligan a redibujar la capa de interfaz.
- **Riesgos:** botones superiores de 40 px (por debajo de los 44 recomendados para dedo, por encima de 36).
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, capturas antes/después. Auditoría CPU ×4: Madrid 41–45 fps, Pekín 43–46 fps; la versión anterior medida en el mismo momento dio 45/46, así que la diferencia entra en el ruido. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM32.

### MM33 · MIKE&MONEY · tres revisores sobre la "elegancia" y paso 1: etalonaje y suelo (19/12/2026)
- **Petición:** «Me preocupa la parte gráfica. Como que no lo veo elegante… Pásaselo a 3 diseñadores gráficos y ingenieros de desarrollo gráfico simulados profesionales y externos y dime qué podemos mejorar».
- **Revisión:** director de arte, diseñador de UI/marca e ingeniero de gráficos (simulados, por separado). Coinciden en: suelo dominante, demasiados colores con la misma fuerza, sin jerarquía de valores (velo violeta), estilos de contorno mezclados y tipografía/HUD con aire de web. Informe y plan en `/mnt/project-files/mike-money/elegancia-3-revisores.md`.
- **Antes:** capa de noche plana `rgba(70,28,56,0.14)` sobre toda la imagen; pavimento al 55 % de contraste; decorado y coches con la misma saturación que los personajes.
- **Cambio (paso 1 del plan):**
  - Sin velo plano de noche (las luces, la viñeta y el bloom siguen).
  - Pavimento al 40 % de contraste y una capa ciruela en `multiply` que lo empuja hacia atrás.
  - Copia "calmada" del atlas de decorado (saturación 62 %, algo más oscura) para edificios, puestos, monumentos y coches; billetes, agua, caja y personajes conservan su color.
- **Riesgos:** la copia calmada se genera al cargar (una vez, ~3 Mpx); si falla, se usa el atlas original.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, auditoría CPU ×4 (Madrid ~55 fps, Pekín ~52 fps) y capturas antes/después. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM33.

### MM34 · MIKE&MONEY · plan de elegancia, pasos 2 y 3: presupuesto de color y tipografía (20/12/2026)
- **Petición:** «Primero corrige o soluciona todo lo que dijiste antes, después… continua mejorando todo lo que veas posibles… sin mergear… Exponlo ante el expertos en videojuegos perfecto».
- **Antes:** zombis en verde chillón `#9fd27a`, el mismo verde que los billetes y las flechas de horda; bocadillos en Lilita/Arial; antetítulos con emojis (📍, ⚠); cada texto flotante (+€, combo, NIVEL, ¡PIIII!) con su propio trazo; hasta 5 bocadillos a la vez y encimados; «PRUEBA» en el lobby y números de tecla en las cartas.
- **Cambio:**
  - Zombis en verde oliva (`#a9c46c`): el atlas `cast-3d-v6.webp` salía de un recoloreado de las filas zombi (sustituido en MM36 por un render nuevo).
  - El verde menta `#5ef2a0` queda solo para el dinero: anillo y brillo de los billetes, «+€» y lluvia de billetes. Flechas de horda en oliva.
  - Nunito ExtraBold (OFL, autoalojada en `public/fonts/` con su licencia y en la caché offline) para bocadillos, antetítulos, carteles y la interfaz; Lilita para títulos y números. Las dos se registran también desde el canvas.
  - Antetítulos sin emojis y espaciados; un único estilo de texto flotante (Lilita con tinta al ~22 % del tamaño).
  - Máximo dos bocadillos a la vez y sin encimarse; una leyenda sustituye al más antiguo.
  - Fuera «PRUEBA» y los números de las cartas; botones con radio 16.
- **Riesgos:** +16 KB de fuente; si no carga, se usa la sans del sistema.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, auditoría CPU ×4 (Madrid 44 fps, Pekín 46 fps; base sin cambios medida a la vez: 47/47, dentro del ruido) y capturas. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM34.

### MM35 · MIKE&MONEY · plan de elegancia, paso 4: HUD flotante (20/12/2026)
- **Petición:** la misma que MM34 (terminar el plan de los tres revisores).
- **Antes:** la barra superior y el HUD ocupaban una franja negra de ~120 px encima del canvas; la ciudad empezaba debajo.
- **Cambio:**
  - Durante la partida la ciudad ocupa toda la pantalla y el título, los botones, el retrato, la vida y las cifras flotan sobre un degradado suave.
  - Botones y fichas translúcidos; dinero en `#5be08a` y barra de XP en ámbar (el verde queda para el dinero).
  - Los carteles de situación/jefe, el aviso de barrio, el combo y las flechas se colocan justo debajo del HUD (se mide una vez cada 0,5 s) y la cámara baja a Mike para que quede centrado en la zona libre.
  - Los «¡POW!» y «¡IMPARABLE!» ya no se cortan en el borde.
  - Las camisetas aleatorias del zombi común evitan verdes (dinero) y morados (Mike).
- **Riesgos:** el canvas es ~13 % más grande; medido sin pérdida apreciable.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, auditoría CPU ×4 (tres tandas, ruidosas: Madrid 40–46 fps, Pekín 34–37; la base sin el cambio, medida a la vez, dio 32/39) y capturas del flujo completo. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM35.

### MM36 · MIKE&MONEY · plan de elegancia, paso 5: nitidez (20/12/2026)
- **Petición:** la misma que MM34.
- **Antes:** el canvas se limitaba a 1,5x de densidad y los personajes se horneaban a 1,6 px por unidad, así que en móviles de 2x–3x se veían blandos. Además había un fallo: cualquier tirón corto (una pausa, una carta de nivel, una captura, una notificación) hacía que la media de fotogramas superase el umbral y el juego se quedaba en calidad baja el resto de la partida, también en móviles rápidos. En la prueba sin ralentizar, el juego acababa en calidad baja a 59 fps.
- **Cambio:**
  - Todo el reparto (Mike desde el modelo M$M del dueño y los 10 zombis) re-renderizado en Blender a 2,4 px por unidad con contorno de 3 px: `cast-3d-v7.webp` (1536×2990, 499 KB). Los zombis salen ya en oliva desde Blender (`ZOMBI_SKIN = #98ad6a`).
  - Escalera de calidad: empieza a 2x, baja a 1,5x si va por debajo de ~52 fps y a la calidad baja (1x, sin bloom) por debajo de 48 fps.
  - La medición ignora huecos de más de 250 ms (pausas, cartas), cuenta un tirón como dos fotogramas como mucho, usa una media de ~50 fotogramas y decide tras 3 s de juego (antes, 180 fotogramas).
- **Riesgos:** +180 KB en el atlas del reparto (en la caché offline). En móviles lentos los primeros 3–6 s van a más resolución hasta que baja la calidad.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9. Auditoría sin ralentizar: 57 fps y se mantiene en calidad alta (antes caía a baja). Con CPU ×4: Madrid 35 fps, Pekín 36 fps, igual que la base, bajando a 1,5x a los 2 s. Capturas comparadas. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM36.

### MM37 · MIKE&MONEY · plan de elegancia, paso 6: un solo contorno (20/12/2026)
- **Petición:** la misma que MM34.
- **Antes:** los objetos dibujados en código (puestos, quioscos, árboles y demás mobiliario sin modelo 3D) no tenían la línea de tinta de los personajes y coches de Blender; parecían de otro juego.
- **Cambio:** al guardar en caché cada objeto dibujado se le añade la misma tinta `#0b0910` del reparto (~1,3 unidades), solo alrededor de lo sólido; las sombras suaves no se contornean. Se calcula una vez por tipo de objeto. También queda documentado cómo renderizar la fila de Mike quieto (`--idle --yaw 0 --hz 0`).
- **Riesgos:** coste solo al crear la caché de cada tipo (límite 1,2 Mpx por imagen).
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, auditoría CPU ×4 (Madrid 43 fps, Pekín 45 fps) y capturas antes/después. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM37.

### MM38 · MIKE&MONEY · vuelta a fondo 1: portada, KM 0 y suelo (20/12/2026)
- **Petición:** la misma que MM34 (seguir mejorando sin mergear).
- **Antes:** la portada del menú (`lobby-madrid-v2.webp`) mostraba el aspecto antiguo (zombis verde chillón, velo violeta); Mike aparecía de pie encima del texto de la placa del KM 0; ladrillo, losas y adoquines tenían el 40 % de contraste.
- **Cambio:** portada nueva `lobby-madrid-v3.webp` sacada del juego actual; la placa del KM 0 se mueve justo al sur del punto de salida, para que se lea; ladrillo, losas y adoquines bajan al 28 % de contraste (las aceras siguen en el 40 %).
- **Riesgos:** ninguno conocido; la portada nueva pesa 83 KB.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, auditoría CPU ×4 (Madrid 41 fps, Pekín 44 fps) y capturas. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM38.

### MM39 · MIKE&MONEY · vuelta a fondo 2: Mike nunca queda tapado (20/12/2026)
- **Petición:** la misma que MM34.
- **Antes:** un árbol, puesto o edificio delante de Mike lo tapaba entero; los bocadillos de la parte de arriba podían quedar debajo del HUD o del cartel de barrio.
- **Cambio:** el objeto que tapa a Mike se dibuja al 45 % de opacidad mientras lo tapa (también los modelos 3D); los bocadillos no suben por encima del HUD ni del cartel activo.
- **Riesgos:** ninguno conocido; es una comprobación barata por objeto visible.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, auditoría CPU ×4 (Madrid 38 fps, Pekín 37 fps; tanda más lenta del día en toda la máquina) y capturas. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM39.

### MM40 · MIKE&MONEY · revisión de un experto en videojuegos (simulado) y arreglos rápidos (20/12/2026)
- **Petición:** «Exponlo ante el expertos en videojuegos perfecto».
- **Revisión:** experto simulado (dirección de arte y diseño de survivors móviles) sobre 14 capturas nuevas: gráficos 6/10, sensación de juego 5/10, «limpio pero aún no elegante». Informe en `/mnt/project-files/mike-money/experto-videojuegos-mm40.md`.
- **Antes:** los zombis aparecían en un círculo de radio media diagonal, así que en un móvil alto los de los lados nacían muy lejos y el primer medio minuto se veía vacío; en una melé los zombis de debajo tapaban a Mike; el logotipo ocupaba la barra durante la partida; el joystick era amarillo y competía con los botones.
- **Cambio:** los zombis aparecen justo fuera del rectángulo visible; Madrid arranca con algo más de ritmo (`spawnBase` 0,8 → 0,95; Pekín sigue por encima); Mike se ordena un poco por debajo de sus pies para quedar encima de la melé; sin logotipo durante la partida; joystick blanco translúcido.
- **Riesgos:** algo más de presión en el primer minuto de Madrid.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, auditoría CPU ×4 (Madrid 40 fps, Pekín 39 fps) y capturas antes/después (en 30 s: 35 → 39 zombis eliminados y más enemigos a la vista). Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM40.

### MM41 · MIKE&MONEY · hacia el 8–9, fase 1 del experto: legibilidad y juice (20/12/2026)
- **Petición:** «Vale pues dile al experto que te guíe para hacerla de 8 9 minimo». Hoja de ruta en `/mnt/project-files/mike-money/hoja-de-ruta-8-9.md` (5 fases).
- **Antes:**
  - Mike llevaba un anillo morado y nada lo separaba de la melé.
  - Si algo lo tapaba, desaparecía.
  - Había ráfagas de cómic (¡ZAS!, ¡OYE!, ¡PIII!, ¡IMPARABLE!).
  - Podía haber dos bocadillos a la vez.
  - Al subir de nivel, un anillo y confeti tapaban a Mike.
  - Los golpes no pesaban.
  - En Madrid aparecían 0,95 zombis por segundo al empezar.
- **Cambio:**
  - Atlas `cast-3d-v8.webp`: Mike con un borde blanco por fuera de la tinta; zombis un 15 % menos saturados.
  - Halo amarillo en el suelo bajo Mike (de unos 1,3 × 0,45 de su altura) en lugar del anillo morado.
  - Silueta violeta de Mike, al 40 %, cuando un objeto lo tapa.
  - Sin ráfagas de cómic.
  - Un solo bocadillo a la vez, de 2,5 s y nunca a menos de unos 110 de Mike.
  - «+N €» a 18 px.
  - Subida de nivel: destello blanco breve y rótulo en el tercio superior.
  - Al golpear, el zombi retrocede 6 unidades (solo en el dibujo). Una muerte grande congela la simulación 40 ms (pausa breve de impacto).
  - Más zombis a la vista:
    - Madrid 1,6/s + 0,6 por minuto; Pekín 1,8/s + 0,85 por minuto.
    - 6 zombis nada más empezar.
    - Cada nivel pide 1,4 veces más experiencia para compensar.
  - Rendimiento:
    - Los obstáculos se guardan en una rejilla, así que empujar a la multitud fuera de las paredes solo mira los cercanos.
    - En calidad baja la multitud no lleva el tinte de las farolas.
- **Riesgos:**
  - Más presión en el primer minuto. La primera prueba con el doble de zombis hizo perder en Pekín a los 29 s, por eso se bajó.
  - Falta jugarlo en un móvil.
  - En Madrid, Mike mata tan rápido que siguen viéndose pocos zombis a la vez (1–4). El objetivo del experto (15 a los 12 s) pediría zombis más resistentes; queda como propuesta.
- **Pruebas:**
  - Build, `npm test` 376/376 y Playwright 9/9.
  - Auditoría con CPU ×4: Madrid 35 fps y Pekín 35 fps; la base, medida en la misma sesión, dio 31/31.
  - Zombis eliminados en 30 s: de 39 a 72 en la primera prueba y 40 con el ajuste final en el simulador.
  - Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM41.

### MM42 · MIKE&MONEY · fase 2 del experto, parte 1: el suelo con la misma perspectiva que los personajes (20/12/2026)
- **Petición:** la misma que MM41.
- **Antes:** el suelo y la plaza se dibujaban como vistos desde arriba (círculos perfectos y ladrillos cuadrados), mientras los personajes, coches y casi todo el mobiliario se renderizan en Blender con cámara 3/4 de 28°. El experto lo señalaba como el principal freno de la elegancia: «parecen dos juegos pegados». Ya solo un objeto (`muralla`) seguía siendo vectorial.
- **Cambio:** el suelo se aplasta en vertical (`FORE = 0,56`) como lo vería esa cámara: ladrillo, losas, aceras, asfalto, manchas del suelo y la textura de base. La plaza central, sus anillos, los remaches, el medallón de Pekín, las alcantarillas y los lotos son elipses. La placa del KM 0 se adapta. La colisión no cambia.
- **Riesgos:** ninguno en el juego (solo dibujo). La plaza ocupa menos altura en pantalla.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, auditoría CPU ×4 (35/35 fps) y sin ralentizar (58/57 fps, ambas ciudades vivas a los 42 s). Capturas. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM42.

### MM43 · MIKE&MONEY · fase 4 del experto: los jefes se sienten jefes (20/12/2026)
- **Petición:** «Vale pues dile al experto que te guíe para hacerla de 8 9 minimo».
- **Antes:** el Tapón y la cabeza del Dragón medían en pantalla poco más que Mike (un 1,6 y un 1,1 de su altura), salían sin presentación, la barra del jefe era amarilla y mezclaba texto dentro, encima del jefe había otra barra pequeña, los avisos de ataque eran rojos con rayas y el paso a la mitad de vida no se notaba. Al morir el jefe final, la pantalla de victoria saltaba en el mismo instante.
- **Cambio:**
  - Jefes nuevos de Blender a 3,2 px por unidad (`bosses-3d-v4.webp`, 2048×2050, 207 KB) y dibujados mucho más grandes: el Tapón ocupa unas 3 alturas de Mike (hitbox 44 → 62), la cabeza del Dragón unas 2,5 (34 → 44), el cuerpo del Dragón con segmentos más grandes y más separados (cuerpo un 50 % más largo), y los jefes intermedios un 25 % más altos.
  - Entrada de cine: durante 2,2 s la cámara va al jefe con franjas negras de 40 px y el juego a 0,35× de velocidad; el cartel muestra el nombre.
  - Barra del jefe a todo el ancho, 12 px, un solo rojo #E8413C, partida en dos fases con una marca al 50 % y el nombre encima («· FASE 2» cuando toca). Se quita la barrita sobre el jefe.
  - Fase 2 al 50 %: cartel «FASE 2 · ¡SE HA CABREADO!», destello rojo, temblor y su ataque llega antes.
  - Un solo idioma de aviso: contorno #FF3B30 que se rellena al 35 % según carga (charcos del Dragón como elipses en perspectiva; la embestida del Tapón se llena de atrás hacia delante).
  - Caída del jefe: cámara lenta 0,3× durante 600 ms, temblor de 8 px, destello blanco y 60 billetes. Con el jefe final la calle cae con él y la victoria espera 1,2 s para que se vea. Con movimiento reducido no hay cámara lenta ni temblor.
- **No hecho (queda en la hoja de ruta):** el Tapón como atasco de 5 coches con grúa y el Dragón de 10 alturas; requieren otro diseño de jefe.
- **Riesgos:** los jefes son algo más fáciles de alcanzar (hitbox mayor) y el Dragón ocupa más pantalla; la pelea final dura 1,2 s más.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, auditoría CPU ×4 comparada con la versión anterior en el mismo momento (33/30 fps frente a 24/35: dentro del ruido). Capturas de entrada, fase 2, jefes y barra. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM43.

### MM44 · MIKE&MONEY · fase 3 del experto, parte 1: cada ciudad con su suelo (20/12/2026)
- **Petición:** la misma que MM43.
- **Antes:** Madrid y Pekín tenían casi el mismo suelo marrón rojizo oscuro; en una captura sin carteles no se sabía en qué ciudad estabas.
- **Cambio:** el suelo abierto de cada ciudad se lleva a su color de pantalla, manteniendo su textura: Madrid adoquín de granito cálido (#B9A88E) y Pekín losa gris de hutong (#6E6A70). El rojo laca de Pekín se queda en aceras y plaza. Los colores se calculan contando con el velo malva que va encima, así que en pantalla salen como pidió el experto.
- **Riesgos:** Madrid se ve bastante más claro y diurno; los bocadillos blancos destacan algo menos sobre el granito (siguen con borde de tinta).
- **Pruebas:** build, `npm test` 376/376, Playwright de MIKE&MONEY 6/6. Capturas de las dos ciudades. Rendimiento sin cambio esperado (las texturas se preparan una vez por ciudad). Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM44.

### MM45 · MIKE&MONEY · fase 5 del experto: HUD sin pastillas (20/12/2026)
- **Petición:** la misma que MM43.
- **Antes:** en partida, «← ARCADE» y «PAUSA» eran pastillas con texto; la vida era una barra rosa con «VIDA 100» escrito dentro; el reloj, los zombis y el dinero iban en pastillas con palabras («JEFE 4:56», «7 ZOMBIS», «0 €»).
- **Cambio:** botones redondos de 44 px solo con icono (← y II / ▶; el nombre accesible sigue siendo «Salir de MIKE&MONEY», «PAUSA» y «SEGUIR»). Vida en #FF4D5E partida en 10 segmentos y sin texto (el lector de pantalla sigue leyendo su valor). Barra de experiencia de 6 px con borde. Contadores con icono propio (reloj, cabeza de zombi, billete) y número con borde de tinta, sin fondo. Fuera de la partida los botones siguen con texto.
- **Riesgos:** quien no conozca el juego pierde las palabras «JEFE» y «ZOMBIS»; los iconos lo sustituyen.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, recorrido real de la interfaz (inicio, subida de nivel, partida a 30 s y pausa). Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM45.

### MM46 · MIKE&MONEY · más multitud en Madrid (20/12/2026)
- **Petición:** la misma que MM43 (punto 4 de la revisión del experto tras MM45).
- **Antes:** en Madrid Mike mataba tan rápido que casi nunca había más de 4 zombis en pantalla.
- **Cambio:** en Madrid los zombis tienen un 30 % más de vida (`hp` 1 → 1,3), y salen algo más al principio (1,6 → 1,75 por segundo) y al avanzar (0,6 → 0,7). Pekín sigue siendo más dura en todo.
- **Riesgos:** Madrid es algo más difícil al principio.
- **Pruebas:** `npm test` 376/376 (incluye que Pekín sea más dura y que la dificultad suba). Simulación: a los 60 s hay 44 zombis vivos frente a 20 antes. Partida automática en el navegador sin ralentizar: Madrid a 57 fps y viva a los 44 s. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM46.

### MM47 · MIKE&MONEY · el mundo a escala (20/12/2026)
- **Petición:** la misma que MM43 (punto 1 de la revisión del experto tras MM45).
- **Antes:** las casas de Madrid tenían 3 plantas y las de Pekín 1-2; medían unas 1,5 alturas de Mike. Las farolas y los árboles apenas le sacaban media cabeza.
- **Cambio:** se vuelven a renderizar en Blender: las corralas de Madrid tienen 5 plantas (unas 3 alturas de Mike), las casas de Pekín tienen 2-3, la farola de Madrid mide unas 2,6 alturas, el farolillo de Pekín es más alto y el árbol es 1,6 veces mayor. El suelo que ocupan (colisión) no cambia. Las casas se renderizan en una celda 1,5 veces mayor y se empaquetan en `props-3d-v8.webp`. La transparencia que deja ver a Mike detrás de un objeto se activa antes con los objetos altos.
- **Riesgos:** los edificios tapan más calle por detrás (por eso se ajusta la transparencia); el atlas de objetos pasa de 1024×3103 a 1024×3572.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, partida automática sin ralentizar: 57/57 fps. Capturas en las dos ciudades. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM47.

### MM48 · MIKE&MONEY · el protagonista según el experto (24/12/2026)
- **Petición:** «Dile al experto que como haría al protagonista» y, tras su propuesta, «Si».
- **Antes:** Mike solo miraba a izquierda o derecha (un giro en espejo) y de frente cuando estaba quieto; disparar o recibir un golpe no se notaba en su cuerpo; su figura era la de un chico con sudadera morada sin nada propio.
- **Cambio:**
  - 8 direcciones: nuevos renders de Blender sobre el modelo del usuario (de frente, diagonal, de lado, diagonal de espaldas y de espaldas, andando y en reposo; las otras tres son espejo). Camina mirando hacia donde va y, parado, se gira hacia donde lanza los billetes. Atlas `cast-3d-v9.webp` (1536×4830, 836 KB).
  - Cabeza ×1,8 (antes ×1,5), gafas de sol más grandes con más brillo y una riñonera dorada grande a la cintura como objeto propio.
  - Lenguaje corporal (solo dibujo): se inclina 120 ms hacia cada billete que lanza, retrocede con un destello rojo al recibir un golpe y da saltitos de cara a la cámara al ganar. Con movimiento reducido no hay inclinación ni saltos.
- **No hecho:** un gesto real del brazo al lanzar y las animaciones de reposo con chulería (contar billetes, ajustarse las gafas), porque necesitan poses nuevas del esqueleto en Blender. Quedan como siguiente paso.
- **Riesgos:** el atlas del reparto pasa de unos 500 KB a 836 KB.
- **Pruebas:** build, `npm test` 376/376, Playwright 9/9, partida automática sin ralentizar (58/57 fps, 0 errores), capturas de las 8 direcciones. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM48.

### MM49 · MIKE&MONEY · el jefe final ya no puede desaparecer (24/12/2026)
- **Petición:** «Quiero que analices cada juego por separado… pruébalos y evalúa todo» (la revisión de todos los juegos encontró este fallo).
- **Antes:** cada paso se borraba a cualquier enemigo a más de 2600 unidades de Mike, también a los jefes. Si el Tapón salía embistiendo lejos y Mike estaba en la otra punta, el jefe final desaparecía y la ciudad ya no se podía ganar (2 de 12 simulaciones de Madrid).
- **Cambio:** los jefes (y el cuerpo del Dragón) nunca se borran por distancia; el resto de rezagados sí.
- **Riesgos:** ninguno conocido; los jefes siempre persiguen a Mike.
- **Pruebas:** test nuevo que pone al jefe final y a Mike en esquinas opuestas del mapa (falla sin el arreglo y pasa con él); `npm test` 377/377; build.
- **Revertir:** deshacer el commit de MM49.

### MM50 · MIKE&MONEY · aspecto rehecho: diorama 3D en tiempo real (25/12/2026)
- **Petición:** «Me gustaría que lo rehicieras a nivel gráfico porque no me termina de gustar»; eligió «Diorama 3D iluminado» y pidió «rehaz el juego con opus 5.6 a nivel gráfico».
- **Antes:** dibujos planos sacados de Blender sobre un lienzo 2D, con sombras pintadas.
- **Cambio:**
  - La ciudad se dibuja con three.js en tiempo real (`stage3d.ts`, `ground3d.ts`, `batch3d.ts`, `models3d.ts`): sol con sombras reales, luz de contorno, calzada hundida con bordillos y pasos de cebra, farolas encendidas y cámara de maqueta.
  - 69 modelos en un solo archivo de 943 KB (`diorama-v1.bin`), generado por `scripts/mike-money-3d/export_diorama.py`.
  - Mike modelado desde cero (pelo corto rizado, barba, gafas, camiseta morada, cadena y riñonera de oro) con reposo, andar, lanzar y celebrar. El .blend del propietario no se usa ni se incluye.
  - Lo que tapa a Mike se vuelve transparente a su alrededor.
  - Portada, miniaturas y retrato nuevos.
  - El aspecto anterior queda en Ajustes como ARCADE RETRO. También entra solo si no hay WebGL, si falla la descarga o si el 3D va a menos de 20 fps en calidad baja.
- **Sin cambios:** reglas, oleadas, armas, jefes y récords (`engine.ts`).
- **Riesgos:** más carga gráfica (unas 100–110 llamadas y 110.000–425.000 triángulos por fotograma en calidad alta, sombras incluidas); baja de calidad sola en dos pasos. Descarga extra de 943 KB.
- **Pruebas:** build, `npm test` 555/555 (ya con el último `main`), Playwright de MIKE&MONEY y `/test` 15/15, pruebas sin conexión 16/16 (el service worker acepta ahora el archivo `.bin` de los modelos), capturas de las dos ciudades y sus jefes. Código por fotograma: 2–2,5 ms en este servidor. **Los fps no se han podido medir** (aquí no hay tarjeta gráfica) y no se ha probado en un móvil físico.
- **Revertir:** deshacer el commit de MM50, o elegir ARCADE RETRO en Ajustes.

### MM51 · MIKE&MONEY · fallos, claridad y gran DROP (28/12/2026)
- **Petición:** presentar el juego a expertos simulados por separado; de su informe, el propietario eligió «Fallos, claridad y gran DROP».
- **Antes:** el DROP no salía con un pulgar en el mando; el jefe podía quedarse atascado lejos y la partida no acababa; había golpes sin aviso rojo; la música de victoria y derrota se cortaba; Mike apenas hablaba; el dinero viejo del suelo desaparecía; cerrar la app a mitad perdía lo ganado; Mike se perdía detrás de casas, taxi y dragón.
- **Cambio:**
  - Fallos: el DROP responde al tocarlo aunque el otro pulgar mueva a Mike; un jefe a pie que pasa más de 3 s lejos vuelve por el borde de la pantalla; los billetes sobrantes se juntan sin perder valor; el dinero de una partida interrumpida se cobra al volver; las músicas finales suenan enteras.
  - Claridad: silueta violeta de Mike cuando algo lo tapa; todo lo que hace daño va en rojo y el carril del Tapón mide lo que golpea; los billetes solo brillan cerca de Mike; el bocadillo lo sigue.
  - Gran DROP: una oleada dorada sale de Mike en medio segundo, con ocho escoltas, un gesto propio, silencio, subida y vuelta de la música con más fuerza. Mike no recibe daño mientras pasa. Al llenarse la barra suena un aviso.
  - `diorama-v2.bin` (969 KB) sustituye a `diorama-v1.bin`.
- **No hecho:** el resto del informe (equilibrio de Pekín, precios del Fondo, avisos de ráfaga de los jefes, música por ciudad, contenido nuevo).
- **Riesgos:** más objetos en pantalla durante el DROP. El dinero que deja una partida larga es menor, porque ya no se alarga con el jefe atascado.
- **Pruebas:** build, `npm test` 922/922 y Playwright de Mike en ordenador, tableta y móvil simulados, con una prueba nueva del DROP con dos dedos. Simulación con robots (14 partidas por caso): en Madrid ya no queda ninguna sin acabar; Pekín sin mejoras sigue igual de dura que antes (0/14 ganadas). Sonido medido, no escuchado: la vuelta del DROP sube unos 9 dB en la banda de un móvil. Sin prueba en móvil físico ni medida de fluidez.
- **Revertir:** deshacer el commit de MM51. No hay migraciones; la clave local `danz-mike-money-pendiente-v1` se puede quedar.

### MM52 · MIKE&MONEY · equilibrio (28/12/2026)
- **Petición:** «Sigamos», leído como seguir con el punto 4 del informe de expertos simulados (equilibrio).
- **Antes:** los jefes soltaban sus ráfagas sin avisar y el del taichí daba su salto de golpe; Pekín era un muro sin mejoras; las cartas salían todas con la misma probabilidad; el Fondo se completaba en pocas partidas.
- **Cambio:**
  - Avisos: 0,6 s antes de cada ráfaga se cierra un anillo rojo sobre el jefe y suena un aviso; el abanico del guía va hacia donde estaba Mike al avisar. El taichí se para 0,45 s y marca su carril antes de saltar.
  - Pekín: menos vida, velocidad, daño y cantidad de zombis. Sigue siendo más dura que Madrid. Los zombis de Madrid tienen algo más de vida para compensar las cartas.
  - Cartas: el arma que ya llevas pesa el doble y la mejora que la fusiona, 1,7. La carta dice qué fusión desbloquea.
  - Fondo: los primeros niveles cuestan casi lo mismo y los últimos bastante más. Lo ya comprado se conserva.
- **Riesgos:** completar el Fondo cuesta unas tres veces más dinero. El equilibrio está medido con robots, no con personas.
- **Pruebas:** `npm test` 925/925, build y Playwright de Mike en móvil simulado; tres pruebas nuevas (aviso antes de cada ráfaga, taichí y cartas). Robots, 24 partidas por caso: el medio sin mejoras pasa en Pekín de 0/24 a 3/24, y en Madrid gana 18/24. Con una versión de Pekín casi igual y el Fondo completo, 22/24. Completar el Fondo lleva 11-12 partidas de robot. Capturas de los avisos en 3D; en ARCADE RETRO están programados y sin mirar. Sin prueba en móvil físico.
- **Revertir:** deshacer el commit de MM52. No hay migraciones.

### MM53 · MIKE&MONEY · mejora gráfica (28/12/2026)
- **Petición:** «Yo gráficamente lo veo idéntico […] como no has mejorado nada».
- **Antes:** luz plana, un solo adoquín repetido por toda la calle, casas con ventanas oscuras iguales, árboles de una pieza y zombis apagados.
- **Cambio:**
  - Madrid pasa a un atardecer de verbena y Pekín a una noche nevada con farolillos. Cada ciudad tiene su tratamiento de color, y las luces brillan (`post3d.ts`).
  - Suelo con dibujo grande de piedra, zonas mojadas, nieve y un rosetón nuevo en la plaza central.
  - Casas rehechas: ventanas encendidas, balcones, rótulos, tejados y colores distintos. Árboles por capas, bombillas y farolillos colgados sobre las avenidas.
  - Zombis más claros, con ojos que brillan y contorno del color de cada pieza.
  - Los carteles de Madrid y Pekín del menú nuevo (PR 198) enseñan el aspecto nuevo.
- **Riesgos:** más trabajo para la gráfica del móvil. El juego baja solo de calidad si no llega; en el nivel más bajo no hay brillos ni tratamiento de color.
- **Pruebas:** `npm test` 937/937, build y Playwright de Mike en ordenador, tableta y móvil simulados (13 pasan, 2 no aplican). Capturas de las dos ciudades, jefes, avisos rojos, DROP y nivel bajo. Fluidez en móvil real sin medir.
- **Revertir:** deshacer el commit de MM53. No hay migraciones.

### MM54 · MIKE&MONEY · ahora sí se ve (30/12/2026)

- **Petición:** comité de expertos (simulados) sobre gráficos, dinámicas y desarrollo; en la tarjeta se eligió «Gráficos: ahora sí se ve».
- **Antes:** la calidad gráfica solo bajaba (dos segundos lentos bastaban), por debajo de 20 imágenes por segundo saltaba sola a ARCADE RETRO y la mínima perdía contorno, sombras y nitidez. Mike se perdía entre la gente y el decorado. La portada era anterior a MM53.
- **Ahora:** `quality.ts` decide entre cuatro niveles con reglas probadas: baja tras dos tramos lentos seguidos, vuelve a subir, reconoce el móvil limitado a 30 y nunca sale del 3D; recuerda el nivel en `danz-mike-money-calidad-v1`. Si el móvil quita la imagen, la partida se pausa y se recupera; solo pasa a RETRO si no vuelve en 6 segundos. En pausa y cartas se deja de dibujar. La pausa dice la calidad y las imágenes por segundo, sin enviar nada.
- **Aspecto:** Mike un 16 % más grande, más claro y con borde crema propio (su zona de golpe no cambia); su silueta se ve también tras las mochilas; el prestamista deja el morado y el dorado; las casas se hunden y los árboles encogen si van a taparlo; menos brillo en Pekín; portada y carteles nuevos sacados de los modelos del juego.
- **Riesgos:** aquí no hay tarjeta gráfica, así que la fluidez en un móvil real está sin medir. Un móvil justo puede notar un tirón breve cuando prueba a subir de nivel; cada vez lo intenta menos.
- **Pendiente:** cartas y golpes, música por ciudad y sucesos en Madrid (siguientes entregas del informe).
- **Revertir:** deshacer el commit de MM54. La clave local se puede quedar.

### MM55 · Mike rehecho: «De calle» (30/12/2026)

- **Petición:** «El personaje sigue sin convencerme» y, tras ver tres versiones, «De calle, mola más no sé si del todo, pero mola más. Vuelve a presentárselo ahora a los expertos a ver que dicen».
- **Antes:** Mike era un muñeco genérico con rizos y gafas que no se parecía al Mike real.
- **Ahora:** cara de Mike de Letra pequeña, tupé ladeado, camiseta ancha con ribete morado, riñonera cruzada a la espalda, cadena con medalla, zapatillas moradas y abanico de billetes con algo de luz. Lanza en tres tiempos (carga, latigazo, recogida) y, corriendo, solo de cintura para arriba. Boca abierta al ganar y en el DROP.
- **Expertos simulados** (personajes, modelado, animación, estilismo): 6,5 de media la primera versión; 7,5 y 7,8 las intermedias; 8,1 la final (8,1 · 8,4 · 7,9 · 8,1).
- **Archivos:** `scripts/mike-money-3d/hero.py` (nuevo generador), `diorama-v3.bin` (1,17 MB, sustituye a la v2; límite de la prueba, de 1,1 a 1,2 MB), `lobby-madrid-v6.webp`, `face-v3.webp`, carteles y miniatura.
- **Queda mejorable:** al correr, visto desde arriba, el pantalón asoma un poco por la camiseta; el abanico se ve pequeño en partida; la coronilla, algo amasada.
- **Sin comprobar:** fluidez con mucha gente en un móvil real y el lanzamiento en movimiento a ojo de una persona.
- **Riesgo:** 76 KB más de descarga. Reglas, daño y dificultad no cambian.
- **Revertir:** revertir el commit de MM55; `export_diorama.py --mike viejo` genera el Mike anterior.

### MM56 · MIKE&MONEY: cartas y golpes (30/12/2026)

- **Petición:** tras el plan «el camino al 10», el propietario eligió por tarjeta «Cartas y golpes» (12:09). Sin publicar.
- **Antes:** las cartas repetían el mismo texto a cualquier nivel y llevaban «COMÚN / RARA / ÉPICA», que solo era el nivel; el equipo no se veía; todos los zombis caían igual; el DROP salía antes que el gesto de Mike; al perder saltaba el panel; el Fondo estaba dentro de Ajustes; el medidor usaba el fotograma central y no veía los tirones.
- **Cambio en cartas:** cada una dice qué cambia («Billetes 1 → 2», «Daño 14 → 16») con las mismas tablas del motor (`STATS`, `gainsOf`). Tu equipo sale en cartas, pausa y resultado, y brilla la pareja que se fusiona. 0,6 s sin daño tras elegir.
- **Cambio en golpes:** pausa breve con la mochila, con el maletín que tumba a cinco o más y con los jefes, una cada 0,4 s como mucho; tres caídas (vuela, sale lanzado desde la explosión, se desploma); quien te toca embiste; fuera el temblor cada 10 bajas; vibración al recibir daño y al caer un jefe, con interruptor.
- **Cambio en DROP y derrota:** botón con anillo y centro oscuro, a derecha o izquierda, explicado la primera vez; Mike mira a cámara y la ola sale cuando se abre. Al perder cae sentado (gesto nuevo `fall`) 1,25 s antes del panel; el dinero ya está guardado.
- **Fondo y resultado:** botón propio en la portada, y el resultado dice cuánto falta para la próxima mejora.
- **Medidor:** media real, lo peor (5 % de fotogramas) y tirones, en la pausa y al acabar; no se envía nada. Si los tirones se repiten baja la calidad, nunca por debajo de «ligera». En pantallas de 120 Hz se dibuja a 60.
- **Otros:** la vida es violeta y solo se pone roja al final; borde crema en los avisos rojos; no se abren cartas con el jefe final caído; si la ciudad tarda 12 s se puede jugar sin 3D; textos de los menús de 12 px o más.
- **Riesgos:** pausas, vibración y fluidez no están probadas en un teléfono real, y el sonido nuevo no se ha oído. No cambian los daños ni la vida de los zombis.
- **Pruebas:** build, 1027 pruebas automáticas y 22 de navegador de MIKE&MONEY (2 no aplican fuera del móvil).
- **Revertir:** deshacer el commit de MM56; el fichero `diorama-v3.bin` vuelve con él.

### MM57 · MIKE&MONEY: fluido y sin fallos (30/12/2026)

- **Petición:** «Vuelve a presentárselo ahora a los expertos […] Que necesitamos para que se acerque al 10 de 10 lo máximo posible?» (12:33). Siete expertos simulados: media 6,7. Claude empieza por el bloque recomendado, «Fluido y sin fallos»; el propietario no lo ha elegido todavía. Sin publicar.
- **Antes:** a 90 Hz una imagen de cada tres se repetía y la cámara lenta se movía 21 veces por segundo; el medidor usaba el fotograma central y descartaba los parones de más de 0,4 s; al ganar saltaba el panel sin ver a Mike; atrás dos veces salía de la partida sin preguntar.
- **Movimiento:** `tween.ts` dibuja todo a medio camino entre dos pasos del motor y lo devuelve a su sitio; las reglas no cambian. Efectos listos antes de empezar.
- **Medidor y 3D:** media sin el peor 10 %, los parones largos cuentan como tirón, el 3D se reintenta hasta dos veces por visita y, si el dibujo falla cinco veces seguidas, la partida sigue en RETRO.
- **Finales:** Mike baila 3,4 s al ganar (un toque lo salta) con el récord y el dinero ya guardados; la cámara se acerca al ganar y al perder; los jefes a pie se tambalean y se desploman; al perder contra un jefe se dice con cuánta vida aguantaba.
- **Fallos:** el sonido y la vibración del DROP salen con la ola, que va al reloj del juego; las bicis de Pekín se marchan en vez de salir volando; el aro del culpable se limpia; las piernas paran en las pausas; el temblor se apaga poco a poco; el DROP sin cargar deja pasar el dedo; atrás en la pausa pide confirmación.
- **Riesgos:** un móvil que pierda muchos fotogramas bajará ahora de calidad, cuando antes se quedaba en la completa. Las bicis pueden durar más de 10 s, hasta salir de pantalla. Sin probar en un teléfono real y sin oír el sonido.
- **Pruebas:** build, pruebas automáticas y navegador de MIKE&MONEY (25 pasan, 2 no aplican fuera del móvil).
- **Revertir:** deshacer el commit de MM57.

### MM58 · MIKE&MONEY, peligro y armas (30/12/2026, sin publicar, aparte de MM57)

- **Antes:** el Fajo era la mejor arma para casi todo, los sucesos caían siempre en el mismo segundo y en el mismo orden, no se podían cambiar las cartas y quien ya había ganado no tenía nada más difícil.
- **Armas:** el Fajo crece menos. La Cadena rompe los disparos que la tocan; los Guardaespaldas paran un golpe cada 14 a 6 segundos; la Impresora atrae a los zombis de a pie; las Monedas pegan un 18 % más en cada rebote; el Maletín hace cuatro veces más daño a los jefes. Las cartas lo dicen.
- **Sucesos:** el primero no cambia; los demás se mueven hasta 8 segundos y pueden cambiarse el sitio con el de al lado. El jefe de mitad se mueve hasta 12 segundos.
- **OTRAS CARTAS:** dos veces por partida, sin repetir las tres que se veían (tecla R).
- **JALEO:** al limpiar una ciudad se abre el nivel 2, y ganar abre el siguiente, hasta 5: más gente, con prisa, jefes cabreados, golpes que duelen. Cada nivel paga un 25 % más. Los récords solo se guardan en el normal.
- **Pekín:** el daño sube de 0,66 a 0,76 porque las armas nuevas lo dejaban más fácil que Madrid para el robot torpe.
- **Medido con robots, no con personas:** robot torpe, Madrid gana 11 de 18 y Pekín 5 de 18 (antes, 8 y 2 de 12). Robot que se anticipa: gana siempre en el normal; en Pekín con JALEO 5 ganaba 7 de 12, medido antes de subir el daño.
- **Pruebas:** `tests/mike.test.ts` (cuatro nuevas) y `tests/e2e/mike.spec.ts` (cartas y JALEO). Sin probar en un teléfono real.
- **Riesgos:** los números son de Claude y faltan partidas de personas. Se guarda una clave nueva en el navegador, `danz-mike-money-jaleo-v1`.
- **Revertir:** deshacer el commit de MM58.

- **G12 · 12/12/2026 · Groove Ninja: gráficos, Scratch comprensible y Destrucción nueva.** Estado: implementado en rama `claude/project-thread-ps90fd`, pruebas internas y de navegador en verde; pendiente de prueba del propietario en el móvil. Detalle en `docs/GROOVE_NINJA_2026-11-12.md` (revisión 12/12).
- **G13 · 13/12/2026 · Groove Ninja al estilo de los juegos de cortes y Scratch como tapete de baile.** Petición: «fíjate en Fruit Ninja», sin neones ni mezclar con el pinball; girar el plato en el móvil no funciona. Estado: implementado en `claude/project-thread-ps90fd` (PR 153), `npm test` y Playwright de Groove en verde; pendiente de prueba del propietario en el móvil. Detalle en `docs/GROOVE_NINJA_2026-11-12.md`.
- **G14 · 13/12/2026 · Vinyl Cut en motor 3D real (Three.js).** Petición: «se sigue viendo un poco cutre… llévalo más allá»; el propietario eligió la opción 2 (motor 3D). Estado: implementado en `claude/project-thread-ps90fd` (PR 153); `npm test`, build y Playwright de Groove; pendiente de prueba en el móvil (rendimiento real sin medir). Siguiente paso: si gusta, llevar Scratch Session al mismo motor.
- **G15 · 13/12/2026 · Groove Ninja: vuelta a fondo (programada a las 11:00).** Petición: «continúa mejorando todo lo que veas posible… sin mergear». Hecho: destello de katana en cada corte 3D, vidas como cinco vinilos con X roja al perderlas, borde rojo breve al perder vida (y sacudida de cámara salvo efectos suaves), polvo cálido en la luz de la cabina (solo GPU) y, en Scratch, la marca que debías pulsar se pone roja y tiembla al fallar. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G16 · 14/12/2026 · Groove Ninja: resultado final en 3D.** Petición: el propietario eligió «Resultado final en 3D» entre las propuestas. Hecho: medalla como vinilo 3D de oro, plata o bronce que entra girando y sigue girando, con el texto debajo. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G17 · 15/12/2026 · Groove Ninja: Destrucción en el motor 3D.** Petición: «Me gusta, sigamos» tras el resultado 3D; se toma la siguiente propuesta pendiente. Hecho: discos, dorados, blindados y altavoces en 3D con roturas en dos mitades y esquirlas; armas, efectos y menú sin cambios. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G18 · 15/12/2026 · Groove Ninja: calidad automática y vista horizontal.** Petición: «Sigamos». Hecho: el 3D se aligera solo si el móvil va por debajo de 25 fps; resultado en horizontal sin solapes y plata más clara. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G19 · 15/12/2026 · Groove Ninja: revisión de un experto simulado.** Petición: «preséntalo ante un analista experto externo simulado». Hecho: textos de ayuda más grandes y con contorno, vidas más grandes, sin milisegundos en el juicio de Scratch, velo de pausa más oscuro y «SESIÓN COMPLETA» al acabar Destrucción. Propuestas mayores pendientes de aprobación (Destrucción sin neón, menos texto en Scratch). Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G20 · 15/12/2026 · Destrucción sin neón.** Petición: decisión «Sí, estilo cálido de Groove». Hecho: escenario recoloreado a ámbar y madera, fondo, temporizador, combo, marco de fiebre, popups y blindajes en tonos cálidos; Bláster ámbar, Cañón cobre y Rayo rojo. El menú (hilo de menús) no se ha tocado salvo su imagen. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G21 · 15/12/2026 · Groove Ninja: pulido final.** Petición: «Sigamos». Hecho: menos texto en Scratch, récord anterior en el resultado («¡NUEVO RÉCORD! · ANTES…», «¡PRIMER RÉCORD!» o lo que faltó) y columna derecha en horizontal sin hueco, con armas más grandes. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G22 · 15/12/2026 · Groove Ninja: revisión gráfica experta.** Petición: «Ha visto el agente experto la parte gráfica?» y «Si». Hecho: revisión solo gráfica con secuencias de fotogramas; las mitades se separan de golpe, destello de corte fino (antes velaba el disco), textos de puntuación en latón con «pop», PAUSAR en madera oscura sin flecha desbordada, marca Split en latón, resultado sin barra de modo, «MUDO». Propuestas mayores pendientes (estela, pausa de impacto, esquirlas curvas, HUD con menos tipografías). Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G23 · 15/12/2026 · Groove Ninja: impacto del corte y HUD.** Petición: «Haz esas dos que no has hecho». Hecho: estela ámbar/cobre/latón, micropausa visual de 45 ms en las piezas, temblor del tablero al cortar, esquirlas curvas de vinilo y papel de etiqueta que se van antes, dos tipografías, marcador en placa de latón y botones sin flechas de enlace (siguen para lectores de pantalla). La micropausa no para el reloj del juego para no desincronizar la música. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G24 · 15/12/2026 · Groove Ninja: últimos detalles gráficos.** Petición: «Sigamos». Hecho: flechas de Scratch en esmalte cálido (ámbar, ladrillo, crema, oliva) con canto de latón; juicios PERFECTO/BIEN en latón y crema; sin «TU SESIÓN» pegado a la medalla. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G25 · 15/12/2026 · Groove Ninja: discos sin solaparse y etiquetas discretas.** Petición: «Hazlo». Hecho: la pareja estrecha sale con 124 de separación (antes 96, los discos se montaban) y el acople rojo nace en el lado libre; las etiquetas pasan a plaquitas de latón y en los discos normales solo muestran el número del teclado. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G26 · 15/12/2026 · Groove Ninja: revisión de errores.** Petición: «Sigamos». Hecho (4 fallos reales corregidos): al volver de Destrucción, Vinyl Cut se quedaba sin discos visibles (el 3D se reconstruye ahora); en Scratch un trazo largo contaba como varios gestos y podía romper la racha (mismo sentido solo cuenta otra vez tras 200 ms); el límite de 12 marcas en el tablero recreaba mallas cada fotograma; en Destrucción con movimiento reducido el efecto del disparo (rayo, textos) no desaparecía. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G27 · 16/12/2026 · Groove Ninja: discos abombados.** Petición: «Se ve abombado» (captura de Vinyl Cut). Hecho: los discos 3D eran gruesos (canto 4,2 + bisel de 2 para radio 56), se inclinaban hasta 24° y la etiqueta tenía un brillo blanco en una esquina; parecían pastillas abombadas. Ahora el canto mide 1,6 con bisel mínimo, la inclinación máxima baja a unos 15° y la etiqueta es papel plano de un solo color. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G28 · 19/12/2026 · Groove Ninja: el tablero sigue abombado.** Petición: «Yo lo veo igual». Hecho: la causa principal era el fondo de madera `dojo-board.webp`: sus tablas se abrían en abanico (≈14 % más anchas abajo) y tenía foco central con esquinas oscuras, como una superficie curva. Nuevo `dojo-board-flat.webp` con las tablas rectas y la luz igualada; el viñeteado del tablero baja de b0 a 66 y empieza más lejos del centro. El viejo queda en el repo, fuera del precache. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G29 · 19/12/2026 · Groove Ninja: pasada visual con el tablero plano.** Petición: «Sigamos». Hecho: quitados los últimos colores neón de Groove (cartel EN ORDEN y marcas de secuencia lima → latón, luces de las fases 2 y 3 azul y rosa → ámbar y cobre, marco FEVER rosa → ámbar, píldora de CALENTAMIENTO lima → madera y latón); en Scratch los textos BIEN/PERFECTO ya no suben hasta tapar el nombre de la frase; los discos negros que reflejaban entera la luz del estudio y se veían blanquecinos ahora solo muestran un brillo suave (barniz 0,75 → 0,15, especular y reflejo bajados; los dorados no cambian). Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G30 · 20/12/2026 · Groove Ninja: vuelta a fondo con experto simulado.** Petición: «continua mejorando todo lo que veas posible… Exponlo ante el experto en videojuegos». Revisión: Claridad 6 · Feel 6 · Arte y VFX 5 · UI/HUD 4 · Coherencia 5 · Global 5,5 (informe en project files, `groove-ninja/revision-experta-2026-12-20.md`). Hecho sin cambiar reglas: discos casi sin bamboleo (inclinación fija −0,1 rad ± 0,04) y brillo anisótropo y barniz más bajos; luces frías del estudio a cálidas; colores de armas a ámbar, cobre y latón; aro de PERFECTO en latón; confeti de Scratch con el esmalte de cada flecha; luces del suelo de Scratch en ámbar; las marcas de Scratch siguen en el suelo entre frases; un solo juicio en Scratch (sin BIEN repetido) y textos de abajo solo en el calentamiento; «DESLIZA PARA CORTAR» se oculta tras 3 cortes; mitades con la rotura en gris cálido y más trozos de etiqueta; en el modo sin 3D las manchas de color pasan a esquirlas; Destrucción sin el BOOM que tapaba los puntos. Pendiente de aprobación: etiquetas en paleta cálida, partitura continua en Scratch, puntos por flecha, zona de corte hasta abajo, dirección de arte (miniatura, tipografía, horizontal ancho). Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G31 · 20/12/2026 · Groove Ninja: plan del experto para llegar a 8–9.** Petición: «Haz todo lo que dice el experto, pregúntale qué hacer para convertirlo en un juego de 8–9 como mínimo y hazlo. También el apartado gráfico». Plan en project files (`groove-ninja/plan-8-9-experto.md`). Hecho: etiquetas en mostaza, ladrillo, crema y oliva (3D, sprites y Destrucción) y panel sin restos rosa/lila; se corta hasta el borde inferior; cortes AL BEAT (±80 ms) valen ×1,5; Scratch puntúa cada flecha (100 PERFECTO, 50 BIEN) más un bonus de frase y la siguiente frase ya sube mientras acaba la actual; sonido de impacto en capas (crujido, golpe, zip) con tono que sube con el combo, campanita en PERFECTO/AL BEAT, acorde en multicorte, golpe de metales al subir multiplicador y aguja arrastrada al fallar; final DROP en los últimos 10 s (oleadas de 3, sin bafles, puntos ×2, sin perder vidas); resultado con cuenta animada, precisión, mejor combo, % AL BEAT o perfectos y el siguiente reto; tipografía única Anton (OFL, ya en el proyecto); franja de fase fina con marcas y las vidas arriba; plaquitas 1–4 solo si se usa teclado; rotura en zigzag y 24 esquirlas; marcador que rebota y puntos que vuelan hacia él; bombillas al beat en la fase 3 y el DROP. Medallas de Scratch recalibradas a 32.000 / 18.000 / 7.000 por la puntuación por flecha. No hecho: barra de energía en lugar de vidas en Scratch y ocultar el selector de armas durante la partida (las armas deben verse y se cambian jugando). Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G32 · 20/12/2026 · Groove Ninja: cuarta revisión del experto (7,5) y sus seis puntos.** Misma petición que G31. Hecho: texto de ayuda al día (AL BEAT, puntos por flecha, DROP); sonido también en los BIEN de Scratch; en el DROP de Scratch una flecha perdida o una secuencia caducada solo rompen la racha y la frase vale doble; los puntos vuelan al marcador real; resultado sin datos repetidos (Scratch muestra frases completas y el reto se oculta si hay récord); MULTICORTE ya no tapa el +N; vibración en móvil (toque corto por corte, más firme en PERFECTO/AL BEAT, doble en fallo; apagada con efectos suaves); AL BEAT ×1,5 solo en el ensayo de 120 BPM, porque los temas reales tienen un BPM aproximado (el resultado muestra dorados en su lugar); comprobado que el 3D y el tablero ocupan exactamente el mismo rectángulo en vertical y horizontal (sin desfase); mientras juegas, una sola franja: marcador, combo y tiempo en una fila con SALIR como ✕, armas compactas sin subtítulo (siguen visibles y se cambian jugando), unos 60 px más de tablero; 3D con sombra de contacto bajo cada disco y focos cálidos que se mueven con el pulso desde la fase 2 (más fuertes en el DROP); Destrucción con Anton, marco de madera y latón, temporizador de latón y cifras doradas, sin tocar la maqueta del ArcadeMenu. El rótulo BOOM de la pantalla LED es parte del fondo aprobado y se mantiene. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G33 · 20/12/2026 · Groove Ninja: quinta revisión del experto (7,5 rozando 8).** Misma petición que G31. Hecho: en horizontal también SALIR como ✕ y armas sin subtítulo mientras juegas; el resultado oculta marcador, combo, FLOW y armas (los números están en la tarjeta) y el título sube con la medalla (¡SESIÓN DE ORO!, GRAN SESIÓN.); la medalla 3D brilla en su metal en lugar de verse marrón; MULTICORTE ×N +bonus es el único aviso del multicorte; FEVER ×4 se oculta en el DROP; la franja de ayuda de Scratch desaparece tras la primera frase; el bonus de frase ya no tapa el PREPÁRATE; sombra de contacto más pequeña y suave; DROP con tinte ámbar al pulso y rótulo DROP · ×2 más grande; aros de latón de Scratch más luminosos; Destrucción con botones de madera y latón, PUNTUACIÓN, «1 seguido» y el aviso de impacto en Anton. No hecho: agrandar el marco de Destrucción en vertical (lo limita el ancho del móvil y estirarlo deformaría el escenario aprobado) y sustituir la vibración en iPhone (Safari no la permite; pendiente de decidir tras probar en el móvil). Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar.
- **G34 · 24/12/2026 · Groove Ninja: el modo principal, rehecho en 3D.** Petición: «rehazme Groove ninja el modo principal», con LA FUGA de Jack como listón visual. Interpretación: modo principal = VINYL CUT. Hecho en `claude/project-thread-mr4nd9`: escena 3D a pantalla completa con la paleta de la portada aprobada (`src/arcade/groovenight/`), una noche de seis temas con dos jefes (EL RALLADO y EL MÁSTER DE ORO), mejora a elegir entre temas, la pista de baile como barra de vida, botón DROP y música sintetizada que gana capas con el multiplicador. El Vinyl Cut anterior sigue entero como **ARCADE RETRO** (mismas reglas y récords). Scratch Session y Destrucción no cambian. Récord local propio, sin DANZPOINTS. Pendiente: aprobación del propietario y prueba en móvil real (fluidez, tacto y sonido).
- **G35 · 30/12/2026 · Groove Ninja, bloque 1 de 5: arreglos y clasificación justa.** Petición: examen del equipo completo y, en la tarjeta, «Todo, bloque a bloque» (enseñar cada bloque antes de publicar). Hecho: los discos salen por un carril central igual de ancho en vertical y horizontal; mismos puntos con cualquier música (AL BEAT queda como efecto); con teclado hay que elegir lado y fallar cuesta el combo y medio segundo; en pausa no se gasta el DROP ni se eligen mejoras; efectos suaves, vibración y retraso del sonido en los ajustes de la portada, en la pausa y en Arcade Retro (`GrooveSettings.tsx`); aviso al momento si el tema no suena; en Retro y Scratch, discos y flechas redondos en vertical, letra de 11 px o más y botones de 44 px. Los récords anteriores se conservan, aunque con temas DANZ se consiguieron con algo más de puntos por corte. Pendiente: visto bueno del propietario. Siguen: 2 Scratch con plato, 3 sonido de club, 4 noches que no se repiten, 5 Retro con sentido.
- **G36 · 30/12/2026 · Groove Ninja, bloque 2 de 5: Scratch de verdad.** Motor nuevo con semilla (`src/arcade/scratchnight/engine.ts`): el disco sigue al dedo y cuenta el momento en que la mano ARRANCA; las largas piden no parar; cuatro temas con frases distintas en cada partida; fallar vacía la pista y girar sin parar o hacer vaivén no gana (probado con 6 semillas). Misma sala, público, DROP, ajustes y pausa que Vinyl Cut (`plate3d.ts`, `ScratchNight.tsx`, opción `deck` de `stage3d.ts`) y sonido de aguja sintetizado. Récord local aparte (`danz-groove-plate-v1-…`); el del Scratch anterior no se compara. Cartel del modo: escena real del juego. El Scratch de flechas ya no se puede abrir; su código sale con el bloque 5 (Retro). Sin probar en móvil físico: tacto, sonido y rendimiento.
- **G37 · 30/12/2026 · Groove Ninja, bloque 3 de 5: que suene a club.** `groovenight/audio.ts`: estéreo (charles, acordes, arpegio, eco y cada corte en su lado), la música empuja más con cada multiplicador (medido con render sin conexión: de −26,6 dB en ×1 a −20 dB en ×5 y −18,3 dB en el DROP; antes −25,3 dB siempre y en mono), redoble que sube desde el 60 % del DROP, silencio de una décima antes del golpe y un tema propio para cada jefe. Volumen de música y de efectos por separado en portada, pausa y Arcade Retro (`GrooveSettings.tsx`, preferencias `music` y `sounds`). La base sigue el tempo de la partida cuando un tema DANZ no puede sonar. Límite conocido: el iPhone no deja bajar por web el volumen de los temas DANZ; ahí el control solo los calla en 0. Sin escuchar en móvil físico.
- **G38 · 30/12/2026 · Groove Ninja, bloque 4 de 5: noches que no se repiten.** Cada noche sale de una semilla: segundo tema entre tres, dos temas de cuatro para la segunda mitad en cualquier orden, jefe de mitad (EL RALLADO o LA BOLA) y jefe final (EL MÁSTER DE ORO o EL ALTAVOZ, que pide dos tajos seguidos), cada jefe con cara y música propias. **NOCHE DE HOY:** los mismos lanzamientos, temas y jefes para todos según la fecha de Madrid (lo que se lanza no depende de cómo se juegue; solo cambian las bebidas y dorados que añaden las mejoras), entra en «Retos de hoy» y tiene clasificación diaria. **NOCHE DIFÍCIL:** se abre al cerrar una noche; más densa, puntos ×1,5 y tabla propia. **Cinco parejas de mejoras** (ONDA EXPANSIVA, PULSO DE ORO, AFTER, LA FAMILIA, RESACA), avisadas en la tienda. Simulación de 120 noches por nivel, no con personas: bueno cierra el 49 % (antes 43 %), normal 28 % (15 %), flojo 0 %; difícil 11 %, 3 % y 0 %. **Base de datos:** `20261230223000_groove_night_boards.sql` añade dos filas a `danz_private.arcade_boards`; **aplicada el 31/12/2026** en «danzcollectiveapp Project» con el permiso del propietario y comprobada; no figura en `schema_migrations`, no repetirla. Nombres, frases y números elegidos por Claude. Sin probar: móvil real, sonido oído por una persona y fluidez. Revertir: revertir el PR; los récords guardados se conservan.
- **G39 · 30/12/2026 · Groove Ninja, bloque 5 de 5: Retro con sentido.** Tres armas para tres maneras de jugar: KATANA (el multicorte paga el triple y ahora crece con el combo), DOBLE FILO (mucho más alcance sin más peligro de acople) y AGUJA (por el centro paga más del doble). Medallas nuevas: 40.000, 95.000 y 160.000 (antes 1.500, 4.000 y 8.000; cualquiera sacaba oro). El multiplicador sube cada ocho aciertos y las oleadas aprietan más desde el segundo 20. AL BEAT se avisa pero no da puntos, igual que en Vinyl Cut. Simulación de 150 partidas por arma y nivel, no con personas: al de puntería fina le conviene la aguja (79 % de oros), al medio la katana (35 %) y al torpe el doble filo (0 %). Letra mínima de 12 px en móvil vertical y tumbado. Los discos salen redondos en las capturas a 320, 390 y 844 px. **Quitado** el Scratch de flechas entero (reglas, práctica guiada, tapete 3D, estilos y pruebas); los récords viejos del Retro se conservan. Números y textos elegidos por Claude. Sin probar: móvil real. **Sin publicar.**

### SE-AUDIT: revisión móvil del SEIS (2026-12-13)
- **Petición:** "Sigamos": revisión a fondo en móvil (pantallas pequeñas, manos grandes, rendimiento).
- **Hecho:**
  - Cabecera a 360 y 320 px: lema oculto y botones más pequeños, sin desbordes.
  - Manos de más de 12 cartas: se deslizan en horizontal, el solape se calcula según el número de cartas, la rotación se limita y se centra sola en la primera carta jugable. Auditoría con manos de 27 cartas a 360×640, 320×568, 844×390 y 390×844: 0 cartas jugables inalcanzables.
  - Pantalla final desplazable para que no se corte; fiesta del SEIS y gallo ocultos al terminar.
  - Limpieza del temporizador de pulsación larga al salir.
  - Rendimiento con CPU ×4 en Chromium sin pantalla: p50 16,7 ms, p95 66–83 ms, sin regresión clara. No es un teléfono físico.
- **Pruebas:** `npm test` 381/381, `npm run build` OK, Playwright SEIS 12/12.
- **Pendiente:** probar en un móvil real (música, vibración, compartir).

### SE-TOYS: últimas propuestas de la revisión (2026-12-13)
- **Petición:** "Sigamos": terminar lo que quedaba del documento de revisión.
- **Hecho:**
  - Reloj de turno opcional (10 s) en pasa el móvil, `danz-seis-clock-v1`. Empieza cuando la persona ve sus cartas y se reinicia tras una pausa. Al acabarse: en juego roba, en el SEIS se lo calla (gallo) y en otras elecciones decide la IA. Avisa con un tic en los 3 últimos segundos.
  - Grito del SEIS personalizable en ESTILO, `danz-seis-shout-v1`. Hay 6 frases, desbloqueadas por victorias, SEIS perfecto y logros. Sale en la fiesta del SEIS y en el botón de cantar.
  - Juguetes en el tapete: vinilo con scratch, vaso que tintinea y bola de discoteca. Solo hacen sonido y animación, nunca tocan la partida. Se ocultan en pantallas de menos de 700 px de alto.
  - Especiales holográficos: más o menos 1 de cada 6 especiales sale con brillo; es solo estético y cambia en cada partida.
  - Nada de esto se aplica a la partida con premio ni a su repetición en el servidor.
- **Pruebas:** `npm test` 382/382, build correcto, Playwright SEIS 12/12. Con un script de navegador se comprobó que el reloj pasa el turno al llegar a 0 (390×844, 360×740, 320×568).
- **Pendiente:** probar sonidos y juguetes en un móvil real.

### SE-LOBBY, SE-A11Y y SE-LEARN (2026-12-13)
- **Petición:** «Haz las otras dos y después fusiona» (accesibilidad y tutorial jugable). El hilo de menús pidió además pasar el menú previo del SEIS al `ArcadeLobby` común (PR 155, ya en main).
- **Menú:** el SEIS usa `ArcadeLobby`. La portada muestra JUGAR AHORA con la última configuración y el botón CAMBIAR abre un panel con los modos (Contra la IA, Pasa el móvil, Aprende con Yeppo, Reto del día) y todos los ajustes: rivales, nivel, premio, jugadores, parejas, reloj, reglas de casa, duración, estilo y logros. No se tocó `ArcadeMenu` ni la portada.
- **Accesibilidad:**
  - axe-core en el menú, el panel, la mesa, la pantalla de pasa el móvil y la mano: 0 fallos. Quedan comprobaciones de contraste sin resolver por los degradados, que se revisaron a ojo en las capturas.
  - Texto mínimo de 11 a 12 px en rivales, estado y color de la mesa.
  - Roles correctos en la mano y en los abanicos de cartas.
  - El aviso del turno se anuncia al lector de pantalla.
  - Foco visible en cartas y juguetes.
  - Movimiento reducido también en los juguetes.
  - El color de la mesa ya no tapa la guía en pantallas bajas.
  - Los colores ya iban con forma propia (pip), así que no dependen solo del color.
- **Aprende con Yeppo:** es una partida guiada contra 1 rival fácil con la mesa básica. Yeppo da 8 pistas según lo que pasa: jugar, confirmar, robar, especiales, cambio de color, turno del rival, dos cartas y el SEIS. Cada pista se retira al hacerla. Es el modo por defecto para quien no ha jugado nunca, y la presentación de diapositivas sigue en el botón «?».
- **Pruebas:** `npm test` 382/382, build correcto, Playwright SEIS 12/12 y biblioteca ARCADANZ. Una partida guiada completa jugada por script terminó en victoria, con las 7 pistas vistas.

### SE-VUELTA: vuelta a fondo programada (2026-12-13, 11:00, sin fusionar)
- **Petición:** «continua mejorando todo lo que veas posible… déjame para aprobar las propuestas… sin mergear nada».
- **Prueba de estrés:** 3.000 partidas automáticas (solitario, pasa el móvil y parejas, con todas las combinaciones de reglas de casa). Ninguna se bloquea, ninguna acción se rechaza y no se duplica ninguna carta. Se añade `tests/seis-fuzz.test.ts`, con 210 mesas en cada `npm test`.
- **Hallazgo:** «Barra libre» no acortaba las partidas, las alargaba: la mediana pasaba de 49 a 97 turnos y algunas llegaban al tope de 500. Ahora roba como mucho 6 cartas (antes 12) y el texto dice «partidas más largas y más crueles». Con 6, la mediana es de 80 turnos. Pendiente de aprobación de la persona.
- **Fallo corregido:** cuando un rival de la IA tenía que descartar, sus cartas se veían un instante en la zona de elección y tu mano desaparecía. Ahora solo se muestran cuando te toca a ti.
- **Menú:** recuerda la última configuración (modo, rivales, nivel, premio, duración, jugadores, nombres y parejas) en `danz-seis-setup-v1`. «Aprende con Yeppo» no se recuerda.
- **Final de partida:** botones REVANCHA (o «Revancha · misma gente» o «Repetir el reto») y CAMBIAR MESA. Si la revancha con premio no se puede preparar, vuelve al menú con el aviso.
- **Estadísticas** en el panel (`danz-seis-stats-v1`): partidas, victorias y porcentaje, mejor racha, victoria más rápida, SEIS cantados, especiales jugadas, cartas robadas y mesas en pasa el móvil.
- **Pulido:** las pantallas superpuestas quedan por encima de los juguetes, los bocadillos y la onda de color, y el botón principal de esas pantallas destaca en lima.
- **Pruebas:** `npm test` 383/383, build correcto, Playwright SEIS y biblioteca 33/33. Una partida completa por script con revancha, sin errores en la consola.

### CO-2: DANZ Collecta 2.0 (2026-12-19, rama `claude/project-thread-522408`, sin fusionar)
- **Petición:** «En el danzcollecta está de locos… dale una vuelta, revisa los juegos similares del sector y sácame una batería de propuestas» y, tras ver las 16 propuestas, «Hazlas».
- **Arena (motor):** siete pistas simétricas con mecánica propia (Pista principal, Almacén con cintas, Cabina DJ con anillo que cambia de sentido, Barra mojada que resbala, Taquillas que teletransportan, Backstage con puertas cada 4 s, Escenario con focos que caen tras aviso). Rotación por ronda o pista fija.
- **Mejoras nuevas:** zapatillas, patada, guante (lanzar disco), mando (detonar) y la maldición «resaca» (mandos al revés, pies de plomo, se te caen los discos u onda corta), que se pasa al rival por contacto.
- **Muerte súbita:** en los últimos 15 s la limpieza cierra la pista en espiral por parejas simétricas. **Revancha:** quien cae lanza discos desde la grada 10 s; si el otro cae, vuelve a pista (una vez por ronda).
- **Reglas a medida:** rondas 1/3/5, 60/90/120 s, mejoras todas/clásicas/ninguna, muerte súbita y revancha. Las reglas clásicas siguen siendo el valor por defecto del motor; el menú propone las nuevas.
- **Contra la máquina:** tres dificultades (Becario, Encargado, Jefe de sala). El bot planifica el resbalón, evita taquillas y puertas cerradas, ve venir el cierre, usa el mando y juega desde la grada.
- **Turno de noche:** 20 noches en 5 locales con un jefe que empieza con mejoras; 3 estrellas por noche (ganar, sin perder ronda, cajas). **Reto diario:** pista, semilla y rival iguales todo el día; mejor tiempo local.
- **Look:** seis personajes (Seguridad, Yeppo y cuatro nuevos dibujados por código: Camarera, DJ, Técnico de luces, Relaciones públicas), seis colores y tres bailes de victoria. **Editor:** pista propia con código para compartir (p. ej. `DZ-3-CF`).
- **Sensación:** bucle de club sintetizado (Web Audio, sin archivos) que acelera con el cierre, efectos, rótulos flotantes, vibración de cámara al caer y zoom al ganador; estadísticas al final (discos, cajas, mejoras, cadena, vueltas desde la grada). Respeta movimiento reducido.
- **Persecución:** cuatro mapas (Club, Ropero con cortinas, Cocina con puertas de vaivén, Parking con túnel), objetos (cono, pase VIP, foco) y la variante «Marrón caliente».
- **Menú:** se conserva el lobby aprobado; se añaden los modos Turno de noche y Reto diario y las secciones Pista/Mapa, Reglas, Look y Mandos en «Modo y ajustes».
- **No hecho:** 4 jugadores (en un móvil con un jugador en cada extremo no caben cuatro mandos; necesita tablet o mandos físicos) y la voz de presentador (se usan rótulos en pantalla). Quedan en `BANCO_DE_IDEAS.md`.
- **Pruebas:** `npm test` (incluye 14 nuevas de pistas y 6 de mapas de Persecución), build correcto y Playwright de Collecta, biblioteca y solitario en móvil, tablet y escritorio. Sin prueba en dispositivo físico ni medición de FPS real.
- **Variedad de mapas (19/12, «Los mapas son TODOS el mismo no? Dale variedad»):** cada pista tiene ya su propio plano en vez de la rejilla de altavoces común: Almacén con estanterías largas, Cabina con pista abierta y mesa de DJ alargada, Barra con una barra que parte el local y mesas altas, Taquillas con pasillos de taquillas, Backstage con muros y puertas, Escenario con torres de truss en diagonal. La Pista principal conserva la rejilla original. Cada una tiene suelo, muro exterior, piezas fijas y cajas rompibles propias (cajas de cartón, cajas de cerveza, bolsas de deporte, amplis). Todos los planos son simétricos, conectados y dejan libres las salidas. El editor de pista propia elige plano y el código lo incluye (`DZ-3-CF-4`; los códigos antiguos cargan la pista principal). Persecución: cada mapa tiene su suelo (moqueta, azulejo de cocina, asfalto con plazas pintadas) y sus rótulos.
- **Crew ajustada a los planos:** no espera encima de cintas ni del anillo, calcula el tiempo real del resbalón y no suelta discos a mitad de resbalón. En simulación (40 partidas por pista contra un rival quieto) no muere por sus propios discos en seis pistas y 3 de 40 en Escenario. Objetivos de cajas de Almacén y Backstage en la campaña bajados para que sigan siendo alcanzables.
- **Revisión a fondo (20/12, «continúa mejorando todo lo que veas posible»):** cada disco marca en su color las casillas que alcanzará durante sus últimos 0,7 s (no en discos de mando ni en discos deslizando); vibración corta en Android al caer, coger mejora, volver de la grada y en Persecución al pillar (se puede quitar en Reglas; nunca con movimiento reducido); un ritmo distinto por pista y por mapa (tempo, bajo, melodía y charles); botón para compartir el resultado del reto diario (hoja del sistema o copiar); el suelo, muros y piezas fijas se dibujan una vez por ronda y solo se redibujan cajas y vallas al cambiar, para ir más ligero en móviles lentos. Propuestas que necesitan aprobación en el documento de revisión enlazado en el hilo.
- **Propuestas aprobadas («Sigamos», 20/12):** desbloqueables con estrellas de la campaña (Limpieza 15★, El Promotor 40★, colores Plata 5★ y Oro 25★, bailes Palmas 10★ y Paso lunar 30★; todo lo anterior sigue libre); ayuda de la casa opcional tras 3 derrotas en una noche (3 discos y zapatillas para P1, sin quitar estrellas); veto de una pista por jugador en la rotación del duelo; Persecución al mejor de 3, donde quien pierde una ronda recarga el sprint en 1,8 s en vez de 3 s (versión sencilla de «mejora entre rondas», sin pantalla de elección); Primera noche guiada en 5 pasos (moverse, soltar disco, apartarse, coger mejora, ganar) con la crew quieta hasta el último paso y ronda de 120 s. Pendiente de decisión: clasificación entre amigos (necesita Supabase) y 4 jugadores en tablet.
- **Hasta 4 en pista («Adelante», 20/12):** el motor de Arena admite 2, 3 o 4 jugadores (salidas en las cuatro esquinas; si dos van a la misma casilla, ninguno entra; la maldición pasa entre cualquier pareja; la revancha solo existe a dos; con 3 o más gana el último en pie o, al acabar el tiempo, el que más ha cobrado). En Reglas → «Jugadores en pista» se añade 1 o 2 de la crew (Crew 3 cian, Crew 4 naranja) que juegan con el bot. Los mandos humanos siguen siendo P1 y P2; 4 humanos a la vez en tablet no está hecho. Funciona también en móvil. Probado: npm test 463/463, build y Playwright de Collecta 93/93; captura en tablet sin errores. Sin prueba en dispositivo físico.
- **Clasificación entre amigos (aprobada «Sí, aplícala», 20/12):** en Reto diario → HOY aparece «Crews»: escribes un alias, aceptas el aviso y creas una crew (código de 6 letras) o entras con el de un amigo. La tabla muestra el mejor reto ganado de hoy de cada miembro (tiempo, estrellas, intentos). Solo se sube un reto ganado y solo si estás en una crew. Servidor: `supabase/migrations/20261220120000_collecta_daily_crews.sql` (tablas en danz_private sin acceso directo, funciones para miembros con cuenta; 20 por crew, 5 crews por persona, 3 creadas; resultados borrados a los 8 días; crews vacías o sin actividad 60 días se borran). Estado de la aplicación en Supabase: ver PR. Probado: npm test 466/466, build y Playwright (crews en móvil, tablet y escritorio; solitario y biblioteca 36/36). Sin prueba con cuentas reales.

### CO-3D: DANZ Collecta en 3D (2026-12-24, rama `claude/project-thread-522408`, sin fusionar)

- **Antes:** pista 2D que en vertical ocupaba cerca de un tercio de la pantalla, personajes muy pequeños y Persecución casi vacía.
- **Ahora:** Arena, solitario y Persecución se dibujan en 3D con el estilo de la portada (tinta negra, luz de club). En vertical la pista se gira y llena el hueco entre los mandos; en solitario la cámara sigue a P1; en Persecución encuadra a los dos. Las 7 pistas y los 4 mapas tienen suelo, piezas, cajas y luces propias, con público y escenario.
- **Sin cambios:** portada, modos, rutas, reglas, colisiones y mandos opuestos. Al girarse la pista, cada mando sigue la vista de su jugador (mismo reparto que ya se usaba en apaisado).
- **Respaldo:** sin WebGL, o si se pierde el contexto gráfico, se abre la pista 2D anterior, que se conserva. Cada versión se descarga solo si hace falta.
- **Código:** `src/arcade/collecta3d/`, `arena/loadStage.ts`, `chase/loadStage.ts`, `arena/looks.ts`.
- **Comprobado en navegador:** lógica 542/542, Collecta 87/87 (escritorio, tableta y móvil emulados), sin conexión 4/4.
- **Por comprobar:** fluidez, temperatura y lectura en móviles físicos. Marcador de crews: la migración de Supabase sigue sin aplicar.
- **Tras la revisión por especialidades (24/12):** personajes 3D en LOOK y en la ficha de partida (el ganador celebra), miniaturas de modos sacadas del juego 3D y ajuste «Imagen del juego: 3D / ARCADE RETRO» (la pista 2D anterior; mismas reglas).
- **Corregido:** en 9 de 60 retos diarios no había cajas suficientes para la tercera estrella sin perder ronda. La meta depende ahora de la pista y Almacén pasa de 4 a 8 cajas (cambia su trazado también en campaña). La ayuda dice las rondas reales de la partida y ya no repite el título.
- **Jefes de Turno de noche (24/12):** cinco cuerpos 3D, entrada con primer plano y un truco propio cada uno, siempre con 1,3 s de aviso en el suelo: Paco (catenaria), La Carretillera (barre tu fila), El Barman (copas que invierten los mandos), La Road Manager (dos discos a tu lado) y El Promotor (todos). También en arcade retro, con dibujo plano. Código en `arena/boss.ts`.
- **Corregido con los jefes:** la crew difícil se dejaba encerrar en Almacén en la primera jugada; y la noche elegida podía perderse al abrir la partida, que empezaba como partida libre.
- **Comprobado:** lógica 551/551 y Collecta 96/96 en navegador emulado. La dificultad solo se ha medido con máquinas, no con personas.
- **Finales de ronda (25/12, pedido por el propietario):** tras un empate llega una ronda de oro de 25 s, sin cajas ni revancha y con la limpieza desde los 10 s (se puede quitar en Reglas); la cámara 3D se cierra con cada anillo de limpieza; y la última caída se repite a cámara lenta con botón SALTAR (no sale con movimiento reducido ni en arcade retro). Código en `arena/replay.ts` y `goldenRound` del motor.
- **Comprobado (25/12):** lógica 558/558 y Collecta 99/99 en navegador emulado. En simulación la ronda de oro se resuelve casi siempre; en Cabina DJ empató la mitad entre máquinas y se repetiría.
- **Persecución contra la máquina (25/12, decisión del coordinador del proyecto, pendiente de que el propietario la pruebe):** en MAPA se elige rival: otra persona o la máquina (Becario, Encargado, Jefe de sala). Solo mando de P1. La máquina respeta las mismas velocidades, no ve a quien lleva el pase VIP y espera un momento tras recibir la factura. Código en `chase/bot.ts`.
- **Regla del tiempo en PASA EL MARRÓN (25/12, decisión del coordinador, pendiente del propietario):** en duelo y contra la máquina gana quien menos tiempo lleve la factura en 60 s. Por capturas la diferencia nunca pasaba de un punto, porque los papeles se turnan. Quien empieza persiguiendo parte con desventaja; ese papel cambia en cada partida. MARRÓN CALIENTE no cambia.
- **Comprobado (25/12):** lógica 564/564 y navegador emulado 108/108. La dificultad está medida con una persona simulada, no con personas.
- **Vista previa de pistas (2026-12-25, sin fusionar):** al elegir pista de Arena o mapa de Persecución, una ventana fija sobre la lista enseña esa pista en 3D con el mismo escenario de la partida. También sale en las noches, en el reto diario y en la pista propia; la rotación va pasando sus pistas. Se descarga al verla, dibuja a 25 fps como máximo, se queda en imagen fija con movimiento reducido, sin GPU o si los fotogramas llegan tarde, y se libera al cerrar el panel. En arcade retro o sin WebGL queda una imagen de la pista. Pendiente: probarla en móvil físico. Para volver atrás basta revertir el PR.
- **Menús nuevos (2026-12-25, elegido por el usuario, sin fusionar):** la entrada pregunta «¿Quién juega?» (YO o DOS) y ofrece seguir donde lo dejaste. Después, una pantalla para el modo y otra para la pista. Las pistas y los mapas se deslizan en un carrusel con la vista 3D en grande. Las reglas se eligen en RÁPIDA, NORMAL o A MI GUSTO, y las siete reglas sueltas quedan dentro de esta última. Sonido, vibración, mandos e imagen 3D o retro pasan a un botón de Ajustes. Antes era una hoja única de 3,8 pantallas. No cambian la portada, las reglas, los mandos ni lo guardado. El menú de los demás juegos solo comparte dos funciones extraídas de `ArcadeLobby` (`menuSurface.ts`), sin cambio de comportamiento.

## DANZPORTER ronda 16, 20/12

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| K30 | Obstáculos 3D invisibles (fallo de PR 152) | Corregido en la rama `claude/project-thread-pvrvjy`, pendiente de aprobar y mergear. |
| K31 | ONDA, rebufo, calado, chispas por nivel | Implementado y probado en navegador; falta prueba en móvil. |
| K32 | RETO DEL DÍA, resumen de carrera, vibración | Implementado y probado en navegador; vibración sin probar en Android real. |


## DANZPORTER v10: pantalla completa y derrape, 24/12

Rama `claude/project-thread-bx5zzi`, pendiente de que el propietario la pruebe en el móvil y la apruebe. No está en producción.

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| K33 | Carrera a pantalla completa con los mandos encima (un jugador, 3D o primera persona) | Implementado y probado en navegador a 390×844, 844×390 y 320×568. DUELO y PISTA COMPLETA conservan el tablero enmarcado. Falta probar en teléfono físico. |
| K34 | Vista trasera (PERSECUCIÓN) por defecto | Implementado. Las preferencias guardadas con RALLY ISOMÉTRICA pasan una sola vez a PERSECUCIÓN; si después se elige RALLY, se respeta. Para revertir: `camera` en `preferences.ts`. |
| K35 | Derrape que compense | Implementado. Girar fuerte sin derrapar resta velocidad (`TYRE_SCRUB`), el derrape se bloquea a un lado y al soltar empuja. Rivales de Crew Race más rápidos (`CREW_PACE.race`); la carrera por copas mantiene su escala. |
| K36 | Cruces de LA CUESTA y EL OCHO: el kart desaparecía bajo la pista de arriba | Corregido: el talud de LA CUESTA se abre como un puente y el tablero se recorta mientras pasas por debajo. |

- **Medido con pilotos simulados** (misma línea por el centro, sin objetos): antes, sin derrapar se ganaban 10 de 14 Crew Race (7 circuitos, dos sentidos). Ahora 2 de 14 sin derrapar y 11 de 14 derrapando. Un piloto perfecto simulado no es una persona: la dificultad hay que confirmarla jugando.
- **Marcas:** no se borran récords, fantasmas ni reto del día. Con la física nueva cambian los tiempos, y las medallas se calculan contra LA CREW con la misma física.
- **Gráficos:** cielo de día y atardecer, asfalto más claro, partículas redondas a la altura de la pista, arcos y carteles por encima de la cámara, rivales translúcidos cuando tapan tu kart. Con movimiento reducido no hay inercia, sacudida ni zoom de cámara.
- **Sin probar:** teléfono físico, FPS y multitáctil real.

## DANZPORTER v11: sello de club, 24/12

Segunda ronda en la misma rama y el mismo PR 171, pedida tras ver LA FUGA («el juego debe verse así»). Pendiente de prueba en móvil y aprobación.

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| K37 | Mismo aspecto 3D que LA FUGA y DANZ Collecta | Implementado en `look3d.ts`: luz de cómic en tres pasos, contorno de tinta, borde crema en los karts, raíl de neón, pista de baldosas que late a 127 BPM y horizonte propio por circuito. Público con las caras recortadas de la crew. |
| K38 | NOCHE DE CLUB por defecto | Implementado. DÍA guardado de antes pasa una sola vez a la noche; si después se elige DÍA, se respeta. Para revertir: `venue` en `preferences.ts`. |
| K39 | VINILOS en Crew Race y DUELO | Implementado. +0,6 % de velocidad punta cada uno, máximo 10; un golpe fuerte, un charco o una onda tiran 3. Se apagan con OBJETOS. No existen en CONTRARRELOJ ni en MODO CARRERA, así que las marcas no cambian. |
| K40 | Presentación de salida y turbo con palabra | Implementado: la cámara gira desde la cara del piloto durante la cuenta atrás. Con movimiento reducido no gira. |
| K41 | Modo retro dentro del juego | El dibujo 2D que ya existía se ofrece como RETRO 2D en AJUSTES > Gráficos. |

- **Balance simulado** con vinilos: 1 de 14 Crew Race sin derrapar y 11 de 14 derrapando.
- **Coste por fotograma** en dos escenas (muelle y vinilo): llamadas de dibujo parecidas (de 366-581 a 409-520) y cerca del doble de triángulos (unos 300.000). FPS en teléfono real sin medir.

**Panel de expertos simulado: sugerencias para después, sin hacer y sin decidir**

- **Arte:** llevar el sello de club al menú, el garaje y la pantalla de resultados, que siguen con el aspecto anterior; podio 3D al terminar.
- **Personajes:** la crew como pilotos seleccionables, con sus caras, en lugar del casco liso.
- **Diseño de juego:** atajos con riesgo en cada circuito y un reto semanal con el mismo circuito para todos.
- **Rendimiento:** medir FPS en dos o tres teléfonos reales antes de añadir más detalle.
- **Comunidad:** carrera en línea contra fantasmas de otros socios y, si se aprueba, DANZPOINTS con validación en servidor.

## LA QUE HAS LIAO, JACK · LA FUGA, 24/12

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| J20 | Revolución de Jack, gráfica y jugable (petición del 24/12) | Modo nuevo **LA FUGA** implementado, probado en navegador y aprobado para fusionar el 25/12. |
| J21 | Todo el juego con el aspecto 3D de LA FUGA (petición del 24/12, tarde) | Clásico, Laberinto, Reto del día y partidas de competición se dibujan en 3D (`JackBoard.tsx`, `board.ts`); reglas de `src/snake.ts` sin cambios. |
| J22 | Clasificación online de LA FUGA | Propuesta, sin hacer. Hoy el récord es local y no da DANZPOINTS. |
| J23 | Modo arcade retro | **ARCADE RETRO**: el Clásico en 2D con monitor de tubo; mismas reglas y mismo récord. El 2D también es el respaldo si no hay WebGL. |
| J24 | DANZ-APP-3: error al volver de segundo plano | Corregido: si el móvil pierde el contexto gráfico, la partida queda en pausa y la escena se reconstruye. |
| J25 | Examen con el equipo completo (30/12): bloque 1, fallos y partida justa | En versión de prueba, sin publicar. Récord guardado al salir o reiniciar, marcador de la sala 8, SALIR vuelve al menú de Jack, giros que no se pierden al enchufar, primeras salas más amables, práctica al ritmo de la competición (150 ms). |
| J26 | Bloque 2, noche con final y técnico peligroso | En versión de prueba. Trucos del técnico y su primo, ocho lugares con norma propia (`rooms.ts`), interruptor general y final «Local encendido», cinco modos con el mismo marcador (`JackHud.tsx`), cinta y cámara lenta en la práctica de Clásico y Laberinto (`practice.ts`). |
| J27 | Bloque 3, sonido | En versión de prueba. Una canción sintetizada por sala, el técnico se oye venir, RETRO con pitidos, música y efectos por separado (`volume.ts`). |
| J28 | Bloque 4, volver y ayudas | En versión de prueba. EL DE HOY pasa a ser LA FUGA de hoy, pique por enlace, mapa de salas, jacks y cables que se ganan, foto para compartir, modo tranquilo, mando y botones a la izquierda. |
| J29 | Tabla «La Fuga de hoy» | Migración `20261230220000_jack_hoy.sql` escrita y probada en local, **sin aplicar**: espera el sí del propietario. Las marcas de LA FUGA siguen sin comprobarse repitiendo la partida en el servidor; solo baja el tope. |

- **LA FUGA:** ocho salas en 3D (Three.js). Se recoge a la crew, se enchufa en cada equipo y cada uno enciende la sala y añade una capa de música sintetizada. El técnico de la portada tira de la cola; rodearlo con el cable lo enreda. Objetos: cerezas (sobrecarga), cinta, birra e imán. Eventos: apagón, tanda de crew y cubatas al suelo. Tres fusibles.
- **Código:** reglas puras y con semilla en `src/arcade/jack/engine.ts`, salas en `rooms.ts`, escena en `stage3d.ts`, sonido en `audio.ts`. La cabeza del técnico (`public/arcade/jack/tecnico-head.webp`) es un recorte sin retocar de la portada aprobada, que no cambia.
- **Modo por defecto:** LA FUGA; se recuerda el último elegido (`danz-jack-mode-v1`).
- **Hugging Face y Context7:** no se consultaron; no se generó ninguna imagen ni audio con modelos.

### Jack visto por expertos (24/12): propuestas sin hacer, por prioridad

Revisión hecha por Claude con la mirada de cada oficio; no hay opiniones de personas externas.

1. **Diseño de juego · FUGA DEL DÍA:** la misma semilla para todos cada día. El motor ya funciona con semilla.
2. **Competición · clasificación online de LA FUGA:** grabar los giros y repetir la partida en el servidor, como el Clásico. Necesita cambios en Supabase y decidir si da DANZPOINTS.
3. **Progresión · jacks y cables desbloqueables** por enredar al técnico o encender salas.
4. **Diseño de niveles · jefe final** en la sala 8: el técnico con carrete, tres enredos para vencerlo.
5. **Difusión · vídeo corto** del momento «¡La que has liao!» para compartir.
6. **Accesibilidad · modo tranquilo:** más lento y con cinco fusibles, sin contar para el récord.
7. **Sonido · voces de la crew** al recogerlos; hacen falta grabaciones propias.

## DROP DEFENSE · tablero 3D, nivel 4 y AFTER HOURS, 24/12

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| DD30 | Rehacer DROP DEFENSE con el aspecto 3D de LA FUGA (petición del 24/12) | Implementado y probado en navegador; pendiente de prueba en móvil físico y aprobación. |
| DD31 | Conservar lo anterior como modo arcade retro | El tablero de sprites sigue entero: **ARCADE RETRO**, en CAMBIAR y en la pausa. |
| DD32 | Nivel 4 y noche sin fin | **CABEZA DE CARTEL** (nivel 4, pide 6 defensas en pista) y **AFTER HOURS** al salvar una noche. |

- **Código:** modelos en `src/arcade/drop/models3d.ts`, escena en `stage3d.ts`, capa táctil en `Board3D.tsx`. Las reglas siguen en `engine.ts`; noches, estrellas y récords no cambian.
- **Iconos y portada del menú:** `public/arcade/drop/3d/`, generados con `scripts/drop-art/icons3d.mjs` desde los mismos modelos.
- **Equipo completo, bloque 1 (30/12, publicado, PR 228):** 108 oficios simulados dejan DROP DEFENSE en 6,4 y el propietario elige «Todo, bloque a bloque», viendo cada bloque antes de publicarlo. Arreglados los 18 fallos: silencio propio (`danz-drop-muted-v1`; el antiguo se retira y deja de callar a SEIS y OPERACIÓN BAFLE), AFTER HOURS cuenta oleadas superadas y no llamadas, plantarse guarda la marca, reglas a paso fijo de 25 ms, noche guardada en `localStorage` también tras ganar, pausa al perder el 3D, ficha que no tapa su defensa, vender en dos toques, letra mínima de 13 px en el marcador en vertical, Segurata por delante del grupo, teclado y textos. Las marcas de AFTER anteriores a este cambio contaban de otra manera. **Sin probar en móvil físico.** Bloque 2, publicado en el mismo PR: `src/arcade/drop/audio.ts`, tres temas propios sintetizados a 124 BPM que crecen con la oleada, un sonido por defensa a ritmo, Mike y Segurata con los suyos, y volúmenes de música y efectos (`danz-drop-music-v1`, `danz-drop-effects-v1`); medido, **sin escuchar**. Siguen: que haya que pensar, que se lea, motivos para volver, jugar con otros.
- **Equipo completo, bloque 3, que haya que pensar (publicado el 30/12, PR 230):** cartel variado (+20 % de daño por cada tipo de defensa a partir del tercero), parejas ampli y mortero, láser y taquilla (+25 %), taquilla que cobra en cada oleada superada, oleadas 7 a 9 con momento propio (HORA PUNTA, APAGÓN, SEGURATAS EN PRÁCTICAS) y más vida, y llamar la oleada encima de otra trae a la gente con prisa (+16 % de vida y +10 % de velocidad por cada vez seguida, hasta tres). En simulación, dos cañones y dos morteros con Mike ya no salvan EL CLUB ni LA NAVE; LA TERRAZA sí, con una estrella. Ajustado con jugadores simulados, no con personas.
- **Equipo completo, bloque 4, que se lea (publicado el 31/12, PR 233):** marcador con tres cifras grandes (oleada, caja, aforo) y la carga de Mike dentro de su botón; la flecha de volver solo sale fuera de la noche (pausa ya lleva al menú); ficha de defensa sin números hasta tocar NÚMEROS y con un solo botón para apuntar; vida del jefe fuera de la pista, con porcentaje y aro rojo en el suelo; colados repartidos a lo ancho, algo más pequeños si hay muchos y una sola barra de vida por grupo; cobros juntos en un número; el resultado dice quién se ha colado y cómo frenarlo (`leaks` en `engine.ts`); textos de 12 px o más. No cambia la dificultad. Probado en navegador, no en móvil físico.
- **Equipo completo, bloque 5, motivos para volver (publicado el 31/12, PR 238):** NOCHE DEL DÍA (siete reglas por cinco salas, 35 noches sin repetir, igual para todos, con las cinco defensas y racha; no da estrellas ni AFTER HOURS); dos salas que se abren con estrellas, LA AZOTEA (3 ★) y EL PARKING (6 ★), cada una con su camino, su música y su jefe (EL VECINO DEL QUINTO calla la defensa más cara; EL PROMOTOR mete a tres de su lista); dos colados nuevos en ellas y en AFTER HOURS (EL DE LOS GLOBOS y LA INFLUENCER); jefes que se turnan en AFTER HOURS; tres medallas por defensa y pie de oro al completar las tres. AFTER HOURS es algo más difícil que antes, así que las marcas viejas cuestan más de superar. Las dos salas nuevas guardan su récord de AFTER en el móvil: una clasificación común pide migración de Supabase, sin autorizar. Rachas y medallas viven en `localStorage` (`danz-drop-days-v1`, `danz-drop-medals-v1`). Dificultad ajustada con jugadores simulados, no con personas; **sin probar en móvil físico.** Suelos retro de las salas nuevas: `scripts/drop-art/floors_flat.mjs`.
- **Equipo completo, bloque 6, jugar con otros (publicado el 31/12, PR 243):** PICAR A UN COLEGA desde el resultado: el enlace lleva sala, regla, marca y defensas usadas (`dare.ts`, parámetro `pique`), sin servidor ni cuenta ni nombre. Quien lo abre juega esa misma noche con las cinco defensas prestadas, ve quién gana y puede devolverlo. Gana quien guarda más aforo y, a igualdad, quien tarda menos; en AFTER HOURS, más oleadas. Un pique no da estrellas, récord ni marca en la clasificación. Queda fuera, porque necesita Supabase y permiso aparte: comprobar las marcas en el servidor y la clasificación común de las dos salas nuevas.
- **Drop Defense, clasificación de LA AZOTEA y EL PARKING (31/12, sin publicar):** dos tablas más de AFTER HOURS (`drop-azotea`, `drop-parking`), elegidas por el usuario («Solo las dos salas nuevas»). La migración `20261231140000_drop_room_boards.sql` solo añade dos filas y va ANTES de publicar: sin ella el servidor rechaza la marca y se pierde. El servidor sigue sin comprobar que la marca sea real, así que no dan DANZPOINTS.
- **Equilibrio simulado:** dos torres pierden EL CLUB y LA NAVE aunque se mejoren todo lo posible; el AFTER acaba entre las oleadas 11 y 22 según noche y defensa.
- **Sin WebGL** se abre solo el tablero retro.
- **Hugging Face:** no se consultó; no se generó ninguna imagen con modelos.

## DESTRUCCIÓN en 3D · LA NOCHE, 24/12/2026

Petición del propietario: rehacer los juegos que admitan una revolución real, con el aspecto 3D de LA FUGA y, si acaso, lo anterior como modo arcade retro.

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| DX-01 | LA NOCHE: Destrucción en 3D y primera persona, 8 salas con oleadas, 4 vidas, dos jefes (LA GRAMOLA y DJ BUCLE) y un arma por sala | Aprobado por el propietario el 25/12 (PR 174). Falta anotar cómo va en móvil real. |
| DX-02 | ARCADE RETRO: el juego anterior, sin cambios, como segundo modo del menú | Implementado; conserva su récord. |
| DX-03 | Medallas por sala y récord exigente | Implementado, solo en este navegador. Sin DANZPOINTS ni clasificación online. |

- **Código:** `src/arcade/destruction/`. `rooms.ts` tiene armas, enemigos, salas y medallas; `engine.ts`, las reglas (puras y con semilla); `stage3d.ts`, `actors3d.ts`, `arsenal3d.ts` y `kit3d.ts` dibujan; `audio.ts` sintetiza música y efectos; `DestructionNight.tsx` es la partida y `DestructionHub.tsx`, el menú.
- **Récord:** solo cuenta si se empieza en la sala 1. Los casetes atacan a los 15 s y los jefes dejan de dar puntos a los 2 min para que no se pueda alargar una pelea y sumar sin fin.
- **Dificultad:** ajustada con jugadores simulados, no con personas. Puede necesitar retoques.
- **Sin probar:** móvil real, fluidez, sonido y vibración. El navegador de pruebas no tiene tarjeta gráfica.
- **Fuentes externas:** no se consultaron Hugging Face ni Context7.

## DESTRUCCIÓN: fallos y ocho salas de verdad, 30/12/2026

Decisión del propietario (30/12, tarjeta): «Fallos y salas nuevas (1 y 2)» del examen con el equipo completo, viéndolo antes de publicar.

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| DX-04 | Doce fallos: récord perdido al salir desde la pausa, título partido, trozos y carteles que tapaban, sala 3, apaisado, botones de armas, medalla de la sala 1, pintura y escopeta, doble menú de RETRO, contraste del jefe y pantalla de 320 px | Hecho y probado en la rama, SIN publicar. Falta el sí del propietario. |
| DX-05 | Ocho salas distintas, cada una con su trampa (una vez por sala) y su momento; cámara que camina de una a otra; enemigos por los lados, el techo, el suelo y entre el público; EL ABRIGO OLVIDADO y EL AMANECER; tres sorpresas por noche; público con cara | Hecho y probado en la rama, SIN publicar. Falta el sí del propietario. |

- **Código:** `sets3d.ts` construye cada sitio y lo que se rompe; `rooms.ts` tiene trampas, momentos, sorpresas y caminos. Romper lejos paga hasta el doble.
- **Dificultad:** simulada (40 noches por nivel). El jugador normal acaba 19 de 40 en vertical y 16 de 40 en apaisado (antes 21 y 3). El torpe pasa la sala 3 el 67 y el 70 % de las veces (antes, 3 de 40 en vertical).
- **Récord:** los puntos han subido, así que los récords y la clasificación anteriores son más fáciles de batir.
- **Sin probar:** móvil real, fluidez, sonido y vibración.

## DANZPORTER v12: el sello de club fuera de la pista, 25/12

Primera sugerencia del panel de expertos, pedida con «Sigamos» al aprobar v11. Pendiente de prueba en móvil y aprobación.

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| K42 | Menú, garaje, taller y ajustes con el aspecto de la carrera | Implementado solo con estilos bajo `.kart-game`: los menús de los demás juegos no cambian. Se conserva la portada aprobada. |
| K43 | Podio 3D al terminar | Implementado en `KartPodium3D.tsx`: los tres primeros con su kart real, la crew detrás y confeti. En RETRO 2D o sin 3D se ve el podio plano. Con movimiento reducido es una imagen fija. |
| K44 | Resultado claro | El titular dice «¡HAS GANADO!» o tu puesto («2.º DE 4»); en DUELO, quién gana. |

## Limpieza de la app (AP01), 25/12/2026

Elegida por el propietario («Limpieza y bocetos 3D»). Aprobada por el propietario el 25/12 («Adelante. Me gusta mucho»).

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| AP01 | Fallos a la vista: textos internos, recuento y numeración de la biblioteca, portadas que faltaban, fecha pasada en DANZPOINTS, título repetido en la tarjeta ARCADANZ, tarjetas estrechas en `/test`, Fotos sin título | Implementado. La tarjeta de TEKNO K.O. usa los luchadores del juego como arte provisional: falta su portada aprobada. |
| AP02 | «Instalar» y el estado sin conexión pasan a TÚ; el aviso de sin Internet y el de versión nueva siguen en todas las secciones | Implementado. |
| AP03 | En móvil, un solo botón flotante: el Hilo DANZ espera en la cabecera hasta que suena | Implementado. El menú y el arrastre de Yeppo siguen en la PR 161, sin tocar. |
| AP04 | Aviso con «Volver» si una pantalla falla | Implementado en `src/ui/ErrorBoundary.tsx`; el error se sigue enviando a Sentry. |
| AP05 | Bocetos de Inicio y Arcade con el aspecto de LA FUGA | Rechazados por el propietario el 25/12: la app debe ser más seria y el 3D se queda dentro de los juegos. Sustituidos por AP07. |
| AP06 | MIKE&MONEY en la biblioteca | Al entrar el PR 148, el contador pasa a 10 (11 con ¿Y LAS LLAVES?) y su tarjeta usa una escena del propio juego como arte provisional, sin portada aprobada. |
| AP07 | Versión seria de Inicio y Arcade, aprobada en imagen el 25/12 | Implementada: Inicio con retrato, próxima noche, música, Fotos, Pasaporte, DANZFLOR y Arcade; biblioteca con un destacado y lista; barra inferior sobria. En móvil, Yeppo espera al final de la página. |
| AP08 | Mismo estilo en Noches, Música, Tú, Fotos, DANZPOINTS, DANZFLOR y Tu cuenta, aprobado en imagen el 25/12 | Implementado. El pasaporte conserva su título dorado. Sin probar en móvil físico. |

## BUTANO — plataformas de escaleras y saltos (BU01), 24/12/2026, rama `feature/butano-prueba-jugable`
- **Petición:** «Haz un juego de este estilo [el de MONTAJE] y usa este que te doy de prota. El de gris», con dos fotos.
- **Estado:** implementado y probado en navegador, hasta el 25/12 solo en `/test`; ver «Entrada en la biblioteca». Independiente de MONTAJE (MO01, PR 166).
- **Fotos:** no se han subido al repositorio ni a ningún servicio de imagen. El protagonista es un dibujo propio (`src/arcade/butano/sprites.ts` y la portada).
- **Juego:** son las siete, no lleva llaves y el butanero reparte a lo bruto. Tres pantallas, cada una con su idea:
  1. LA FACHADA: cornisas torcidas, bombonas que ruedan y silban antes de bajar por una escalera, toldos que te lanzan al piso de arriba y se rompen.
  2. EL PATIO: tendederos que se mueven, la vecina apunta con la zapatilla a un círculo, gato, macetas.
  3. LA AZOTEA: cuatro llaves repartidas, colchones, bombonas a saltos y una puerta con candado.
- **Reglas:** 3 corazones con dos segundos de margen tras cada golpe y uno de vuelta al superar pantalla; barra de SUEÑO; fuente de agua (6,5 s imparable); CUERNOS (se carga saltando y barre lo cercano); 3 estrellas por pantalla; vueltas más rápidas; reto del día con semilla por fecha.
- **Técnica:** motor puro y determinista a 120 Hz, Canvas 2D sin dependencias nuevas, decorado precalculado y poses estampadas, música y efectos sintetizados con interruptor. Teclado y táctil, pausa al ocultar, perder foco o girar; movimiento reducido sin temblor, hojas ni destellos fuertes.
- **Pruebas:** `npm run build` y `npm test` 522/522 (18 nuevas, con un piloto automático que se pasa las tres pantallas). Playwright `butano` en 8 tamaños (320×568 a 1280×900, vertical y horizontal); `test-lab`, `arcade-library` y `pinball` correctos. Dos dedos a la vez comprobados con eventos táctiles emulados. Con CPU ×4, mismos tiempos por fotograma que DANZ PINBALL (mediana 16,7 ms, GPU por software). **Sin teléfono físico, FPS reales ni escucha del sonido en un dispositivo.**
- **Segunda petición (25/12):** «Quiero gráficos más estilo donkey Kong y estética del rollo. Llamémosle WiTzMi». El protagonista acepta salir, según el propietario. En código y documentos se usa solo el apodo.
- **Cambio del 25/12:** arte rehecho en píxel propio sobre un tablero de 180×282 ampliado sin suavizar: fondo negro, pocos colores, sprites escritos a mano (`sprites.ts`), tres decorados (`scenery.ts`), marcador y mandos de mueble recreativo, tipografía Press Start 2P (SIL OFL 1.1, autoalojada), música y efectos de chip, efecto de tele antigua con interruptor y portada nueva. Es el género y la época, no una copia: personajes, paletas y pantallas son propios. Motor, niveles, dificultad y récords no cambian. La versión lisa queda en el banco de ideas.
- **Pruebas del 25/12:** `npm run build` y `npm test` 524/524 (2 nuevas para los sprites). Playwright `butano` 16/16 en 8 tamaños (320×568 a 1280×900, vertical y horizontal); `test-lab`, `arcade-library` y `pinball` correctos. Dos dedos a la vez comprobados con eventos táctiles emulados. Con CPU ×4, mediana 16,7 ms por fotograma, igual o mejor que DANZ PINBALL. Nivel de sonido medido por software, sin saturación. **Sin teléfono físico, FPS reales ni escucha en un dispositivo.**
- **Entrada en la biblioteca (25/12):** «Metelo pero no la portada ni el nombre, eso lo decidiremos ahora». El juego entra en la biblioteca y en `main` con ficha sin portada (`src/arcade/butano/title.ts`). El menú usa de fondo el decorado vacío del propio juego (`escenario-v1.webp`), que no es una portada. La portada en píxel sale de `public/`: queda en el commit `07ee0f7`. Dirección `?seccion=arcade&juego=witzmi`; `juego=butano` sigue abriendo. BUTANO queda solo como nombre interno del código.
- **Nombre (25/12):** el propietario elige «¿Y LAS LLAVES?» y aprueba la portada nueva (`portada-y-las-llaves-v1.webp`), puesta en la biblioteca, el menú y `/test`.
- **Carrera y bromas (BU02, 27/12):** «Me flipa, metamos más bromas del colectivo y un modo carrera, es decir, niveles que vayan subiendo». Modo CARRERA (`career.ts`): 12 niveles en cuatro sitios (barrio, estudio, club y azotea), cada uno más rápido que el anterior, que se abren uno detrás de otro con tres estrellas. Trucos nuevos: cintas que arrastran, suelo fregado, láseres con aviso, apagón con cables y una paloma jefa. Cada colega (`crew.ts`) espera en la puerta y manda al siguiente, con las bromas y los aspectos que ya usan TEKNO K.O. e Idle Studio; Chicharro y Mike hacen de jefes. Cinco sudaderas de premio. Progreso solo en este navegador (`danz-butano-career-v1`), sin DANZPOINTS. VOLVER A CASA y RETO DEL DÍA conservan motor, récords y reparto; solo ganan carteles.
- **Cómo es cada uno (BU02, 27/12):** el propietario cuenta el carácter de cada colega y las bromas pasan a salir de ahí: Chicharro no sonríe ni al lanzar vinilos, Roncero es hippie (dibujo nuevo), Bau lleva whisky a palo seco y está escondido en todos los niveles menos el suyo, Cosa trabaja con copa, Tomy es el productor estrella (gafas, cascos y chaqueta de oro, y keytar), León celebra lo imposible, Mono muerde, Alpi cobra 500 «por ser tú» y WiTzMi viene siempre de otro país. No cambia la dificultad.
- **Un mapa por persona (BU02, 27/12):** «Los mapas se sienten muy parecidos con un fondo diferente». Cada nivel se rehace alrededor de quien espera arriba, con su cara de mural y una dinámica propia: toboganes del revés (Mike), pantalones que rebotan (Juanfran), casi sin gravedad (Roncero), bobinas que giran y cámara que cobra 500 (Alpi), escalones que se imprimen y se derriten (Jokano), lenguas cuesta arriba (Taro), bocas que muerden (Mono), puertas de color a oscuras (León), ecualizador (Tomy), tablas sueltas y gancho de grúa (Bau), azotea que se balancea (Cosa) y un final con cuatro trucos (la paloma). Motor: `chute`, `doors`, `float`, `sway` y tipos de `Mover` y `Beam`. Un piloto automático termina los doce. Sin probar en móvil físico.
- **Nueve expertos (BU03, 28/12, sin publicar):** el propietario pide que expertos de cada oficio examinen el juego por separado. Aplicado: SALTAR responde siempre (escaleras, puertas), palanca más clara y con un solo dedo, puertas de un viaje por pulsación, sombra de tu mejor vuelta y tiempo por nivel (`danz-butano-ghosts-v1`), consigna que espera a leerse, motivo de la derrota, música propia por sitio y avisos sonoros, símbolos en las puertas, murales y azotea más tenues, modo para zurdos y lienzo más ligero. Arreglado: bombonas atrapadas (niveles 6 y 12), récords dañados que cerraban el juego y puntos perdidos al salir. Toboganes, jefes y objetos recolocados en 1, 2, 3, 4, 6, 8, 9, 10 y 12. Frases de derrota, saludos a Bau y «¡CLIN!» escritos por Claude, pendientes de aprobar. Sin probar en móvil físico ni de oído.
- **«Hagamos todo» (28/12, sin publicar):** PÍCALE (un nivel por enlace, con las mismas bombonas, el tiempo y la sombra de quien lo manda; sin servidor ni nombre; superar un nivel cerrado no lo abre), RETO DEL DÍA con tres de quince mapas y una de seis reglas que nunca repiten las de ayer, sudaderas BARRIO, JAPÓN y FIERA con 18, 27 y 36 estrellas, OTRA RONDA de la carrera (`danz-butano-career-2-v1`) y siete frases de victoria con el tintineo. Reglas, nombres y frases elegidos por Claude, pendientes de aprobar.
- **Equipo completo (BU04, 30/12, sin publicar):** 105 oficios simulados lo dejan en 6,7 y el propietario acepta empezar por los 22 fallos, el jefe final y el sonido. Jefe: en el nivel 12 la puerta no abre hasta pisar tres veces a la paloma, que avisa, carga y se queda aturdida al chocar o al oír la bocina. Sonido: mezcla para altavoz de móvil, avisos por encima de la música y música que cambia con lo que pasa. PÍCALE pasa a la versión 2 y sigue leyendo la 1. Comprobado con piloto automático y medición del audio; **sin teléfono físico ni escucha**, y sin medir la dificultad con personas.
- **Pruebas del 27/12:** un piloto automático termina los 12 niveles (al menos 53 de 60 partidas en el más difícil). **Sin teléfono físico, FPS reales ni escucha.** Falta el visto bueno del propietario a las caricaturas, los textos y la dificultad.
- **Pendiente de decidir:** dificultad tras jugarlo en un teléfono.

## Bolos de DANZ Studio en Noches (25/12/2026)

- **Petición:** «cuando los chavales pongan una fecha de un bolo en el calendario de la app paralela o de Google, se genere en eventos». El propietario elige que un administrador dé el visto bueno en DANZ Studio.
- **Implementado y activado (25/12):** el propietario responde «Sí, actívalo y fusiona». Función `studio-nights`, migración `20261225140000_danz_studio_nights.sql` y «Hora por confirmar» en la agenda. Contrato en `supabase/functions/studio-nights/README.md`; la otra mitad está en `danz-studio` (D090).
- **Comprobado:** la migración y la función están en Supabase y el envío entre los dos proyectos responde bien con la lista vacía.
- **Pendiente:** probarlo con un bolo real y en un teléfono, e instalar la parte de Google en la cuenta del sello (`docs/CALENDARIO.md` de `danz-studio`).

## OPERACIÓN BAFLE — correr y disparar (OB01), 27/12/2026, rama `claude/project-thread-j4ue8u`

- **Petición del propietario (27/12)**: un juego estilo Metal Slug, independiente y jugable además desde una máquina recreativa de HOTEL DANZ, diseñado con él en un hilo aparte.
- **Implementado como propuesta jugable**: misión 1 (LA CALLE DEL CLUB) con 4 protagonistas, 6 enemigos, 4 armas, rescates, LA FURGO y LA BARREDORA; dos aspectos, 3D y píxel. Detalle en `docs/OPERACION_BAFLE.md`. Se abre desde `/test`; no está en la biblioteca.
- **OB02 · 27/12/2026 · Vuelta con expertos simulados.** Petición: que un experto de cada disciplina diga qué mejorar, «una vuelta profunda de verdad». **Implementado y probado en navegador:** mecánica del bafle que se traga los golpes y los devuelve en un DROP, conga, avisos, jefe en tres fases, dos emboscadas más, calle con cielo y ventanas al ritmo, posturas propias, sonido por capas. Detalle en `docs/OPERACION_BAFLE.md`. **Sin probar:** móvil real, sonido y dificultad con personas. **Siguiente:** opinión del propietario y misión 2.
- **OB03 · 27/12/2026 · Misión 2, EL METRO.** Petición: «Vale mucho mejor sigamos», y antes que cada misión suba dificultad y cambie trampas y enemigos. **Implementado y probado en navegador:** cinco tramos, cuatro enemigos, cuatro trampas y LA TUNELADORA. **Corregido de paso:** los cubos de agua de la misión 1 se dibujaban cien veces más grandes. **Sin probar:** móvil real, sonido y dificultad con personas. **Siguiente:** opinión del propietario y misión 3.
- **OB04 · 27/12/2026 · COSA, portada y gráficos.** Petición: que el protagonista sea Cosa, mejorar mucho los gráficos y una portada inspirada en Metal Slug con él. **Implementado y probado en navegador:** modelo nuevo, luz, suciedad, carteles, fuego pintado, resplandor, arcos del metro y portada propia. **Sin probar:** fluidez del resplandor en un móvil real. **Siguiente:** visto bueno de la portada.
- **OB05 · 27/12/2026 · Portada con la foto de Cosa.** Petición: una edición épica de su foto como las demás portadas; Cosa se dedica a vídeo y seguridad. **Implementado:** `portada-v2.webp` y `portada-ancha-v2.webp`, que sustituyen a las anteriores en el menú y en `/test`. **Descartada** por el propietario: no quiere la foto literal.
- **OB06 · 27/12/2026 · Portada pintada de cine de acción.** Petición: no usar la foto literalmente, editarla con estilo «Jungla de cristal». **Implementado:** retrato repintado y escena propia, `portada-v3.webp`, `portada-ancha-v3.webp` y `portada-menu-v3.webp`, en el menú y en `/test`. **Resultado:** «no va desencaminado», pero aún se veía demasiado la foto y no gustaron los textos.
- **OB07 · 27/12/2026 · Portada en cómic.** Petición: más edición y menos foto, metralleta en una mano, copa en la otra, otros textos. **Implementado:** personaje dibujado desde cero, sin frases, rótulo metálico; `portada-v4.webp`, `portada-ancha-v4.webp` y `portada-menu-v4.webp`. **Resultado:** pidió tres retoques (OB08).
- **OB08 · 27/12/2026 · Retoques de la portada.** Petición: quitar «COSA!» de la camiseta, más barba y que la copa se note. **Implementado:** camiseta lisa, barba más larga y ancha, copa de balón con pie, hielo, limón y pajita; `portada-v5.webp`, `portada-ancha-v5.webp` y `portada-menu-v5.webp`. **Resultado:** «las manos y los objetos se ven súper cutres» (OB09).
- **OB09 · 27/12/2026 · Manos y objetos de la portada.** Petición: las manos y los objetos se veían muy cutres. **Implementado:** manos, brazos, camiseta, metralleta y copa modelados en volumen, con luz, sombra y materiales, y entintados como la cara; fogonazo, casquillos, limón y gotas rehechos; `portada-v6.webp`, `portada-ancha-v6.webp` y `portada-menu-v6.webp`. **Siguiente:** visto bueno del propietario.
- **OB10 · 27/12/2026 · Portada con su foto y un bate.** Petición: «más realistas y en lugar de un arma de fuego un bate», y luego «usa esta foto si quieres y fíjate en las demás portadas». **Implementado:** `portada-v7.webp`, `portada-ancha-v7.webp` y `portada-menu-v7.webp`, su foto pasada a cartel de cómic, bate y copa como pegatinas. **Descartada** por el propietario (ver OB11).
- **OB11 · 27/12/2026 · Portada estilo Rambo con pasamontañas.** Petición: «Nada la portada, ponle un pasamontañas y vuelve al estilo Rambo. Que se le vea la barba y se entienda que es él». **Implementado:** portadas `-v8`, dibujadas desde cero; la v7 queda descartada. **Siguiente:** visto bueno del propietario.
- **OB12 · 27/12/2026 · Armas, niveles, enemigos y auditoría.** Petición: «Quiero que tenga diferentes armas y diferentes niveles y enemigos» y pasar la app a expertos de todo. **Implementado:** cuatro armas, bate, misión 3 (garaje) y misión 4 (azotea) con seis enemigos y dos jefes, y lo aplicado de la auditoría (expertos simulados), en `docs/OPERACION_BAFLE.md`. **Probado:** jugador automático en las cuatro misiones, reglas y navegador. **No probado:** móvil físico, sonido de oído y dificultad con personas. **No publicado.**
- **OB14 · 27/12/2026 · Publicación.** Pedido: «Sí, publícalo ya», en tarjeta. **Implementado:** entrada en la biblioteca con la portada v8. **Pendiente:** móvil real, sonido y dificultad con personas.
- **OB13 · 27/12/2026 · Recreativa de HOTEL DANZ.** Petición original: que se juegue también desde la máquina del hotel. **Implementado y probado en navegador:** la máquina `bafle` abre el juego en píxel y al salir vuelve a la sala. Al fusionar esta rama, el juego queda accesible desde el hotel aunque no esté en la biblioteca.
- **OB15 · 28/12/2026 · Herramientas y diez expertos por separado.** Petición: buscar complementos, conectores y repositorios útiles, pensar qué expertos tendría un estudio y presentarles el juego sin que se comuniquen. **Implementado y probado en navegador y con jugador automático:** fallos del panel final, medallas, puntos infinitos y emboscadas; mandos, jefes, animación, sonido y textos (detalle en `docs/OPERACION_BAFLE.md`). **Sin publicar.** **Pendiente:** su prueba en un móvil real, oír el sonido, aprobar textos y cinta de COSA, y elegir entre lo propuesto. Ninguna librería nueva instalada.
- **OB16 · 28/12/2026 · «Hagamos todo eso».** Petición: hacer las herramientas y todo lo propuesto en el informe de OPERACIÓN BAFLE. **Publicado el 29/12 (6265505, PR 201):** NOCHE ENTERA, sellos y discos de oro, un suceso propio por planta del garaje y en el metro, animaciones KayKit (CC0), zurdos, con calma, vibración y mando. **Pendiente del propietario:** enviar temas y voces. **Sin comprobar:** móvil y mando reales, sonido de oído y dificultad con personas.
- **OB17 · 29/12/2026 · «Los dos, primero móviles reales».** Petición: abrir OPERACIÓN BAFLE en móviles de BrowserStack y preparar la medición con PostHog, sin publicar. **Comprobado en Samsung S23 e iPhone 15 reales (versión publicada):** menú, primera partida y pausa. **Corregido en rama, sin publicar:** FUEGO cortado a 360 puntos de ancho y escenario sin pintar en la segunda partida si el móvil iba lento. **Implementado en rama, sin publicar:** medición anónima de dónde acaba cada partida, con interruptor en los ajustes. **Sin comprobar:** palanca, fluidez y sonido en un móvil real. **Decide el propietario:** publicar los arreglos y la medición.
- **OB18 · 30/12/2026 · «Todo, empezando por gráficos».** Petición: tras un comité de expertos sobre OPERACIÓN BAFLE, hacer las tres tandas propuestas (gráficos; combate y niveles; sonido y retos) y enseñar cada una antes de publicar. **Publicado el 30/12 (PR 210, e661983):** tanda 1, gráficos; tanda 2, cómo se juega; tanda 3, sonido a compás, PASAR EL ACTA, ORDEN DEL DÍA, ropa por sellos y final (detalle en `docs/OPERACION_BAFLE.md`). El 30/12 pidió que el comité lo volviera a mirar y eligió «Seguir con lo visual»: golpe, cuatro bailes, salida, fondos, jefes que se rompen y final rehechos, publicados en el mismo PR. **Sin comprobar:** fluidez y compartir en un móvil real, sonido de oído y dificultad con personas.
- **OB19 · 30/12/2026 · «Publicar y seguir».** Petición: publicar lo hecho y seguir con los vecinos que aprietan, enseñándolo antes. **Publicado:** los PR 210 y 218: ritmo, emboscadas con regla propia, jefes y armas (detalle en `docs/OPERACION_BAFLE.md`). **Sin comprobar:** dificultad con personas y móvil real.
- **OB20 · 30/12/2026 · «Publicar y seguir con el sonido».** Petición: publicar los vecinos que aprietan (PR 218) y que el juego suene bien en el altavoz del móvil, enseñándolo antes. **Implementado y medido en rama, sin publicar** (detalle en `docs/OPERACION_BAFLE.md`). **Sin comprobar:** de oído, en un móvil real y con auriculares.
- **Sin probar**: móvil físico, fluidez, sonido de oído y dificultad con personas.
- **Siguiente**: que el propietario lo pruebe y decida aspecto, nombre, portada y misiones.

**27/12, tras probarlo el propietario:** «Estética más adultos» y «es apelotón de cosas, pero va bien». Hecho: calle de noche, colores sucios, cuerpos con proporción adulta, mandos sobrios, enemigos con distancia entre sí y calle despejada. Pendiente de su visto bueno.

**27/12, segunda prueba:** la jugabilidad gusta mucho; protagonista y gráficos, genéricos; los caídos confundían. Hecho: protagonista nuevo (EL COSTALERO), tres estilos gráficos jugables para elegir y los caídos salen del mapa. Pendiente de que elija.

**27/12, tercera prueba:** descarta los tres estilos de pocas tintas (se entiende peor el fondo, todo parece lo mismo) y prefiere el 3D a color. Hecho: color de vuelta, seis tramos con paleta y locales propios, y amanecer según se avanza. Pendiente de su visto bueno.

## HOTEL DANZ — sala común en directo (HD01), 27/12/2026, rama `claude/project-thread-f4u04z`

- **Petición del propietario (27/12)**: le gusta EL EDIFICIO, pero siente que se pierde la gracia del estilo Habbo; pide aparte un juego de ese estilo con al menos una sala común donde jugar juntos.
- **Implementado**: juego aparte, con una sala (EL CLUB), personaje propio, chat, frases y gestos, baile, barra, asientos y LA SILLA (sillas musicales de hasta 8, completadas por la casa). Detalle en `docs/HOTEL_DANZ.md`. Se abre con `?seccion=arcade&juego=hotel` y desde `/test`; no está en la biblioteca.
- **Probado**: reglas y mensajes (`tests/hotelDanz.test.ts`) y dos navegadores en la misma sala con un servidor Realtime simulado (`tests/e2e/hotel.spec.ts`).
- **Sin probar**: Supabase Realtime real, móvil físico, fluidez y sonido de oído.
- **Siguiente**: que el propietario entre con otra persona desde dos móviles y decida nombre, portada y si entra en la biblioteca. Antes de publicarlo, decidir la moderación del chat (hoy: silenciar en tu pantalla y filtro de enlaces, correos y teléfonos).

### HD02 — HOTEL DANZ más grande y con más juegos, 27/12/2026

- **Petición del propietario**: sala mucho más grande, toboganes, piscinas, más juegos al estilo de La Silla y una recreativa para un juego de acción que se diseña en otro hilo.
- **Implementado**: 46 × 36 baldosas (antes 18 × 16), piscina, dos toboganes, trampolín, camas elásticas, fútbol, escenario y terraza; Colores, Tiburones y El Pato; cinco recreativas con juegos de la app.
- **Probado**: `tests/hotelDanz.test.ts` y `tests/e2e/hotel.spec.ts` (dos navegadores con Realtime simulado).
- **Pendiente**: conectar el juego de acción a su máquina cuando exista; probar con Supabase real, móvil físico y sonido; aprobación del propietario.

### HD03 — HOTEL DANZ con feria, playa y karts, 27/12/2026

- **Pedido**: «Aún más grande y aún más cosas».
- **Implementado**: mapa de 72 × 56 baldosas; noria, tiovivo, montaña rusa, laberinto, castillo hinchable, tirolina, cañón, playa y fuegos artificiales; tres juegos de grupo nuevos (Karts, La Bomba y Pintura, siete en total); cinco personas de la casa que pasean y foto de la sala.
- **Probado**: `tests/hotelDanz.test.ts` y `tests/e2e/hotel.spec.ts` en móvil, tablet y escritorio (dos navegadores con Realtime simulado).
- **Pendiente**: Supabase real entre dos móviles, fluidez en móvil físico, sonido de oído, nombre, portada y publicación.

### HD04 — HOTEL DANZ por salas, con habitación propia y trabajos, 27/12/2026

- **Pedido**: salas diferentes sin ver las contiguas, juegos de verdad con quien coincida (el partido de fútbol incluido), modo de prueba con bots avisado, toboganes y barras de bomberos entre plantas, cine con asientos, habitación propia que se decora con objetos comprados o ganados, y trabajos.
- **Implementado**: 14 salas, cada una con su canal; puertas, ascensor, dos barras, dos tubos y una trampilla; ocho juegos de grupo; aviso al hotel cuando alguien busca gente; bots solo a petición; cine con tres cortos; habitación con 49 objetos, tienda, visitas; tres trabajos; desafíos diarios y permanentes.
- **Probado**: `tests/hotelDanz.test.ts` y `tests/e2e/hotel.spec.ts` en móvil, tablet y escritorio (dos navegadores con Realtime simulado).
- **Pendiente**: Supabase real entre dos móviles, fluidez en móvil físico, sonido de oído, equilibrio de precios, guardar la habitación en la cuenta (migración), moderación del chat, nombre, portada y publicación.

### HD05 — HOTEL DANZ lleno de objetos que hacen algo, 27/12/2026

- **Pedido**: la habitación propia no se veía; muchos objetos en todas las salas, decoración con lujo de detalles y que todos los objetos sean interactivos y tengan gracia.
- **Implementado**: 94 dibujos nuevos de suelo y pared, paredes con papel y molduras; todo objeto responde al toque y lo ve la sala entera; instrumentos, pruebas de puntería y fotomatón; Bau escondido cada día; botón «Mi cuarto», habitación ya amueblada y catálogo de 103 objetos; regalo para quien ya tenía partida.
- **Rehecho (27/12, 19:04)**: el propietario encontró «muy cutre» el menú de batería, martillo y demás. Ahora cada instrumento y cada prueba se dibuja en grande y se juega tocándolo, sin panel.
- **Corregido**: en salas altas como la feria, la cámara no subía y dejaba objetos bajo los botones.
- **Probado**: unitarias, compilación y `tests/e2e/hotel.spec.ts` en móvil, tablet y escritorio con Realtime simulado.
- **Pendiente**: lo mismo que HD04, más que el usuario apruebe frases y decoración.

### HD06 — HOTEL DANZ sale a la calle: el barrio, 27/12/2026

- **Pedido**: «¿Lo de que puedas ir a otros sitios y demás lo has planteado?». El propietario eligió en tarjeta (19:15) «Sí, calle con sitios nuevos».
- **Implementado**: calle a la que se sale por la puerta del vestíbulo, metro con cinco paradas y viaje dentro del vagón, tienda de discos, bolera, nave y mercadillo; bolos para ocho personas a la vez con física propia; un trabajo en cada sitio, dibujado de cerca (dependiente, mecánico, luces y regateo); objetos nuevos que hacen algo; cuatro desafíos.
- **Probado**: unitarias, compilación y `tests/e2e/hotel.spec.ts` en móvil, tablet y escritorio con Realtime simulado.
- **Pendiente**: lo mismo que HD05. Sin probar en móvil físico, con Realtime real ni el sonido de oído. Nombres de sitios y frases sin aprobar.

### HD07 — HOTEL DANZ listo para abrirse a todos, 27/12/2026

- **Pedido**: «Haz todos», sobre cerrar chat y salas, moderación, guardar en la cuenta y aforo.
- **Implementado**: entrada en directo solo con cuenta y canales privados; chat firmado por el servidor; denunciar, expulsar y revisión en el panel de administración; partida guardada en la cuenta; 120 personas en directo con menos mensajes por persona.
- **Migración**: `supabase/migrations/20261228090000_danz_hotel_live.sql`, aplicada por el propietario el 27/12/2026 desde el editor SQL. Comprobado en la base real: funciones idénticas al archivo, sin acceso para quien no tiene cuenta, y entrada, chat, denuncia y guardado con una prueba deshecha al terminar.
- **Probado**: `tests/hotel-database.test.ts` (permisos con PGlite), unitarias y `tests/e2e/hotel.spec.ts` con el servidor simulado.
- **Pendiente**: Realtime real, dos móviles físicos y aforo medido con gente. `export_my_data` no incluye aún los datos del hotel.

### HD08 — HOTEL DANZ publicado, 27/12/2026

- **Pedido**: «Publicslo» (publícalo), tras aplicar la migración del directo.
- **Implementado**: entrada propia en la biblioteca de Arcade, la última de la lista. Va con una imagen del propio juego (`public/arcade/hotel-danz/portada-provisional-v1.webp`), provisional y sin aprobar.
- **Pendiente**: nombre, y lo pendiente de HD07.

### HD09 — Portada de HOTEL DANZ, 28/12/2026

- **Pedido**: «Sorprendeme», al ofrecerle preparar la portada.
- **Implementado**: `public/arcade/hotel-danz/portada-v1.webp`, el hotel visto por sus ventanas con gente del colectivo en cada sala. Sustituye a la imagen provisional de HD08. Hecha con los dibujos del propio juego.
- **Publicado** el 28/12 («Publicala»). Es la portada aprobada: no rediseñarla.

### HD10 — Revisión de HOTEL DANZ con once especialistas simulados, 28/12/2026

- **Pedido**: buscar herramientas útiles, decidir qué expertos harían falta y enseñarles el juego por separado para mejorarlo.
- **Hecho**: once revisiones independientes hechas por Claude (diseño, economía, arte, uso y accesibilidad, sonido, red, comunidad y menores, guion, producto, rendimiento, calidad). No son personas reales.
- **Implementado en rama, sin publicar**:
  - Salir a la entrada y volver a entrar ya no devuelve las fichas y los muebles del principio.
  - Cerrar el panel del ascensor o del metro sin elegir ya no rompe el siguiente viaje.
  - El atrás, «← Salir» y cerrar la app pagan lo trabajado hasta ese momento.
  - Quien vuelve a la app se pone a la cola y no rebobina la partida de los demás.
  - Una partida guardada con muebles que la versión no conoce no se borra ni se pisa. Una respuesta perdida al guardar no devuelve a una versión vieja.
  - Dos pestañas sin cuenta comparten bolsillo. Las personas silenciadas siguen silenciadas al recargar, en ese dispositivo.
  - Con una recreativa abierta el hotel no vuelve a sonar. En Cine, Estadio y Feria se entra donde se ve al muñeco.
  - El desafío de probar seis objetos se puede cumplir siempre. Textos corregidos en el bolsillo y al dejar un turno.
- **Probado**: unitarias y `tests/e2e/hotel.spec.ts` en móvil, que ahora también corre en cada PR.
- **Pendiente**: móviles reales, y que el propietario elija qué mejoras del informe se hacen.

### HD11 — Mejoras de HOTEL DANZ tras la revisión, 28/12/2026

- **Pedido**: «Vamos con las mejoras». **Publicado** el 30/12 por orden del propietario (PR 202), con su migración aplicada.
- **Hecho**:
  - Jugar juntos: quién busca gente, otra ronda sin salir, apuntarse a la siguiente, bots mientras se espera y La Hora DANZ.
  - Chat: normas al entrar, bloqueo que sigue a la cuenta, filtro de insultos y de arrobas, motes reservados, denuncias que guardan la primera prueba, y en Administración un interruptor para cerrar el chat.
  - Noche en El Club y La Nave, tres bailes, siluetas y sonido propio del hotel.
  - Primera entrada corta, frase de ayuda hasta el primer paso, «Cerrar» en los paneles, Escape, lo que se dice para lectores de pantalla y cada bebida con su forma.
  - Fichas: jugar con gente es lo que mejor paga; turnos con tope diario; caprichos, ahorro y marcas por trabajo.
  - La llave de la 207, el rastro de Luismi y las noches reales de la agenda en los carteles.
  - Fondos ya pintados y menos fotogramas en reposo.
- **Directo por Cloudflare** (`linea.ts`): escrito y probado con el código del servidor en local y dos móviles simulados. Servidor `danz-salas` actualizado el 30/12; falta verlo entre dos móviles reales.
- **Decide el propietario**: quién vigila el chat, día y hora de La Hora DANZ, y los textos nuevos.
- **Pendiente**: dos móviles reales, sonido de oído, equilibrio de precios con gente y revisión legal para menores.

### HD12 — Fallos del examen completo de HOTEL DANZ, 30/12/2026

- **Pedido**: examen con el equipo completo y «Todo, empezando por los fallos», enseñando cada bloque antes de publicar.
- **Publicado el 30/12** por orden del propietario («Si publica», PR 222):
  - Premios: ganar deprisa a El Pato paga, la última nota de la 207 suena en el piano, el rastro de Luismi sale a la primera, la corona va con la persona, «12 objetos distintos», y La Hora DANZ se salta las noches de fiesta.
  - Partidas: cortes de hasta doce segundos, relojes atrasados, finales que no llegan, expulsiones, y dos aparatos con la misma cuenta sin perder ninguna partida.
  - Pantalla: reglas enteras antes de apuntarse, muñeco y «Ponérmelo» a la vista al vestirse, accesos escondidos con un cartel o panel delante, rótulos sin tapar y foto de cara.
  - Sonido: sin estampido al volver, más volumen, final propio al perder y baile al compás de lo que suena.
  - Convivencia, teclado, lector de pantalla y texto al 200 %: ver `docs/HOTEL_DANZ.md`.
- **Autorizado el 30/12**: `worker.js` subido a `danz-salas`; la migración `20261230160000_danz_hotel_care.sql` la pega el propietario en Supabase.
- **Sin comprobar**: dos móviles reales, sonido de oído y un lector de pantalla de verdad.
- **Después**: los cinco bloques del informe (amigos, sonido, volver, arte, cuidar a la gente).

### HD13 — HOTEL DANZ, bloque 1: que lleguen los amigos, 31/12/2026

- **Pedido**: primer bloque de «Todo, empezando por los fallos» (30/12), enseñándolo antes de publicar.
- **Publicado el 31/12 (PR 236, `b1eadfd`) por orden del propietario (tarjeta «Sí, publícalo y sigue»)**:
  - Enlace propio `/hotel?sala=…`, con título e imagen del hotel al pegarlo en un chat (recorte de la portada aprobada, que no se toca). Los enlaces antiguos siguen valiendo.
  - La entrada dice dónde te esperan. Sin cuenta ofrece entrar con ella o mirar a solas, y tras identificarse vuelve sola al hotel.
  - «Abrir e invitar» en la habitación propia. Sin cuenta, «Invitar» explica por qué hace falta.
  - Fotos con HOTEL DANZ, la sala y la dirección; al compartirlas va también el enlace.
  - Los carteles abren las noches de la agenda con cartel, fecha, entradas y su página. Hay uno nuevo en el vestíbulo.
  - En la biblioteca pasa del puesto 18 al 4: «Con amigos, en directo».
- **Sin hacer**: saber si la gente vuelve. Pide guardar días por cuenta en Supabase: permiso y consulta legal aparte.
- **Sin comprobar**: la tarjeta en un WhatsApp real y dos móviles reales.

### HD14 — HOTEL DANZ, bloque 2: que suene a DANZ, 31/12/2026

- **Petición:** la misma tarjeta de HD13, «Sí, publícalo y sigue»: el bloque 2 se enseña antes de publicarlo.
- **Publicado el 31/12/2026 (PR 237)**:
  - Quince músicas propias escritas en notas (`musica.ts`), con entrada, cambio, bajada y vuelta. Tardan entre 1:48 y 3 minutos en repetirse; El Club pasa de 15 segundos a 2:04. Ninguna suena en más de dos salas. En el vestíbulo, el bajo sigue a los acordes.
  - Al cambiar de sala, una música baja y la otra entra en el golpe siguiente.
  - Fondo propio en las dieciocho salas públicas (`ambiente.ts`): olas, vasos, coches, gente, gallinas, bolos, proyector.
  - Juegos (`avisos.ts`): tres, dos, uno; tictac de La Bomba a ritmo fijo y más grave si la llevas; motor y campanada por vuelta en karts; gota al pintar; pitidos en los últimos cinco segundos de Fútbol y Pintura. La música espera sin bombo, acompaña y aprieta al final, solo para quien juega.
  - Pasos propios según el suelo, ascensor, metro y un murmullo distinto por personaje (`voces.ts`): sílabas inventadas, no imitan a nadie.
  - Los ruidos flojos suben: de 25 dB de diferencia a 14, medido con un filtro que imita el altavoz de un móvil.
- **Elegido por Claude, sin aprobar:** las melodías, qué música va en cada sala y los tonos de los murmullos.
- **Pruebas:** `hotelSonido.test.ts` (nueve) y una prueba de navegador que lee las notas que suenan.
- **Sin probar:** oído por una persona, móvil real y iPhone con el interruptor de silencio.
- **Falta del colectivo:** voces y un tema propio (lista de la reunión).
- **Revertir:** revertir el PR. No toca cuentas, servidor ni partidas guardadas.

### HD15 — HOTEL DANZ, bloque 3: un motivo para volver, también a solas, 31/12/2026

- **Petición:** tarjeta del 31/12, «Sí, publícalo y sigue»: el bloque 3 se enseña antes de publicarlo.
- **Publicado el 31/12 (PR 242) por orden suya**, con todo esto:
  - Al acabar una partida se lee tu marca y tu mejor marca en ese juego.
  - Reto de hoy, igual para todo el mundo: un sello y 25 fichas. Sin castigo por faltar. Premios a los 7, 15 y 30 sellos.
  - Cuatro bots con carácter, que aprietan si ganas tres seguidas y aflojan si pierdes dos.
  - Primer día guiado en cuatro pasos, que se puede saltar: 60 fichas y una seta gigante.
  - Álbum con sellos, objetos por descubrir en sombra y marcas. La lista de desafíos enseña las tres más cercanas.
- **Elegido por Claude, sin aprobar:** las metas, los premios, las cantidades y el carácter de cada bot.
- **Pruebas:** `hotelRetos.test.ts` (seis) y una prueba de navegador del primer día al álbum.
- **Sin probar:** dificultad de los bots con personas y móvil real.
- **Revertir:** revertir el PR. Los datos nuevos del bolsillo se ignoran.

### HD16 — HOTEL DANZ, bloque 4: que se vea de 10, 31/12/2026

- **Petición:** «Todo, empezando por los fallos» (30/12) y tarjeta del 31/12, «Sí, publícalo y sigue». Se enseña antes de publicar.
- **Publicado el 31/12 (PR 244)**:
  - Sombra de contacto bajo cada objeto en las 19 salas.
  - Estadio al aire libre con público, Gallinero de tierra y Gimnasio de tarima, lienzo y colchonetas. Puestos del Mercadillo distintos.
  - Chutar, celebrar el gol y tres bailes: House, Disco y Techno.
  - Cuatro cortes de pelo, prendas de arriba y de abajo y zapatillas. Aspecto al azar la primera vez.
  - Gente más clara en el Club y la Nave. Cámara adelantada, flechas y semáforo en los karts.
  - Letra propia en los rótulos. Colores a toda la pantalla y dirigido con el dedo, igual que Tiburones.
- **Elegido por Claude, sin aprobar:** el aspecto de las salas, la ropa y los pasos. El escenario del Estadio pasa a ser grada y conserva el micrófono y el marcador.
- **Pruebas:** `hotelArte.test.ts` (cuatro) y una prueba de navegador del armario y del dedo en Colores.
- **Sin probar:** móvil real.
- **Revertir:** revertir el PR. El aspecto guardado con ropa nueva volvería al de fábrica.

### HD17 — HOTEL DANZ, bloque 5: cuidar a la gente, 31/12/2026

- **Petición:** «Todo, empezando por los fallos» (30/12) y tarjeta del 31/12, «Sí, publícalo y sigue». Se enseña antes de publicar.
- **Publicado el 31/12 (PR 247), con el sí del propietario (tarjeta, «Sí, el juego y Supabase»)**:
  - «Normas y ayuda» en Ajustes y dentro del hotel, con teléfonos y un mensaje a DANZ.
  - Bloqueo completo: la persona queda como una sombra sin nombre, voz ni gestos.
  - Aviso a quien lee cuando alguien pide datos, fotos o verse a solas.
  - Motivo de la sanción y cómo reclamar; aviso a quien denunció de que se ha revisado.
  - Horario del chat y cierre automático si una denuncia grave lleva una hora sin mirar, en Administración.
  - Cuenta atrás y presentación de La Hora DANZ, aviso de descanso, frases «¡Voy!», «Sígueme», «Gracias» y «Perdona».
  - Bot Lola, palomita dorada, seta violeta y Cuerpo 1 y 2.
- **Supabase:** `20261230160000_danz_hotel_care.sql` y `20261231150000_danz_hotel_cuidar.sql`, pegadas por el propietario el 31/12 (15:16) y comprobadas. No repetirlas.
- **Pendiente de abogado:** edad mínima, política de privacidad y borrar la cuenta.
- **Elegido por Claude, sin aprobar:** los tres horarios, las frases que avisan y Luitzmi como presentador.
- **Pruebas:** `hotelCuidar.test.ts` (tres), tres de base de datos y dos de navegador, más la de Administración.
- **Sin probar:** móvil real.
- **Revertir:** revertir el PR. La migración solo añade; se puede dejar.

## IDLE STUDIO · EL EDIFICIO (IS-EDIF), 26/12/2026

- **Petición:** «Que opus 5.6 revise iddle studio, haga uno de cero y me lo enseñe a ver si es mejor. A nivel gráfico sobre todo».
- **Estado:** implementado en rama, sin fusionar. **Prioridad:** media.
- **Revisión del actual:** el píxel está trabajado, pero en el móvil las nueve salas quedan pequeñas y oscuras, los paneles tapan la sala y crecer apenas se nota desde lejos.
- **Cambio:** juego nuevo en 3D (`src/arcade/edificio/`) con economía y partida propias. El actual no se toca.
- **Decidido (27/12):** el que sustituye al actual es EL LOCAL. EL EDIFICIO queda fuera de la biblioteca.
- **Sin comprobar:** fluidez en un teléfono real y escucha del sonido.

## IDLE STUDIO · EL LOCAL (IS-LOCAL), 27/12/2026

- **IS-LOCAL-2 · 30/12/2026 · «Los cinco bloques».** PR 226. El propietario eligió **«Publicar»** el 30/12/2026 a las 20:58. Detalle en `docs/DANZ_IDLE_STUDIO.md`. Falta: oír el sonido, fluidez en móvil real, visto bueno de las frases y un sí aparte para la medición anónima.

- **Petición:** «el juego se siente como si no tuvieras que hacer absolutamente nada (…) funcionaría bien si fuera al estilo de los juegos de hotel típicos, donde vas mejorando estaciones, vas mejorando personas que trabajan en las estaciones».
- **Estado:** implementado en rama, sin fusionar. **Prioridad:** alta.
- **Segunda petición (27/12, tras jugarlo):** «Esto mola, es la idea. Menos copia de esos juegos a nivel gráfico pero mola mucho la idea» y «Métele mucho más contenido». Hecho: estética de cartel impreso, 4 salas más, sucesos, encargos, discos, decoración, premios y gira.
- **Tercera petición (27/12, sobre cinco propuestas):** «Sí, empieza con el 1 y haz todas». Hecho: gestos por sala, equipo con habilidades, seis noches especiales, ropa/pintura/decoración a tu gusto y ciudades distintas. Los textos de habilidades y noches son propuesta, sin aprobar.
- **Cambio:** juego nuevo en una sola planta con personaje propio (`src/arcade/hotel/`). El código del Idle Studio de píxel no cambia.
- **Decidido por el propietario (27/12):** «El Local lo sustituye». Ocupa su entrada en la biblioteca; el antiguo sigue abriéndose con `?juego=idle-studio` y conserva sus partidas. Portada elegida el 27/12: «La noche».
- **Sin comprobar:** fluidez y tacto en un teléfono real, escucha del sonido y dificultad con jugadores de verdad.
- **Siguiente acción:** su orden de publicar (fusionar el PR 183).

## Arreglos de juegos, retos de hoy y prueba de LA MALETA (27/12/2026, rama `claude/project-thread-rapzh9`, sin fusionar)

El propietario eligió el 27/12 «Arreglos y LA MALETA a la vez».

| ID | Petición | Estado | Siguiente acción |
|---|---|---|---|
| SE-MESA | SEIS: mesa en horizontal y un solo ROBAR | En código, probado en navegador | Que el propietario lo pruebe en el móvil |
| MM-DIF | Mike&Money: MADRID más asequible y PEKÍN cerrado hasta limpiar MADRID | En código, probado con partidas simuladas | Ajustar con partidas reales del propietario |
| AR-HOY | Arcade: «Retos de hoy» con los 6 juegos que ya tenían reto diario; sustituye al «Reto de Yeppo» | En código, probado en navegador | Aprobación visual del propietario |
| AR-PESO | Arcade: portadas en miniatura (la destacada pasa de 160 a 71 KB) | En código | Medir en móvil real tras publicar |
| LM01 | LA MALETA: prueba jugable en 3D, solo enlazada desde `/test` | En código, fuera de la biblioteca | Que el propietario la pruebe y decida |

- MADRID: vida enemiga ×1,1, daño a Mike ×0,65 y jefe con 1.500 de vida (antes 2.100). El mismo jugador simulado pasa de 3 victorias en 20 partidas a 8 en 14. PEKÍN: daño ×0,85, 1 victoria en 10.
- Los retos leen lo que cada juego ya guarda en este navegador; no hay tablas nuevas ni DANZPOINTS.
- LA MALETA: siete piezas (chapa, single, LP, bombo, altavoz, bola, Yeppo). Dos iguales se unen; dos Yeppos se van con 500 puntos. MENEO sacude la maleta cada 12 uniones. Maleta de hoy con las mismas piezas para todos. Récord local, sin DANZPOINTS. Sonido sintetizado, sin grabaciones. La portada es una captura del propio juego, **provisional**.
- Rediseño gráfico de LA MALETA (27/12, pedido por el propietario: «Me gusta el juego pero métele un rediseño a nivel gráfico»). Dirección «cartel con volumen»: piezas como pegatinas troqueladas con volumen, maleta de vuelo real, pared de carteles rotos, tintas del cartel de SEIS. Las reglas no cambian. Revisado dos veces por tres revisores (arte, 3D y sensación de juego). Portada pedida por el propietario el 27/12 «estilo las de los demás con Roncero de protagonista»: `portada-roncero-v1.webp` (cartel 2:3) y `portada-roncero-movil-v1.webp` (menú del juego). Roncero parte de su dibujo aprobado de TEKNO K.O., con toque hippie; pendiente de su visto bueno. Falta probarlo en móvil real: fluidez, sonido y tacto.
- LA GIRA (27/12, elegida por el propietario en tarjeta): modo de 15 bolos con encargo y piezas contadas; si lo cumples, la maleta cierra. Estrellas según las piezas que sobran. Desde el 6 aparecen maleta estrecha, trastos (salen con una unión al lado) y, desde el 11, piezas frágiles. Cada quinto bolo es gordo. Código en `src/arcade/maleta/tour.ts`; progreso solo en el navegador, sin DANZPOINTS. Dificultad ajustada con jugadores simulados, no con personas. Los nombres y frases de los bolos son nuestros, sin aprobar. MALETA LIBRE y la de hoy no cambian.
- LA MALETA entra en la biblioteca del Arcade (27/12, autorizado por el propietario en tarjeta: «Publicar ya»).
- Portada con Alpi (27/12, pedida por el propietario): foto de Alpi riéndose con su cámara, enviada por el propietario (descartadas la foto seria y el dibujo; nada encima de la cara). `portada-alpi-v1.webp` sustituye a la de Roncero; en el menú del juego va por capas (`menu-alpi-*`) y Alpi se balancea despacio.
- Premios de LA GIRA (28/12, «Dale» del propietario): los tres bolos gordos (5, 10 y 15) regalan una maleta, LA ÁCIDA, LA DEL AFTER y LA DE ORO. Solo cambian el aspecto y valen en los tres modos; se eligen en LA GIRA y en Ajustes (`src/arcade/maleta/skins.ts`). Quien ya pasó esos bolos las tiene abiertas. Nombres y colores de Claude.
- CON OBSTÁCULOS (28/12, «un modo que haya obstáculos en la pantalla, en el propio mapa»): cuarto modo, partida normal sin encargos con algo dentro de la maleta que cambia cada 15 piezas: pivotes, suelo que arrastra, baldas, curvas, brazo que gira y barra móvil. Récord propio (`danz-maleta-obstaculos-v1`). Lista en `obstacles.ts`, física en `engine.ts` (`Twist`). Descartadas por el propietario las seis pantallas sueltas con encargo. Dificultad ajustada solo con jugadores simulados. Sin probar: móvil real, sonido y fluidez.
- LA BOLA (28/12, «meter la bola pero existan obstáculos hasta la base… muchos niveles estilo Candy crush»): quinto modo con 60 niveles en un camino que sube, seis zonas de diez (pivotes, baldas, barras móviles, trampolines, aspas, todo junto). Bolas contadas, caja en el fondo y tres estrellas (`danz-maleta-bola-v1`). Física en `shots.ts`, niveles en `shotLevels.ts`: generados y elegidos lanzando la bola desde todas las posiciones. Dificultad medida solo con lanzamientos simulados. Sin probar: móvil real, sonido y fluidez.
- LA BOLA, bolas que se unen (28/12, «quizá más tipos de bolas diferentes que unir?»): rosa, azul, naranja y dorada; dos iguales hacen la siguiente dentro de la caja o al tocarse en el aire, y la de espejos se une con cualquiera. Cada nivel pide una bola de un color (1 a 3 rosa, 4 a 9 azul, 10 a 40 naranja, 41 a 60 dorada). Las bolas de cada nivel salen siempre en el mismo orden (`shotLevels.ts`). Curva de dificultad medida con un jugador simulado de pulso irregular: pasa casi siempre los primeros niveles, un 50 % el 20, un 40 % el 30 y un 30 % los últimos.
- No probado: móvil físico, iPhone, sonido real ni fluidez con tarjeta gráfica.
- Revertir: cerrar el PR; `src/arcade/maleta/` y `public/arcade/maleta/` no los usa nadie más.

## Merendola Blindada (ME01) — juego nuevo y en directo (27/12/2026)

- **Petición:** «oleadas, torneo online y no online y duelo 1 vs 1», con los personajes del colectivo. La página pública suelta no admite partidas entre móviles, así que el directo se construye aquí. Hacerlo en una rama de prueba lo decidió Claude; no se ha fusionado.
- **Antes:** ARCADANZ no tenía este juego ni ningún modo en directo.
- **Implementado:** entrada en la biblioteca y en `/test`; historia de 12 misiones, 36 episodios, disfraces, taller y modos sueltos, con el progreso en el navegador (`merendola.*`) y sin DANZPOINTS. EN DIRECTO: salas con código de 5 caracteres, duelo de 2 y torneo de 4 (los huecos los lleva la máquina), revancha, abandono y corte del rival.
- **Cómo funciona:** Supabase Realtime Broadcast (`liveRoom.ts`). Los mensajes pasan de un móvil a otro y no se guardan: **sin tablas, migraciones, RLS ni datos de cuentas**. Solo viajan el personaje, el tanque y la partida; el avatar subido no se envía. Quien tenga el código puede entrar. Todo lo recibido se valida.
- **Consumo:** 8 envíos por segundo y jugador. El plan gratuito de Supabase admite 100 mensajes por segundo en todo el proyecto (enviados más recibidos): cada duelo gasta unos 32, así que caben unos tres a la vez.
- **Pruebas:** build y `npm test`; Playwright `merendola` y `arcade-library` en móvil, con dos pestañas y un servidor Realtime simulado. Duelo completo y torneo de tres personas más la máquina jugados por pilotos automáticos con 40-120 ms de retraso.
- **Sin probar:** la conexión real de Supabase, dos teléfonos físicos, FPS reales y sonido. El juego no se guarda para jugar sin conexión.
- **Pendiente del propietario:** probar un duelo con dos móviles; portada definitiva (la actual es una captura provisional).
- **Revertir:** quitar la entrada `merendola` de `App.tsx`, `ArcadeChooser.tsx` y `TestLab.tsx` y borrar las dos carpetas. No afecta a otros juegos ni a datos.

## Sugerencias de la revisión de juegos (27/12/2026)

- **Petición:** «Ejecutemos las sugerencias», sobre el informe de juegos del 24/12.
- **Estado:** implementado; pendiente de prueba en móvil físico y de aprobación para publicar.

| Juego | Antes | Ahora |
| --- | --- | --- |
| SEIS | Difícil jugaba casi igual que normal; mesas sin fin | Fácil deja escapar alguna carta; difícil simula la mesa sin ver cartas ocultas y empieza con una carta menos; aviso a las 5:55 y cierre a las 6:00 por puntos. Solo en práctica: la partida puntuada y la diaria no cambian |
| MIKE&MONEY | Cada partida empezaba de cero | EL FONDO DE MIKE: el dinero se guarda y compra cinco mejoras; seis fusiones de arma; rareza en las cartas de mejora |
| DROP DEFENSE | Se montaba a ciegas con un toque | El primer toque enseña el alcance y el segundo monta; cañón y láser eligen a quién apuntan; LÁSER DE PISTA (2 ★) y TAQUILLA (5 ★) |
| PINBALL | Sin nada que cambie con el tiempo | Reto de la semana por mesa, igual para todos, cambia el lunes en hora de Madrid |
| GROOVE NINJA | 7 frases de Scratch y rótulos de 8 px | 14 frases, seis en la segunda fase; rótulos grandes y con contraste |
| IDLE STUDIO (hotel) | Objetivo cortado a una línea, sala oscura, aviso pequeño | Objetivo entero, sala más clara y cercana, cartel con confeti al abrir un espacio |

- **Riesgos:** montar en DROP DEFENSE pide ahora dos toques. El equilibrio se ha medido con jugadores simulados, no con personas.
- **Fuera a propósito:** ¡AL BEAT! con temas reales (el tempo es aproximado y no se ha podido medir el máster) y visitar estudios de otros (necesita servidor).
- **Sin comprobar:** teléfono físico, FPS reales y sonido de oído.
- **Vuelta atrás:** revertir el PR. Lo guardado en el navegador usa claves nuevas y se ignora: `danz-mike-money-fondo-v1` y `danz-pinball-semana-v1`.

## SEIS más claro al abrirlo (27/12/2026)

- **Petición:** «En 6 no tengo claro cuando lo abres, no es intuitivo, preséntalo a un experto en lo necesario para ver qué mejorar o cambiar».
- **Qué fallaba:** la portada no decía el objetivo; la primera mano era al azar y podía abrir con un comodín complicado; Yeppo hablaba en dos sitios a la vez; el aviso de turno era genérico; ¡SEIS! y ME LO CALLO pesaban igual; y la guía se perdía si salías de la primera partida.
- **Ahora:** meta en la portada; primera partida corta y preparada (cinco cartas) que enseña color, número, especial y el grito, con una sola carta encendida en las tres primeras ideas; el aviso dice qué vale («color ROSA, otro 3 o una especial»); la ficha de la carta dice por qué encaja; botones principales en lima; SEIS se abre en la guía hasta que se termina, se elige otro modo o se gana una partida.
- **Sin tocar:** las reglas, la partida con premio, el reto del día y el reparto normal.
- **Límite:** revisión hecha por Claude con criterio de experto, no por una persona. Falta probarlo en móvil físico.

## Entrada y salida iguales en todos los juegos (27/12/2026)

- **Petición:** «Los menú de entrada al juego son raros. En general, para elegir modos, para salir atrás, etc».
- **Qué fallaba:** los modos estaban escondidos detrás de CAMBIAR; volver era una flecha sin texto; el botón de jugar cambiaba de nombre en cada juego; SALIR unas veces iba al menú y otras a la biblioteca; y el atrás del móvil sacaba del juego en plena partida.
- **Ahora:** «← Juegos» arriba; modos a la vista y, si uno está cerrado, dice cómo se abre; ajustes en su propio panel con LISTO; un solo botón, JUGAR AHORA. SALIR en una partida lleva al menú de ese juego. El atrás del móvil va paso a paso: cierra el panel, pausa, menú, biblioteca (`src/arcade/backStep.ts`).
- **Corregido:** en esta rama, sin publicar, DANZ Idle Studio no abría desde el cambio del objetivo; ahora hay una prueba que lo abre.
- **Sin tocar:** portadas, reglas, récords, controles y direcciones de cada juego. Los juegos de otras ramas (LA MALETA, OPERACIÓN BAFLE, EL LOCAL, HOTEL DANZ) lo aplican en su PR.
- **Límite:** el atrás se ha probado con el historial del navegador, no con un teléfono Android real. En Idle Studio el atrás funciona como antes.

## ME01 · Merendola Blindada: los seis puntos (27/12/2026)

- **Petición:** «Ha todos los puntos», sobre las seis propuestas: equipos en directo, cabezón en el tanque, reto del día, más escenarios, música y voces, y portada.
- **En directo:** sala de 2 (duelo) o de 4 (equipos, fútbol, salsas o torneo), con parejas a elegir y huecos para la máquina. Quien crea la sala lleva el reloj, el balón y el resultado. Consumo estimado con 4 móviles: unos 80 mensajes por segundo de los 100 del plan gratuito de Supabase, así que cabe **una** partida de 4 a la vez. No usa tablas.
- **Cabezones:** el creador enseña los de DANZPORTER guardados en ese móvil (`listHeads`). No se suben ni viajan en directo.
- **Reto del día:** sale de la fecha de Madrid; misma misión, piloto y tanque para todos. La marca y la racha viven en el móvil y se comparten como texto; no hay clasificación.
- **Escenarios:** estudio (bombos), club (láser) y furgoneta (curvas y frenazos), en `locales.js`. Seis misiones de historia pasan a ellos.
- **Música y voz:** una base sintetizada por escenario, sin archivos ni música protegida. La frase de derribar se graba con el micrófono, tres segundos como mucho, y se queda en el móvil.
- **Permiso cambiado:** `vercel.json` pasa de `microphone=()` a `microphone=(self)` para poder grabar. Afecta a toda la app; el navegador sigue pidiendo permiso.
- **Atrás del móvil:** usa `useBackStep`: pausa, menú, biblioteca.
- **Portada:** `portada-v2.webp`, hecha con el propio juego. Pendiente de aprobación.
- **Pruebas:** build, `npm test` (708) y Playwright `merendola` y `arcade-library` en móvil (10). Equipos, fútbol, salsas, torneo, abandonos y cortes con móviles simulados.
- **Sin probar:** conexión real de Supabase, teléfonos físicos, FPS, sonido y micrófono reales, y perfiles de tableta y ordenador.

## ME01 · Merendola Blindada: caras de la crew y estética DANZ (27/12/2026)

- **Petición:** «Este juego va en la app de danzapp. Tiene que tener su estética y poner las caras de los chicos ahí».
- **Caras:** los 12 pilotos llevan su cara dibujada de TEKNO K.O. como pegatina sobre el muñeco, también con el disfraz puesto. Salen en el tanque, la lista de pilotos, los episodios, las salas, los avisos y el resultado. Son recortes de `public/arcade/tekno-ko/*.webp` guardados en `public/arcade/merendola/caras/`; no se usan fotos.
- **Estética:** fondo oscuro, crema, verde ácido, botón inclinado con sombra rosa y tipografía Anton, como el menú de ARCADANZ. El mundo en 3D de juguete no cambia.
- **Portada:** `portada-v3.webp`, con los 12. Sustituye a la v2. Pendiente de aprobación.
- **Sin tocar:** reglas, misiones, historia, guardado y códigos.
- **Pruebas:** build, `npm test` (728), Playwright `merendola` y `arcade-library` en móvil (11) y capturas de los 12 con y sin disfraz.
- **Límite:** falta verlo en un teléfono físico.

## ME01 · Merendola Blindada: cabezas modeladas en 3D (27/12/2026)

- **Pedido del propietario:** las pegatinas no le sirven, se ven igual por los dos lados. Quiere caras hechas de verdad, distintas entre sí y nada cutres.
- **Hecho:** los 12 pilotos tienen cabeza propia modelada en 3D, con frente, perfil y nuca diferentes, y su propio cuerpo y ropa. Los 12 disfraces se han rehecho al mismo nivel. Sustituye a las pegatinas del punto anterior.
- **Retratos y portada:** `caras/` son ahora retratos sacados de esos modelos y la portada es `portada-v7.webp`. El propietario aprobó las cabezas del juego y rechazó las portadas v4 a v6. Generó él la ilustración militar y pidió a la crew en pequeño, dentro de un emblema: la v7 usa su tanque pintado y once medallas con las caras. Aprobada por el propietario el 27/12; falta la cara de un integrante. Ese día probó el directo con dos móviles reales y le funcionó bien.
- **Peso:** `cabezas.js` añade unos 1,2 MB comprimidos y `trajes.js` otros 0,8 MB, que se cargan después de abrir el juego.
- **Pruebas:** build, `npm test` (728) y Playwright `merendola` y `arcade-library` en móvil (11). **Falta** verlo en teléfonos reales, sobre todo la fluidez.

## Rey del Caño: fútbol callejero y liga dentro de la app (27/12/2026)

- **Petición:** juego estilo fútbol callejero con equipos propios, historia con los doce y una liga por jornadas entre los chavales; datos «en un apartado propio de la app del colectivo» y el juego dentro de este repositorio.
- **Antes:** no existía en la app. **Ahora:** entrada en la biblioteca y en `/test`; juego completo en `public/arcade/rey-del-cano/`, abierto en un marco del mismo origen por `src/arcade/cano/`. Guarda el progreso en el navegador y no da DANZPOINTS.
- **Liga:** cada cruce tiene ida y vuelta contra el equipo del otro movido por la máquina (3 puntos cada una) y un directo entre los dos (6 puntos). Fecha acordada, un aplazamiento por cabeza, 3-0 a quien no se presente. Se entra con la cuenta de la app y los demás solo ven el apodo. Quien administra (código de verificación) acepta equipos, empieza la liga y decide los resultados que no coincidan.
- **Datos:** esquema `cano`, aparte, sin tocar ninguna tabla existente. Migración `20261227190000_rey_del_cano_liga.sql`; la vuelta atrás está al final del archivo. Todo pasa por funciones `cano_*`; las tablas no se leen desde fuera.
- **Pruebas:** reglas en PostgreSQL local, partido en directo entre dos páginas con retraso, mensajes perdidos y recargas, y apertura, liga y atrás en la app. **Falta:** móviles físicos, dos teléfonos en redes distintas y aprobación de la portada (hecha con el propio juego).

### Rey del Caño: historia en viñetas (27/12/2026)

- Pedido: una historia chula que acompañe los partidos, con el avatar de cada chaval como capitán y su equipo como protagonista.
- Hecho: 15 partidos en 5 capítulos contados con viñetas de tebeo antes y después de cada uno. El malo es Don Palco. El capitán elige entre dos respuestas y cada una cambia algo del partido. Los 12 ayudan y se unen.
- Comprobado en ordenador, en vertical y apaisado, con simulación del equilibrio. Falta probarlo en un móvil real.
- Premios de la historia (elegido por el propietario): cada llave da tres prendas o peinados que solo se ganan ahí, quince en total. Salen con candado en el creador hasta conseguir la llave.

### Rey del Caño: personajes nuevos (27/12/2026)

- Petición: los muñecos no convencían; de cuatro estilos presentados se eligió el A, «como los de los tanques».
- Hecho: caras esculpidas (`cabezas.js`), ojos con párpado, barbas, gafas, puños, zapatillas y proporciones nuevas para los 12, los equipos y los demás seres. Se conservan todas las opciones y los equipos guardados.
- Corregido: `red.js` y `historia.js` repetían un nombre y el partido en directo no se cargaba. La prueba de la app ahora falla si la página da un error.
- Pendiente: probarlo en un móvil real.

### Rey del Caño: truco de firma (27/12/2026)

- Elegido por el propietario: solo lo tiene el capitán, se monta con dos movimientos (comienzo y remate, 36 combinaciones) y nombre propio, y da más flow con un momento especial. No regatea mejor que un truco normal.
- El botón de truco pone «Firma» cuando está listo y se recarga en 25 segundos. Los equipos ya guardados tienen uno automático. Se monta en el creador y en la plantilla.
- Comprobado: 140 partidos simulados con y sin él (8,1 y 7,9 goles por partido).

### Rey del Caño: la liga va con la cuenta de la app (27/12/2026)

- Petición del propietario: que cada persona, registrada con su cuenta, monte su equipo dentro del juego. Sustituye al apodo con PIN, que no llegó a publicarse.
- Migración `20261227220000_rey_del_cano_cuentas.sql`: un equipo por cuenta (`cano_mia`), sin acceso a la liga sin sesión. De la cuenta solo se guarda el identificador; los demás ven el apodo. Aplicada por la persona y comprobada en Supabase el 27/12/2026 (sin acceso anónimo, un equipo por cuenta).
- Pendiente, segunda parte del pedido: catálogo muy amplio de personajes por familias.

### Rey del Caño: catálogo de personajes (27/12/2026)

- Pedido por la persona: que cada cuenta monte su equipo dentro del juego eligiendo entre muchísimas variedades.
- Hecho: 244 personajes de partida en 9 familias con buscador (`catalogo.js`) y 22 animales modelados (`animales.js`). Los famosos son parodias con otro nombre. Cada animal juega con las ventajas de un tipo que ya existía, así que no cambia el equilibrio.
- Las claves del catálogo van en los equipos guardados: no se renombran y se añade siempre al final.
- Falta: verlo en un móvil real.

### Rey del Caño: publicación (27/12/2026)

- Petición del propietario: «Mete lo que tenemos ya en la app de danz».
- La liga ya está creada en Supabase: la pegó el propietario en el editor SQL (la misma migración `20261227190000`, en una línea). Comprobado: 19 funciones iguales a las probadas, RLS en las 7 tablas, sin acceso directo desde fuera.
- **Aviso:** al hacerse desde el editor, la migración no figura en el historial de Supabase. Antes de un `supabase db push`, marcarla con `supabase migration repair --status applied 20261227190000`.
- Sin probar: la liga y el directo contra el Supabase real con dos móviles, y la fluidez en teléfonos.
- Revertir: quitar la entrada `cano` de `App.tsx`, `ArcadeChooser.tsx` y `TestLab.tsx`. La vuelta atrás de los datos está al final de la migración.

## Letra pequeña (LP01) — juego nuevo (27/12/2026)

- **Petición:** «Este juego va en danzapp», sobre el juego estilo Monopoly hecho como página suelta. Montarlo en una rama de prueba lo decidió Claude. El 27/12/2026, tras ver la versión con los doce («Me gusta»), el propietario eligió «Sí, publícala ya», avisado de que las salas no se habían probado entre móviles reales.
- **Antes:** ARCADANZ no tenía este juego.
- **Implementado:** entrada en la biblioteca y en `/test`; partida contra la máquina, de 2 a 4 pasándose un móvil y de 2 a 4 cada uno en el suyo. En CON AMIGOS se crea una sala con un código de cuatro letras y un botón INVITAR que manda el enlace (`&sala=ABCD`). El atrás del móvil va por pasos: panel, pausa, menú, biblioteca.
- **Cómo funciona el directo:** Supabase Realtime Broadcast (`liveRoom.ts`). Los mensajes pasan de un móvil a otro y no se guardan: **sin tablas, migraciones, RLS ni datos de cuentas**. Viajan el apodo escrito, el personaje, las decisiones y las bromas de quien crea la sala. Quien tenga el código puede entrar. Todo lo recibido se limpia y se valida. Si alguien se cae, otro móvil decide por él a los 15 segundos y puede volver con el mismo código.
- **Consumo:** es por turnos. Cada móvil repite su estado cada 4 segundos y al decidir; una sala de cuatro ronda los 4-6 mensajes por segundo de los 100 del plan gratuito, contando envíos y entregas (estimado).
- **Guardado:** solo en el navegador (`letra4.*`), sin DANZPOINTS ni clasificación.
- **Pruebas:** build, `npm test` (728) y Playwright `letra` y `arcade-library` en móvil (10). Partidas automáticas completas de 2, 3 y 4 móviles con una conexión simulada, incluidas una caída y una vuelta: todos acaban con el mismo resultado.
- **Sin probar:** la conexión real de Supabase, teléfonos físicos, FPS y sonido reales, y perfiles de tableta y ordenador. No se guarda para jugar sin conexión. Con movimiento reducido solo se acortan las animaciones de los paneles, no las del pueblo.
- **Los doce del colectivo (27/12/2026):** el propietario eligió «Sí, y menús como la app» y con ello confirmó que los doce están de acuerdo. Son personajes nuevos de cuerpo entero (`colectivo.js` y `gente/*.bin`), hechos sobre las cabezas 3D aprobadas en Merendola Blindada (rama aparte, que no se ha tocado). Cada uno tiene su voz, sus frases y un gesto distinto al mentir; los gestos los propuso Claude. Los rivales salen de los doce. Los ocho vecinos de antes siguen en «Vecinos», con sus retos. Cada modelo pesa unos 100 KB comprimido y se baja solo si sale en la partida. No se ha subido ninguna foto.
- **Menús:** oscuros, con verde ácido y Anton. Al perder contra la máquina sale PARTY OVER. El pueblo no cambia.
- **Pruebas de esta parte:** build, `npm test` (728), Playwright `letra` y `arcade-library` en móvil (10), partidas automáticas y salas simuladas de 2 y 3 móviles con caída y vuelta. Los triángulos por imagen suben hasta un 24 % respecto a los personajes anteriores.
- **Equipos lentos:** si el juego va lento baja la nitidez, y por debajo de 14 imágenes por segundo quita también la sombra. Sin tarjeta gráfica (dibujo por software) empieza ya con nitidez mínima, sin sombra y con huecos entre imágenes; `?entero` en la dirección del marco lo evita. Salió de la prueba de dos móviles, que se quedaba sin tiempo en CI: con un solo núcleo compartido con otra prueba 3D tarda 24 segundos. Esa prueba usa tamaño de móvil en todos los perfiles. Sin medir en un teléfono.
- **Pendiente del propietario:** probarlo con dos móviles y mirar la fluidez.
- **Revertir:** quitar la entrada `letra` de `App.tsx`, `ArcadeChooser.tsx` y `TestLab.tsx` y borrar las dos carpetas. No afecta a otros juegos ni a datos.

## Online y clasificaciones en los juegos (OC), 28/12/2026

**Petición del propietario:** «Creo que lo suyo es meterle online y clasificaciones a los juegos que lo necesiten ahora.» La elección de juegos, los nombres y los textos son de Claude, sin aprobar.

| ID | Asunto | Estado | Prioridad y siguiente acción |
| --- | --- | --- | --- |
| OC01 | Clasificación común con alias elegido, de la semana y de siempre: Vinyl Cut, Destrucción LA NOCHE, Jack LA FUGA, LA MALETA, ¿Y LAS LLAVES?, TwoHandsJokano, OPERACIÓN BAFLE y Drop Defense. Los retos de hoy de LA MALETA, ¿Y LAS LLAVES? y DANZPORTER tienen tabla del día. | Implementado y probado con simulación. Migración `20261228120000_arcade_clasificaciones` aplicada por el propietario desde el editor SQL el 28/12 y comprobada; no figura en `schema_migrations`, no repetirla. | P1. Probar en el móvil antes de publicar. |
| OC02 | TEKNO K.O.: duelo online con código o enlace, sin cuenta y sin guardar nada. | Implementado y probado entre dos navegadores con red simulada. | P1. Probar entre dos móviles reales. |
| OC03 | SEIS online con amigos (PR 156), pasado a la versión actual. | Implementado. Sus migraciones `20261213090000` y `20261215080000` ya estaban aplicadas: no repetirlas. | P1. Probar entre dos móviles reales y cerrar el PR 156 al publicar. |
| OC04 | Invitar con el botón de compartir en todos los juegos con online, y menos modos a la vista (petición del propietario, 28/12). Un solo sistema (`src/arcade/invite.ts`): el enlace abre el juego dentro de la sala. TEKNO K.O., SEIS, Merendola Blindada y Letra pequeña: «Jugar con un amigo»; Rey del Caño: «Avisar a mi rival»; HOTEL DANZ: «Invitar» a la sala. Si el juego pide cuenta, la invitación espera una hora y sale en «Tu cuenta». Quien llega por enlace espera hasta tres minutos a quien invita. | Implementado y probado entre navegadores con red simulada. Sin probar: móviles reales, y si en iPhone el enlace abre la app instalada. | P1. Probar entre dos móviles. Todo juego nuevo con online usa este sistema. |
| OC05 | Cola de entrada para el online (petición del propietario, 28/12: «que eso sí o sí exista»). Con el directo lleno, una partida nueva espera su turno por orden y empieza sola cuando cabe; la que está en marcha no se corta. TEKNO K.O., Merendola, Letra pequeña y Rey del Caño; el hotel y SEIS cuentan y el hotel cede sitio. Caben a la vez un TEKNO K.O., o dos duelos de tanques, o una partida de tanques de cuatro, o un Rey del Caño, más unas cuantas de Letra pequeña. | Implementado y probado con servidor simulado y base local; migración `20261228160000` aplicada por el propietario y comprobada el 28/12; sin medir con móviles reales | Alta | Prueba con cuatro móviles |
| OC06 | Resumen de goles en el directo de Rey del Caño (petición del propietario, 28/12: «solo del que se juega online»). Cada móvil guarda la jugada de cada gol y al acabar sale «Ver los goles»; tocar pasa al siguiente. No gasta mensajes ni se guarda después. | Implementado y probado con dos pantallas simuladas; sin móviles reales | Media | Probarlo en un partido de liga en directo |
| OC07 | Pasar a Cloudflare el directo de los juegos rápidos (petición del propietario, 28/12: «Haz lo de cloudfare»). Servidor en `cloudflare/salas`, cliente en `src/arcade/directo.ts`. Si Cloudflare está lleno, gastado o bloqueado por la red de alguien, toda la sala pasa sola a Supabase, con su cola. | Servidor `danz-salas` publicado el 28/12 en la cuenta gratuita del propietario (`danz-salas.danzcollective.workers.dev`); la app que lo usa está en el PR 194, sin publicar. Probado en local con dos móviles simulados; falta con móviles reales | Alta | Probarlo con dos móviles y publicar |

Límites conocidos: la marca la envía el móvil y el servidor solo comprueba topes y ritmo, así que un tramposo podría colar una falsa. Por eso no da DANZPOINTS. El plan gratuito de Supabase permite 100 mensajes por segundo para todo el proyecto: con las simulaciones, uno o dos duelos de TEKNO K.O. a la vez.

## Jolt y Effekseer en los juegos (28/12/2026) — en prueba, sin publicar

- **Petición:** «Prepara las 2 útiles y úsalas solo en lo que de verdad aporte». De los otros ocho repositorios que pasó no se instala ninguno sin que lo diga.
- **Jolt Physics 1.1.2 (Destrucción, LA NOCHE):** los trozos de lo que rompes caen, chocan y se quedan unos segundos en el suelo; focos, altavoces, carteles y los ocho paneles de la pantalla se descuelgan; el cañón, el guante y el DROP empujan los restos. Código en `src/arcade/physics/` y `destruction/rubble3d.ts`. Las reglas, los puntos y la dificultad no cambian.
- **Effekseer 1.80.8 (OPERACIÓN BAFLE, aspecto 3D):** chispas en el HOME RUN y en el DROP. La recreativa y el aspecto píxel no lo cargan. Archivos y licencias en `public/vendor/`.
- **Descartado:** Effekseer en Groove Ninja (ver banco de ideas) y muñecos de Jolt en OPERACIÓN BAFLE, porque en ese juego a quien le das se va bailando.
- **Peso comprimido:** Jolt, unos 0,9 MB al empezar LA NOCHE; Effekseer, unos 0,6 MB al empezar una misión en 3D. No entran en la descarga sin conexión ni se bajan con el ahorro de datos del navegador (donde lo indica). Si no cargan, cada juego usa sus efectos de antes. Efectos ligeros quita Jolt; movimiento reducido quita Effekseer.
- **Pruebas:** `tests/debris.test.ts`, `npm test`, build y Playwright de los dos juegos en ordenador, tableta y móvil simulados.
- **Sin probar:** móvil real, fluidez, y gasto de memoria (Jolt reserva 134 MB de memoria virtual).
- **Revertir:** deshacer el PR; no toca datos.

## Modos que se entienden a la primera (MO), 28/12/2026 — en prueba, sin publicar

- **Petición del propietario:** «hay 4 modos que yo en realidad cuando abro la aplicación de nuevas no sé qué son… Tiene que ser más intuitivo y eso pasa en todos los juegos».
- **Rechazado:** una lista de filas con icono y frase («no conozco ningún juego que los tenga así»). **Elegido por él (boceto A):** «Así mucho mejores, cambiamos en todos los juegos por este estilo a».
- **Ahora, en todos los juegos:** portada entera, placa con el modo actual, un botón grande de jugar y CAMBIAR. CAMBIAR abre carteles, cada uno con una escena real de ese modo y pocas palabras; tocar uno empieza (o abre su pantalla si falta elegir algo). Calendario = el de hoy, candado = cerrado. Ajustes, sonido, ayuda y pantalla completa, tras el icono de ajustes; CON AMIGO junto a jugar en los juegos con online.
- **Dónde:** `ArcadeLobby.tsx`, y `public/arcade/comun/portada.js` para Merendola, Rey del Caño y Letra pequeña. Escenas en `public/arcade/modos/`.
- **Para un modo nuevo:** `note` de pocas palabras e `image` con una escena propia; `today` si cambia cada día y `setup` si hay que preguntar algo antes.
- **Arreglado de paso:** el atrás del móvil en Jack salía a la biblioteca desde los modos en vez de volver a la portada.
- **Depende de** el PR 194 (menús con amigo y clasificación). Nombres, frases y escenas de Claude, sin aprobar.
- **Sin probar:** móvil real.
- **Revertir:** deshacer el PR; no toca datos ni récords.

### LP01 · Arreglos tras la revisión de 14 expertos simulados (28/12/2026)

Estado: **publicado el 28/12/2026** (PR 200), a petición del propietario; falta su opinión tras probarlo en el móvil.

- Partidas: «Seguir» ya abre una partida con alguien arruinado; la pausa (y ocultar la app) detiene de verdad reloj y animaciones, salvo en sala, donde se llama «Menú»; tocar el pueblo no cierra «¡Trampa!», que dura 3 s, enseña la cuenta atrás y recuerda el gesto; Atrás cierra la pausa en vez de abandonar; móvil tumbado con menú y botones a la derecha.
- Rivales: cada jugarreta que se dice sin enseñar la carta hace que cuele menos, sobre todo si se repite, y lo dicen en voz alta. Con dados limpios el gesto sale el 6 % de las veces (antes 16 %). Simulado: repetir «Liar» ganaba el 75-89 % y queda en el 6 % (12 rondas) y el 27 % (6 rondas); leer gestos y usar cartas de verdad gana alrededor de la mitad.
- Tutorial: si pagas la primera mentira, se destapa; en la segunda lección tu mentira siempre cuela; las rondas que dice son las de la partida.
- Textos y reglas: multas y robos anuncian lo que se paga; el plátano culpa a quien lo puso; no se detiene a un preso ni en huelga por cruzarse; el periódico enseña siempre un anuncio; en empate deciden las monedas sueltas y se dice.
- Salas: un mensaje sin víctima o con un personaje inventado ya no rompe la partida; móviles con reglas distintas no se encuentran (`REGLAS` en `red.js`, subirlo al cambiar reglas); pantalla encendida; la partida ya no queda a la vista en la consola.
- Prueba nueva: `tests/letraRules.test.ts` (ninguna receta repetida puede ganar el 45 %).
- El corrillo (28/12): cuando alguien pide un precio, los que miran opinan «Cuela» o «Huele a trola» en 5 s (8 con tiempo largo). El visitante lo ve antes de decidir y las máquinas hacen algo de caso. Si se destapa, acertar da 1 moneda y fallar la quita; con ojeriza se aconseja mal a propósito. Con un solo móvil las personas opinan con el pulgar. Simulado: unas 14 votaciones por partida, y votar bien sube la victoria unos 2 puntos.
- Pendiente: probar en móviles reales; personalidad propia de cada rival; cortes de cobertura largos en sala.

### ME01 · Merendola Blindada: fallos y partidas justas (28/12/2026)

Estado: en rama `claude/merendola-expertos`, **sin publicar**; falta que el propietario lo pruebe y diga que sí. Sale de la revisión de 15 expertos simulados.

- Creador: «Personalizar» salía vacío con los 12; ahora conserva su cabeza 3D y deja cambiar nombre, baile, voz, poder y frases. Texto de los campos legible. Avisa si sales sin guardar o si no queda sitio en el móvil. Los códigos MB1 llevan un octavo campo opcional con la cabeza; los antiguos siguen valiendo.
- Misiones: ninguna de la campaña se gana ya quieto (antes, hasta 20 de 20 simulaciones). Una cuarta parte de derribos o bailes tiene que ser tuya; el equipo te espera si no juegas; «Aguanta el hervor» cuenta solo si disparas y da 5 vidas.
- Tanques: vida ajustada en siete bases; en duelos simulados las medias quedan entre el 67 y el 78 % (antes, del 33 al 100 %).
- En directo: si alguien se va, se le espera 20 s con el tanque protegido y puede volver; pasado ese tiempo pierde. Un solo resultado para los dos móviles.
- Palillo de Ron007 con la punta en verde aceituna (antes roja, parecía un cigarrillo).
- Pruebas: `tests/e2e/merendola.spec.ts` (los 12 se personalizan y guardan su cabeza; ninguna misión de la campaña se gana quieto). La ausencia en directo, solo con dos páginas y conexión simulada.
- Sin probar: móvil real y dos móviles con la espera nueva. «Al ritmo del grifo» no se puede medir con la máquina, que no baila al compás.
- Versiones distintas en una misma sala no reparten el resultado igual: recargar los dos móviles al publicar.

### ME01 · Merendola Blindada: el resto de la revisión (28/12/2026)
- **ME01 · Merendola Blindada, tanques de calle (29-12-2026, sin publicar, PR 208).** Cuatro bases (carrito, furgoneta de churros, bañera, contenedor), ruedas de alcantarilla, cinco dibujos sobre la pintura (sombreador en `arte.js`, sin texturas) y placa con número 0-99 o el nombre del personaje, nunca texto libre. Se ganan por misiones de episodio (`VITRINA.misiones`). El código MT1 pasa de 6 a 8 datos; los códigos viejos siguen valiendo.

Estado: misma rama `claude/merendola-expertos` (PR #208), **sin publicar**. Petición del propietario: «Solucionemos todo lo que han dicho expertos».

- **Mandos y sonido:** aprendizaje de mandos la primera vez, zurdos, vibración, ajuste del compás, flechas de quién te da, música y efectos por separado.
- **Celebrar:** baile a compás, escena final, foto para compartir, final de la historia, ayuda tras varias derrotas y revancha en directo.
- **Aspecto y carga:** luz propia en cada sitio, seis planos distintos, ruedas que giran, boca y ojos nuevos en el creador, miniaturas de piezas. `cabezas.js` y `trajes.js` ya no existen: cada cabeza y cada disfraz va en `gente/<id>.js` y `gente/<id>-traje.js`, se piden cuando hacen falta y llevan caché de un año (`vercel.json`). **Si se cambia uno, hay que subir el `?v=` de `pideCabeza` en `pandilla.js`.**
- **Disfraces rehechos** por parecerse demasiado a personajes conocidos: Chispíxel (una pila), El Portón Verde, Capataz Bau y Son Rizos (rulos y batín).
- **Motivos para volver:** vitrina con 11 adornos y pinturas (estrellas de episodios y sellos por día jugado, que no se pierden), reto de hoy con otra puntuación, premio en 3D con «Ponérmelo», código `MP1-` para pasar el progreso a otro móvil. Los disfraces no dan ventaja en el reto de hoy ni en directo.
- **En directo:** los golpes van numerados y se repiten hasta que el otro móvil los confirma; tope de daño por tanque; el resultado se comprueba; elegir piloto dentro de la sala; ocultar nombre y echar. Los nombres de fuera pasan un filtro y sus frases salen de una lista cerrada. El latido de `directo.ts`, que comparten los demás juegos, pasa de 3 s/5 s a 1,5 s/2,5 s y se reconecta al volver la red.
- **Datos:** fotos y voces pasan a IndexedDB (`merendola`, almacén `medios`), con traslado automático. `RETIRADOS` en `pandilla.js` quita nombre, cara y disfraz a quien pida salir.
- Merendola Blindada, 29-12-2026: 20 personajes nuevos (`famosos.js`), cada uno con cabeza propia, poder, frases y episodio de tres misiones; se fichan al acabar su episodio y con todas las estrellas sale la versión dorada. Acabado gráfico nuevo (`ACABADO` y `CONTORNO` en `arte.js`), sombras de contacto y manos con dedos en los 12, y retratos de menú rehechos. Los 24 extras anteriores siguen en la historia, pero ya no salen de rivales al azar. Publicado el 29-12-2026 (PR 208).
- Merendola Blindada, 29-12-2026: de los 24 extras antiguos el propietario se queda con ocho (Gambín, Brocolón, Conde Cubito, Momirollo, Nigiri-san, Aguazombi, Gomialien y Sir Tenedor), esculpidos de nuevo con el acabado de los demás (`gente/<id>.js`). Los otros 16 salen del juego: `JUBILADOS` en `pandilla.js` dice quién les sustituye en códigos y partidas guardadas, y sus misiones y estrellas ganadas siguen contando en la vitrina. Zanahorios es el jefe final de la historia y se ficha también al ganarla. Publicado el 30-12-2026 (PR 211).
- Merendola Blindada, 30-12-2026, segunda revisión, publicada el 30-12-2026 (PR 213):
  - Misiones: los duelos se acaban en menos de un minuto de media (los rivales te buscan y hay flecha si no los ves), tartas, huida y robo ajustados con partidas simuladas, once rivales con manía propia (`MANIA` en `disfraces.js`).
  - Salas: recargar o perder la conexión devuelve a la misma partida hasta 20 s después; la revancha no espera a quien se fue; si se va el anfitrión no gana nadie; el historial va por móvil y apodo. La sala comparte el apodo y un identificador al azar del móvil (`VERSION` 31): los dos móviles deben recargar al publicar.
  - Nuevo: «Numerito» (`NUMERO`): ocho aciertos seguidos o un baile completo convierten el especial en estrella dorada; no sale en directo. Pantalla «Los 40», presentación de cada misión (`#telon`), siguiente fichaje al acabar, y reto de hoy con enlace para picar a un amigo (`&reto=FECHA_PUNTOS_APODO`, se comprueba y se borra de la dirección).
  - Aspecto y fluidez: partículas con contorno, menos humo, transparencia de tebeo solo delante del jugador, final más cercano, 60 imágenes por segundo como tope y calidad automática que primero quita sombras.
  - Sin probar: móvil real y dos móviles reales con esta versión.
- Merendola Blindada, 30-12-2026, mapas (PR 214, publicado el 30-12-2026 con el sí del propietario): el propietario notó que «solo hay un mapa». `formas.js` da a cada sitio plano, salida, suelo y trampa propios (arroyo, fogones, castillo con tren, cabinas, pista redonda con balcón y furgoneta estrecha), siempre con simetría de punto. Las tres primeras misiones pasan en tres sitios y «Al azar» no repite. `VERSION` 32. Probado con partidas simuladas; falta móvil real.
- Merendola Blindada, 30-12-2026, batalla nueva (PR 214, publicada el 30-12-2026), aprobada por el propietario tras un comité de nueve expertos simulados: el plato cambia de sitio cada 17 s (`foco`, `ZONAS`), los puntos premian bailar (`PTS`) y con 100 no se gana: hay que aguantar cinco segundos en el plato (`baile`). El tiro mantenido cae en el pulso, el Numerito se carga con una barra que no baja al caer y no disparan a la vez más de dos rivales en normal (`CERCO`). Solo cambia la Batalla: las misiones guardan sus puntos. Medido en 276 batallas de la máquina en normal: dos minutos y medio de media, una de cada cuatro remonta. Además: Ajustes de la portada, ayuda de mandos, «Siguiente misión» directa, platos y salsa por encima del agua, aviso si algo no carga (`carga.js`), volumen de efectos y cámara vertical más alta. Troncoso, Zanahorios y el Dr. Extrarradio tienen aspecto, frases y misiones propias (`herramientas/extras5.py`). Falta móvil real.
  - Segunda vuelta de expertos (30/12, sin publicar): el plato vale 1,2 por segundo y el baile 3; si se acaba el tiempo también hay último baile; zona lateral justa en la furgoneta; aro, acierto y tiro mantenido con el mismo retraso de audio (hasta 450 ms, Bluetooth); luz del plato baja; flecha siempre dentro; motivo de la derrota; aviso si el móvil cierra el 3D; los cien números de la placa cuentan como un premio. Pendiente del plan: batalla en el camino principal, premios en todos los modos, música por mapa, bailes con brazos, batalla en salas y cabezas más ligeras.
- Merendola Blindada, 30-12-2026, batalla al centro y migas (PR 216, publicada con el sí del propietario del 30-12-2026): `PRIMERA` sale tras la misión 1 (a 50 puntos) y deja la batalla como modo por defecto; tres misiones de la historia pasan a `k: 'batalla'` (`nueva` y `tope` en `juego.js`); nivel `medio` («Normal»), el de antes se llama «Picante»; `pocas()` enseña tres modos hasta la tercera partida. `merendola.migas` = `{ m: migas, n: partidas }`, una por acabar y otra por ganar, con 24 adornos en `MIGAS` (`taller.js`); viajan en el código MP1 (posición 6). VERSION 33. Tercera revisión (cinco expertos simulados, media 6,7): botones del final fijos, revancha en grande al perder la primera batalla, marcador sin recortar, cámara trasera al elegir adorno, una sola miga al repetir misión ganada. Dificultad: nivel `fuerte` («Muy picante»), `sugiere()` ofrece subir o bajar (nunca cambia solo), `acecha()` avisa antes de que dispare quien no ves; los finales de episodio siguen siendo un enfrentamiento básico (duelo, derribos o puntos), regla del propietario. Un jugador medio simulado gana 96/78/54 % en Normal, Picante y Muy picante. Batalla en las salas (VERSION 34, los dos móviles deben recargar): modo `batalla` (`redbat` en `red.js`), dos contra dos con la máquina en los huecos y es lo que abre «Invitar a varios». Un móvil lleva plato, marcador y último baile (`cuentaBatalla`/`sigueBatalla`). En las partidas por equipos, si un móvil calla 3 s la máquina conduce su tanque y se lo devuelve al volver; si calla el que lleva la partida, a los 4,5 s la lleva el siguiente (`p.J`). La sala también pasa al siguiente si se va quien la creó (`m.e`), y quien llega con la partida empezada espera dentro. El duelo de dos sigue igual: se espera 20 s. Sin probar en móviles ni redes reales.
- Merendola Blindada, 30-12-2026, fallos de la revisión de equipo completo (PR 216, VERSION 35): 52 de 53 arreglados. Lo que conviene saber: `solidAt(…, true)` es para la cámara y no ve lo fino; `junta()` une el progreso de dos ventanas antes de guardar; `jugado` evita migas sin tocar nada; el compás ya no se ajusta solo (`afinado` = ajustado a mano); `NIVELES` deja «Difícil» solo para el torneo; `cartel()` avisa si se pierde el 3D o un error se repite 20 veces; retos de los últimos siete días (`deAyer`); cada base tiene su altura de adorno (`ad`); la mesa de la sala lleva la versión (`V`). `src/arcade/directo.ts` (todos los juegos en directo): si Cloudflare deja de responder a media partida y el móvil tiene red, la sala y su partida pasan a Supabase. Pendiente del propietario: permiso escrito de los 12 y el palito de Jokannon. Sin probar en móviles reales ni de oído.
- **Falta y depende del propietario:** página de privacidad (hacen falta responsable y contacto), permiso por escrito de los 12 y, si se quiere el progreso en la cuenta, una tabla en Supabase.
- **Sin probar:** móviles reales (fluidez, vibración, sonido) y directo real; solo conexión simulada.

### LP01 · Sonido (28/12/2026)

Estado: **publicado el 28/12/2026** (PR 207), aprobado por el propietario tras oír una muestra.

- Música electrónica propia a 124, hecha con osciladores (`musica.js`, sin audios ajenos): va sumando capas según pasan las rondas, se queda en vilo en los duelos, se corta en seco con «¡Mentira!» y vuelve al saberse la verdad.
- Música y efectos por canales separados a un compresor. Medido sin altavoz: unos 11 dB más que antes en la calle y 5 dB en los duelos, con pico de 0,65 sobre 1.
- El sonido arranca al levantar el dedo (lo que pide iPhone) y se reanuda al volver a la app. Botón de silencio en el menú.
- Sin probar: altavoz de móvil real, iPhone.

### LP01 · Noche de DANZ (28/12/2026)

Estado: en rama `claude/letra-noche`, **sin publicar**; falta que el propietario vea las imágenes y lo apruebe.

- La primera ronda es de tarde y la última, noche de fiesta (`noche.js`): cielo, estrellas, ventanas, farolas, guirnaldas, focos y letrero DANZ. El menú, al atardecer. Solo luz y decorado: no cambia reglas, así que `REGLAS` no sube.
- Torres de altavoces junto al reloj que laten con la música; con «¡Mentira!» se apagan los focos hasta que se sabe la verdad. Sin destellos: con movimiento reducido no laten ni barren.
- En los careos entra un foco cálido para que los gestos se lean igual de noche. Aro del color de cada cual bajo su ficha.
- Coste medido sin tarjeta gráfica: 20 llamadas de dibujo más (198 a 218) y un 11 % más de tiempo por imagen. Sin probar la fluidez en un móvil real.
## DANZPORTER v13 · revisión de 12 expertos (28/12/2026) — PR nueva, sin mergear
Informe: Claude Doc «DANZPORTER: herramientas y panel de 12 expertos». El usuario eligió «Todo» (bloques A–E); el bloque F (online y social) necesita migración y aprobación aparte.
- **A:** RALLY ISOMÉTRICA gira el joystick con la cámara (arriba = alejarse de la cámara); Escape pausa en vez de salir; salir a mitad de carrera pide confirmación; REINICIAR CARRERA en la pausa; AUTO ya no pasa a 2D a mitad de carrera (primero quita sombras, luego baja resolución, y el 2D espera a la siguiente salida); audio con limitador, motor más bajo, fanfarria solo al ganar; sombras horneadas; textos (CLAXON, NO HAS TERMINADO).
- **B:** turbo de derrape con empuje inmediato por nivel; niveles de derrape más rápidos con sonido y vibración propios; choques con rebote; cámara isométrica que se abre con la velocidad y tiembla al chocar (sin movimiento reducido); dorsal en el casco y placa trasera.
- **C:** rivales normalizados al kart de serie (gana el estilo, no las piezas); CREW RACE a .92 (entre COPA PLATA y ORO, calibrado con simulación: sin derrapar se ganan 2 de 7 circuitos, derrapando 6); copas .92/1.00/1.06/1.12/1.17; objetos y vinilos también en las copas; la copa siguiente se abre desde el 2.º puesto; repetir copa ganada paga la mitad; SIGUIENTE OBJETIVO tras la contrarreloj; racha de días del RETO DEL DÍA.
- **D:** vueltas por circuito en carrera (Speedway 5, Dock y Terraza 4, resto 3; la contrarreloj sigue a 3 para no romper récords, fantasmas ni medallas); bordillos rojos y blancos en el vértice de cada curva cerrada y carteles de frenada 100/50.
- **E:** mando por Gamepad API (P1: stick o cruceta, A/RT gas, B/LT freno, RB/X derrape, Y objeto, LB boxes, START pausa); teclas por posición física (AZERTY); MOVIMIENTO SUAVE y TEXTO GRANDE en ajustes; RIVALES RELAJADA/NORMAL/PICANTE en CREW RACE; estelas y chispas sin parpadeo; letra mínima de 10 px.
- Segunda tanda («Sigamos», 28/12): taller completo por 7.230 fichas (antes 9.870); estrellas por copa (3 campeón, 2 segundo, 1 tercero) en el selector de copas; TIENDA en COPA Y TALLER que vende por 400 fichas los cosméticos aún no ganados (los trofeos de copa no se venden); 12 LOGROS calculados con lo ya guardado; marca › ›› ››› por nivel de derrape además del color.
- Pendiente de esta revisión: bloque F (online y social, necesita migración y aprobación).
- Verificado: tsc, `npm test` (863), `npm run build`, Playwright de kart, cámara y menús, capturas de bordillos y dorsal. Sin probar: móvil físico, FPS reales y un mando físico.

### FB01 · Futbolín Backstage (29/12/2026)

Estado: en rama `futbolin-backstage`, **sin publicar**. El propietario pidió la rama de prueba el 29/12; falta que lo pruebe en el móvil y apruebe la portada y el nombre.

- **Dónde:** el juego entero en `public/arcade/futbolin-backstage/` (módulos sin compilar, three.js r180 y PeerJS propios en `lib/`), en un marco del mismo origen; `src/arcade/futbolin/` le presta las invitaciones, la salida y el atrás. No entra en la caché sin conexión.
- **Datos:** todo en `localStorage` con el prefijo `futbolin.`. Sin cuenta, sin DANZPOINTS y sin tocar Supabase.
- **Online:** de móvil a móvil por WebRTC; el servidor público de PeerJS solo presenta a los móviles. No hay servidor de relevo, así que entre algunas redes móviles puede no conectar. Siguiente paso, con permiso: pasarlo a las salas de Cloudflare (`cloudflare/salas` tiene que admitir el nombre `futbolin-` y volver a desplegarse).
- **Torneos y clasificación:** dentro de la app solo se guardan en ese navegador. Compartirlos necesita tablas nuevas.
- **Menú:** propio, no el común de `portada.js`.
- **Pruebas:** `tests/e2e/futbolin.spec.ts` y una partida entre dos páginas con servidor de encuentros local. Sin probar: móvil real, redes móviles y el servidor público de PeerJS.
- **Revertir:** quitar la carpeta, `src/arcade/futbolin/` y sus entradas en `App.tsx`, `ArcadeChooser.tsx`, `TestLab.tsx`, `invite.ts` e `InviteWaiting.tsx`.

## LA MALETA, camino al 10 (30/12/2026)

El propietario pidió que un comité revisara el juego (media 6,2 de 9 expertos simulados) y después: «Haz que lo que se pueda subir al 10 suba al 10». Se hacen las cuatro entregas del plan.

| ID | Pedido | Estado | Falta |
|---|---|---|---|
| LM10 | Cuatro entregas del comité de LA MALETA | En código, en la rama | Que el propietario la pruebe y dé su sí para publicar |

- **Nada se pierde:** la partida a medias se guarda por modo en `danz-maleta-seguir-v1` y se retoma en pausa. Si el móvil pierde el dibujo se vuelve a pintar solo. LA DE HOY conserva su día aunque pase la medianoche. Un solo dedo, y soltar sobre un panel cancela.
- **Reglas:** MENEO cada 14 uniones, tres golpes y hasta tres piezas pequeñas fuera; puntos 1, 3, 7, 15, 32, 70 y 150; EL BRAZO ya no aplasta; bolos y niveles reajustados con jugadores simulados. Multiplicador máximo ×3.
- **Sitios:** diez ambientes. Cada zona de LA BOLA y cada bolo tiene el suyo; LIBRE cambia cada 20 piezas y CON OBSTÁCULOS con cada obstáculo.
- **LA BOLA:** bola de hierro, bola partida y caja dorada; una pegatina por zona (dorada con sus 30 estrellas) y dos maletas nuevas con 60 y 120 estrellas.
- **Momentos y sonido:** Yeppo con foco y guiño, cierre, música que crece y cambia de tono, tres opciones de sonido y foto para enviar. Nada sale del móvil si la persona no la envía.
- **Fuera de LA MALETA:** «Retos de hoy» tiene siete juegos; una marca hecha sin cuenta se conserva una hora solo si se pulsa «ENTRAR EN MI CUENTA».
- **Sin probar:** móvil real, iPhone, sonido de oído, fluidez y dificultad con personas.
- **Revertir:** revertir el PR. Los récords y estrellas guardados no cambian de formato.

### Segunda ronda del comité (30/12/2026)

El propietario pidió volver a presentárselo a los expertos y saber qué falta para acercarse al 10. Nueve expertos simulados, media de 6,2 a 7,2; techo 8,3 solo con programación y 9,1 con móviles, personas, música y material de DANZ. Informe: https://claude.ai/artifact/V2j8CiPQWnVec3gB6oufM2

- **Arreglado en la rama:** música y alarma mudas tras una pausa; memoria que crecía al cambiar de sitio; un bolo o nivel a medias se borraba al mirar otro (ahora cada uno guarda el suyo, los ocho últimos); salir de LIBRE o LA DE HOY ya ofrece la marca a la clasificación; LA DE HOY se puede acabar al día siguiente; dos pestañas no se pisan las estrellas; alarma con SOLO EFECTOS; efectos en el tono de cada sitio; guardados dañados; carteles y medidor en pantallas pequeñas; MENEO oculto donde no se puede cargar.
- **Decisión del propietario (30/12, tarjeta): «Todo lo que puedo hacer yo».** Los siete puntos, en el mismo PR 215. Hechos y probados en la rama, SIN publicar:
  - LA BOLA: veinte niveles con encargo distinto (varias a la vez, seguidas o en la dorada), diez tableros rehechos, trampolines con forma de estrella y mapa con la silueta de cada nivel.
  - La maleta se cierra de verdad al ganar, y hay un final completo («TODO DENTRO») con quince bolos y sesenta niveles.
  - Volver: calendario de LA DE HOY sin rachas (`days.ts`), veinte bolos de la semana desde el lunes 28/12/2026 que se quedan abiertos (`weeks.ts`), nueve pegatinas (`feats.ts`), «te faltan N estrellas» y puente a LA DE HOY.
  - Reto: enlace corto `/maleta?r=…` con modo, marca y las mismas piezas (`dare.ts`), imagen propia en la vista previa (`public/maleta/`), foto con la hora y la dirección.
  - Dificultad: el combo es la reacción en cadena de una pieza, LIBRE se estrecha desde la 100 y seis bolos reajustados con jugadores simulados (`scripts/maleta/`).
  - Música: segunda melodía, corte y bajada con Yeppo y al ganar, más volumen, golpes y vibración variados, aviso del interruptor del iPhone.
  - Siete sitios nuevos en LA GIRA, frase propia al perder, Yeppo mira, salta y se duerme, ayuda con dibujos, maletas en Ajustes. El móvil descansa en pausa y al acabar.
- **Sin probar:** móvil real, iPhone, sonido oído por una persona, fluidez y vista previa en WhatsApp. Al acabarse los veinte bolos (mayo de 2027) hay que escribir más.
- **Siguiente:** que el propietario lo pruebe y dé su sí para publicar.

## LA MALETA, fallos y que pique más (30/12/2026)

Petición del propietario: que un equipo completo de especialistas mire «absolutamente todo» y diga qué falta para acercarla al 10. Informe de 117 puestos (simulados) con 403 propuestas; se empieza por la recomendación «Fallos y que pique más», **como versión de prueba y sin publicar**.

| Id | Qué | Estado | Siguiente |
| --- | --- | --- | --- |
| LM11 | Primer bloque del equipo completo | En código, en la rama | Que el propietario la pruebe y dé su sí para publicar |

- **Que pique:** LA GIRA tiene encargos nuevos (dos a la vez, dejar pocas piezas, que llegue entera la frágil), techo bajo, marejada y sucesos a media partida (LA NAVE, EL AFTER, LAS SEIS). LA DE HOY cambia de carácter cada día de la semana desde el 31/12/2026. Segunda vuelta más dura en CON OBSTÁCULOS. Ocho tableros nuevos en LA BOLA y dos bolas iguales desde el nivel 2. Tras seis derrotas se puede dejar un bolo o un nivel para luego.
- **Fallos:** soltar rápido ya no alarga cadenas; la guía se curva con la maleta inclinada y con barras móviles; la línea se lee; luces y rayos no salen de la maleta; partidas a medias de LIBRE, LA DE HOY y retos no se borran; dos marcas de estrellas empatadas se desempatan con las piezas sobrantes; portada y enlace corto sin conexión; tope de volumen y golpes más fuertes; sin motor de sonido con SIN SONIDO; foto con nombre y manera de guardarla donde no se puede enviar.
- **Difícil según simuladores** (`scripts/maleta/ajuste.ts` y `bola.ts`), no con personas: del 100 % de cierres en los primeros bolos al 62-65 % en los más duros.
- **Elegido por Claude, sin aprobar:** nombres y frases nuevos, qué toca cada día y los números de dificultad.
- **Apartado:** cambios en el servidor de la clasificación (tope, fecha de mañana, alias DANZ), objetivos en LIBRE después de Yeppo, jefes en LA BOLA y dibujos propios para pinar, tren y piscina.
- **Sin probar:** móvil real, iPhone, sonido oído por una persona y fluidez.

## Letra pequeña: fallos y que mentir compense (30/12/2026)

Encargo del propietario (30/12, tarjeta «¿Qué mejoramos primero?»: «Fallos y que mentir compense»). Estado: en rama `claude/project-thread-nhq8fc`, **sin publicar**; falta que lo pruebe y lo apruebe.

- **Reglas:** desconfianza de los rivales más baja al empezar, pero las mentiras se saben y pesan. Dudar de una verdad cuesta el precio y 2 (antes el doble). Una mentira que cuela da 1 de premio. Las deudas se saldan con las tiendas justas y devuelven el cambio. Los rivales farolean menos y van más a por quien va primero. `REGLAS` sube a 4.
- **Simulación** (700 partidas por estilo, 12 rondas): decir siempre la verdad gana el 41 %; mentir eligiendo cuándo, el 57 %. Los personajes más mentirosos siguen ganando menos (12 a 18 %) que los sinceros.
- **Online:** cada decisión jugada por la máquina queda apuntada. Tras un corte, todos los móviles eligen la misma versión y se ponen al día. Quien llega tarde espera a la siguiente partida. Avisos de conexión y cuenta atrás.
- **Pantalla:** la cámara encuadra el gesto entre el bocadillo y los botones; tumbado, los botones van en una columna a la derecha. Corona y total en el marcador.
- **Guardado:** se sigue en la misma decisión; pregunta antes de borrar una partida a medias. **Sin conexión:** los 45 archivos del juego se guardan al abrirlo la primera vez, no al instalar la app.
- **Memoria:** todo lo que se quita del pueblo se libera. **Sonido:** más agudos para el altavoz del móvil.
- **Pruebas nuevas:** `letraNetwork.test.ts` (cortes de 25 a 120 s con 2 y 4 móviles), reglas y deudas en `letraRules.test.ts`, guardado sin conexión en `pwa.test.ts`.
- **Sin probar:** móviles físicos y una partida online con dos móviles reales.
- **Revertir:** revertir el PR. Las partidas guardadas y los premios se conservan (mismas claves `letra4.*`).

## ME01 · Merendola Blindada: lo elegido en las 25 tarjetas (30/12/2026)

El propietario contestó las 25 tarjetas de la revisión del equipo completo («Ya está», 30/12, 22:36). Vio la muestra y eligió «Sí, publícala» el 31/12 a las 7:50 (PR 234).

| Id | Qué | Estado | Siguiente |
| --- | --- | --- | --- |
| ME02 | Golpe, mapas, música, volver y compartir, sin conexión, historia y jefes | Aprobado para publicar | Prueba en móviles reales |

- **Golpe y mandos:** retroceso, esquiva de los rivales, ayuda al apuntar «Normal» desde el primer día y disparo automático solo contra la máquina.
- **Mapas:** casi todos los muebles se rompen y vuelven a los 28 s (no las paredes ni el centro); un regalo cae cada medio minuto; aviso antes de cada trampa.
- **Música:** segunda melodía, silencio y DROP al compás, sonido por el lado del que viene y murmullo propio por piloto. Los pilotos bailan con los brazos.
- **Compartir:** `/merendola` con imagen propia para mensajes, foto de victoria con enlace y noveno reto en «Retos de hoy». Se guarda para jugar sin conexión la primera vez que se abre.
- **Historia:** 12 encargos encadenados, final de cinco frases, frases nuevas para 40 personajes y seis misiones de episodio cambiadas a batalla (nunca la última). Jefes con tres momentos: a dos tercios y a un tercio de vida paran, avisan en el suelo, sueltan su golpe y quedan tres segundos mareados con daño doble.
- **Disfraces:** Hilaraño y Zarpatijeras con color y material propios. Cinco frases cambiadas.
- **Simulación, no personas:** jugador simulado que no esquiva; los jefes duran de 30 a 113 s y se ganan siempre, con 6-7 caídas en el último.
- **Sin probar:** móviles reales, sonido oído por una persona y sala con dos móviles.
- **Falta del propietario:** correo de contacto para privacidad, nombre nuevo de Ron007, cuatro pasos de baile en vídeo y base para el club.
- **Revertir:** revertir el PR; las partidas guardadas conservan sus claves.

### SEIS · fase 1 del examen del 30/12: arreglar lo roto

Encargo del propietario (30/12, 22:30: «Con todo», las cuatro fases del examen https://claude.ai/artifact/Ee5NtP3s8msa5ZJPAMWe5b). Estado: en rama `claude/project-thread-v8it83`, **sin publicar**.

- **Premio:** con 2 o 3 rivales el servidor rechazaba casi todas las victorias (las personalidades de la IA solo existían en el móvil). Ahora las personalidades solo juegan en práctica y la partida con premio se repite igual en el servidor. Prueba nueva: 54 mesas (1 a 3 rivales, tres niveles) comparadas con la copia del servidor. Sin migración. En producción no había ninguna partida con premio (`seis_runs` vacía el 30/12).
- **Seguir la partida:** si se cierra la app, la mesa se guarda 12 h (la de premio, 44 min) y al volver sale «SEGUIR LA PARTIDA». El resultado con premio se reintenta 4 veces y, si falla, se manda al abrir SEIS otra vez (hasta 7 días). Mensajes claros cuando el servidor no lo da por bueno.
- **Pantalla:** la pantalla no se apaga en partida ni en una mesa online. Elegir número: «NINGUNO» primero. Botones de color pintados del color. Letra Lilita One en títulos. Los mensajes de la mesa no tapan los carteles de pausa y final.
- **Sonido y vibración:** silenciar SEIS ya no deja mudo el resto; la música respeta el silencio; mezcla nueva para altavoz de móvil; sonido de derrota, de turno y de «te llevas cartas». La vibración solo en tus jugadas, con su propio interruptor.
- **Online:** aviso si se acabó el tiempo y la mesa jugó por ti.
- **Lector de pantalla:** dice cada jugada y la carta de la mesa. Con «reducir movimiento» la IA ya no juega de golpe.
- **Pruebas:** `npm test` 1198/1198, Playwright de SEIS 30/30 (móvil y tableta), capturas a 390×844. **Sin probar:** móvil físico, premio real contra producción y online con dos móviles.
- **Revertir:** revertir el PR. Las partidas guardadas usan claves nuevas (`danz-seis-resume-v1`, `danz-seis-pending-v1`).

### SEIS · fase 2 del examen del 30/12: que se sienta de 10

En la misma rama y PR que la fase 1 (PR 232), **sin publicar**.

- **Grito con tiempo:** en solitario hay 4 s (fácil), 2,6 s (normal) o 1,8 s (difícil) para cantar SEIS; 1,5 s más con movimiento reducido. Vale también en el premio: si no llega, se manda «me lo callo», que el servidor ya conoce.
- **¡TE PILLÉ!:** en amistosas (no en mesa básica ni en la guía), un rival con una carta se calla 1 de cada 3, 5 o 9 veces según el nivel. El botón sale en todo rival con una carta: si se calló, roba dos; si lo cantó, robas tú una. Si llega su turno, se libra.
- **Especiales rehechas, solo en amistosas** (el premio y el online siguen con las de antes hasta la fase 3): Wishlist te quedas una y el siguiente se come otra; Resaca roba una y pasa, o roba dos y tira la que quiera; Vinilo además hace robar una; Jack Gordo entre dos hace robar tres; la IA ya no se queda la carta de Luz estrobo, regala la suya al que va ganando.
- **Rivales:** la personalidad se sortea en cada mesa; la conservadora pesa menos. Medido (600 mesas por caso): entre tres, cada rival gana del 31,6 al 35,3 % (antes del 27,8 al 38,8 %).
- **Pantallas:** derrota explicada con un consejo, confeti al ganar, chuleta de especiales en la pausa, ajustes en tres pestañas, mano en dos filas desde 11 cartas, forma de color más grande con contorno blanco y aro blanco en la carta jugable.
- **Probado y descartado:** cerrar la guía a las 12 o 16 vueltas la acortaba (mediana de 87 a 32 turnos de mesa) pero el novato vaciaba la mano en 46 de 200 partidas en vez de 120: se deja como estaba.
- **Pruebas:** `npm test` 1221/1221 (nueva `seis-catch.test.ts`, incluida una mesa que nunca se queda parada), Playwright SEIS 30/30, capturas a 360×640. **Sin probar:** móvil físico.

### SEIS · fase 3 del examen del 30/12: premio jugado en el servidor

En el PR 232, **sin publicar**. Necesita la migración `20261231090000_seis_premio_servidor.sql`, **sin aplicar**: la aplica el propietario, antes de publicar.

- **Premio en el servidor:** «Con premio» abre una mesa contra la casa en el servidor (las mismas salas que el online). El móvil solo ve su mano y cuántas cartas tienen los demás: ni semilla ni mazo, así que ya no se puede trucar. Se juega una vez por mesa; si te vas o te echa el reloj, no cuenta.
- **Puntos:** 4, 7 o 10 DANZPOINTS con 1, 2 o 3 rivales (propuesta de Claude, pendiente de que el propietario elija), nivel normal, mismos topes de 3 a la semana y 20 al año. Contador visible en los ajustes.
- **Especiales nuevas en todas partes:** Wishlist, Resaca, Vinilo, Jack Gordo entre dos y la IA de Luz estrobo pasan al motor del servidor, así que el online y el premio juegan igual que la práctica. La paridad móvil-servidor se sigue comprobando (54 mesas).
- **Pruebas nuevas** en `game-rooms-database.test.ts`: la mesa con premio paga según rivales, respeta el tope semanal, no deja revancha y no enseña semilla ni manos ajenas. `npm test` 1223/1223, Playwright SEIS 30/30.
- **Sin probar:** contra la base real (la migración no está aplicada) y en móvil físico.
- **Legal:** bases del premio, edad mínima y privacidad no son código: van a la lista de la reunión.

### SEIS · fase 4 del examen del 30/12: comunidad

En el PR 232, **sin publicar**. La parte de servidor va en la misma migración de la fase 3 (sin aplicar).

- **Invitado sin muro:** quien abre una invitación sin cuenta ve quién le invita y cuánta gente hay (`danz_room_peek`, sin cuenta), y puede jugar una contra Yeppo mientras.
- **Compartir:** la imagen dice «YO» en vez de «TÚ», enseña la carta que cerró la mesa en el hueco libre y lleva el enlace; el texto del reto también lleva el enlace.
- **Online:** seis reacciones fijas (como mucho una cada 2 s), quien abre la mesa puede echar a alguien (no puede volver a entrar) y los nombres con insultos no se aceptan.
- **Racha del reto del día:** días seguidos ganando a la primera; repetir no cuenta.
- **Guardado para más adelante** en `docs/BANCO_DE_IDEAS.md`: clasificación del reto en el servidor, temporadas, modo torneo, vista previa propia del enlace y contadores anónimos.
- **Pruebas:** nuevas en `game-rooms-database.test.ts` (nombres, echar, reacciones, quién invita). `npm test` 1224/1224, Playwright SEIS 30/30. **Sin probar:** con dos móviles reales y contra la base real.
## DANZPORTER v14 — examen del equipo completo (89 especialistas simulados), 31/12/2026 (PR 240, publicado el 31/12)

Informe: nota 6,2, techo 8,5. El usuario pidió hacer los seis bloques («Todos»).

- **Bloque 1, arreglos:** vueltas reales en resultados y en la ayuda; la copa se abre quedando 1.º o 2.º; COPAS y CAJAS DANZ en todos los textos; textos neutros; pausa con REINICIAR y SALIR a la vista; accesos CIRCUITO y GARAJE en la portada (fila opcional `shortcuts` de ArcadeLobby, solo la usa DANZPORTER); reto del día fijado al salir; flecha del jugador en el minimapa; cuenta atrás más arriba; tutorial fuera del minimapa; KM/H a 12 px; caja en RING TECHNO.
- **Bloque 2, remontar:** con LA CREW sales cuarto; `trafficLane` hace que los karts pasen por el lado libre; rozarse no daña (solo embestidas de 80+); CREW RACE a .85, copas de .90 a 1.23 sobre .84; motor del taller +3,5 % por nivel. Simulado, no jugado por personas.
- **Bloque 3, en la mano:** giro algo más suave a alta velocidad; AYUDA AL VOLANTE (por defecto en móvil); RELAJADA sin calado y con muros que dañan menos; cámara de persecución más alta; con gas automático desaparece GAS; chispas 1, 2 y 4 por rueda.
- **Bloque 4, sonido:** golpes con ruido y clic audible en altavoz de móvil; sonido de salida perfecta y de calado; motor con filtro que abre; motor del rival cercano; sección B y redobles en la música; volumen de música, efectos y claxon. Medido en código, no escuchado.
- **Bloque 5, después:** MISIONES DE LA SEMANA (tres, pagan fichas); tienda con precios por pieza; RIVALES LEYENDA tras la COPA DE LA NOCHE; varias frases por rival; COMPARTIR RESULTADO (PNG hecho en el móvil).
- **Bloque 6, por dentro:** `compileAsync` en la carga; recuento anónimo de partidas como OPERACIÓN BAFLE (CONTAR PARTIDAS en AJUSTES); mando en los menús.
- **Sin hacer:** menos llamadas de dibujo (caché de materiales), música en menús y podio, abrir esquinas de SPEEDWAY y TERRAZA, y la prueba de presupuesto de dibujo en e2e (aquí el 3D cae al 2D y no se puede medir). Depende del colectivo: permiso de las caras, voces y prueba con 5 personas. Sin probar en móvil físico.

## DANZPORTER v15 — lo que quedó fuera de la v14, 31/12/2026 (PR nueva, sin mergear)

- **Música fuera de la pista:** SALA DE ESPERA (88 BPM, la más tranquila) suena en los menús desde el primer toque, porque el navegador no deja sonar nada antes; PODIO (mayor, 112 BPM) suena sobre los resultados hasta la siguiente cuenta atrás. Respeta SONIDO, MÚSICA y el volumen de AJUSTES, y calla al salir de la app.
- **Derrape que compensa en SPEEDWAY y TERRAZA:** los turbos de salida de curva estaban por fuera y llevaban al kart que derrapa contra el muro. Ahora van al centro. Simulado con el motor real: derrapar pasa de perder 2,6 % y 7,9 % por carrera a ganar 4,0 % y 6,7 %. Nuevo test que exige que derrapar gane al menos un 2 % en los siete circuitos. Los récords antiguos de esos dos circuitos pueden caer más fácil.
- **Carga gráfica medida bien:** `data-draw-calls` ahora suma todas las pasadas de la imagen (antes leía 1 con el brillo activo). Medido en Chromium sin tarjeta gráfica, calidad ALTA: unos 360 dibujos por imagen de media y 500 de pico, casi la mitad en los cuatro karts (unos 50 piezas cada uno). Probado compartir materiales iguales, quitar el contorno de los karts lejanos y las sombras de los neones: la diferencia quedó dentro del ruido y se ha quitado. Bajarlo de verdad pide rehacer el modelo del kart con menos piezas.
- **Sin probar:** cómo suena la música nueva (solo leída y con tests), móvil real y FPS.
