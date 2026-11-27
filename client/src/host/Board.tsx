import { ANIMAL_BY_ID, type GameState } from '@brainwashed/shared';
import PostCard from '../components/PostCard';
import { playerById } from '../lib/game';

export default function Board({ state, lifted }: { state: GameState; lifted?: number | null }) {
  return (
    <div className="board">
      {state.board.map((card, i) => {
        const owner = playerById(state, card.matchedBy);
        return (
          <PostCard
            key={card.id}
            card={card}
            index={i}
            lifted={lifted === i}
            matchedColor={owner ? ANIMAL_BY_ID[owner.animal].ui : undefined}
          />
        );
      })}
    </div>
  );
}
