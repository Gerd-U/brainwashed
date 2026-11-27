import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '../types';
import { GameLink, HOST_OFFLINE } from './link';
import { MemoryBackend } from './memoryBackend';

/** End-to-end over an in-memory channel: one host page and several phones. */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function call<T = any>(link: GameLink, event: string, data?: unknown): Promise<T> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new Promise((resolve) => (link.emit as any)(event, data ?? {}, resolve));
}

function watch(link: GameLink) {
  const box: { state: GameState | null; events: [string, unknown][] } = { state: null, events: [] };
  link.on('state:sync', (s) => (box.state = s));
  for (const e of ['card:revealed', 'pair:result', 'player:kicked'] as const) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    link.on(e, ((p: unknown) => box.events.push([e, p])) as any);
  }
  return box;
}

async function setup() {
  const backend = new MemoryBackend();
  const host = new GameLink(backend);
  const hostView = watch(host);
  const created = await call(host, 'room:create', {});
  expect(created.ok).toBe(true);
  const code = created.code as string;

  const phones = [] as {
    link: GameLink;
    view: ReturnType<typeof watch>;
    id: string;
    secret: string;
  }[];
  for (const [name, animal] of [
    ['Ana', 'panda'],
    ['Beto', 'owl'],
  ]) {
    const link = new GameLink(backend);
    const view = watch(link);
    const res = await call(link, 'player:join', { code, name, animal });
    expect(res.ok).toBe(true);
    phones.push({ link, view, id: res.playerId, secret: res.secret });
  }
  return { backend, host, hostView, code, created, phones };
}

describe('host + phones over a realtime channel', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('joins, rejects taken animals and hides card texts', async () => {
    const { backend, code, hostView, phones } = await setup();
    const dup = await call(new GameLink(backend), 'player:join', {
      code,
      name: 'X',
      animal: 'panda',
    });
    expect(dup.ok).toBe(false);
    const peek = await call(new GameLink(backend), 'room:peek', { code });
    expect(peek.room.takenAnimals).toEqual(['panda', 'owl']);
    expect(hostView.state?.players).toHaveLength(2);
    expect(phones[0].view.state?.players).toHaveLength(2);
  });

  it('plays a turn: out-of-turn flips are ignored, pairs are judged by the host', async () => {
    const { host, phones } = await setup();
    host.emit('game:start');
    await vi.advanceTimersByTimeAsync(3100);
    const st = phones[0].view.state!;
    expect(st.phase).toBe('playing');
    expect(st.board.every((c) => c.text === undefined)).toBe(true);

    const currentId = st.turnOrder[st.currentTurn];
    const current = phones.find((p) => p.id === currentId)!;
    const other = phones.find((p) => p.id !== currentId)!;

    const out = await call(other.link, 'card:flip', { index: 0 });
    expect(out.ok).toBe(false);

    expect((await call(current.link, 'card:flip', { index: 0 })).ok).toBe(true);
    expect((await call(current.link, 'card:flip', { index: 0 })).ok).toBe(false); // double tap
    expect((await call(current.link, 'card:flip', { index: 1 })).ok).toBe(true);
    expect(current.view.events.filter(([e]) => e === 'card:revealed')).toHaveLength(2);

    await vi.advanceTimersByTimeAsync(1800);
    expect(other.view.events.some(([e]) => e === 'pair:result')).toBe(true);
  });

  it('a phone cannot act as another player', async () => {
    const { host, phones } = await setup();
    host.emit('game:start');
    await vi.advanceTimersByTimeAsync(3100);
    const st = phones[0].view.state!;
    const currentId = st.turnOrder[st.currentTurn];
    const intruder = phones.find((p) => p.id !== currentId)!;
    const fake = await call(intruder.link, 'player:resume', {
      code: st.code,
      playerId: currentId,
      secret: 'guess',
    });
    expect(fake.ok).toBe(false);
  });

  it('a reloaded phone resumes with its secret', async () => {
    const { backend, code, phones } = await setup();
    const again = new GameLink(backend);
    const view = watch(again);
    const res = await call(again, 'player:resume', {
      code,
      playerId: phones[0].id,
      secret: phones[0].secret,
    });
    expect(res.ok).toBe(true);
    expect(view.state?.players.find((p) => p.id === phones[0].id)?.name).toBe('Ana');
  });

  it('a reloaded host page gets the room back from the snapshot', async () => {
    const { backend, code, created, host } = await setup();
    await vi.advanceTimersByTimeAsync(1000); // let the debounced save run
    host.emit('host:end');
    const reloaded = new GameLink(backend);
    const view = watch(reloaded);
    const res = await call(reloaded, 'host:resume', { code, hostToken: created.hostToken });
    expect(res.ok).toBe(true);
    expect(view.state?.players).toHaveLength(2);
    const wrong = await call(new GameLink(backend), 'host:resume', { code, hostToken: 'nope' });
    expect(wrong.ok).toBe(false);
  });

  it('kick reaches only the kicked phone', async () => {
    const { host, phones } = await setup();
    host.emit('host:kick', { playerId: phones[0].id });
    await vi.advanceTimersByTimeAsync(10);
    expect(phones[0].view.events.some(([e]) => e === 'player:kicked')).toBe(true);
    expect(phones[1].view.events.some(([e]) => e === 'player:kicked')).toBe(false);
    expect(phones[1].view.state?.players).toHaveLength(1);
  });

  it('reactions: only waiting players, at most one every 3 s', async () => {
    const { host, phones } = await setup();
    expect((await call(phones[0].link, 'reaction:send', { emoji: '🔥' })).ok).toBe(false); // lobby
    host.emit('game:start');
    await vi.advanceTimersByTimeAsync(3100);
    const st = phones[0].view.state!;
    const current = phones.find((p) => p.id === st.turnOrder[st.currentTurn])!;
    const waiting = phones.find((p) => p !== current)!;
    expect((await call(current.link, 'reaction:send', { emoji: '🔥' })).ok).toBe(false);
    expect((await call(waiting.link, 'reaction:send', { emoji: '🔥' })).ok).toBe(true);
    expect((await call(waiting.link, 'reaction:send', { emoji: '😂' })).ok).toBe(false);
    expect((await call(waiting.link, 'reaction:send', { emoji: '🍕' })).ok).toBe(false);
    await vi.advanceTimersByTimeAsync(3000);
    expect((await call(waiting.link, 'reaction:send', { emoji: '😂' })).ok).toBe(true);
    host.emit('room:settings', { reactions: false });
    await vi.advanceTimersByTimeAsync(3000);
    expect((await call(waiting.link, 'reaction:send', { emoji: '😂' })).ok).toBe(false);
  });

  it('answers with an error when no host is listening', async () => {
    const link = new GameLink(new MemoryBackend());
    const pending = call(link, 'room:peek', { code: 'ZZZZ' });
    await vi.advanceTimersByTimeAsync(7000);
    expect((await pending).error).toBe(HOST_OFFLINE);
  });
});
