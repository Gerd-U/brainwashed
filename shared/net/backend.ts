import type { RoomSnapshot } from './engine';

/** Messages that travel on a room channel. */
export type MessageType = 'req' | 'res' | 'sync' | 'evt';

/** One realtime channel per room (Supabase Realtime in production). */
export interface RoomChannel {
  send(type: MessageType, payload: unknown): void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on(type: MessageType, fn: (payload: any) => void): void;
  /** Announce that this client is a given player (presence). */
  track(meta: { playerId: string }): void;
  /** Host only: called with the playerIds currently online. */
  onPresence(fn: (playerIds: string[]) => void): void;
  onStatus(fn: (connected: boolean) => void): void;
  close(): void;
}

export interface Backend {
  readonly name: string;
  open(code: string, clientId: string): RoomChannel;
  /** Reserves a room code. Returns false if it is already taken. */
  createRoom(code: string, hostToken: string): Promise<boolean>;
  saveRoom(code: string, hostToken: string, snapshot: RoomSnapshot): Promise<void>;
  loadRoom(code: string, hostToken: string): Promise<RoomSnapshot | null>;
}
