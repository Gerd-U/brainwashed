import { randomBytes, randomUUID } from 'node:crypto';
import type { Server, Socket } from 'socket.io';
import {
  MAX_PLAYERS,
  type ClientToServerEvents,
  type ServerToClientEvents,
  type SocketData,
  type TurnReason,
} from '@brainwashed/shared';
import * as G from './game';

type IO = Server<ClientToServerEvents, ServerToClientEvents, object, SocketData>;
type Sock = Socket<ClientToServerEvents, ServerToClientEvents, object, SocketData>;

interface Room {
  state: G.GameData;
  hostToken: string;
  lastActivity: number;
  timer: NodeJS.Timeout | null;
}

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I/O to avoid confusion
const rng: G.Rng = Math.random;

/**
 * Holds every room, owns the timers and talks to the sockets.
 * All the rules live in game.ts; this file only wires them to the network.
 */
export class RoomManager {
  private rooms = new Map<string, Room>();

  constructor(private io: IO) {
    setInterval(() => this.cleanup(), 10 * 60_000).unref();
  }

  private newCode(): string {
    for (;;) {
      const code = Array.from(randomBytes(4), (b) => LETTERS[b % LETTERS.length]).join('');
      if (!this.rooms.has(code)) return code;
    }
  }

  private cleanup() {
    const limit = Date.now() - 3 * 60 * 60_000;
    for (const [code, room] of this.rooms) {
      if (room.lastActivity < limit) {
        if (room.timer) clearTimeout(room.timer);
        this.rooms.delete(code);
      }
    }
  }

  /* ---------- helpers ---------- */

  private emit(room: Room) {
    return this.io.to(room.state.code);
  }

  private sync(room: Room) {
    room.lastActivity = Date.now();
    this.emit(room).emit('state:sync', G.toPublic(room.state, Date.now()));
  }

  /** Replace the state, broadcast it and re-arm the timer. */
  private commit(room: Room, state: G.GameData) {
    const prevSwap = room.state.lastSwap;
    room.state = state;
    this.sync(room);
    this.schedule(room);
    const swap = state.lastSwap;
    if (swap && swap !== prevSwap && swap.turn !== prevSwap?.turn) {
      this.emit(room).emit('algorithm:swap', { a: swap.a, b: swap.b });
    }
  }

  private turnChanged(room: Room, reason: TurnReason) {
    this.emit(room).emit('turn:changed', { playerId: G.currentPlayerId(room.state), reason });
  }

  private nextDeadline(s: G.GameData): number | null {
    if (s.pausedAt) return null;
    if (s.phase === 'playing') return s.turnEndsAt;
    if (s.phase === 'roundIntro' || s.phase === 'revealing') return s.phaseEndsAt;
    if (s.phase === 'question' && s.question && !s.question.closed) return s.question.endsAt;
    return null;
  }

  private schedule(room: Room) {
    if (room.timer) clearTimeout(room.timer);
    room.timer = null;
    const deadline = this.nextDeadline(room.state);
    if (deadline === null) return;
    room.timer = setTimeout(() => this.tick(room), Math.max(0, deadline - Date.now()) + 15);
  }

  /** Runs whenever a deadline is reached. */
  private tick(room: Room) {
    room.timer = null;
    const now = Date.now();
    const s = room.state;
    const deadline = this.nextDeadline(s);
    if (deadline === null) return;
    if (now < deadline) return this.schedule(room);

    switch (s.phase) {
      case 'roundIntro': {
        this.commit(room, G.beginPlay(s, now));
        this.emit(room).emit('round:start', { round: s.round, title: G.roundTitle(s) });
        this.turnChanged(room, 'round');
        break;
      }
      case 'playing': {
        this.commit(room, G.timeoutTurn(s, now, rng));
        this.turnChanged(room, 'timeout');
        break;
      }
      case 'revealing': {
        if (s.reveal?.stage === 'pending') {
          const res = G.resolvePair(s, now);
          if (!res) return;
          this.commit(room, res.state);
          this.emit(room).emit('pair:result', res.result);
        } else {
          this.afterReveal(room, G.finishReveal(s, now, rng));
        }
        break;
      }
      case 'question': {
        this.closeQuestion(room);
        break;
      }
    }
  }

  private closeQuestion(room: Room) {
    const res = G.closeQuestion(room.state);
    if (!res) return;
    this.commit(room, res.state);
    this.emit(room).emit('question:result', res.result);
  }

  private afterReveal(room: Room, { state, outcome }: ReturnType<typeof G.finishReveal>) {
    this.commit(room, state);
    if (outcome === 'nextTurn') this.turnChanged(room, 'miss');
    if (outcome === 'gameOver') this.gameOver(room);
    if (outcome === 'roundEnd' && state.question) {
      const q = state.question;
      this.emit(room).emit('question:show', {
        index: q.index,
        prompt: q.prompt,
        options: q.options,
        endsAt: q.endsAt,
      });
    }
  }

  private gameOver(room: Room) {
    this.emit(room).emit('game:over', { ranking: G.rankPlayers(room.state.players) });
  }

  private roomOf(socket: Sock): Room | undefined {
    return socket.data.code ? this.rooms.get(socket.data.code) : undefined;
  }

  private hostRoom(socket: Sock): Room | undefined {
    return socket.data.role === 'host' ? this.roomOf(socket) : undefined;
  }

  private findRoom(code: unknown): Room | undefined {
    return this.rooms.get(String(code ?? '').toUpperCase());
  }

  /* ---------- socket handlers ---------- */

  attach(socket: Sock) {
    socket.on('room:create', (settings, ack) => {
      const code = this.newCode();
      const room: Room = {
        state: G.createGame(code, settings ?? {}),
        hostToken: randomUUID(),
        lastActivity: Date.now(),
        timer: null,
      };
      this.rooms.set(code, room);
      socket.data = { code, role: 'host' };
      socket.join(code);
      ack({ ok: true, code, hostToken: room.hostToken });
      this.sync(room);
    });

    socket.on('host:resume', ({ code, hostToken }, ack) => {
      const room = this.findRoom(code);
      if (!room || room.hostToken !== hostToken)
        return ack({ ok: false, error: 'Room not found.' });
      socket.data = { code: room.state.code, role: 'host' };
      socket.join(room.state.code);
      ack({ ok: true });
      this.sync(room);
    });

    socket.on('room:settings', (patch) => {
      const room = this.hostRoom(socket);
      if (room) this.commit(room, G.updateSettings(room.state, patch ?? {}));
    });

    socket.on('room:peek', ({ code }, ack) => {
      const room = this.findRoom(code);
      if (!room) return ack({ ok: false, error: 'Room not found. Check the code.' });
      ack({
        ok: true,
        room: {
          code: room.state.code,
          phase: room.state.phase,
          takenAnimals: room.state.players.map((p) => p.animal),
          playerCount: room.state.players.length,
          maxPlayers: MAX_PLAYERS,
        },
      });
    });

    socket.on('player:join', ({ code, name, animal }, ack) => {
      const room = this.findRoom(code);
      if (!room) return ack({ ok: false, error: 'Room not found. Check the code.' });
      const playerId = randomUUID();
      const res = G.addPlayer(room.state, { id: playerId, name: String(name ?? ''), animal });
      if (!res.ok) return ack(res);
      socket.data = { code: room.state.code, role: 'player', playerId };
      socket.join(room.state.code);
      ack({ ok: true, playerId });
      this.commit(room, res.value);
    });

    socket.on('game:start', () => {
      const room = this.hostRoom(socket);
      if (!room) return;
      const res = G.startGame(room.state, Date.now(), rng);
      if (res.ok) this.commit(room, res.value);
    });

    socket.on('card:flip', ({ index }) => {
      const room = this.roomOf(socket);
      const { playerId } = socket.data;
      if (!room || !playerId) return;
      const res = G.flipCard(room.state, playerId, Number(index), Date.now());
      if (!res.ok) return; // double taps, out-of-turn flips, flips during animations: ignored
      // The reveal goes first so the host can start the lift animation before the sync.
      this.emit(room).emit('card:revealed', {
        index: Number(index),
        card: res.value.card,
        playerId,
      });
      this.commit(room, res.value.state);
    });

    socket.on('player:resume', ({ code, playerId }, ack) => {
      const room = this.findRoom(code);
      if (!room) return ack({ ok: false, error: 'Room not found.' });
      const res = G.resumePlayer(room.state, String(playerId));
      if (!res.ok) return ack(res);
      socket.data = { code: room.state.code, role: 'player', playerId: String(playerId) };
      socket.join(room.state.code);
      ack({ ok: true });
      this.commit(room, res.value);
    });

    socket.on('host:pause', ({ paused }) => {
      const room = this.hostRoom(socket);
      if (room) this.commit(room, G.setPaused(room.state, Boolean(paused), Date.now()));
    });

    socket.on('host:skip', () => {
      const room = this.hostRoom(socket);
      if (!room || room.state.phase !== 'playing') return;
      this.commit(room, G.skipTurn(room.state, Date.now(), rng));
      this.turnChanged(room, 'skip');
    });

    socket.on('host:kick', ({ playerId }) => {
      const room = this.hostRoom(socket);
      if (!room) return;
      const id = String(playerId);
      const wasCurrent = G.currentPlayerId(room.state) === id;
      const before = room.state.phase;
      for (const sid of this.io.sockets.adapter.rooms.get(room.state.code) ?? []) {
        const other = this.io.sockets.sockets.get(sid);
        if (other?.data.playerId !== id) continue;
        other.emit('player:kicked');
        other.leave(room.state.code);
        other.data = {};
      }
      this.commit(room, G.removePlayer(room.state, id, Date.now(), rng));
      if (room.state.phase === 'finished' && before !== 'finished') this.gameOver(room);
      else if (wasCurrent && room.state.phase === 'playing') this.turnChanged(room, 'left');
      if (room.state.phase === 'question' && G.everyoneAnswered(room.state))
        this.closeQuestion(room);
    });

    socket.on('host:end', () => {
      const room = this.hostRoom(socket);
      if (!room || room.state.phase === 'finished') return;
      this.commit(room, G.finishGame(room.state));
      this.gameOver(room);
    });

    socket.on('question:answer', ({ optionIndex }, ack) => {
      const room = this.roomOf(socket);
      const { playerId } = socket.data;
      if (!room || !playerId) return ack?.({ ok: false, error: 'Not in a room.' });
      const res = G.answerQuestion(room.state, playerId, Number(optionIndex), Date.now());
      if (!res.ok) return ack?.(res);
      ack?.({ ok: true });
      this.commit(room, res.value);
      if (G.everyoneAnswered(room.state)) this.closeQuestion(room);
    });

    socket.on('round:next', () => {
      const room = this.hostRoom(socket);
      if (!room || room.state.phase !== 'questionResult') return;
      this.commit(room, G.nextRound(room.state, Date.now(), rng));
    });

    socket.on('host:award', ({ playerId }) => {
      const room = this.hostRoom(socket);
      if (!room) return;
      const res = G.awardPronunciation(room.state, String(playerId));
      if (!res.ok) return;
      this.commit(room, res.value);
      this.emit(room).emit('host:award', { playerId, points: G.POINTS.pronunciation });
    });

    socket.on('host:continue', () => {
      const room = this.hostRoom(socket);
      if (!room) return;
      const res = G.skipReveal(room.state, Date.now(), rng);
      if (res) this.afterReveal(room, res);
    });

    socket.on('disconnect', () => {
      const room = this.roomOf(socket);
      const { playerId } = socket.data;
      if (!room || !playerId) return;
      // Another tab of the same player may still be connected.
      const stillHere = [...(this.io.sockets.adapter.rooms.get(room.state.code) ?? [])].some(
        (id) => this.io.sockets.sockets.get(id)?.data.playerId === playerId,
      );
      if (stillHere) return;
      this.commit(room, G.setConnected(room.state, playerId, false, Date.now()));
      if (room.state.phase === 'question' && G.everyoneAnswered(room.state))
        this.closeQuestion(room);
    });
  }
}
