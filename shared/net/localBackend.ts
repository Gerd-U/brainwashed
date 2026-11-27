import type { Backend, MessageType, RoomChannel } from './backend';
import type { RoomSnapshot } from './engine';

const HEARTBEAT_MS = 2000;
const OFFLINE_AFTER_MS = 6000;

/**
 * Backend for local development without Supabase: tabs of the same browser talk through
 * BroadcastChannel and rooms are saved in localStorage. Phones cannot join this way.
 */
export class LocalBackend implements Backend {
  readonly name = 'local';

  open(code: string, clientId: string): RoomChannel {
    const bc = new BroadcastChannel(`brainfeed:${code}`);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const listeners = new Map<string, ((payload: any) => void)[]>();
    const seen = new Map<string, { playerId: string; at: number }>();
    const presenceFns: ((ids: string[]) => void)[] = [];
    let meta: { playerId: string } | null = null;
    let lastIds = '';

    const beat = () => {
      if (meta) bc.postMessage({ type: 'presence', payload: { clientId, ...meta } });
    };
    const checkPresence = () => {
      const now = Date.now();
      for (const [id, v] of seen) if (now - v.at > OFFLINE_AFTER_MS) seen.delete(id);
      const ids = [...new Set([...seen.values()].map((v) => v.playerId))].sort();
      if (ids.join() === lastIds) return;
      lastIds = ids.join();
      presenceFns.forEach((fn) => fn(ids));
    };
    const timer = setInterval(() => {
      beat();
      checkPresence();
    }, HEARTBEAT_MS);

    bc.onmessage = (e) => {
      const { type, payload } = e.data ?? {};
      if (type === 'presence') {
        seen.set(payload.clientId, { playerId: payload.playerId, at: Date.now() });
        return checkPresence();
      }
      if (type === 'leave') {
        seen.delete(payload.clientId);
        return checkPresence();
      }
      for (const fn of listeners.get(type) ?? []) fn(payload);
    };

    return {
      send: (type: MessageType, payload) => bc.postMessage({ type, payload }),
      on: (type, fn) => listeners.set(type, [...(listeners.get(type) ?? []), fn]),
      track: (m) => {
        meta = m;
        beat();
      },
      onPresence: (fn) => {
        presenceFns.push(fn);
        // Ask everybody to say hi right away.
        setTimeout(checkPresence, HEARTBEAT_MS + 200);
      },
      onStatus: (fn) => queueMicrotask(() => fn(true)),
      close: () => {
        clearInterval(timer);
        bc.postMessage({ type: 'leave', payload: { clientId } });
        bc.close();
      },
    };
  }

  private key(code: string) {
    return `brainfeed.room.${code}`;
  }

  async createRoom(code: string, token: string) {
    if (localStorage.getItem(this.key(code))) return false;
    localStorage.setItem(this.key(code), JSON.stringify({ token, snapshot: null }));
    return true;
  }

  async saveRoom(code: string, token: string, snapshot: RoomSnapshot) {
    const row = JSON.parse(localStorage.getItem(this.key(code)) ?? 'null');
    if (row?.token !== token) return;
    localStorage.setItem(this.key(code), JSON.stringify({ token, snapshot }));
  }

  async loadRoom(code: string, token: string) {
    const row = JSON.parse(localStorage.getItem(this.key(code)) ?? 'null');
    return row?.token === token ? (row.snapshot as RoomSnapshot | null) : null;
  }
}
