import { useEffect } from 'react';
import type { GameState, Player } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';
import { socket } from '../lib/socket';
import { secondsLeft, useClock } from '../lib/useNow';
import { Check, Eye } from '../components/icons';

/** Mini 4x3 board: positions only, never the card text. */
export default function MyTurn({ state, me }: { state: GameState; me: Player }) {
  const now = useClock(state);
  const canFlip = state.phase === 'playing' && !state.paused;

  useEffect(() => {
    navigator.vibrate?.([120, 60, 120]);
  }, []);

  return (
    <main className="player my-turn">
      <div className="my-turn-head">
        <Chibi animal={me.animal} state="turn" size={72} />
        <h2>Your turn, {me.name}!</h2>
        <span className={`turn-timer ${secondsLeft(state.turnEndsAt, now) <= 5 ? 'urgent' : ''}`}>
          {state.phase === 'playing' ? `${secondsLeft(state.turnEndsAt, now)}s` : '…'}
        </span>
      </div>
      <p className="muted">Pick two posts</p>
      <div className="mini-board">
        {state.board.map((card, i) => {
          const matched = Boolean(card.matchedBy);
          const up = state.flipped.includes(i);
          return (
            <button
              key={card.id}
              className={`mini-card ${matched ? 'matched' : ''} ${up ? 'up' : ''}`}
              disabled={!canFlip || matched || up}
              onClick={() => socket.emit('card:flip', { index: i })}
            >
              {matched ? <Check size={26} strokeWidth={3} /> : up ? <Eye size={26} /> : i + 1}
            </button>
          );
        })}
      </div>
    </main>
  );
}
