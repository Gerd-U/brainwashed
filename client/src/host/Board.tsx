import { AnimatePresence, motion } from 'framer-motion';
import { ANIMAL_BY_ID, type AnimalId, type GameState } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';
import PostCard from '../components/PostCard';
import { playerById } from '../lib/game';

export interface Lift {
  index: number;
  animal: AnimalId;
  key: number;
  /** While true the card stays face down: the chibi is still lifting it. */
  hold: boolean;
}

interface Props {
  state: GameState;
  lift?: Lift | null;
  /** Positions just moved by The Algorithm (highlighted for a moment). */
  swapped?: number[];
}

export default function Board({ state, lift, swapped = [] }: Props) {
  const col = lift ? lift.index % 4 : 0;
  const row = lift ? Math.floor(lift.index / 4) : 0;

  return (
    <div className="board">
      {state.board.map((card, i) => {
        const owner = playerById(state, card.matchedBy);
        const hidden = lift?.hold && lift.index === i;
        return (
          <PostCard
            key={card.id}
            card={hidden ? { id: card.id } : card}
            index={i}
            lifted={lift?.index === i}
            glow={swapped.includes(i)}
            matchedColor={owner ? ANIMAL_BY_ID[owner.animal].ui : undefined}
            matchedBy={owner}
          />
        );
      })}

      <AnimatePresence>
        {lift && (
          <motion.div
            key={lift.key}
            className="lifter"
            style={{
              left: `${(col + 0.5) * 25}%`,
              top: `${((row + 0.6) / 3) * 100}%`,
            }}
            initial={{ y: '120vh' }}
            animate={{ y: 0 }}
            exit={{ y: '120vh', transition: { duration: 0.5, ease: 'easeIn' } }}
            transition={{ type: 'spring', stiffness: 140, damping: 16 }}
          >
            <Chibi animal={lift.animal} variant="full" size={150} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
