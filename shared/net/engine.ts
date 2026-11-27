import { MAX_PLAYERS } from '../animals';
import type { ClientToServerEvents, ServerToClientEvents, TurnReason } from '../events';
import * as G from '../game';
import type { GameState, Settings } from '../types';

/**
 * The authority of a room. It runs inside the host page (the projector laptop): it keeps
 * the full state (card texts included), owns the timers and answers the phones.
 * All the rules live in game.ts; this class only wires them to the network.
 */

export type EventName = keyof ServerToClientEvents;
export type EventPayload<E extends EventName> = Parameters<ServerToClientEvents[E]>[0];

export interface EngineIO {
  /** Sends the public state to everyone (phones and the host UI). */
  sync(state: GameState): void;
  /** Sends an event to everyone, or only to one player when `to` is set. */
  emit<E extends EventName>(event: E, payload: EventPayload<E>, to?: string): void;
  /** Persists a snapshot so the host can reload the page without losing the game. */
  save(snapshot: RoomSnapshot): void;
}

export interface RoomSnapshot {
  version: 1;
  state: G.GameData;
  /** secret -> playerId. Phones prove who they are with their secret. */
  secrets: Record<string, string>;
}

export interface PlayerAuth {
  playerId: string;
  secret: string;
}

export const PLAYER_REQUESTS = [
  'room:peek',
  'player:join',
  'player:resume',
  'card:flip',
  'question:answer',
  'reaction:send',
] as const;
export type PlayerRequestName = (typeof PLAYER_REQUESTS)[number];
export type HostRequestName = Exclude<
  keyof ClientToServerEvents,
  PlayerRequestName | 'room:create' | 'host:resume'
>;

const uuid = () => globalThis.crypto.randomUUID();
const rng: G.Rng = Math.random;

export class HostEngine {
  state: G.GameData;
  private secrets: Record<string, string>;
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** Last reaction time per player (rate limit, not persisted). */
  private lastReaction = new Map<string, number>();

  constructor(
    private io: EngineIO,
    init: { code: string; settings?: Partial<Settings> } | { snapshot: RoomSnapshot },
  ) {
    if ('snapshot' in init) {
      this.state = init.snapshot.state;
      this.secrets = { ...init.snapshot.secrets };
      // Nobody is known to be online until presence says so.
      // (No timer is shortened here: presence will confirm them in a moment.)
      this.state = {
        ...this.state,
        players: this.state.players.map((p) => ({ ...p, connected: false })),
      };
    } else {
      this.state = G.createGame(init.code, init.settings ?? {});
      this.secrets = {};
    }
    this.publish();
    this.schedule();
  }

  get code() {
    return this.state.code;
  }

  destroy() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  /* ---------- helpers ---------- */

  /** Re-sends the current state (after a reconnection of the host channel). */
  resync() {
    this.io.sync(G.toPublic(this.state, Date.now()));
  }

  private publish() {
    this.io.sync(G.toPublic(this.state, Date.now()));
    this.io.save({ version: 1, state: this.state, secrets: this.secrets });
  }

  /** Replace the state, broadcast it and re-arm the timer. */
  private commit(state: G.GameData) {
    const prevSwap = this.state.lastSwap;
    this.state = state;
    this.publish();
    this.schedule();
    const swap = state.lastSwap;
    if (swap && swap.turn !== prevSwap?.turn) {
      this.io.emit('algorithm:swap', { a: swap.a, b: swap.b });
    }
  }

  private turnChanged(reason: TurnReason) {
    this.io.emit('turn:changed', { playerId: G.currentPlayerId(this.state), reason });
  }

  private nextDeadline(s: G.GameData): number | null {
    if (s.pausedAt) return null;
    if (s.phase === 'playing') return s.turnEndsAt;
    if (s.phase === 'roundIntro' || s.phase === 'revealing') return s.phaseEndsAt;
    if (s.phase === 'question' && s.question && !s.question.closed) return s.question.endsAt;
    return null;
  }

  private schedule() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const deadline = this.nextDeadline(this.state);
    if (deadline === null) return;
    this.timer = setTimeout(() => this.tick(), Math.max(0, deadline - Date.now()) + 15);
  }

  /** Runs whenever a deadline is reached. */
  private tick() {
    this.timer = null;
    const now = Date.now();
    const s = this.state;
    const deadline = this.nextDeadline(s);
    if (deadline === null) return;
    if (now < deadline) return this.schedule();

    switch (s.phase) {
      case 'roundIntro': {
        this.commit(G.beginPlay(s, now));
        this.io.emit('round:start', { round: s.round, title: G.roundTitle(s) });
        this.turnChanged('round');
        break;
      }
      case 'playing': {
        this.commit(G.timeoutTurn(s, now, rng));
        this.turnChanged('timeout');
        break;
      }
      case 'revealing': {
        if (s.reveal?.stage === 'pending') {
          const res = G.resolvePair(s, now);
          if (!res) return;
          this.commit(res.state);
          this.io.emit('pair:result', res.result);
        } else {
          this.afterReveal(G.finishReveal(s, now, rng));
        }
        break;
      }
      case 'question': {
        this.closeQuestion();
        break;
      }
    }
  }

  private closeQuestion() {
    const res = G.closeQuestion(this.state);
    if (!res) return;
    this.commit(res.state);
    this.io.emit('question:result', res.result);
  }

  private afterReveal({ state, outcome }: ReturnType<typeof G.finishReveal>) {
    this.commit(state);
    if (outcome === 'nextTurn') this.turnChanged('miss');
    if (outcome === 'gameOver') this.gameOver();
    if (outcome === 'roundEnd' && state.question) {
      const q = state.question;
      this.io.emit('question:show', {
        index: q.index,
        prompt: q.prompt,
        options: q.options,
        endsAt: q.endsAt,
      });
    }
  }

  private gameOver() {
    this.io.emit('game:over', { ranking: G.rankPlayers(this.state.players) });
  }

  private checkQuestion() {
    if (this.state.phase === 'question' && G.everyoneAnswered(this.state)) this.closeQuestion();
  }

  private authorized(auth: PlayerAuth | undefined): string | null {
    if (!auth) return null;
    return this.secrets[auth.secret] === auth.playerId ? auth.playerId : null;
  }

  /* ---------- presence ---------- */

  /** Called with the playerIds currently online (from Realtime presence). */
  setOnline(online: string[]) {
    const now = Date.now();
    let s = this.state;
    for (const p of s.players) {
      const on = online.includes(p.id);
      if (p.connected !== on) s = G.setConnected(s, p.id, on, now);
    }
    if (s !== this.state) {
      this.commit(s);
      this.checkQuestion();
    }
  }

  /* ---------- requests from phones ---------- */

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handlePlayer(name: PlayerRequestName, data: any, auth?: PlayerAuth): unknown {
    const now = Date.now();
    switch (name) {
      case 'room:peek':
        return {
          ok: true,
          room: {
            code: this.state.code,
            phase: this.state.phase,
            takenAnimals: this.state.players.map((p) => p.animal),
            playerCount: this.state.players.length,
            maxPlayers: MAX_PLAYERS,
          },
        };
      case 'player:join': {
        const playerId = uuid();
        const res = G.addPlayer(this.state, {
          id: playerId,
          name: String(data?.name ?? ''),
          animal: data?.animal,
        });
        if (!res.ok) return res;
        const secret = uuid();
        this.secrets[secret] = playerId;
        this.commit(res.value);
        return { ok: true, playerId, secret };
      }
      case 'player:resume': {
        const id = this.authorized({
          playerId: String(data?.playerId),
          secret: String(data?.secret),
        });
        if (!id) return { ok: false, error: 'Player not found.' };
        const res = G.resumePlayer(this.state, id);
        if (!res.ok) return res;
        this.commit(res.value);
        return { ok: true };
      }
      case 'card:flip': {
        const id = this.authorized(auth);
        if (!id) return { ok: false, error: 'Not in this room.' };
        const index = Number(data?.index);
        const res = G.flipCard(this.state, id, index, now);
        if (!res.ok) return res; // double taps, out-of-turn flips, flips during animations
        // The reveal goes first so the host can start the lift animation before the sync.
        this.io.emit('card:revealed', { index, card: res.value.card, playerId: id });
        this.commit(res.value.state);
        return { ok: true };
      }
      case 'reaction:send': {
        const id = this.authorized(auth);
        if (!id) return { ok: false, error: 'Not in this room.' };
        const emoji = String(data?.emoji);
        if (!(G.REACTIONS as readonly string[]).includes(emoji))
          return { ok: false, error: 'Unknown reaction.' };
        if (!G.canReact(this.state, id))
          return { ok: false, error: 'Reactions are off right now.' };
        const last = this.lastReaction.get(id) ?? 0;
        if (now - last < G.REACTION_COOLDOWN_MS) return { ok: false, error: 'Slow down!' };
        this.lastReaction.set(id, now);
        this.io.emit('reaction', { id: uuid(), playerId: id, emoji });
        return { ok: true };
      }
      case 'question:answer': {
        const id = this.authorized(auth);
        if (!id) return { ok: false, error: 'Not in this room.' };
        const res = G.answerQuestion(this.state, id, Number(data?.optionIndex), now);
        if (!res.ok) return res;
        this.commit(res.value);
        this.checkQuestion();
        return { ok: true };
      }
    }
  }

  /* ---------- actions from the host UI ---------- */

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handleHost(name: HostRequestName, data: any): unknown {
    const now = Date.now();
    const s = this.state;
    switch (name) {
      case 'room:deck':
        this.commit(G.setDeck(s, data?.deck));
        break;
      case 'room:settings':
        this.commit(G.updateSettings(s, data ?? {}));
        break;
      case 'game:start': {
        const res = G.startGame(s, now, rng);
        if (!res.ok) return res;
        this.commit(res.value);
        break;
      }
      case 'host:pause':
        this.commit(G.setPaused(s, Boolean(data?.paused), now));
        break;
      case 'host:skip':
        if (s.phase !== 'playing') break;
        this.commit(G.skipTurn(s, now, rng));
        this.turnChanged('skip');
        break;
      case 'host:kick': {
        const id = String(data?.playerId);
        const wasCurrent = G.currentPlayerId(s) === id;
        const before = s.phase;
        for (const [secret, pid] of Object.entries(this.secrets)) {
          if (pid === id) delete this.secrets[secret];
        }
        this.io.emit('player:kicked', undefined as never, id);
        this.commit(G.removePlayer(s, id, now, rng));
        if (this.state.phase === 'finished' && before !== 'finished') this.gameOver();
        else if (wasCurrent && this.state.phase === 'playing') this.turnChanged('left');
        this.checkQuestion();
        break;
      }
      case 'host:end':
        if (s.phase === 'finished') break;
        this.commit(G.finishGame(s));
        this.gameOver();
        break;
      case 'round:next':
        if (s.phase !== 'questionResult') break;
        this.commit(G.nextRound(s, now, rng));
        break;
      case 'host:award': {
        const res = G.awardPronunciation(s, String(data?.playerId));
        if (!res.ok) return res;
        this.commit(res.value);
        this.io.emit('host:award', {
          playerId: String(data?.playerId),
          points: G.POINTS.pronunciation,
        });
        break;
      }
      case 'host:continue': {
        const res = G.skipReveal(s, now, rng);
        if (res) this.afterReveal(res);
        break;
      }
    }
    return { ok: true };
  }
}
