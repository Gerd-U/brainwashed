// Fills a room with bots that play by themselves (for testing without phones).
// Usage: npm run bots -- ABCD 4 [memory 0-1]
// Bots remember the cards they saw with the given probability (default 0.7).
import { io } from 'socket.io-client';

const [code, count = '3', memoryArg = '0.7'] = process.argv.slice(2);
if (!code) {
  console.log('Usage: npm run bots -- <ROOM CODE> [count] [memory 0-1]');
  process.exit(1);
}
const URL = process.env.BOTS_URL ?? 'http://localhost:3001';
const MEMORY = Number(memoryArg);
const NAMES = ['Ana', 'Beto', 'Caro', 'Dani', 'Eli', 'Fer', 'Gabi', 'Hugo', 'Iris', 'Juan'];
const ANIMALS = [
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
];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

async function bot(i) {
  const s = io(URL, { transports: ['websocket'], forceNew: true });
  const peek = await new Promise((res) => s.emit('room:peek', { code }, res));
  if (!peek.ok) throw new Error(peek.error);
  const animal = ANIMALS.find((a) => !peek.room.takenAnimals.includes(a));
  const res = await new Promise((r) => s.emit('player:join', { code, name: NAMES[i], animal }, r));
  if (!res.ok) return console.log(NAMES[i], res.error);
  console.log(`${NAMES[i]} joined as ${animal}`);
  const me = res.playerId;
  let busy = false;
  let latest = null;
  /** board index -> pairId of cards this bot remembers */
  let memory = new Map();

  s.on('card:revealed', ({ index, card }) => {
    if (Math.random() < MEMORY) memory.set(index, card.pairId);
  });
  s.on('algorithm:swap', ({ a, b }) => {
    const ma = memory.get(a);
    const mb = memory.get(b);
    memory.delete(a);
    memory.delete(b);
    if (mb) memory.set(a, mb);
    if (ma) memory.set(b, ma);
  });
  s.on('round:start', () => (memory = new Map()));

  s.on('question:show', async ({ options }) => {
    await wait(1500 + Math.random() * 6000);
    s.emit(
      'question:answer',
      { optionIndex: Math.floor(Math.random() * options.length) },
      () => {},
    );
  });

  const choose = (st) => {
    const free = st.board
      .map((c, idx) => idx)
      .filter((idx) => !st.board[idx].matchedBy && !st.flipped.includes(idx));
    for (const idx of [...memory.keys()]) if (st.board[idx]?.matchedBy) memory.delete(idx);
    if (st.flipped.length === 1) {
      const up = st.flipped[0];
      const pid = st.board[up].pairId;
      const twin = free.find((idx) => memory.get(idx) === pid);
      return twin ?? pickRandom(free.filter((idx) => !memory.has(idx))) ?? pickRandom(free);
    }
    const known = [...memory.entries()].filter(([idx]) => free.includes(idx));
    for (const [idx, pid] of known) {
      if (known.some(([j, p]) => j !== idx && p === pid)) return idx;
    }
    return pickRandom(free.filter((idx) => !memory.has(idx))) ?? pickRandom(free);
  };

  const act = async () => {
    const st = latest;
    const mine = st && st.turnOrder[st.currentTurn % st.turnOrder.length] === me;
    if (!mine || st.phase !== 'playing' || st.paused || busy || st.flipped.length >= 2) return;
    busy = true;
    await wait(1000 + Math.random() * 1200);
    const now = latest;
    if (now.phase === 'playing' && !now.paused) {
      const pick = choose(now);
      if (pick !== undefined) s.emit('card:flip', { index: pick });
    }
    await wait(500);
    busy = false;
    act();
  };

  s.on('state:sync', (st) => {
    latest = st;
    act();
  });
}

for (let i = 0; i < Number(count); i++) await bot(i);
console.log('Bots ready. Ctrl+C to stop.');
