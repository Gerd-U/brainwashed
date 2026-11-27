import {
  ANIMAL_IDS,
  MAX_PLAYERS,
  socialMediaDeck,
  type AnimalId,
  type Card,
  type Deck,
  type GameState,
  type LastMatch,
  type PairResultPayload,
  type Phase,
  type Player,
  type RevealInfo,
  type Settings,
} from '@brainwashed/shared';

/**
 * Pure game logic. Every function receives a state, never mutates it, and returns a new one.
 * Time (`now`) and randomness (`rng`) are parameters so everything is testable.
 */

export type Rng = () => number;

export const ROUND_INTRO_MS = 3000;
/** Time the host needs to lift and turn the second card before the result. */
export const FLIP_SETTLE_MS = 1200;
export const MISS_SHOW_MS = 3000;
export const MATCH_SHOW_MS = 6000;
export const DISCONNECTED_GRACE_MS = 10_000;

export interface InternalCard {
  id: string;
  pairId: string;
  text: string;
  side: 'term' | 'definition';
  matchedBy?: string;
}

export interface GameData {
  code: string;
  phase: Phase;
  settings: Settings;
  deck: Deck;
  round: number;
  players: Player[];
  turnOrder: string[];
  currentTurn: number;
  board: InternalCard[];
  flipped: number[];
  turnEndsAt: number | null;
  phaseEndsAt: number | null;
  reveal: RevealInfo | null;
  lastMatch: LastMatch | null;
  turnsTaken: number;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const clone = <T>(v: T): T => structuredClone(v);

export const DEFAULT_SETTINGS: Settings = { totalRounds: 5, turnSeconds: 20, algorithm: false };

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createGame(
  code: string,
  settings: Partial<Settings> = {},
  deck: Deck = socialMediaDeck,
): GameData {
  return {
    code,
    phase: 'lobby',
    settings: sanitizeSettings({ ...DEFAULT_SETTINGS, ...settings }),
    deck,
    round: 0,
    players: [],
    turnOrder: [],
    currentTurn: 0,
    board: [],
    flipped: [],
    turnEndsAt: null,
    phaseEndsAt: null,
    reveal: null,
    lastMatch: null,
    turnsTaken: 0,
  };
}

export function sanitizeSettings(s: Partial<Settings>): Settings {
  return {
    totalRounds: s.totalRounds === 3 ? 3 : 5,
    turnSeconds: s.turnSeconds === 30 ? 30 : 20,
    algorithm: Boolean(s.algorithm),
  };
}

export function updateSettings(state: GameData, patch: Partial<Settings>): GameData {
  if (state.phase !== 'lobby') return state;
  const s = clone(state);
  s.settings = sanitizeSettings({ ...s.settings, ...patch });
  return s;
}

/* ---------- players ---------- */

export function addPlayer(
  state: GameData,
  input: { id: string; name: string; animal: AnimalId },
): Result<GameData> {
  const name = input.name.trim().slice(0, 16);
  if (state.phase !== 'lobby') return { ok: false, error: 'The game already started.' };
  if (!name) return { ok: false, error: 'Write your name.' };
  if (!ANIMAL_IDS.includes(input.animal)) return { ok: false, error: 'Pick an animal.' };
  if (state.players.length >= MAX_PLAYERS) return { ok: false, error: 'The room is full.' };
  if (state.players.some((p) => p.animal === input.animal))
    return { ok: false, error: 'That animal is taken. Pick another one.' };
  const s = clone(state);
  s.players.push({
    id: input.id,
    name,
    animal: input.animal,
    likes: 0,
    streak: 0,
    bestStreak: 0,
    pairsFound: 0,
    connected: true,
  });
  return { ok: true, value: s };
}

export const currentPlayerId = (s: GameData): string | null =>
  s.turnOrder.length ? s.turnOrder[s.currentTurn % s.turnOrder.length] : null;

const findPlayer = (s: GameData, id: string | null) => s.players.find((p) => p.id === id);

/** A disconnected player only gets a short grace period before the turn is skipped. */
export function turnDeadline(s: GameData, now: number): number {
  const p = findPlayer(s, currentPlayerId(s));
  if (!p?.connected) return now + DISCONNECTED_GRACE_MS;
  return now + s.settings.turnSeconds * 1000;
}

export function setConnected(
  state: GameData,
  playerId: string,
  connected: boolean,
  now: number = Date.now(),
): GameData {
  const s = clone(state);
  const p = findPlayer(s, playerId);
  if (!p) return state;
  p.connected = connected;
  // If they left during their own turn, wait at most the grace period.
  if (
    !connected &&
    s.phase === 'playing' &&
    currentPlayerId(s) === playerId &&
    s.turnEndsAt !== null
  ) {
    s.turnEndsAt = Math.min(s.turnEndsAt, now + DISCONNECTED_GRACE_MS);
  }
  return s;
}

/* ---------- board & rounds ---------- */

export function buildBoard(deck: Deck, round: number, rng: Rng): InternalCard[] {
  const deckRound = deck.rounds[round - 1];
  const cards: InternalCard[] = deckRound.pairs.flatMap((pair, i) => {
    const pairId = `r${round}p${i}`;
    return [
      { id: '', pairId, text: pair.term, side: 'term' as const },
      { id: '', pairId, text: pair.definition, side: 'definition' as const },
    ];
  });
  // Opaque ids, so the id never tells which cards belong together.
  return shuffle(cards, rng).map((c, i) => ({
    ...c,
    id: `${i}-${Math.floor(rng() * 36 ** 6).toString(36)}`,
  }));
}

export const pairsLeft = (s: GameData) => s.board.filter((c) => !c.matchedBy).length / 2;

export function roundTitle(s: GameData, round = s.round): string {
  return s.deck.rounds[round - 1]?.title ?? '';
}

export function startGame(state: GameData, now: number, rng: Rng): Result<GameData> {
  if (state.phase !== 'lobby') return { ok: false, error: 'The game already started.' };
  if (state.players.length === 0) return { ok: false, error: 'Nobody joined yet.' };
  let s = clone(state);
  s.turnOrder = shuffle(
    s.players.map((p) => p.id),
    rng,
  );
  s.currentTurn = 0;
  s = startRound(s, 1, now, rng, false);
  return { ok: true, value: s };
}

/**
 * Prepares a round. When `advance` is true the turn moves to the next player in line,
 * so a new round is opened by whoever comes after the last player.
 */
export function startRound(
  state: GameData,
  round: number,
  now: number,
  rng: Rng,
  advance: boolean,
): GameData {
  const s = clone(state);
  s.round = round;
  s.board = buildBoard(s.deck, round, rng);
  s.flipped = [];
  s.reveal = null;
  s.players.forEach((p) => (p.streak = 0));
  if (advance && s.turnOrder.length) s.currentTurn = (s.currentTurn + 1) % s.turnOrder.length;
  s.phase = 'roundIntro';
  s.phaseEndsAt = now + ROUND_INTRO_MS;
  s.turnEndsAt = null;
  return s;
}

export function beginPlay(state: GameData, now: number): GameData {
  const s = clone(state);
  s.phase = 'playing';
  s.phaseEndsAt = null;
  s.turnEndsAt = turnDeadline(s, now);
  return s;
}

/* ---------- turns ---------- */

export function flipCard(
  state: GameData,
  playerId: string,
  index: number,
  now: number,
): Result<{ state: GameData; card: Card; complete: boolean }> {
  if (state.phase !== 'playing') return { ok: false, error: 'Wait for the cards to settle.' };
  if (currentPlayerId(state) !== playerId) return { ok: false, error: "It's not your turn." };
  if (!Number.isInteger(index) || index < 0 || index >= state.board.length)
    return { ok: false, error: 'That card does not exist.' };
  if (state.board[index].matchedBy) return { ok: false, error: 'That card is already matched.' };
  if (state.flipped.includes(index)) return { ok: false, error: 'That card is already up.' };
  if (state.flipped.length >= 2) return { ok: false, error: 'Two cards are already up.' };

  const s = clone(state);
  s.flipped.push(index);
  const c = s.board[index];
  const card: Card = { id: c.id, pairId: c.pairId, text: c.text, side: c.side };
  const complete = s.flipped.length === 2;
  if (complete) {
    s.phase = 'revealing';
    s.reveal = { stage: 'pending' };
    s.phaseEndsAt = now + FLIP_SETTLE_MS;
    s.turnEndsAt = null;
  }
  return { ok: true, value: { state: s, card, complete } };
}

export function pointsForStreak(streak: number): number {
  if (streak <= 1) return 200;
  if (streak === 2) return 300;
  return 400;
}

export const isTrending = (p: Pick<Player, 'streak'>) => p.streak >= 3;

/** Compares the two face-up cards and applies the score. */
export function resolvePair(
  state: GameData,
  now: number,
): { state: GameData; result: PairResultPayload } | null {
  if (
    state.phase !== 'revealing' ||
    state.reveal?.stage !== 'pending' ||
    state.flipped.length !== 2
  )
    return null;
  const s = clone(state);
  const [a, b] = s.flipped as [number, number];
  const playerId = currentPlayerId(s)!;
  const p = findPlayer(s, playerId);
  const cardA = s.board[a];
  const cardB = s.board[b];
  const match = cardA.pairId === cardB.pairId;

  if (match && p) {
    p.streak += 1;
    p.bestStreak = Math.max(p.bestStreak, p.streak);
    p.pairsFound += 1;
    const points = pointsForStreak(p.streak);
    p.likes += points;
    cardA.matchedBy = playerId;
    cardB.matchedBy = playerId;
    const term = cardA.side === 'term' ? cardA.text : cardB.text;
    const definition = cardA.side === 'term' ? cardB.text : cardA.text;
    s.lastMatch = {
      playerId,
      term,
      definition,
      points,
      streak: p.streak,
      round: s.round,
      pronunciationAwarded: false,
    };
    s.reveal = { stage: 'shown', match: true };
    s.phaseEndsAt = now + MATCH_SHOW_MS;
    return {
      state: s,
      result: {
        match: true,
        indices: [a, b],
        playerId,
        points,
        streak: p.streak,
        trending: isTrending(p),
        term,
        definition,
      },
    };
  }

  if (p) p.streak = 0;
  s.reveal = { stage: 'shown', match: false };
  s.phaseEndsAt = now + MISS_SHOW_MS;
  return {
    state: s,
    result: { match: false, indices: [a, b], playerId, points: 0, streak: 0, trending: false },
  };
}

export type RevealOutcome = 'again' | 'nextTurn' | 'roundEnd' | 'gameOver';

/** Called when the reveal time is over: cards go back (miss) or stay (match). */
export function finishReveal(
  state: GameData,
  now: number,
  rng: Rng,
): { state: GameData; outcome: RevealOutcome } {
  if (state.phase !== 'revealing' || state.reveal?.stage !== 'shown')
    return { state, outcome: 'again' };
  let s = clone(state);
  const matched = s.reveal?.match;
  s.flipped = [];
  s.reveal = null;
  s.phaseEndsAt = null;

  if (!matched) return { state: advanceTurn(s, now, rng), outcome: 'nextTurn' };
  if (pairsLeft(s) > 0) {
    // Same player plays again with a fresh timer.
    s.phase = 'playing';
    s.turnEndsAt = turnDeadline(s, now);
    return { state: s, outcome: 'again' };
  }
  s = endRound(s, now, rng);
  return { state: s, outcome: s.phase === 'finished' ? 'gameOver' : 'roundEnd' };
}

/** Moves to the next player in line. Face-up cards go back down. */
export function advanceTurn(state: GameData, now: number, _rng: Rng): GameData {
  const s = clone(state);
  s.flipped = [];
  s.reveal = null;
  s.phaseEndsAt = null;
  s.turnsTaken += 1;
  if (s.turnOrder.length) s.currentTurn = (s.currentTurn + 1) % s.turnOrder.length;
  s.phase = 'playing';
  s.turnEndsAt = turnDeadline(s, now);
  return s;
}

/** Time is up: the player loses the turn and the streak. */
export function timeoutTurn(state: GameData, now: number, rng: Rng): GameData {
  if (state.phase !== 'playing') return state;
  const s = clone(state);
  const p = findPlayer(s, currentPlayerId(s));
  if (p) p.streak = 0;
  return advanceTurn(s, now, rng);
}

export function endRound(state: GameData, now: number, rng: Rng): GameData {
  if (state.round >= state.settings.totalRounds) return finishGame(state);
  return startRound(state, state.round + 1, now, rng, true);
}

export function finishGame(state: GameData): GameData {
  const s = clone(state);
  s.phase = 'finished';
  s.flipped = [];
  s.reveal = null;
  s.turnEndsAt = null;
  s.phaseEndsAt = null;
  return s;
}

/* ---------- ranking ---------- */

/** Likes, then pairs found, then longest streak. */
export function rankPlayers(players: Player[]): Player[] {
  return [...players].sort(
    (a, b) => b.likes - a.likes || b.pairsFound - a.pairsFound || b.bestStreak - a.bestStreak,
  );
}

/* ---------- public view ---------- */

export function toPublic(state: GameData, now: number): GameState {
  const board: Card[] = state.board.map((c, i) => {
    const faceUp = Boolean(c.matchedBy) || state.flipped.includes(i);
    return faceUp
      ? { id: c.id, pairId: c.pairId, text: c.text, side: c.side, matchedBy: c.matchedBy }
      : { id: c.id };
  });
  return {
    code: state.code,
    phase: state.phase,
    round: state.round,
    totalRounds: state.settings.totalRounds,
    roundTitle: roundTitle(state),
    settings: state.settings,
    players: state.players,
    turnOrder: state.turnOrder,
    currentTurn: state.currentTurn,
    board,
    flipped: state.flipped,
    turnEndsAt: state.turnEndsAt,
    phaseEndsAt: state.phaseEndsAt,
    paused: false,
    reveal: state.reveal,
    lastMatch: state.lastMatch ?? undefined,
    serverNow: now,
  };
}
