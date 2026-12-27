# OPERACIÓN BAFLE (nombre provisional)

Juego de correr y disparar estilo recreativa de los 90, pedido el 27/12/2026. Código en `src/arcade/bafle/`.
Se abre con `?seccion=arcade&juego=operacion-bafle` o desde `/test`. Fuera de la biblioteca y sin portada
aprobada: la imagen es una captura provisional. No concede DANZPOINTS.

**Idea:** son las siete y la comunidad de vecinos se ha llevado los bafles y a medio colectivo. Aquí no muere
nadie: a quien le das con la música, sale girando del mapa, para que nada en el suelo parezca un enemigo.

| Archivo | Qué hace |
| --- | --- |
| `level.ts` | La misión 1 escrita como datos |
| `engine.ts` | Reglas puras y deterministas; no conoce React ni three.js |
| `crowd3d.ts` | Personas: los luchadores 3D de TEKNO K.O. con proporción adulta, más los vecinos |
| `things3d.ts`, `street3d.ts` | Armas, furgo, barredora y calle, hechas por código |
| `stage3d.ts` | Dibujo, en 3D o en píxel (misma escena, pintada pequeña y con pocos colores) |
| `audio.ts` | Música y efectos sintetizados |
| `BafleGame.tsx` | Menú, mandos y marcador |

Para montarlo en otro sitio (la recreativa de HOTEL DANZ): `<BafleGame cabinet onBack={…}/>`. Con `cabinet`
arranca siempre en píxel sin cambiar el aspecto guardado. Ocupa la pantalla
entera, no toca la URL y al desmontarse suelta música, bucle y teclado.

## Comprobado y sin comprobar

- `tests/bafle.test.ts`: un jugador automático acaba la misión entera en dos semillas y dos anchos de pantalla.
- `tests/e2e/bafle.spec.ts`: menú, mandos, pausa, cambio de aspecto y salida en el navegador.
- Sin comprobar: fluidez, tacto de los mandos y sonido en un móvil real; la dificultad con personas.

## Pendiente de decidir por el propietario

**27/12, segunda prueba:** «la jugabilidad mola mucho»; el protagonista y los gráficos le parecían genéricos. Propuesta:
EL COSTALERO (bafle a cuestas, costal y faja). Se probaron tres estilos de pocas tintas (cartel, grabado y gris con
color) y los descartó: el fondo se entendía peor y todo parecía lo mismo. No repetirlos. Queda el 3D a todo color, con
colores y locales propios por tramo (`STRETCHES`, `landmarks`) y amanecer según se avanza (`HOURS`).
Las siguientes misiones deben subir dificultad y cambiar trampas y enemigos.

Decidido el 27/12: 3D en Arcade y píxel en la recreativa. Tras probarlo, el propietario pidió una estética más
adulta (calle de noche, colores sucios, cuerpos sin cabezón, mandos sobrios) y que no se apelotonaran las cosas:
los vecinos guardan distancia, atacan como mucho dos a la vez y la calle tiene menos trastos. Faltan nombre, personajes, portada, y qué misiones siguen.
Ideas: el metro a primera hora, el polígono con la nave, y la junta de propietarios como final; dos jugadores.
