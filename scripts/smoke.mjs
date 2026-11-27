// End-to-end smoke test: a host and two bots play against a running server.
// Usage: start the server (npm run dev or npm start) and run `npm run smoke`.
import { io } from 'socket.io-client';

const URL = process.env.SMOKE_URL ?? 'http://localhost:3001';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const call = (s, ev, ...args) => new Promise((res) => s.emit(ev, ...args, res));
const connect = () => io(URL, { transports: ['websocket'], forceNew: true });

const host = connect();
let state;
host.on('state:sync', (s) => (state = s));
const events = [];
for (const ev of ['card:revealed', 'pair:result', 'turn:changed', 'round:start']) {
  host.on(ev, (d) => events.push([ev, d]));
}

const created = await call(host, 'room:create', {});
if (!created.ok) throw new Error('room:create failed');
console.log('room', created.code);

const bots = [];
for (const [name, animal] of [
  ['Ana', 'panda'],
  ['Beto', 'owl'],
]) {
  const s = connect();
  const res = await call(s, 'player:join', { code: created.code, name, animal });
  if (!res.ok) throw new Error(res.error);
  bots.push({ s, id: res.playerId, name });
}
const dup = await call(connect(), 'player:join', {
  code: created.code,
  name: 'X',
  animal: 'panda',
});
console.log('duplicate animal rejected:', !dup.ok);

host.emit('game:start');
await wait(3500);
console.log('phase after intro:', state.phase, 'round', state.round);
const leaked = state.board.some((c) => c.text);
console.log('face-down texts hidden:', !leaked);

const currentId = state.turnOrder[state.currentTurn];
const current = bots.find((b) => b.id === currentId);
const other = bots.find((b) => b.id !== currentId);
other.s.emit('card:flip', { index: 0 }); // out of turn: ignored
await wait(200);
console.log('out-of-turn flip ignored:', state.flipped.length === 0);
current.s.emit('card:flip', { index: 0 });
current.s.emit('card:flip', { index: 0 }); // double tap: ignored
current.s.emit('card:flip', { index: 1 });
await wait(1600);
const result = events.find(([e]) => e === 'pair:result');
console.log('pair result received:', Boolean(result), result?.[1].match ? 'match' : 'miss');
await wait(3500);
console.log(
  'turn now:',
  state.turnOrder[state.currentTurn] === currentId ? 'same player' : 'next player',
);

for (const b of bots) b.s.close();
host.close();
process.exit(0);
