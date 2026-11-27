import { useEffect, useState } from 'react';
import { serverNow } from './useGameState';

/** Re-renders every `ms` and returns the server time. */
export function useNow(ms = 250) {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const t = setInterval(() => setNow(serverNow()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export const secondsLeft = (endsAt: number | null | undefined, now: number) =>
  endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
