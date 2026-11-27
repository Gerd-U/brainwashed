import type { Backend, MessageType, RoomChannel } from './backend';
import type { RoomSnapshot } from './engine';

type Listener = (payload: unknown) => void;

interface MemoryChannel extends RoomChannel {
  clientId: string;
  deliver(type: MessageType, payload: unknown): void;
  meta: { playerId: string } | null;
  presenceFns: ((ids: string[]) => void)[];
}

/** In-process backend used by the tests: every channel lives in the same JS process. */
export class MemoryBackend implements Backend {
  readonly name = 'memory';
  private rooms = new Map<string, Set<MemoryChannel>>();
  private store = new Map<string, { token: string; snapshot: RoomSnapshot | null }>();

  private notifyPresence(code: string) {
    const members = [...(this.rooms.get(code) ?? [])];
    const ids = members.flatMap((m) => (m.meta ? [m.meta.playerId] : []));
    for (const m of members) for (const fn of m.presenceFns) fn(ids);
  }

  open(code: string, clientId: string): RoomChannel {
    const members = this.rooms.get(code) ?? new Set<MemoryChannel>();
    this.rooms.set(code, members);
    const listeners = new Map<MessageType, Listener[]>();
    const ch: MemoryChannel = {
      clientId,
      meta: null,
      presenceFns: [],
      deliver: (type, payload) => {
        for (const fn of listeners.get(type) ?? []) fn(structuredClone(payload));
      },
      send: (type, payload) => {
        queueMicrotask(() => {
          for (const other of members) if (other !== ch) other.deliver(type, payload);
        });
      },
      on: (type, fn) => {
        listeners.set(type, [...(listeners.get(type) ?? []), fn]);
      },
      track: (meta) => {
        ch.meta = meta;
        queueMicrotask(() => this.notifyPresence(code));
      },
      onPresence: (fn) => {
        ch.presenceFns.push(fn);
      },
      onStatus: (fn) => queueMicrotask(() => fn(true)),
      close: () => {
        members.delete(ch);
        queueMicrotask(() => this.notifyPresence(code));
      },
    };
    members.add(ch);
    return ch;
  }

  async createRoom(code: string, token: string) {
    if (this.store.has(code)) return false;
    this.store.set(code, { token, snapshot: null });
    return true;
  }

  async saveRoom(code: string, token: string, snapshot: RoomSnapshot) {
    const row = this.store.get(code);
    if (row?.token === token) row.snapshot = structuredClone(snapshot);
  }

  async loadRoom(code: string, token: string) {
    const row = this.store.get(code);
    return row?.token === token ? structuredClone(row.snapshot) : null;
  }
}
