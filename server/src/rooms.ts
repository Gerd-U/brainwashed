import { randomBytes, randomUUID } from 'node:crypto';
import type { Server, Socket } from 'socket.io';
import {
  MAX_PLAYERS,
  type ClientToServerEvents,
  type ServerToClientEvents,
  type SocketData,
} from '@brainwashed/shared';
import * as G from './game';

type IO = Server<ClientToServerEvents, ServerToClientEvents, object, SocketData>;
type Sock = Socket<ClientToServerEvents, ServerToClientEvents, object, SocketData>;

interface Room {
  state: G.GameData;
  hostToken: string;
  lastActivity: number;
}

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I/O to avoid confusion

export class RoomManager {
  private rooms = new Map<string, Room>();

  constructor(private io: IO) {
    // Clean up abandoned rooms every 10 minutes.
    setInterval(() => this.cleanup(), 10 * 60_000).unref();
  }

  private newCode(): string {
    for (;;) {
      const bytes = randomBytes(4);
      const code = Array.from(bytes, (b) => LETTERS[b % LETTERS.length]).join('');
      if (!this.rooms.has(code)) return code;
    }
  }

  private cleanup() {
    const limit = Date.now() - 3 * 60 * 60_000;
    for (const [code, room] of this.rooms) if (room.lastActivity < limit) this.rooms.delete(code);
  }

  private sync(room: Room) {
    room.lastActivity = Date.now();
    this.io.to(room.state.code).emit('state:sync', G.toPublic(room.state, Date.now()));
  }

  private roomOf(socket: Sock): Room | undefined {
    return socket.data.code ? this.rooms.get(socket.data.code) : undefined;
  }

  private hostRoom(socket: Sock): Room | undefined {
    return socket.data.role === 'host' ? this.roomOf(socket) : undefined;
  }

  attach(socket: Sock) {
    socket.on('room:create', (settings, ack) => {
      const code = this.newCode();
      const room: Room = {
        state: G.createGame(code, settings ?? {}),
        hostToken: randomUUID(),
        lastActivity: Date.now(),
      };
      this.rooms.set(code, room);
      socket.data = { code, role: 'host' };
      socket.join(code);
      ack({ ok: true, code, hostToken: room.hostToken });
      this.sync(room);
    });

    socket.on('host:resume', ({ code, hostToken }, ack) => {
      const room = this.rooms.get(String(code).toUpperCase());
      if (!room || room.hostToken !== hostToken)
        return ack({ ok: false, error: 'Room not found.' });
      socket.data = { code: room.state.code, role: 'host' };
      socket.join(room.state.code);
      ack({ ok: true });
      this.sync(room);
    });

    socket.on('room:settings', (patch) => {
      const room = this.hostRoom(socket);
      if (!room) return;
      room.state = G.updateSettings(room.state, patch ?? {});
      this.sync(room);
    });

    socket.on('room:peek', ({ code }, ack) => {
      const room = this.rooms.get(String(code ?? '').toUpperCase());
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
      const room = this.rooms.get(String(code ?? '').toUpperCase());
      if (!room) return ack({ ok: false, error: 'Room not found. Check the code.' });
      const playerId = randomUUID();
      const res = G.addPlayer(room.state, { id: playerId, name: String(name ?? ''), animal });
      if (!res.ok) return ack(res);
      room.state = res.value;
      socket.data = { code: room.state.code, role: 'player', playerId };
      socket.join(room.state.code);
      ack({ ok: true, playerId });
      this.sync(room);
    });

    socket.on('disconnect', () => {
      const room = this.roomOf(socket);
      const { playerId } = socket.data;
      if (!room || !playerId) return;
      room.state = G.setConnected(room.state, playerId, false);
      this.sync(room);
    });
  }
}
