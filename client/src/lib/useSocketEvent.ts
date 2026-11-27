import { useEffect, useRef } from 'react';
import type { ServerToClientEvents } from '@brainwashed/shared';
import { socket } from './socket';

/** Subscribes to a server event; the latest handler is always used. */
export function useSocketEvent<E extends keyof ServerToClientEvents>(
  event: E,
  handler: ServerToClientEvents[E],
) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    const fn = ((...args: unknown[]) =>
      (ref.current as (...a: unknown[]) => void)(...args)) as ServerToClientEvents[E];
    socket.on(event, fn as never);
    return () => {
      socket.off(event, fn as never);
    };
  }, [event]);
}
