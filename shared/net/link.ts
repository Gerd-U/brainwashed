import type { ClientToServerEvents, ServerToClientEvents } from '../events';
import type { Settings } from '../types';
import type { Backend, RoomChannel } from './backend';
import {
  HostEngine,
  PLAYER_REQUESTS,
  type EngineIO,
  type HostRequestName,
  type PlayerAuth,
  type PlayerRequestName,
  type RoomSnapshot,
} from './engine';

/**
 * Drop-in replacement for the old Socket.io client. The UI keeps calling
 * `link.emit('card:flip', ...)` and `link.on('state:sync', ...)`:
 * - on the host page, actions go straight into the local HostEngine;
 * - on a phone, they travel over the room channel to the host and back.
 */

type LocalEvents = ServerToClientEvents & {
  connect: () => void;
  disconnect: () => void;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyFn = (...args: any[]) => void;

interface Request {
  id: string;
  client: string;
  name: PlayerRequestName;
  data: unknown;
  auth?: PlayerAuth;
}

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I/O to avoid confusion
const REQUEST_TIMEOUT_MS = 6000;
const SAVE_DEBOUNCE_MS = 400;
const uuid = () => globalThis.crypto.randomUUID();

function randomCode() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(4));
  return Array.from(bytes, (b) => LETTERS[b % LETTERS.length]).join('');
}

export const HOST_OFFLINE =
  'The host is not connected. Check the code and that the projector page is open.';

export class GameLink {
  /** False while the realtime channel is down. */
  connected = true;
  readonly clientId = uuid();
  private listeners = new Map<string, Set<AnyFn>>();
  private channel: RoomChannel | null = null;
  private code: string | null = null;
  private role: 'host' | 'player' | null = null;
  private engine: HostEngine | null = null;
  private auth: PlayerAuth | null = null;
  private pending = new Map<string, (res: unknown) => void>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private backend: Backend) {}

  get backendName() {
    return this.backend.name;
  }

  /* ---------- event emitter (UI side) ---------- */

  on<E extends keyof LocalEvents>(event: E, fn: LocalEvents[E]) {
    const set = this.listeners.get(event) ?? new Set();
    set.add(fn as AnyFn);
    this.listeners.set(event, set);
    return this;
  }

  off<E extends keyof LocalEvents>(event: E, fn: LocalEvents[E]) {
    this.listeners.get(event)?.delete(fn as AnyFn);
    return this;
  }

  private dispatch(event: string, ...args: unknown[]) {
    for (const fn of [...(this.listeners.get(event) ?? [])]) fn(...args);
  }

  emit<E extends keyof ClientToServerEvents>(
    event: E,
    ...args: Parameters<ClientToServerEvents[E]>
  ) {
    const list = [...args] as unknown[];
    const ack = typeof list[list.length - 1] === 'function' ? (list.pop() as AnyFn) : undefined;
    this.handle(event, list[0]).then(
      (res) => ack?.(res),
      (err: Error) => ack?.({ ok: false, error: err.message || 'Something went wrong.' }),
    );
  }

  /* ---------- channel ---------- */

  private setConnected(c: boolean) {
    if (c === this.connected) return;
    this.connected = c;
    this.dispatch(c ? 'connect' : 'disconnect');
  }

  private openChannel(code: string) {
    if (this.channel && this.code === code) return this.channel;
    this.channel?.close();
    this.code = code;
    const ch = this.backend.open(code, this.clientId);
    ch.onStatus((c) => this.setConnected(c));
    this.channel = ch;
    return ch;
  }

  private reset() {
    this.engine?.destroy();
    this.engine = null;
    this.channel?.close();
    this.channel = null;
    this.code = null;
    this.role = null;
  }

  /* ---------- host ---------- */

  private startHost(
    code: string,
    hostToken: string,
    init: ConstructorParameters<typeof HostEngine>[1],
  ) {
    this.reset();
    this.role = 'host';
    const ch = this.openChannel(code);
    const io: EngineIO = {
      sync: (state) => {
        ch.send('sync', state);
        this.dispatch('state:sync', state);
      },
      emit: (name, payload, to) => {
        ch.send('evt', { name, payload, to });
        if (!to) this.dispatch(name, payload);
      },
      save: (snapshot: RoomSnapshot) => {
        if (this.saveTimer) clearTimeout(this.saveTimer);
        this.saveTimer = setTimeout(
          () => void this.backend.saveRoom(code, hostToken, snapshot),
          SAVE_DEBOUNCE_MS,
        );
      },
    };
    ch.on('req', (req: Request) => {
      if (!this.engine || !PLAYER_REQUESTS.includes(req.name)) return;
      const res = this.engine.handlePlayer(req.name, req.data, req.auth);
      ch.send('res', { id: req.id, client: req.client, res });
    });
    ch.onPresence((ids) => this.engine?.setOnline(ids));
    ch.onStatus((c) => c && this.engine?.resync());
    this.engine = new HostEngine(io, init);
  }

  /* ---------- player ---------- */

  private request(name: PlayerRequestName, data: unknown): Promise<unknown> {
    const ch = this.channel!;
    const id = uuid();
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        resolve({ ok: false, error: HOST_OFFLINE });
      }, REQUEST_TIMEOUT_MS);
      this.pending.set(id, (res) => {
        clearTimeout(timer);
        this.pending.delete(id);
        resolve(res);
      });
      ch.send('req', { id, client: this.clientId, name, data, auth: this.auth ?? undefined });
    });
  }

  private joinAsPlayer(code: string) {
    if (this.role === 'player' && this.code === code) return;
    this.reset();
    this.role = 'player';
    const ch = this.openChannel(code);
    ch.on('res', (msg: { id: string; client: string; res: unknown }) => {
      if (msg.client === this.clientId) this.pending.get(msg.id)?.(msg.res);
    });
    ch.on('sync', (state) => this.dispatch('state:sync', state));
    ch.on('evt', (msg: { name: string; payload: unknown; to?: string }) => {
      if (!msg.to || msg.to === this.auth?.playerId) this.dispatch(msg.name, msg.payload);
      if (msg.name === 'player:kicked' && msg.to === this.auth?.playerId) this.auth = null;
    });
  }

  /* ---------- dispatcher ---------- */

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async handle(name: keyof ClientToServerEvents, data: any): Promise<unknown> {
    switch (name) {
      case 'room:create': {
        const hostToken = uuid();
        for (let i = 0; i < 12; i++) {
          const code = randomCode();
          if (!(await this.backend.createRoom(code, hostToken))) continue;
          this.startHost(code, hostToken, { code, settings: data as Partial<Settings> });
          return { ok: true, code, hostToken };
        }
        return { ok: false, error: 'Could not create a room. Try again.' };
      }
      case 'host:resume': {
        const code = String(data?.code ?? '').toUpperCase();
        const snapshot = await this.backend.loadRoom(code, String(data?.hostToken));
        if (!snapshot) return { ok: false, error: 'Room not found.' };
        if (this.role === 'host' && this.code === code) return { ok: true };
        this.startHost(code, String(data.hostToken), { snapshot });
        return { ok: true };
      }
      case 'room:peek':
      case 'player:join':
      case 'player:resume': {
        const code = String(data?.code ?? '').toUpperCase();
        if (!/^[A-Z]{4}$/.test(code)) return { ok: false, error: 'Room not found.' };
        this.joinAsPlayer(code);
        if (name === 'player:resume') {
          // Announce presence first so the host never sees us as offline.
          this.auth = { playerId: String(data.playerId), secret: String(data.secret) };
          this.channel!.track({ playerId: this.auth.playerId });
        }
        const res = (await this.request(name, data)) as {
          ok: boolean;
          playerId?: string;
          secret?: string;
        };
        if (name === 'player:join' && res.ok && res.playerId && res.secret) {
          this.auth = { playerId: res.playerId, secret: res.secret };
          this.channel!.track({ playerId: res.playerId });
        }
        if (name === 'player:resume' && !res.ok && res !== undefined) {
          // Keep the auth if the host is just offline; drop it if we are unknown.
          if ((res as { error?: string }).error !== HOST_OFFLINE) this.auth = null;
        }
        return res;
      }
      case 'card:flip':
      case 'reaction:send':
      case 'question:answer': {
        if (this.role !== 'player' || !this.channel) return { ok: false, error: 'Not in a room.' };
        return await this.request(name, data);
      }
      default: {
        if (this.role !== 'host' || !this.engine)
          return { ok: false, error: 'Only the host can do that.' };
        return this.engine.handleHost(name as HostRequestName, data);
      }
    }
  }
}
