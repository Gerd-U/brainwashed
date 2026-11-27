# brainwashed 🧠📱

Juego de memoria multijugador en tiempo real para la clase de inglés, con el tema **"Social Media Brainwash"**. Toda la interfaz del juego está en inglés y la estética imita una red social ficticia llamada **Brainfeed**: fondo oscuro con degradados neón, cartas con forma de post, puntos en _likes_, notificaciones y una fila de turnos estilo _stories_.

- **Host** (`/host`): la laptop conectada al proyector (pensada para 1920×1080). Muestra el tablero, los personajes, la fila de turnos y las preguntas.
- **Player** (`/play/CODE`): el celular de cada estudiante funciona como control. Se entra escaneando el QR.

Hasta 10 jugadores (pensado para 8), cada uno con un chibi distinto: Sloth, Toucan, Red frog, Howler monkey, Cat, Fox, Panda, Penguin, Capybara y Owl. Todos son SVG originales hechos a mano en React.

## Cómo se juega

1. El host crea la sala. Aparece un QR grande y un código de 4 letras.
2. Cada estudiante escanea el QR, escribe su nombre y escoge un animal (los ocupados salen en gris).
3. Al presionar **Start** se sortea el orden de turnos. Cada ronda tiene 6 parejas (12 cartas en 4×3): una palabra o pregunta y su significado o respuesta.
4. En su turno, el celular vibra, se ilumina y muestra un tablero en miniatura (solo posiciones, sin texto). El jugador toca dos cartas; en el proyector su chibi aparece desde abajo, levanta la carta y la voltea.
   - **Pareja**: suma likes, se muestra como _post destacado_, la voz la lee en inglés y el jugador vuelve a jugar.
   - **Fallo**: las cartas se quedan visibles 3 segundos, se voltean y pasa el turno.
5. Entre rondas hay una pregunta de selección única que todos responden a la vez desde el celular, con un _follow-up_ para conversar.
6. Después de la última ronda aparece el podio, la tabla completa y un **Recap** con todas las parejas y el porcentaje de aciertos de cada pregunta.

### Puntaje

| Acción                                 | Likes                                        |
| -------------------------------------- | -------------------------------------------- |
| Pareja                                 | +200                                         |
| Segunda pareja seguida                 | +300                                         |
| Tercera o más seguidas                 | +400 cada una (el chibi queda _trending_ 🔥) |
| Pregunta correcta                      | +150                                         |
| Primero en responder bien              | +50 extra                                    |
| Punto de pronunciación (lo da el host) | +100                                         |

Las rachas vuelven a 0 al fallar, al perder el turno y al empezar una ronda. Desempate: más parejas y, si sigue el empate, la racha más larga.

**Regla opcional "The Algorithm"** (toggle en el lobby): cada 6 turnos suena una notificación y el servidor intercambia dos cartas boca abajo; en el proyector se ven moverse despacio y brillar.

## Stack

- Monorepo con npm workspaces: `shared/` (tipos, eventos, mazo y animales), `server/` (Node + Express + Socket.io + TypeScript con tsx) y `client/` (React + Vite + TypeScript, react-router, Framer Motion, qrcode.react y Web Speech API).
- Toda la lógica del juego está en funciones puras en [`server/src/game.ts`](server/src/game.ts) y tiene tests con Vitest en [`server/src/game.test.ts`](server/src/game.test.ts).
- El servidor es la fuente de verdad: guarda el estado, decide los turnos, maneja los temporizadores y valida las parejas. El texto de una carta no se envía hasta que se voltea, y la respuesta correcta de una pregunta no se envía hasta el resultado.

## Correrlo en local

Requisitos: Node 20 o más nuevo y npm.

```bash
npm install
npm run dev
```

- Host: <http://localhost:5173/host>
- El servidor de Socket.io corre en el puerto 3001; Vite le pasa `/socket.io` y `/api` por proxy.

Otros scripts:

| Script                            | Qué hace                                                                       |
| --------------------------------- | ------------------------------------------------------------------------------ |
| `npm test`                        | Tests de la lógica del juego (Vitest)                                          |
| `npm run typecheck`               | Revisa tipos de server y client                                                |
| `npm run lint` / `npm run format` | ESLint y Prettier                                                              |
| `npm run build`                   | Compila el client a `client/dist`                                              |
| `npm start`                       | Producción: Express sirve la API, Socket.io y el build del client              |
| `npm run smoke`                   | Prueba de punta a punta contra un servidor que ya esté corriendo               |
| `npm run bots -- ABCD 4`          | Mete 4 bots a la sala `ABCD` que juegan solos (útil para probar sin celulares) |

La página `/chibis` muestra los 10 personajes en sus 4 estados.

## Jugar en el aula (mismo Wi-Fi)

1. Conectá la laptop y los celulares a la **misma red Wi-Fi**.
2. En la laptop corré `npm run dev` (o `npm run build` y luego `npm start` para la versión optimizada).
3. Abrí `http://localhost:5173/host` (o `http://localhost:3001/host` si usás `npm start`) y proyectá esa pestaña en pantalla completa (F11).
4. El QR usa automáticamente la IP local de la laptop (por ejemplo `http://192.168.1.20:5173/play/ABCD`). Si existe la variable `PUBLIC_URL`, se usa esa.
5. Los estudiantes escanean el QR con la cámara del celular.

Consejos:

- En Windows, la primera vez el firewall pregunta si Node puede recibir conexiones: aceptá **redes privadas**. Si la red del colegio está marcada como pública, los celulares no van a poder entrar.
- Algunas redes de colegio aíslan a los dispositivos entre sí. En ese caso usá un hotspot del celular o la versión desplegada en Render.
- Para que la voz funcione, hacé clic al menos una vez en la página del host (los navegadores bloquean el audio hasta que hay una interacción).
- Si un estudiante recarga la página o se le apaga la pantalla, al volver recupera su personaje y sus likes (el `playerId` se guarda en `localStorage`). Si le toca el turno y está desconectado, el servidor espera 10 s y lo salta.
- El host también puede recargar: vuelve a la misma sala.

### Panel del host (ícono ⚙)

Pausar o reanudar (también con el botón ❚❚ de la barra superior), saltar el turno actual, expulsar a un jugador y terminar la partida para ir directo al podio. En el post destacado está el botón **+100 pronunciation** para premiar al jugador que dijo bien la pareja en voz alta.

## Desplegar en Render

El proyecto se despliega como **un solo Web Service**: el servidor de Express sirve también el build del client.

Opción A, con el Blueprint incluido ([`render.yaml`](render.yaml)):

1. Subí el repositorio a GitHub.
2. En Render: **New → Blueprint** y escogé el repositorio. Render lee `render.yaml` y crea el servicio.

Opción B, a mano: **New → Web Service** con estos valores:

| Campo             | Valor                     |
| ----------------- | ------------------------- |
| Runtime           | Node                      |
| Build Command     | `npm ci && npm run build` |
| Start Command     | `npm start`               |
| Health Check Path | `/api/health`             |

Render define `PORT` solo. `PUBLIC_URL` es opcional: si no está, el QR usa el mismo dominio desde el que se abrió el host (por ejemplo `https://brainwashed.onrender.com/play/ABCD`).

Notas: en el plan gratuito el servicio se duerme después de un rato sin uso y tarda unos segundos en despertar, así que abrí `/host` unos minutos antes de la clase. Las salas viven en memoria: si el servicio se reinicia, las partidas en curso se pierden.

## Estructura

```
shared/            tipos (types.ts), eventos de Socket.io (events.ts), animales y mazo tipado
  decks/socialMedia.ts
server/src/
  game.ts          reglas del juego en funciones puras
  game.test.ts     tests con Vitest
  rooms.ts         salas, temporizadores y eventos de Socket.io
  index.ts         Express + Socket.io, sirve client/dist en producción
client/src/
  host/            lobby, tablero, fila de turnos, post destacado, preguntas, panel y podio
  player/          unirse, espera, mi turno, pregunta y pantalla final
  components/chibi Chibi.tsx (4 estados + variante de cuerpo completo) y art.tsx (los 10 animales)
  lib/             socket, reconexión, voz, sonidos, utilidades
scripts/           smoke.mjs (prueba e2e) y bots.mjs (jugadores automáticos)
```

## Decisiones

Cuando algo de la especificación chocaba o no estaba definido, se eligió la opción más simple:

1. **`pairId` oculto**: el tipo base de `Card` incluía `pairId`, pero mandarlo con las cartas boca abajo permitiría hacer trampa. El cliente recibe `pairId`, `text` y `side` solo cuando la carta está boca arriba.
2. **Respuestas de la pregunta**: mientras la pregunta está abierta el cliente solo recibe `answeredIds` (quién ya respondió). `answers`, `correctIndex` y el `followUp` llegan con el resultado.
3. **Mazo en TypeScript**: el mazo está en `shared/decks/socialMedia.ts` con el esquema de `shared/deck.ts`, en lugar de JSON, para que el servidor y el cliente lo compartan con tipos sin configurar imports de JSON.
4. **Partida de 3 rondas**: usa las rondas 1 a 3 del mazo y las preguntas que van después de las rondas 1 y 2.
5. **Post destacado**: dura 6 s y después sigue el mismo jugador. El host puede pasar antes con **Continue** o pausar si necesita más tiempo para la pronunciación. El +100 se puede dar una sola vez por pareja y solo a quien la encontró.
6. **Animación de levantar carta**: el servidor envía `card:revealed` antes del estado; el host deja la carta boca abajo 0.85 s mientras el chibi la levanta. Por eso el servidor espera 1.7 s después de la segunda carta antes de dar el resultado. Durante ese tiempo no se aceptan más flips.
7. **The Algorithm**: cuenta los turnos de toda la partida (no por ronda), solo mueve cartas boca abajo sin emparejar, bloquea los flips 2.2 s mientras se mueven y le suma ese tiempo al turno.
8. **Saltar turno** (host) cuenta como perder el turno: se reinicia la racha, igual que cuando se acaba el tiempo.
9. **Pregunta**: se cierra antes de los 20 s si todos los jugadores conectados ya respondieron. Las opciones se barajan en cada celular con una semilla fija por jugador y pregunta, así no cambian si alguien recarga.
10. **Desconexiones**: si el jugador de turno se desconecta, su turno se acorta a 10 s como máximo; si vuelve dentro de ese tiempo, sigue con lo que le quede.
11. **Expulsar**: las parejas que encontró el jugador expulsado quedan en el tablero; en el recap aparecen sin nombre. Si era su turno, pasa al siguiente.
12. **Unirse tarde**: no se puede entrar a una partida que ya empezó; solo se puede reconectar quien ya estaba.
13. **Salas en memoria** y un solo proceso de servidor: es suficiente para una clase y evita una base de datos.
14. **Producción con tsx**: el servidor corre el TypeScript directamente con `tsx` también en producción, sin paso de compilación.
15. **Puertos en desarrollo**: `npm run dev` siempre levanta el servidor en 3001 (o `SERVER_PORT`) aunque exista `PORT`, para no chocar con el puerto de Vite.
16. **TypeScript 6.0**: se fijó la versión 6.0 porque typescript-eslint todavía no acepta TypeScript 7.
17. **Estilos**: CSS plano (`client/src/styles/global.css` y `components/chibi/chibi.css`) en lugar de CSS modules, para mantenerlo simple.
18. **Sonidos**: los sonidos (notificación, pareja, fallo, fanfarria) se generan con Web Audio, así no hay archivos de audio externos.
