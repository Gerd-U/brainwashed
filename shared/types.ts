export type Phase =
  'lobby' | 'roundIntro' | 'playing' | 'revealing' | 'question' | 'questionResult' | 'finished';

export type AnimalId =
  | 'sloth'
  | 'toucan'
  | 'frog'
  | 'monkey'
  | 'cat'
  | 'fox'
  | 'panda'
  | 'penguin'
  | 'capybara'
  | 'owl'
  | 'raccoon';

export type ChibiState = 'idle' | 'turn' | 'happy' | 'sad';

export interface Player {
  id: string;
  name: string;
  animal: AnimalId;
  likes: number;
  streak: number;
  bestStreak: number;
  pairsFound: number;
  connected: boolean;
}

/**
 * Public card. `text`, `side` and `pairId` are only present once the card is face up
 * (flipped this turn or already matched). The server never sends them before that.
 */
export interface Card {
  id: string;
  pairId?: string;
  text?: string;
  side?: 'term' | 'definition';
  matchedBy?: string;
}

export interface Settings {
  totalRounds: 3 | 5;
  turnSeconds: 20 | 30;
  algorithm: boolean;
  /** Waiting players can send emoji reactions to the projector. */
  reactions: boolean;
}

export interface PublicQuestion {
  index: number;
  prompt: string;
  /** Canonical order. Each phone shuffles them locally. */
  options: string[];
  endsAt: number;
  answeredIds: string[];
  /** Joined while the poll was open: not expected to answer. */
  excludedIds?: string[];
  /** Only after the result. */
  followUp?: string;
  answers?: Record<string, number>;
  correctIndex?: number;
  firstCorrectId?: string;
}

export interface LastMatch {
  playerId: string;
  term: string;
  definition: string;
  points: number;
  streak: number;
  round: number;
  pronunciationAwarded: boolean;
}

export interface RecapPair {
  term: string;
  definition: string;
  matchedBy?: string;
}

export interface RecapRound {
  round: number;
  title: string;
  pairs: RecapPair[];
}

export interface RecapQuestion {
  prompt: string;
  correctPct: number;
  answered: number;
  /** playerId -> result. Players missing here did not answer. */
  results: Record<string, 'correct' | 'wrong'>;
}

export interface Recap {
  rounds: RecapRound[];
  questions: RecapQuestion[];
}

export interface RevealInfo {
  /** pending: cards turning over; shown: result visible on the host. */
  stage: 'pending' | 'shown';
  match?: boolean;
}

export interface GameState {
  code: string;
  phase: Phase;
  round: number;
  totalRounds: number;
  deckTitle: string;
  deckRounds: number;
  roundTitle: string;
  settings: Settings;
  players: Player[];
  turnOrder: string[];
  /** Index inside turnOrder. */
  currentTurn: number;
  board: Card[];
  /** Board indices of the cards face up this turn. */
  flipped: number[];
  turnEndsAt: number | null;
  phaseEndsAt: number | null;
  paused: boolean;
  /** Server time when the pause started: timers are frozen at this moment. */
  pausedAt: number | null;
  reveal: RevealInfo | null;
  question?: PublicQuestion;
  lastMatch?: LastMatch;
  recap?: Recap;
  /** Server clock at the moment of the sync, so clients can correct their timers. */
  serverNow: number;
}

export type Ack<T = object> = ({ ok: true } & T) | { ok: false; error: string };
