import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { AnimalId, GameState } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';
import { useSocketEvent } from '../lib/useSocketEvent';

interface Floating {
  id: string;
  emoji: string;
  animal: AnimalId;
  x: number;
}

/** Emoji reactions floating up from the bottom of the projector for 2 s. */
export default function Reactions({ state }: { state: GameState }) {
  const [items, setItems] = useState<Floating[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;

  useSocketEvent('reaction', ({ id, playerId, emoji }) => {
    const p = stateRef.current.players.find((x) => x.id === playerId);
    if (!p) return;
    setItems((list) => [
      ...list.slice(-15),
      { id, emoji, animal: p.animal, x: 8 + Math.random() * 80 },
    ]);
    window.setTimeout(() => setItems((list) => list.filter((i) => i.id !== id)), 2000);
  });

  return (
    <div className="reactions" aria-hidden>
      <AnimatePresence>
        {items.map((r) => (
          <motion.div
            key={r.id}
            className="reaction-float"
            style={{ left: `${r.x}%` }}
            initial={{ y: 0, opacity: 0, scale: 0.6 }}
            animate={{ y: -420, opacity: [0, 1, 1, 0], scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2, ease: 'easeOut' }}
          >
            <span className="reaction-emoji">{r.emoji}</span>
            <Chibi animal={r.animal} variant="head" size={40} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
