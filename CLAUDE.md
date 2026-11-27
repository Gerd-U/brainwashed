# Brainwashed!

Real-time multiplayer turn-based memory game for English class, theme "Social Media Brainwash".
Host (projector, `/host`) shows the board; each phone (`/play/:code`) is a controller.
5 rounds (3 optional) of 6 pairs on a 4x3 board, polls between rounds, podium at the end. Game UI is in English. Look: sticker album (see DESIGN.md).

## Stack (from package.json)

- npm workspaces: `shared/`, `client/`
- client: React 19, Vite 8, TypeScript 6.0, react-router 8, framer-motion, qrcode.react, Web Speech API, plain CSS
- shared: TypeScript, @supabase/supabase-js (Realtime broadcast + presence, RPC), Vitest 5
- tooling: ESLint 10 + typescript-eslint, Prettier, tsx (scripts)
- deploy: Vercel (static `client/dist`, see `vercel.json`) + Supabase (`supabase/migrations/`)

## Commands

- install: `npm install`
- dev: `npm run dev` (http://localhost:5173/host; without `.env.local` it runs in local mode, same-browser tabs only)
- build: `npm run build` · typecheck: `npm run typecheck` · lint: `npm run lint`
- all tests: `npm test`
- one test file: `npx vitest run shared/game.test.ts` (or `-t "test name"`)
- bots: `npm run bots -- ABCD 4` (needs Supabase keys in `.env.local`)

## Folders

- `shared/` types, events, rules, deck, network layer (imported by client as `@brainwashed/shared`)
- `shared/net/` host engine + transport backends (Supabase, local BroadcastChannel, in-memory for tests)
- `shared/decks/` deck data
- `client/src/host/` projector screens
- `client/src/player/` phone screens
- `client/src/components/` shared UI (cards, avatar, toasts, logo); `components/chibi/` the 10 SVG chibis
- `client/src/lib/` connection (`socket.ts`), sessions/reconnect, storage, speech, sound, helpers
- `client/src/styles/` global.css (layout), responsive.css (breakpoints), album.css (theme: colors, type, stickers). Visual system in `DESIGN.md`, product facts in `PRODUCT.md`
- `supabase/migrations/` SQL: rooms table + RPC (0001), 24 h auto-delete with optional pg_cron (0002)
- `scripts/` bots

## Where things live

- Game rules (pure functions): `shared/game.ts`, tests in `shared/game.test.ts`
- State and types: `shared/types.ts`; events: `shared/events.ts`
- Room authority, timers, request handling: `shared/net/engine.ts` (`HostEngine`, runs in the host tab)
- Supabase sync: `shared/net/supabaseBackend.ts`; Socket-like API for the UI: `shared/net/link.ts`
- Link/engine integration tests: `shared/net/link.test.ts`
- Host view: `client/src/host/HostApp.tsx` (Lobby, Game, Board, TurnQueue, FeaturedPost, HostQuestion, HostPanel, Podium)
- Player view: `client/src/player/PlayerApp.tsx` (Join, Waiting, MyTurn, Question, Final)
- Chibis: `client/src/components/chibi/Chibi.tsx` + `art.tsx` + `chibi.css`
- Deck: `shared/decks/socialMedia.ts`, schema `shared/deck.ts`; animals `shared/animals.ts`
- Custom decks: CSV import/validation `shared/deckCsv.ts` (+ tests); editor `client/src/host/DeckEditor.tsx`;
  saved in host localStorage via `client/src/lib/decks.ts`; sent to the engine with `room:deck`
- Reactions: rules/rate limit in `shared/game.ts` + engine (`reaction:send`); UI `player/ReactionBar.tsx`, `host/Reactions.tsx`
- Results CSV: `client/src/lib/results.ts` (button in `host/Podium.tsx`); wake lock `client/src/lib/useWakeLock.ts`

## Rules

- The host is the source of truth: all state changes go through `HostEngine` + `shared/game.ts`.
- Phones never receive a card's text before it is flipped, nor the correct answer before the result
  (`toPublic` in `shared/game.ts` filters this). Phones authenticate with playerId + secret.
- Game UI text is in English. README is in Spanish; decisions go in its "Decisiones" section.
- Commits use Conventional Commits.

## Do not read

node_modules, dist, .vercel, package-lock.json
