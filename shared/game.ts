import { ANIMAL_IDS, MAX_PLAYERS } from './animals';
import type { Deck } from './deck';
import { socialMediaDeck } from './decks/socialMedia';
import type { PairResultPayload, QuestionResultPayload } from './events';
import type {
  AnimalId,
  Card,
  GameState,
  LastMatch,
  PublicQuestion,
  Phase,
  Player,
  Recap,
  RecapQuestion,
  RevealInfo,
  Settings,
} from './types';

/**
 * Pure game logic. Every function receives a state, never mutates it, and returns a new one.
 * Time (`now`) and randomness (`rng`) are parameters so everything is testable.
 */

export type Rng = () => number;

export const ROUND_INTRO_MS = 3000;
/** Time the host needs to lift and turn the second card before the result. */
export const FLIP_SETTLE_MS = 1700;
export const MISS_SHOW_MS = 3000;
export const MATCH_SHOW_MS = 6000;
export const DISCONNECTED_GRACE_MS = 10_000;
export const QUESTION_MS = 20_000;
export const ALGORITHM_EVERY = 6;
/** Flips are blocked while the Algorithm slowly swaps two cards. */
export const SWAP_LOCK_MS = 2200;

export const POINTS = {
  question: 150,
  firstCorrect: 50,
  pronunciation: 100,
} as const;

export interface InternalQuestion {
  index: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  followUp: string;
  endsAt: number;
  answers: Record<string, number>;
  /** Player ids in the order they answered. */
  answerOrder: string[];
  closed: boolean;
  /** Players who joined while this question was open (they skip it). */
  excluded: string[];
}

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
  question: InternalQuestion | null;
  /** Flips are rejected until this time (Algorithm swap animation). */
  lockedUntil: number | null;
  lastSwap: { a: number; b: number; turn: number } | null;
  /** Set while the host has the game paused. */
  pausedAt: number | null;
  /** Who matched each pair, for the final recap. */
  matchLog: { round: number; pairId: string; playerId: string }[];
  questionStats: RecapQuestion[];
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const clone = <T>(v: T): T => structuredClone(v);

export const DEFAULT_SETTINGS: Settings = {
  totalRounds: 5,
  turnSeconds: 20,
  algorithm: false,
  reactions: true,
};

export const REACTIONS = ['😂', '😮', '🔥', '👏', '🧠'] as const;
export const REACTION_COOLDOWN_MS = 3000;

/** A waiting player may react: reactions on, game running and it is not their turn. */
export function canReact(state: GameData, playerId: string): boolean {
  if (!state.settings.reactions || !findPlayer(state, playerId)) return false;
  if (state.phase === 'lobby' || state.phase === 'finished') return false;
  const busy = state.phase === 'playing' || state.phase === 'revealing';
  return !(busy && currentPlayerId(state) === playerId);
}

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
    question: null,
    lockedUntil: null,
    lastSwap: null,
    pausedAt: null,
    matchLog: [],
    questionStats: [],
  };
}

export function sanitizeSettings(s: Partial<Settings>): Settings {
  return {
    totalRounds: s.totalRounds === 3 ? 3 : 5,
    turnSeconds: s.turnSeconds === 30 ? 30 : 20,
    algorithm: Boolean(s.algorithm),
    reactions: s.reactions !== false,
  };
}

/** Rounds actually played: the setting, capped by the rounds the deck has. */
export const totalRounds = (s: GameData) => Math.min(s.settings.totalRounds, s.deck.rounds.length);

/** Lobby only: play with another deck (validated by the deck editor). */
export function setDeck(state: GameData, deck: Deck): GameData {
  if (state.phase !== 'lobby') return state;
  const valid =
    deck?.rounds?.length >= 3 &&
    deck.rounds.length <= 5 &&
    deck.rounds.every((r) => r.pairs?.length === 6) &&
    deck.questions?.length >= deck.rounds.length - 1;
  if (!valid) return state;
  return { ...clone(state), deck: clone(deck) };
}

export function updateSettings(state: GameData, patch: Partial<Settings>): GameData {
  const s = clone(state);
  // After the lobby only the reactions toggle can change (from the control panel).
  const allowed = state.phase === 'lobby' ? patch : { reactions: patch.reactions };
  if (allowed.reactions === undefined && state.phase !== 'lobby') return state;
  s.settings = sanitizeSettings({ ...s.settings, ...allowed });
  return s;
}

/* ---------- players ---------- */

export function addPlayer(
  state: GameData,
  input: { id: string; name: string; animal: AnimalId },
): Result<GameData> {
  const name = input.name.trim().slice(0, 15);
  if (state.phase === 'finished') return { ok: false, error: 'This game is over.' };
  if (!name) return { ok: false, error: 'Write your nickname.' };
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
  if (s.phase !== 'lobby') {
    // Late join: last in line, i.e. right before the current player in the rotation.
    s.turnOrder.splice(s.currentTurn, 0, input.id);
    s.currentTurn += 1;
    // Joining during a poll: they play from the next one.
    if (s.question && !s.question.closed) s.question.excluded.push(input.id);
  }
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
  if (state.pausedAt) return { ok: false, error: 'The game is paused.' };
  if (state.lockedUntil && now < state.lockedUntil)
    return { ok: false, error: 'The Algorithm is moving the cards…' };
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
    s.matchLog.push({ round: s.round, pairId: cardA.pairId, playerId });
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
export function advanceTurn(state: GameData, now: number, rng: Rng): GameData {
  let s = clone(state);
  s.flipped = [];
  s.reveal = null;
  s.phaseEndsAt = null;
  s.turnsTaken += 1;
  if (s.turnOrder.length) s.currentTurn = (s.currentTurn + 1) % s.turnOrder.length;
  s.phase = 'playing';
  s.turnEndsAt = turnDeadline(s, now);
  if (s.settings.algorithm && s.turnsTaken % ALGORITHM_EVERY === 0) {
    s = algorithmSwap(s, now, rng);
  }
  return s;
}

/**
 * "The Algorithm": swaps two face-down cards. The new turn gets the lock time added
 * so nobody loses seconds while the cards travel.
 */
export function algorithmSwap(state: GameData, now: number, rng: Rng): GameData {
  const down = state.board.flatMap((c, i) =>
    !c.matchedBy && !state.flipped.includes(i) ? [i] : [],
  );
  if (down.length < 2) return state;
  const s = clone(state);
  const [a, b] = shuffle(down, rng);
  [s.board[a], s.board[b]] = [s.board[b], s.board[a]];
  s.lastSwap = { a, b, turn: s.turnsTaken };
  s.lockedUntil = now + SWAP_LOCK_MS;
  if (s.turnEndsAt) s.turnEndsAt += SWAP_LOCK_MS;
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

/** After the last pair: a question between rounds, or the end of the game. */
export function endRound(state: GameData, now: number, _rng: Rng): GameData {
  if (state.round >= totalRounds(state)) return finishGame(state);
  return startQuestion(state, now);
}

/* ---------- questions between rounds ---------- */

export function startQuestion(state: GameData, now: number): GameData {
  const s = clone(state);
  const index = s.round - 1;
  const q = s.deck.questions[index];
  s.flipped = [];
  s.reveal = null;
  s.turnEndsAt = null;
  s.phaseEndsAt = null;
  s.phase = 'question';
  s.question = {
    index,
    prompt: q.prompt,
    options: [...q.options],
    correctIndex: q.correctIndex,
    followUp: q.followUp,
    endsAt: now + QUESTION_MS,
    answers: {},
    answerOrder: [],
    closed: false,
    excluded: [],
  };
  return s;
}

export function answerQuestion(
  state: GameData,
  playerId: string,
  optionIndex: number,
  now: number,
): Result<GameData> {
  const q = state.question;
  if (state.phase !== 'question' || !q || q.closed)
    return { ok: false, error: 'There is no open question.' };
  if (!findPlayer(state, playerId)) return { ok: false, error: 'Unknown player.' };
  if (state.pausedAt) return { ok: false, error: 'The game is paused.' };
  if (now > q.endsAt) return { ok: false, error: "Time's up!" };
  if (playerId in q.answers) return { ok: false, error: 'You already answered.' };
  if (q.excluded?.includes(playerId))
    return { ok: false, error: 'You joined during this poll. You play from the next one!' };
  if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= q.options.length)
    return { ok: false, error: 'Invalid option.' };
  const s = clone(state);
  s.question!.answers[playerId] = optionIndex;
  s.question!.answerOrder.push(playerId);
  return { ok: true, value: s };
}

/** True when every connected player already answered. */
export function everyoneAnswered(state: GameData): boolean {
  const q = state.question;
  if (!q) return false;
  const online = state.players.filter((p) => p.connected && !q.excluded?.includes(p.id));
  return online.length > 0 && online.every((p) => p.id in q.answers);
}

/** Scores the question: +150 if correct, +50 more for the first correct answer. */
export function closeQuestion(
  state: GameData,
): { state: GameData; result: QuestionResultPayload } | null {
  if (state.phase !== 'question' || !state.question) return null;
  const s = clone(state);
  const q = s.question!;
  q.closed = true;
  const winners = q.answerOrder.filter((id) => q.answers[id] === q.correctIndex);
  const firstCorrectId = winners[0];
  for (const id of winners) {
    const p = findPlayer(s, id);
    if (!p) continue;
    p.likes += POINTS.question + (id === firstCorrectId ? POINTS.firstCorrect : 0);
  }
  const counts = q.options.map((_, i) => Object.values(q.answers).filter((a) => a === i).length);
  const answered = Object.keys(q.answers).length;
  s.questionStats.push({
    prompt: q.prompt,
    answered,
    correctPct: answered ? Math.round((winners.length / answered) * 100) : 0,
    results: Object.fromEntries(
      Object.entries(q.answers).map(([id, a]) => [id, a === q.correctIndex ? 'correct' : 'wrong']),
    ),
  });
  s.phase = 'questionResult';
  return {
    state: s,
    result: { counts, correctIndex: q.correctIndex, winners, firstCorrectId, followUp: q.followUp },
  };
}

/** Host pressed "Next round". */
export function nextRound(state: GameData, now: number, rng: Rng): GameData {
  if (state.phase !== 'questionResult') return state;
  const s = startRound(state, state.round + 1, now, rng, true);
  s.question = null;
  return s;
}

/* ---------- host actions ---------- */

/** +100 likes for saying the last pair out loud, once per match. */
export function awardPronunciation(state: GameData, playerId: string): Result<GameData> {
  const m = state.lastMatch;
  if (!m || m.playerId !== playerId) return { ok: false, error: 'Nothing to award.' };
  if (m.pronunciationAwarded) return { ok: false, error: 'Already awarded.' };
  const s = clone(state);
  const p = findPlayer(s, playerId);
  if (!p) return { ok: false, error: 'Unknown player.' };
  p.likes += POINTS.pronunciation;
  s.lastMatch!.pronunciationAwarded = true;
  return { ok: true, value: s };
}

/** Host skips the featured post and moves on. */
export function skipReveal(state: GameData, now: number, rng: Rng) {
  if (state.phase !== 'revealing' || state.reveal?.stage !== 'shown') return null;
  return finishReveal(state, now, rng);
}

export function finishGame(state: GameData): GameData {
  const s = clone(state);
  s.phase = 'finished';
  s.flipped = [];
  s.reveal = null;
  s.turnEndsAt = null;
  s.phaseEndsAt = null;
  s.pausedAt = null;
  if (s.question) s.question.closed = true;
  return s;
}

const PAUSABLE: Phase[] = ['roundIntro', 'playing', 'revealing', 'question'];

/** Pausing freezes every timer; resuming moves all deadlines forward by the paused time. */
export function setPaused(state: GameData, paused: boolean, now: number): GameData {
  if (paused === Boolean(state.pausedAt)) return state;
  if (paused && !PAUSABLE.includes(state.phase)) return state;
  const s = clone(state);
  if (paused) {
    s.pausedAt = now;
    return s;
  }
  const delta = now - (s.pausedAt ?? now);
  s.pausedAt = null;
  if (s.turnEndsAt) s.turnEndsAt += delta;
  if (s.phaseEndsAt) s.phaseEndsAt += delta;
  if (s.lockedUntil) s.lockedUntil += delta;
  if (s.question && !s.question.closed) s.question.endsAt += delta;
  return s;
}

/** Host skips the current turn (the player loses the turn and the streak). */
export function skipTurn(state: GameData, now: number, rng: Rng): GameData {
  if (state.phase !== 'playing') return state;
  return timeoutTurn(state, now, rng);
}

/** A player who comes back (same playerId from localStorage) keeps everything. */
export function resumePlayer(state: GameData, playerId: string): Result<GameData> {
  if (!findPlayer(state, playerId)) return { ok: false, error: 'Player not found.' };
  return { ok: true, value: setConnected(state, playerId, true) };
}

/** Host removes a player. Their matched cards stay on the board. */
export function removePlayer(state: GameData, playerId: string, now: number, rng: Rng): GameData {
  if (!findPlayer(state, playerId)) return state;
  let s = clone(state);
  const wasCurrent = currentPlayerId(s) === playerId;
  s.players = s.players.filter((p) => p.id !== playerId);
  const t = s.turnOrder.indexOf(playerId);
  if (t < 0) return s;
  s.turnOrder.splice(t, 1);
  if (s.turnOrder.length === 0) return s.phase === 'lobby' ? s : finishGame(s);
  if (t < s.currentTurn) s.currentTurn -= 1;
  s.currentTurn %= s.turnOrder.length;
  if (wasCurrent && (s.phase === 'playing' || s.phase === 'revealing')) {
    // The next player in line takes over with a fresh turn.
    s.flipped = [];
    s.reveal = null;
    s.phaseEndsAt = null;
    s.phase = 'playing';
    s.turnEndsAt = turnDeadline(s, now);
    if (pairsLeft(s) === 0) s = endRound(s, now, rng);
  }
  return s;
}

/** Final recap: every pair of the rounds played, who matched it, and how each poll went. */
export function buildRecap(state: GameData): Recap {
  const rounds = state.deck.rounds.slice(0, state.round).map((r, i) => {
    const round = i + 1;
    return {
      round,
      title: r.title,
      pairs: r.pairs.map((pair, j) => ({
        term: pair.term,
        definition: pair.definition,
        matchedBy: state.matchLog.find((m) => m.round === round && m.pairId === `r${round}p${j}`)
          ?.playerId,
      })),
    };
  });
  return { rounds, questions: state.questionStats };
}

/* ---------- ranking ---------- */

/** Likes, then pairs found, then longest streak. */
export function rankPlayers(players: Player[]): Player[] {
  return [...players].sort(
    (a, b) => b.likes - a.likes || b.pairsFound - a.pairsFound || b.bestStreak - a.bestStreak,
  );
}

/* ---------- public view ---------- */

/** The correct answer and the choices stay hidden until the question closes. */
function publicQuestion(state: GameData): PublicQuestion | undefined {
  const q = state.question;
  if (!q) return undefined;
  const base: PublicQuestion = {
    index: q.index,
    prompt: q.prompt,
    options: q.options,
    endsAt: q.endsAt,
    answeredIds: [...q.answerOrder],
    excludedIds: [...(q.excluded ?? [])],
  };
  if (!q.closed) return base;
  const winners = q.answerOrder.filter((id) => q.answers[id] === q.correctIndex);
  return {
    ...base,
    followUp: q.followUp,
    answers: q.answers,
    correctIndex: q.correctIndex,
    firstCorrectId: winners[0],
  };
}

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
    totalRounds: totalRounds(state),
    deckTitle: state.deck.title,
    deckRounds: state.deck.rounds.length,
    roundTitle: roundTitle(state),
    settings: state.settings,
    players: state.players,
    turnOrder: state.turnOrder,
    currentTurn: state.currentTurn,
    board,
    flipped: state.flipped,
    turnEndsAt: state.turnEndsAt,
    phaseEndsAt: state.phaseEndsAt,
    paused: Boolean(state.pausedAt),
    pausedAt: state.pausedAt,
    reveal: state.reveal,
    lastMatch: state.lastMatch ?? undefined,
    question: publicQuestion(state),
    recap: state.phase === 'finished' ? buildRecap(state) : undefined,
    serverNow: now,
  };
}
