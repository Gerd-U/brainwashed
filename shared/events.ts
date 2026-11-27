import type { Deck } from './deck';
import type { Ack, AnimalId, Card, GameState, Player, Settings } from './types';

export const EVENTS = {
  ROOM_CREATE: 'room:create',
  ROOM_PEEK: 'room:peek',
  ROOM_SETTINGS: 'room:settings',
  HOST_RESUME: 'host:resume',
  PLAYER_JOIN: 'player:join',
  PLAYER_RESUME: 'player:resume',
  GAME_START: 'game:start',
  ROUND_START: 'round:start',
  CARD_FLIP: 'card:flip',
  CARD_REVEALED: 'card:revealed',
  PAIR_RESULT: 'pair:result',
  TURN_CHANGED: 'turn:changed',
  ALGORITHM_SWAP: 'algorithm:swap',
  HOST_AWARD: 'host:award',
  HOST_CONTINUE: 'host:continue',
  HOST_PAUSE: 'host:pause',
  HOST_SKIP: 'host:skip',
  HOST_KICK: 'host:kick',
  HOST_END: 'host:end',
  QUESTION_SHOW: 'question:show',
  QUESTION_ANSWER: 'question:answer',
  QUESTION_RESULT: 'question:result',
  ROUND_NEXT: 'round:next',
  GAME_OVER: 'game:over',
  STATE_SYNC: 'state:sync',
  PLAYER_KICKED: 'player:kicked',
} as const;

export interface RoomPeek {
  code: string;
  phase: GameState['phase'];
  takenAnimals: AnimalId[];
  playerCount: number;
  maxPlayers: number;
}

export type TurnReason = 'start' | 'miss' | 'timeout' | 'skip' | 'left' | 'round';

export interface PairResultPayload {
  match: boolean;
  indices: [number, number];
  playerId: string;
  points: number;
  streak: number;
  trending: boolean;
  term?: string;
  definition?: string;
}

export interface QuestionResultPayload {
  counts: number[];
  correctIndex: number;
  winners: string[];
  firstCorrectId?: string;
  followUp: string;
}

export interface ClientToServerEvents {
  'room:create': (
    settings: Partial<Settings>,
    ack: (res: Ack<{ code: string; hostToken: string }>) => void,
  ) => void;
  'room:peek': (data: { code: string }, ack: (res: Ack<{ room: RoomPeek }>) => void) => void;
  'room:settings': (settings: Partial<Settings>) => void;
  'room:deck': (data: { deck: Deck }) => void;
  'host:resume': (data: { code: string; hostToken: string }, ack: (res: Ack) => void) => void;
  'player:join': (
    data: { code: string; name: string; animal: AnimalId },
    ack: (res: Ack<{ playerId: string; secret: string }>) => void,
  ) => void;
  'player:resume': (
    data: { code: string; playerId: string; secret: string },
    ack: (res: Ack) => void,
  ) => void;
  'game:start': () => void;
  'card:flip': (data: { index: number }) => void;
  'host:award': (data: { playerId: string }) => void;
  'host:continue': () => void;
  'host:pause': (data: { paused: boolean }) => void;
  'host:skip': () => void;
  'host:kick': (data: { playerId: string }) => void;
  'host:end': () => void;
  'question:answer': (data: { optionIndex: number }, ack: (res: Ack) => void) => void;
  'reaction:send': (data: { emoji: string }, ack: (res: Ack) => void) => void;
  'round:next': () => void;
}

export interface ServerToClientEvents {
  'state:sync': (state: GameState) => void;
  'round:start': (data: { round: number; title: string }) => void;
  'card:revealed': (data: { index: number; card: Card; playerId: string }) => void;
  'pair:result': (data: PairResultPayload) => void;
  'turn:changed': (data: { playerId: string | null; reason: TurnReason }) => void;
  'algorithm:swap': (data: { a: number; b: number }) => void;
  'host:award': (data: { playerId: string; points: number }) => void;
  'question:show': (data: {
    index: number;
    prompt: string;
    options: string[];
    endsAt: number;
  }) => void;
  'question:result': (data: QuestionResultPayload) => void;
  'game:over': (data: { ranking: Player[] }) => void;
  'player:kicked': () => void;
  reaction: (data: { id: string; playerId: string; emoji: string }) => void;
}
