import { describe, expect, it } from 'vitest';
import * as G from './game';

/** Deterministic pseudo random generator for tests. */
export function seeded(seed = 42): G.Rng {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2 ** 31;
    return x / 2 ** 31;
  };
}

const NOW = 1_000_000;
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
] as const;

function lobbyWith(n: number, settings = {}) {
  let s = G.createGame('ABCD', settings);
  for (let i = 0; i < n; i++) {
    const r = G.addPlayer(s, { id: `p${i}`, name: `P${i}`, animal: ANIMALS[i] });
    if (!r.ok) throw new Error(r.error);
    s = r.value;
  }
  return s;
}

function started(n = 3, settings = {}) {
  const r = G.startGame(lobbyWith(n, settings), NOW, seeded());
  if (!r.ok) throw new Error(r.error);
  return G.beginPlay(r.value, NOW);
}

/** Indices of the two cards of one unmatched pair. */
function pairIndices(s: G.GameData, nth = 0): [number, number] {
  const ids = [...new Set(s.board.filter((c) => !c.matchedBy).map((c) => c.pairId))];
  const idx = s.board.flatMap((c, i) => (c.pairId === ids[nth] ? [i] : []));
  return [idx[0], idx[1]];
}

/** Two cards that do not match. */
function missIndices(s: G.GameData): [number, number] {
  return [pairIndices(s, 0)[0], pairIndices(s, 1)[0]];
}

function flip(s: G.GameData, i: number, who = G.currentPlayerId(s)!) {
  const r = G.flipCard(s, who, i, NOW);
  if (!r.ok) throw new Error(r.error);
  return r.value.state;
}

function playPair(s: G.GameData, [a, b]: [number, number]) {
  const res = G.resolvePair(flip(flip(s, a), b), NOW)!;
  return { state: res.state, result: res.result };
}

function clearRound(s: G.GameData) {
  let outcome: G.RevealOutcome;
  do {
    const r = G.finishReveal(playPair(s, pairIndices(s)).state, NOW, seeded());
    s = r.state;
    outcome = r.outcome;
  } while (outcome === 'again');
  return { state: s, outcome };
}

describe('lobby', () => {
  it('adds players and blocks taken animals', () => {
    let s = G.createGame('ABCD');
    const r1 = G.addPlayer(s, { id: 'a', name: 'Ana', animal: 'panda' });
    expect(r1.ok).toBe(true);
    if (r1.ok) s = r1.value;
    expect(G.addPlayer(s, { id: 'b', name: 'Beto', animal: 'panda' }).ok).toBe(false);
  });

  it('rejects empty names and an 11th player', () => {
    expect(G.addPlayer(G.createGame('X'), { id: 'x', name: '  ', animal: 'cat' }).ok).toBe(false);
    expect(lobbyWith(10).players).toHaveLength(10);
  });

  it('sanitizes settings', () => {
    const s = G.updateSettings(G.createGame('ABCD'), {
      totalRounds: 3,
      turnSeconds: 30,
      algorithm: true,
    });
    expect(s.settings).toEqual({ totalRounds: 3, turnSeconds: 30, algorithm: true });
    expect(G.sanitizeSettings({ totalRounds: 4 as 3 }).totalRounds).toBe(5);
  });
});

describe('board', () => {
  it('builds 12 cards with 6 pairs and opaque ids', () => {
    const s = started();
    expect(s.board).toHaveLength(12);
    const counts = new Map<string, number>();
    s.board.forEach((c) => counts.set(c.pairId, (counts.get(c.pairId) ?? 0) + 1));
    expect([...counts.values()]).toEqual([2, 2, 2, 2, 2, 2]);
    s.board.forEach((c) => expect(c.id).not.toContain(c.pairId));
  });

  it('never sends the text of face-down cards', () => {
    let s = started();
    const pub = G.toPublic(s, NOW);
    expect(pub.board.every((c) => c.text === undefined && c.pairId === undefined)).toBe(true);
    s = flip(s, 0);
    const pub2 = G.toPublic(s, NOW);
    expect(pub2.board[0].text).toBeDefined();
    expect(pub2.board.filter((c) => c.text).length).toBe(1);
  });
});

describe('flips and pairs', () => {
  it('validates a match and keeps the turn', () => {
    const s0 = started();
    const who = G.currentPlayerId(s0);
    const { state, result } = playPair(s0, pairIndices(s0));
    expect(result.match).toBe(true);
    expect(result.points).toBe(200);
    const after = G.finishReveal(state, NOW, seeded());
    expect(after.outcome).toBe('again');
    expect(G.currentPlayerId(after.state)).toBe(who);
    expect(G.pairsLeft(after.state)).toBe(5);
  });

  it('passes the turn on a miss and resets the streak', () => {
    let s = started();
    const who = G.currentPlayerId(s)!;
    s = G.finishReveal(playPair(s, pairIndices(s)).state, NOW, seeded()).state;
    const { state, result } = playPair(s, missIndices(s));
    expect(result.match).toBe(false);
    expect(state.players.find((p) => p.id === who)!.streak).toBe(0);
    const after = G.finishReveal(state, NOW, seeded());
    expect(after.outcome).toBe('nextTurn');
    expect(G.currentPlayerId(after.state)).not.toBe(who);
    expect(after.state.flipped).toEqual([]);
  });

  it('rejects double tap, out of turn and flips during the reveal', () => {
    let s = started();
    expect(G.flipCard(s, s.turnOrder[1], 0, NOW).ok).toBe(false);
    s = flip(s, 0);
    expect(G.flipCard(s, G.currentPlayerId(s)!, 0, NOW).ok).toBe(false);
    s = flip(s, 1);
    expect(s.phase).toBe('revealing');
    expect(G.flipCard(s, G.currentPlayerId(s)!, 2, NOW).ok).toBe(false);
    const fresh = started();
    expect(G.flipCard(fresh, G.currentPlayerId(fresh)!, 99, NOW).ok).toBe(false);
  });

  it('rejects flipping a matched card', () => {
    let s = started();
    const pair = pairIndices(s);
    s = G.finishReveal(playPair(s, pair).state, NOW, seeded()).state;
    expect(G.flipCard(s, G.currentPlayerId(s)!, pair[0], NOW).ok).toBe(false);
  });
});

describe('streaks and score', () => {
  it('gives 200, 300, 400, 400 and marks trending', () => {
    let s = started();
    const pts: number[] = [];
    let trending = false;
    for (let i = 0; i < 4; i++) {
      const { state, result } = playPair(s, pairIndices(s));
      pts.push(result.points);
      trending = result.trending;
      s = G.finishReveal(state, NOW, seeded()).state;
    }
    expect(pts).toEqual([200, 300, 400, 400]);
    expect(trending).toBe(true);
    const p = s.players.find((x) => x.id === G.currentPlayerId(s))!;
    expect(p.likes).toBe(1300);
    expect(p.bestStreak).toBe(4);
  });

  it('timeout loses the turn and the streak', () => {
    let s = started();
    const who = G.currentPlayerId(s)!;
    s = G.finishReveal(playPair(s, pairIndices(s)).state, NOW, seeded()).state;
    s = flip(s, missIndices(s)[0]);
    s = G.timeoutTurn(s, NOW + 30_000, seeded());
    expect(G.currentPlayerId(s)).not.toBe(who);
    expect(s.flipped).toEqual([]);
    expect(s.players.find((p) => p.id === who)!.streak).toBe(0);
  });
});

describe('rounds', () => {
  it('next round starts with the next player and resets streaks', () => {
    const s0 = started(3);
    const last = G.currentPlayerId(s0)!;
    const { state: s, outcome } = clearRound(s0);
    expect(outcome).toBe('roundEnd');
    expect(s.round).toBe(2);
    expect(s.phase).toBe('roundIntro');
    const idx = s.turnOrder.indexOf(last);
    expect(G.currentPlayerId(s)).toBe(s.turnOrder[(idx + 1) % 3]);
    expect(s.players.every((p) => p.streak === 0)).toBe(true);
  });

  it('finishes after the last round', () => {
    const s0 = started(2, { totalRounds: 3 });
    const last = { ...s0, round: 3, board: G.buildBoard(s0.deck, 3, seeded()) };
    const { state, outcome } = clearRound(last);
    expect(outcome).toBe('gameOver');
    expect(state.phase).toBe('finished');
  });
});

describe('disconnections', () => {
  it('gives a disconnected current player only 10 seconds', () => {
    const s = started();
    const off = G.setConnected(s, G.currentPlayerId(s)!, false, NOW);
    expect(off.turnEndsAt).toBe(NOW + G.DISCONNECTED_GRACE_MS);
  });
});

describe('ranking', () => {
  it('breaks ties by pairs, then by best streak', () => {
    const base = { name: '', animal: 'cat' as const, streak: 0, connected: true };
    const ranked = G.rankPlayers([
      { ...base, id: 'a', likes: 600, pairsFound: 2, bestStreak: 2 },
      { ...base, id: 'b', likes: 600, pairsFound: 3, bestStreak: 1 },
      { ...base, id: 'c', likes: 600, pairsFound: 3, bestStreak: 3 },
      { ...base, id: 'd', likes: 900, pairsFound: 1, bestStreak: 1 },
    ]);
    expect(ranked.map((p) => p.id)).toEqual(['d', 'c', 'b', 'a']);
  });
});
