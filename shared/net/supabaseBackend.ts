import {
  createClient,
  REALTIME_SUBSCRIBE_STATES,
  type RealtimeChannel,
  type SupabaseClient,
} from '@supabase/supabase-js';
import type { Backend, MessageType, RoomChannel } from './backend';
import type { RoomSnapshot } from './engine';

/**
 * Production backend: Supabase Realtime broadcast for messages, Realtime presence to know
 * who is online, and a `rooms` table (only reachable through RPC functions) for snapshots.
 */
export class SupabaseBackend implements Backend {
  readonly name = 'supabase';
  private client: SupabaseClient;

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { params: { eventsPerSecond: 40 } },
    });
  }

  open(code: string, clientId: string): RoomChannel {
    const ch: RealtimeChannel = this.client.channel(`room-${code}`, {
      config: { broadcast: { self: false, ack: false }, presence: { key: clientId } },
    });
    let subscribed = false;
    let meta: { playerId: string } | null = null;
    const queue: { type: MessageType; payload: unknown }[] = [];
    const statusFns: ((c: boolean) => void)[] = [];
    const presenceFns: ((ids: string[]) => void)[] = [];

    const flush = () => {
      for (const m of queue.splice(0)) {
        void ch.send({ type: 'broadcast', event: m.type, payload: m.payload });
      }
    };

    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState<{ playerId?: string }>();
      const ids = Object.values(state)
        .flat()
        .flatMap((m) => (m.playerId ? [m.playerId] : []));
      presenceFns.forEach((fn) => fn([...new Set(ids)]));
    });

    // Handlers must exist before subscribe, so subscription waits one tick.
    queueMicrotask(() => {
      ch.subscribe((status) => {
        const ok = status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED;
        subscribed = ok;
        statusFns.forEach((fn) => fn(ok));
        if (ok) {
          if (meta) void ch.track(meta);
          flush();
        }
      });
    });

    return {
      send: (type, payload) => {
        queue.push({ type, payload });
        if (subscribed) flush();
      },
      on: (type, fn) => {
        ch.on('broadcast', { event: type }, (msg) => fn(msg.payload));
      },
      track: (m) => {
        meta = m;
        if (subscribed) void ch.track(m);
      },
      onPresence: (fn) => presenceFns.push(fn),
      onStatus: (fn) => statusFns.push(fn),
      close: () => {
        void this.client.removeChannel(ch);
      },
    };
  }

  async createRoom(code: string, hostToken: string) {
    const { data, error } = await this.client.rpc('create_room', {
      p_code: code,
      p_token: hostToken,
    });
    if (error) throw new Error(error.message);
    return Boolean(data);
  }

  async saveRoom(code: string, hostToken: string, snapshot: RoomSnapshot) {
    const { error } = await this.client.rpc('save_room', {
      p_code: code,
      p_token: hostToken,
      p_snapshot: snapshot,
    });
    if (error) console.warn('Could not save the room:', error.message);
  }

  async loadRoom(code: string, hostToken: string) {
    const { data, error } = await this.client.rpc('load_room', {
      p_code: code,
      p_token: hostToken,
    });
    if (error) return null;
    return (data as RoomSnapshot | null) ?? null;
  }
}
