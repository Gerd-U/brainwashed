import {
  ANIMAL_IDS,
  MAX_PLAYERS,
  type AnimalId,
  type GameState,
  type Phase,
  type Player,
  type Settings,
} from '@brainwashed/shared';

/** Pure game logic. Every function returns a new state and never touches the network. */

export type Rng = () => number;

export interface GameData {
  code: string;
  phase: Phase;
  settings: Settings;
  round: number;
  players: Player[];
  turnOrder: string[];
  currentTurn: number;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const clone = <T>(v: T): T => structuredClone(v);

export const DEFAULT_SETTINGS: Settings = { totalRounds: 5, turnSeconds: 20, algorithm: false };

export function createGame(code: string, settings: Partial<Settings> = {}): GameData {
  return {
    code,
    phase: 'lobby',
    settings: sanitizeSettings({ ...DEFAULT_SETTINGS, ...settings }),
    round: 0,
    players: [],
    turnOrder: [],
    currentTurn: 0,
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

export function setConnected(state: GameData, playerId: string, connected: boolean): GameData {
  const s = clone(state);
  const p = s.players.find((x) => x.id === playerId);
  if (p) p.connected = connected;
  return s;
}

export function toPublic(state: GameData, now: number): GameState {
  return {
    code: state.code,
    phase: state.phase,
    round: state.round,
    totalRounds: state.settings.totalRounds,
    roundTitle: '',
    settings: state.settings,
    players: state.players,
    turnOrder: state.turnOrder,
    currentTurn: state.currentTurn,
    board: [],
    flipped: [],
    turnEndsAt: null,
    phaseEndsAt: null,
    paused: false,
    reveal: null,
    serverNow: now,
  };
}
