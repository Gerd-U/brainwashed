import { useEffect, useRef, useState } from 'react';
import type { AnimalId, GameState } from '@brainwashed/shared';
import { safePlay, sounds } from '../lib/sound';
import { useSocketEvent } from '../lib/useSocketEvent';

export interface Toast {
  id: number;
  text: string;
  animal?: AnimalId;
  kind: 'match' | 'miss' | 'info' | 'algorithm' | 'trend';
}

const LIFETIME = 4200;
let nextId = 1;

/** Turns server events into "notification" toasts on the projector. */
export function useNotifications(state: GameState) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  const push = (t: Omit<Toast, 'id'>) => {
    const id = nextId++;
    setToasts((list) => [...list.slice(-3), { ...t, id }]);
    window.setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), LIFETIME);
  };
  const who = (id: string | null | undefined) => stateRef.current.players.find((p) => p.id === id);

  useSocketEvent('pair:result', (r) => {
    const p = who(r.playerId);
    if (!p) return;
    if (r.match) {
      safePlay(sounds.match);
      push({
        kind: 'match',
        animal: p.animal,
        text: `${p.name} found a match! +${r.points} likes`,
      });
      if (r.trending)
        push({ kind: 'trend', animal: p.animal, text: `${p.name} is trending! 🔥 x${r.streak}` });
    } else {
      safePlay(sounds.miss);
      push({ kind: 'miss', animal: p.animal, text: `${p.name} scrolled past. Not a match.` });
    }
  });

  useSocketEvent('turn:changed', ({ reason }) => {
    if (reason !== 'timeout') return;
    const n = stateRef.current.turnOrder.length;
    const prevIdx = (stateRef.current.currentTurn - 1 + n) % n;
    const p = who(stateRef.current.turnOrder[prevIdx]);
    if (p) push({ kind: 'info', animal: p.animal, text: `${p.name} ran out of time ⏰` });
  });

  useSocketEvent('algorithm:swap', () => {
    safePlay(sounds.notification);
    push({ kind: 'algorithm', text: 'The Algorithm changed your feed 👀 Two posts moved!' });
  });

  useSocketEvent('host:award', ({ playerId, points }) => {
    const p = who(playerId);
    if (p) push({ kind: 'match', animal: p.animal, text: `${p.name} +${points} pronunciation 🎤` });
  });

  useSocketEvent('question:result', ({ firstCorrectId }) => {
    const p = who(firstCorrectId);
    if (p) push({ kind: 'trend', animal: p.animal, text: `${p.name} answered first! +50 bonus` });
  });

  return toasts;
}
