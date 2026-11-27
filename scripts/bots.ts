// Fills a room with bots that play by themselves (for testing without phones).
// Needs the Supabase keys in .env.local (the same ones the client uses).
// Usage: npm run bots -- ABCD 4 [memory 0-1]
import { readFileSync, existsSync } from 'node:fs';
import { GameLink, SupabaseBackend, type AnimalId, type GameState } from '../shared';

function loadEnv() {
  for (const file of ['.env.local', '.env']) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  }
}

loadEnv();
const [codeArg, count = '3', memoryArg = '0.7'] = process.argv.slice(2);
const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;
if (!codeArg || !url || !key) {
  console.log('Usage: npm run bots -- <ROOM CODE> [count] [memory 0-1]');
  console.log('Needs VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local');
  process.exit(1);
}
const code = codeArg.toUpperCase();
const MEMORY = Number(memoryArg);
const NAMES = ['Ana', 'Beto', 'Caro', 'Dani', 'Eli', 'Fer', 'Gabi', 'Hugo', 'Iris', 'Juan'];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const call = (link: GameLink, event: string, data: unknown): Promise<any> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  new Promise((resolve) => (link.emit as any)(event, data, resolve));

async function bot(i: number) {
  const link = new GameLink(new SupabaseBackend(url!, key!));
  const peek = await call(link, 'room:peek', { code });
  if (!peek.ok) throw new Error(peek.error);
  const ALL: AnimalId[] = [
    'sloth',
    'toucan',
    'frog',
    'monkey',
    'cat',
    'fox',
    'panda',
    'penguin',
    'capybara',
    'owl',
    'raccoon',
  ];
  const animal = ALL.find((a) => !peek.room.takenAnimals.includes(a));
  const res = await call(link, 'player:join', { code, name: NAMES[i], animal });
  if (!res.ok) return console.log(NAMES[i], res.error);
  console.log(`${NAMES[i]} joined as ${animal}`);
  const me = res.playerId as string;
  let latest: GameState | null = null;
  let busy = false;
  let memory = new Map<number, string>();

  link.on('card:revealed', ({ index, card }) => {
    if (card.pairId && Math.random() < MEMORY) memory.set(index, card.pairId);
  });
  link.on('algorithm:swap', ({ a, b }) => {
    const ma = memory.get(a);
    const mb = memory.get(b);
    memory.delete(a);
    memory.delete(b);
    if (mb) memory.set(a, mb);
    if (ma) memory.set(b, ma);
  });
  link.on('round:start', () => (memory = new Map()));
  link.on('question:show', async ({ options }) => {
    await wait(1500 + Math.random() * 6000);
    await call(link, 'question:answer', {
      optionIndex: Math.floor(Math.random() * options.length),
    });
  });

  const choose = (st: GameState) => {
    const free = st.board.flatMap((c, idx) =>
      !c.matchedBy && !st.flipped.includes(idx) ? [idx] : [],
    );
    for (const idx of [...memory.keys()]) if (st.board[idx]?.matchedBy) memory.delete(idx);
    const unknown = free.filter((idx) => !memory.has(idx));
    if (st.flipped.length === 1) {
      const pid = st.board[st.flipped[0]].pairId;
      return free.find((idx) => memory.get(idx) === pid) ?? pick(unknown) ?? pick(free);
    }
    const known = [...memory.entries()].filter(([idx]) => free.includes(idx));
    for (const [idx, pid] of known) if (known.some(([j, p]) => j !== idx && p === pid)) return idx;
    return pick(unknown) ?? pick(free);
  };

  const act = async () => {
    const st = latest;
    const mine = st && st.turnOrder[st.currentTurn % st.turnOrder.length] === me;
    if (!st || !mine || st.phase !== 'playing' || st.paused || busy || st.flipped.length >= 2)
      return;
    busy = true;
    await wait(1000 + Math.random() * 1200);
    const now = latest!;
    if (now.phase === 'playing' && !now.paused) {
      const index = choose(now);
      if (index !== undefined) await call(link, 'card:flip', { index });
    }
    busy = false;
    void act();
  };

  link.on('state:sync', (st) => {
    latest = st;
    void act();
  });
}

for (let i = 0; i < Number(count); i++) await bot(i);
console.log('Bots ready. Ctrl+C to stop.');
