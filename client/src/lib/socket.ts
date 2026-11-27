import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@brainwashed/shared';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** One socket per tab, same origin (Vite proxies /socket.io in dev). */
export const socket: GameSocket = io({ autoConnect: true, transports: ['websocket', 'polling'] });
