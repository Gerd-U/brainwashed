# brainwashed 🧠📱

Juego de memoria multijugador en tiempo real para la clase de inglés, con el tema **"Social Media Brainwash"**. Toda la interfaz del juego está en inglés. La estética es un **álbum de figuritas**: cada ronda es una página impresa en un color fuerte, las cartas boca abajo son las casillas numeradas y las parejas encontradas se "pegan" como calcomanías. Pensado para proyectarse en un aula iluminada. El juego habla el idioma de las redes sociales (likes, notificaciones, stories, _trending_). El sistema visual está en [`DESIGN.md`](DESIGN.md) y los datos del producto en [`PRODUCT.md`](PRODUCT.md).

- **Host** (`/host`): la laptop conectada al proyector (pensada para 1920×1080). Muestra el tablero, los personajes, la fila de turnos y las preguntas.
- **Player** (`/play/CODE`): el celular de cada estudiante funciona como control. Se entra escaneando el QR.

Hasta 10 jugadores (pensado para 8), cada uno con un chibi distinto: Sloth, Toucan, Red frog, Howler monkey, Cat, Fox, Panda, Penguin, Capybara, Owl y Raccoon. Todos son SVG originales hechos a mano en React.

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

**Regla opcional "The Algorithm"** (toggle en el lobby): cada 6 turnos suena una notificación y el host intercambia dos cartas boca abajo; en el proyector se ven moverse despacio y brillar.

## Cómo funciona por dentro

No hay un servidor propio: el sitio es estático (en **Vercel**) y la comunicación en tiempo real pasa por **Supabase**.

```
 Proyector (/host)                    Supabase                     Celulares (/play/CODE)
 ┌────────────────────┐   Realtime    ┌──────────────────┐  Realtime  ┌──────────────────┐
 │ HostEngine         │ ◄──────────► │ canal room-CODE   │ ◄────────► │ control del      │
 │ reglas, timers,    │  broadcast + │ (broadcast +      │            │ jugador          │
 │ estado completo    │  presence    │  presence)        │            │ (estado público) │
 └─────────┬──────────┘              ├──────────────────┤            └──────────────────┘
           │ snapshot (RPC)          │ tabla rooms       │
           └───────────────────────► │ (solo vía RPC)    │
                                     └──────────────────┘
```

- **El host es la autoridad.** La pestaña del proyector corre `HostEngine` ([`shared/net/engine.ts`](shared/net/engine.ts)), que usa las reglas en funciones puras de [`shared/game.ts`](shared/game.ts): guarda el estado completo, decide los turnos, maneja los temporizadores y valida las parejas.
- **Los celulares solo reciben el estado público.** El texto de una carta no viaja hasta que se voltea, y la respuesta correcta de una pregunta no viaja hasta el resultado. Cada celular se identifica con un `playerId` y un `secret` que solo él conoce, así nadie puede jugar por otro.
- **Supabase Realtime** lleva los mensajes (broadcast) y sabe quién está conectado (presence).
- **Tabla `rooms`**: el host guarda ahí una copia del estado en cada cambio, para poder recargar la página sin perder la partida. Las salas con más de 24 horas se borran solas. La tabla está cerrada al público y solo se usa mediante funciones RPC que piden el token del host ([`supabase/migrations/0001_rooms.sql`](supabase/migrations/0001_rooms.sql)).
- [`shared/net/link.ts`](shared/net/link.ts) expone la misma API que antes tenía Socket.io (`emit`, `on`, `off`), así la interfaz no depende del transporte.

## Stack

- Monorepo con npm workspaces: `shared/` (tipos, eventos, mazo, animales, reglas del juego y capa de red) y `client/` (React + Vite + TypeScript, react-router, Framer Motion, qrcode.react y Web Speech API).
- Supabase (Realtime + Postgres) y Vercel (hosting estático).
- Tests con Vitest: reglas del juego ([`shared/game.test.ts`](shared/game.test.ts)) y partidas completas host + celulares sobre un canal en memoria ([`shared/net/link.test.ts`](shared/net/link.test.ts)).

## Configurar Supabase (una sola vez)

1. Creá un proyecto gratis en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pegá y ejecutá, en orden, [`supabase/migrations/0001_rooms.sql`](supabase/migrations/0001_rooms.sql) y [`supabase/migrations/0002_auto_delete_rooms.sql`](supabase/migrations/0002_auto_delete_rooms.sql).
3. En **Project Settings → API** copiá la **Project URL** y la **anon public key**.
4. Creá un archivo `.env.local` en la raíz (copiando [`.env.example`](.env.example)):

   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```

La anon key es pública por diseño (va dentro del sitio). Nunca pongas la `service_role` key en el proyecto.

## Correrlo en local

Requisitos: Node 20 o más nuevo y npm.

```bash
npm install
npm run dev
```

Abrí <http://localhost:5173/host>.

- **Con** `.env.local`: los celulares en el mismo Wi-Fi pueden entrar escaneando el QR (usa la IP local de la laptop).
- **Sin** `.env.local`: modo local. Funciona sin internet, pero solo entre pestañas del mismo navegador (útil para desarrollar). El lobby lo avisa.

| Script                            | Qué hace                                                                   |
| --------------------------------- | -------------------------------------------------------------------------- |
| `npm test`                        | Tests de reglas y de partidas host + celulares (Vitest)                    |
| `npm run typecheck`               | Revisa tipos de shared y client                                            |
| `npm run lint` / `npm run format` | ESLint y Prettier                                                          |
| `npm run build`                   | Compila el sitio a `client/dist`                                           |
| `npm run preview`                 | Sirve el build en <http://localhost:4173>                                  |
| `npm run bots -- ABCD 4`          | Mete 4 bots a la sala `ABCD` que juegan solos (usa las claves de Supabase) |

La página `/chibis` muestra los 10 personajes en sus 4 estados.

## Desplegar en Vercel

1. En [vercel.com](https://vercel.com) → **Add New → Project** e importá este repositorio de GitHub.
2. Dejá el **Root Directory** en la raíz. [`vercel.json`](vercel.json) ya define el build (`npm run build`), la carpeta de salida (`client/dist`) y las rutas de la SPA.
3. En **Environment Variables** agregá `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
4. **Deploy**. El QR usa automáticamente el dominio de Vercel (por ejemplo `https://brainwashed.vercel.app/play/ABCD`). `VITE_PUBLIC_URL` es opcional, por si usás un dominio propio.

Cada `git push` a `main` vuelve a desplegar.

## Jugar en el aula

1. Abrí `https://<tu-proyecto>.vercel.app/host` en la laptop del proyector y ponela en pantalla completa (F11).
2. Los estudiantes escanean el QR con el celular. No hace falta que estén en el mismo Wi-Fi que la laptop: solo necesitan internet.
3. Hacé clic al menos una vez en la página del host para que la voz y los sonidos funcionen (los navegadores bloquean el audio hasta que hay una interacción).

Consejos:

- **No cierres la pestaña del host** durante la partida: ahí corre el juego. Si se recarga o se cierra por accidente, al abrir `/host` de nuevo en el mismo navegador vuelve a la misma partida.
- Si un estudiante recarga o se le apaga la pantalla, al volver recupera su personaje y sus likes. Si le toca el turno y está desconectado, el host espera 10 s y lo salta.
- Si el Wi-Fi del colegio bloquea WebSockets, usá los datos del celular o un hotspot.

### Panel del host (ícono ⚙)

Pausar o reanudar (también con el botón ❚❚ de la barra superior), saltar el turno actual, expulsar a un jugador y terminar la partida para ir directo al podio. En el post destacado está el botón **+100 pronunciation** para premiar al jugador que dijo bien la pareja en voz alta.

## Estructura

```
shared/
  types.ts, events.ts      tipos del estado y de los eventos
  animals.ts, deck.ts      animales y esquema del mazo
  decks/socialMedia.ts     el mazo de la clase
  game.ts, game.test.ts    reglas del juego en funciones puras + tests
  net/
    engine.ts              HostEngine: autoridad de la sala (corre en el host)
    link.ts                API tipo Socket.io para la interfaz (host y celulares)
    supabaseBackend.ts     Supabase Realtime + RPC
    localBackend.ts        BroadcastChannel + localStorage (modo local)
    memoryBackend.ts       canal en memoria para los tests
client/src/
  host/                    lobby, tablero, fila de turnos, post destacado, preguntas, panel y podio
  player/                  unirse, espera, mi turno, pregunta y pantalla final
  components/chibi/        Chibi.tsx (4 estados + cuerpo completo) y art.tsx (los 10 animales)
  lib/                     conexión, reconexión, voz, sonidos, utilidades
supabase/migrations/       tabla rooms y funciones RPC
scripts/bots.ts            jugadores automáticos
vercel.json                configuración de Vercel
```

## Decisiones

Cuando algo de la especificación chocaba o no estaba definido, se eligió la opción más simple:

1. **Vercel + Supabase en lugar de un servidor Node**: Vercel no puede mantener un servidor de Socket.io siempre prendido, así que la autoridad del juego pasó a la pestaña del host y los mensajes van por Supabase Realtime. Las reglas, los tests y las garantías de privacidad (textos y respuestas ocultos) son las mismas; lo que cambia es que el juego depende de que la pestaña del proyector esté abierta.
2. **Identidad de los celulares**: como el estado público incluye los `playerId`, cada jugador recibe además un `secret` al unirse. El host solo acepta flips, respuestas y reconexiones con el par correcto.
3. **Límite conocido**: los canales de Realtime son públicos con la anon key. Alguien con conocimientos técnicos podría enviar mensajes falsos al canal haciéndose pasar por el host. Para una clase se aceptó este riesgo; nunca puede leer los textos ocultos ni la tabla `rooms`.
4. **Snapshots**: el host guarda el estado (con un pequeño retraso para agrupar cambios) mediante RPC. Las salas sin actividad por más de un día se borran al crear una nueva.
5. **Modo local** sin Supabase (BroadcastChannel): solo para desarrollar; no sirve para celulares.
6. **`pairId` oculto**: el tipo base de `Card` incluía `pairId`, pero mandarlo con las cartas boca abajo permitiría hacer trampa. El celular recibe `pairId`, `text` y `side` solo cuando la carta está boca arriba.
7. **Respuestas de la pregunta**: mientras la pregunta está abierta solo se envía `answeredIds` (quién ya respondió). `answers`, `correctIndex` y el `followUp` llegan con el resultado.
8. **Mazo en TypeScript**: el mazo está en `shared/decks/socialMedia.ts` con el esquema de `shared/deck.ts`, en lugar de JSON, para compartirlo con tipos.
9. **Partida de 3 rondas**: usa las rondas 1 a 3 del mazo y las preguntas que van después de las rondas 1 y 2.
10. **Post destacado**: dura 6 s y después sigue el mismo jugador. El host puede pasar antes con **Continue** o pausar si necesita más tiempo. El +100 se da una sola vez por pareja y solo a quien la encontró.
11. **Animación de levantar carta**: `card:revealed` llega antes del estado; el host deja la carta boca abajo 0.85 s mientras el chibi la levanta. Por eso el resultado se da 1.7 s después de la segunda carta; durante ese tiempo no se aceptan más flips.
12. **The Algorithm**: cuenta los turnos de toda la partida, solo mueve cartas boca abajo sin emparejar, bloquea los flips 2.2 s mientras se mueven y le suma ese tiempo al turno.
13. **Saltar turno** (host) cuenta como perder el turno: se reinicia la racha.
14. **Pregunta**: se cierra antes de los 20 s si todos los conectados ya respondieron. Las opciones se barajan en cada celular con una semilla fija por jugador y pregunta, así no cambian si alguien recarga.
15. **Desconexiones**: si el jugador de turno se desconecta, su turno se acorta a 10 s como máximo. Al recargar el host, los jugadores vuelven a aparecer conectados en cuanto Realtime los confirma, sin acortar el turno en curso.
16. **Expulsar**: las parejas del jugador expulsado quedan en el tablero; en el recap aparecen sin nombre. Si era su turno, pasa al siguiente.
17. **Unirse tarde**: se puede entrar a una partida en curso (no a una terminada). El jugador nuevo empieza con 0 likes y queda último en la fila, es decir, justo antes del jugador de turno en la rotación. Si entra durante una pregunta, no cuenta para esa pregunta (no la responde ni se le espera) y participa desde la siguiente.
18. **TypeScript 6.0**: se fijó porque typescript-eslint todavía no acepta TypeScript 7.
19. **Estilos**: CSS plano (`client/src/styles/global.css` y `components/chibi/chibi.css`) en lugar de CSS modules.
20. **Sonidos** generados con Web Audio, sin archivos de audio.
21. **Mazos propios**: se importan en el lobby (✎ Edit decks) con dos CSV o texto pegado de Google Sheets. Cada mazo necesita entre 3 y 5 rondas de 6 parejas y una pregunta después de cada ronda menos la última. Se guardan en el `localStorage` del navegador del host, así que hay que importarlos en la laptop del proyector. La opción "Rounds" queda limitada a las rondas que tenga el mazo (con un mazo de 4 rondas, "5" juega 4). Los títulos de ronda de un mazo importado son "Round 1", "Round 2"…
22. **Borrado automático y privacidad**: las salas y su copia guardada se borran a las 24 horas (`0002_auto_delete_rooms.sql`). Si el proyecto de Supabase tiene `pg_cron`, una tarea corre cada hora; si no, la limpieza se ejecuta cada vez que se crea una sala. Supabase no guarda nada más: los mensajes de Realtime no se almacenan.
23. **Nickname**: el campo para unirse se llama "Nickname" y acepta máximo 15 caracteres, para que los estudiantes no tengan que usar su nombre real.
24. **Rediseño "álbum de figuritas"**: se cambió el tema oscuro neón por páginas de color claras y saturadas, porque el aula está iluminada y los fondos oscuros se lavan en el proyector. El nombre en pantalla pasó de "Brainfeed" a "Brainwashed!". Se agregó un mapache como personaje 11 (hay 11 animales para máximo 10 jugadores). Las fuentes (Big Shoulders Display y Figtree) van incluidas en el proyecto para que funcionen sin internet.
