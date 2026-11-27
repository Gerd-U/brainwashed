import { useEffect, useState } from 'react';
import type { GameState } from '@brainwashed/shared';
import { socket } from './socket';

let clockOffset = 0;
/** Current time on the server clock. */
export const serverNow = () => Date.now() + clockOffset;

export function useGameState() {
  const [state, setState] = useState<GameState | null>(null);
  useEffect(() => {
    const onSync = (s: GameState) => {
      clockOffset = s.serverNow - Date.now();
      setState(s);
    };
    socket.on('state:sync', onSync);
    return () => {
      socket.off('state:sync', onSync);
    };
  }, []);
  return state;
}

export function useConnected() {
  const [connected, setConnected] = useState(socket.connected);
  useEffect(() => {
    const on = () => setConnected(true);
    const off = () => setConnected(false);
    socket.on('connect', on);
    socket.on('disconnect', off);
    return () => {
      socket.off('connect', on);
      socket.off('disconnect', off);
    };
  }, []);
  return connected;
}
