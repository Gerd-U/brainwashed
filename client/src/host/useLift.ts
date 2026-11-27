import { useEffect, useRef, useState } from 'react';
import type { GameState } from '@brainwashed/shared';
import { useSocketEvent } from '../lib/useSocketEvent';
import type { Lift } from './Board';

export const LIFT_HOLD_MS = 850;
const LIFT_TOTAL_MS = 1150;

/** Tracks the chibi that pops up from the bottom to lift a card before it turns over. */
export function useLift(state: GameState) {
  const [lift, setLift] = useState<Lift | null>(null);
  const timers = useRef<number[]>([]);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  useSocketEvent('card:revealed', ({ index, playerId }) => {
    const p = stateRef.current.players.find((x) => x.id === playerId);
    if (!p) return;
    const key = Date.now();
    setLift({ index, animal: p.animal, key, hold: true });
    timers.current.push(
      window.setTimeout(
        () => setLift((l) => (l?.key === key ? { ...l, hold: false } : l)),
        LIFT_HOLD_MS,
      ),
      window.setTimeout(() => setLift((l) => (l?.key === key ? null : l)), LIFT_TOTAL_MS),
    );
  });

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return lift;
}
