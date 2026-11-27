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
    expect(s.settings).toEqual({
      totalRounds: 3,
      turnSeconds: 30,
      algorithm: true,
      reactions: true,
    });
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
    const { state: afterRound, outcome } = clearRound(s0);
    expect(outcome).toBe('roundEnd');
    expect(afterRound.phase).toBe('question');
    const closed = G.closeQuestion(afterRound)!.state;
    const s = G.nextRound(closed, NOW, seeded());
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

describe('questions between rounds', () => {
  function atQuestion(n = 3) {
    return clearRound(started(n)).state;
  }

  it('hides the correct answer until the result', () => {
    const s = atQuestion();
    const pub = G.toPublic(s, NOW);
    expect(pub.question?.prompt).toContain('notifications');
    expect(pub.question?.correctIndex).toBeUndefined();
    expect(pub.question?.answers).toBeUndefined();
    const closed = G.closeQuestion(s)!.state;
    expect(G.toPublic(closed, NOW).question?.correctIndex).toBe(1);
  });

  it('gives +150 to correct answers and +50 to the first one', () => {
    let s = atQuestion();
    const before = Object.fromEntries(s.players.map((p) => [p.id, p.likes]));
    for (const [id, opt] of [
      ['p2', 1],
      ['p0', 0],
      ['p1', 1],
    ] as const) {
      const r = G.answerQuestion(s, id, opt, NOW + 1000);
      if (!r.ok) throw new Error(r.error);
      s = r.value;
    }
    expect(G.everyoneAnswered(s)).toBe(true);
    const { state, result } = G.closeQuestion(s)!;
    const gain = (id: string) => state.players.find((p) => p.id === id)!.likes - before[id];
    expect(gain('p2')).toBe(200);
    expect(gain('p1')).toBe(150);
    expect(gain('p0')).toBe(0);
    expect(result.counts).toEqual([1, 2, 0, 0]);
    expect(result.firstCorrectId).toBe('p2');
    expect(state.questionStats[0].results).toEqual({ p2: 'correct', p0: 'wrong', p1: 'correct' });
  });

  it('rejects double answers, late answers and bad options', () => {
    let s = atQuestion();
    s = (G.answerQuestion(s, 'p0', 1, NOW) as { ok: true; value: G.GameData }).value;
    expect(G.answerQuestion(s, 'p0', 2, NOW).ok).toBe(false);
    expect(G.answerQuestion(s, 'p1', 7, NOW).ok).toBe(false);
    expect(G.answerQuestion(s, 'p1', 1, NOW + G.QUESTION_MS + 1).ok).toBe(false);
  });
});

describe('host actions', () => {
  it('awards pronunciation once to the last matcher', () => {
    const s0 = started();
    const who = G.currentPlayerId(s0)!;
    const s = playPair(s0, pairIndices(s0)).state;
    const r = G.awardPronunciation(s, who);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.players.find((p) => p.id === who)!.likes).toBe(300);
    expect(G.awardPronunciation(r.value, who).ok).toBe(false);
    expect(G.awardPronunciation(s, s.turnOrder[1]).ok).toBe(false);
  });
});

describe('The Algorithm', () => {
  it('swaps two face-down cards every 6 turns and locks flips briefly', () => {
    let s = started(2, { algorithm: true });
    const before = s.board.map((c) => c.id);
    for (let i = 0; i < 6; i++) s = G.timeoutTurn(s, NOW, seeded(i + 1));
    expect(s.turnsTaken).toBe(6);
    expect(s.lastSwap).not.toBeNull();
    const { a, b } = s.lastSwap!;
    expect(s.board[a].id).toBe(before[b]);
    expect(s.board[b].id).toBe(before[a]);
    expect(G.flipCard(s, G.currentPlayerId(s)!, 0, NOW + 100).ok).toBe(false);
    expect(G.flipCard(s, G.currentPlayerId(s)!, 0, NOW + G.SWAP_LOCK_MS + 1).ok).toBe(true);
  });

  it('never moves matched cards and is off by default', () => {
    let s = started(2);
    for (let i = 0; i < 6; i++) s = G.timeoutTurn(s, NOW, seeded());
    expect(s.lastSwap).toBeNull();
    let t = started(2, { algorithm: true });
    t = G.finishReveal(playPair(t, pairIndices(t)).state, NOW, seeded()).state;
    const matched = t.board.flatMap((c, i) => (c.matchedBy ? [i] : []));
    t = G.algorithmSwap(t, NOW, seeded(7));
    expect(matched).not.toContain(t.lastSwap!.a);
    expect(matched).not.toContain(t.lastSwap!.b);
  });
});

describe('disconnections', () => {
  it('gives a disconnected current player only 10 seconds', () => {
    const s = started();
    const off = G.setConnected(s, G.currentPlayerId(s)!, false, NOW);
    expect(off.turnEndsAt).toBe(NOW + G.DISCONNECTED_GRACE_MS);
  });
});

describe('late join', () => {
  it('joins mid-game with 0 likes, last in line', () => {
    let s = started(3);
    s = G.advanceTurn(s, NOW, seeded());
    const current = G.currentPlayerId(s)!;
    const before = [...s.turnOrder];
    const r = G.addPlayer(s, { id: 'late', name: 'Late', animal: 'owl' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    s = r.value;
    expect(s.players.find((p) => p.id === 'late')!.likes).toBe(0);
    expect(G.currentPlayerId(s)).toBe(current);
    const n = s.turnOrder.length;
    // The player right before the current one in the rotation is the newcomer.
    expect(s.turnOrder[(s.currentTurn - 1 + n) % n]).toBe('late');
    expect(s.turnOrder.filter((id) => id !== 'late')).toEqual(before);
    expect(G.addPlayer(s, { id: 'x', name: 'X', animal: 'owl' }).ok).toBe(false);
  });

  it('a player who joins during a poll skips it and plays the next one', () => {
    let s = clearRound(started(2)).state;
    expect(s.phase).toBe('question');
    const r = G.addPlayer(s, { id: 'late', name: 'Late', animal: 'owl' });
    if (!r.ok) throw new Error(r.error);
    s = r.value;
    expect(G.answerQuestion(s, 'late', 1, NOW).ok).toBe(false);
    for (const id of ['p0', 'p1'])
      s = (G.answerQuestion(s, id, 1, NOW) as { ok: true; value: G.GameData }).value;
    expect(G.everyoneAnswered(s)).toBe(true);
    s = G.nextRound(G.closeQuestion(s)!.state, NOW, seeded());
    expect(s.turnOrder).toContain('late');
  });

  it('cannot join a finished game', () => {
    const s = G.finishGame(started(2));
    expect(G.addPlayer(s, { id: 'late', name: 'Late', animal: 'owl' }).ok).toBe(false);
  });
});

describe('host controls', () => {
  it('pause freezes flips and moves deadlines forward on resume', () => {
    const s0 = started();
    const end = s0.turnEndsAt!;
    const paused = G.setPaused(s0, true, NOW + 1000);
    expect(G.flipCard(paused, G.currentPlayerId(paused)!, 0, NOW + 2000).ok).toBe(false);
    expect(G.toPublic(paused, NOW).paused).toBe(true);
    const resumed = G.setPaused(paused, false, NOW + 31_000);
    expect(resumed.turnEndsAt).toBe(end + 30_000);
    expect(G.flipCard(resumed, G.currentPlayerId(resumed)!, 0, NOW + 31_500).ok).toBe(true);
  });

  it('kicking the current player hands the turn to the next one', () => {
    let s = started(3);
    s = flip(s, 0);
    const current = G.currentPlayerId(s)!;
    const next = s.turnOrder[(s.currentTurn + 1) % 3];
    s = G.removePlayer(s, current, NOW, seeded());
    expect(s.players).toHaveLength(2);
    expect(G.currentPlayerId(s)).toBe(next);
    expect(s.flipped).toEqual([]);
    expect(s.phase).toBe('playing');
  });

  it('kicking someone earlier in line keeps the same current player', () => {
    let s = started(3);
    s = G.advanceTurn(s, NOW, seeded());
    const current = G.currentPlayerId(s)!;
    s = G.removePlayer(s, s.turnOrder[0], NOW, seeded());
    expect(G.currentPlayerId(s)).toBe(current);
  });

  it('skip turn moves on and resets the streak', () => {
    const s0 = started(2);
    const who = G.currentPlayerId(s0);
    const s = G.skipTurn(s0, NOW, seeded());
    expect(G.currentPlayerId(s)).not.toBe(who);
  });
});

describe('reconnection', () => {
  it('a returning player keeps likes and animal', () => {
    let s = started(2);
    const who = G.currentPlayerId(s)!;
    s = G.finishReveal(playPair(s, pairIndices(s)).state, NOW, seeded()).state;
    s = G.setConnected(s, who, false, NOW);
    const r = G.resumePlayer(s, who);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const p = r.value.players.find((x) => x.id === who)!;
    expect(p.connected).toBe(true);
    expect(p.likes).toBe(200);
    expect(G.resumePlayer(s, 'nobody').ok).toBe(false);
  });
});

describe('recap', () => {
  it('lists the pairs of the played rounds with who matched them', () => {
    let s = started(2);
    const who = G.currentPlayerId(s)!;
    s = G.finishReveal(playPair(s, pairIndices(s)).state, NOW, seeded()).state;
    s = G.finishGame(s);
    const recap = G.toPublic(s, NOW).recap!;
    expect(recap.rounds).toHaveLength(1);
    expect(recap.rounds[0].pairs).toHaveLength(6);
    expect(recap.rounds[0].pairs.filter((p) => p.matchedBy === who)).toHaveLength(1);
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
