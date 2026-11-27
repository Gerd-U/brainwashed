// Fills a room with bots that play by themselves (for testing without phones).
// Usage: npm run bots -- ABCD 4
import { io } from 'socket.io-client';

const [code, count = '3'] = process.argv.slice(2);
if (!code) {
  console.log('Usage: npm run bots -- <ROOM CODE> [count]');
  process.exit(1);
}
const URL = process.env.BOTS_URL ?? 'http://localhost:3001';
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

  s.on('question:show', async ({ options }) => {
    await wait(1500 + Math.random() * 6000);
    s.emit(
      'question:answer',
      { optionIndex: Math.floor(Math.random() * options.length) },
      () => {},
    );
  });

  const act = async () => {
    const st = latest;
    const mine = st && st.turnOrder[st.currentTurn % st.turnOrder.length] === me;
    if (!mine || st.phase !== 'playing' || st.paused || busy || st.flipped.length >= 2) return;
    busy = true;
    await wait(1200 + Math.random() * 1500);
    const now = latest;
    const free = now.board
      .map((c, idx) => idx)
      .filter((idx) => !now.board[idx].matchedBy && !now.flipped.includes(idx));
    const pick = free[Math.floor(Math.random() * free.length)];
    if (pick !== undefined && now.phase === 'playing') s.emit('card:flip', { index: pick });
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
