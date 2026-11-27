import { AnimatePresence, motion } from 'framer-motion';
import { ANIMAL_BY_ID, type GameState } from '@brainwashed/shared';
import { currentPlayerId, pairsLeft, playerById } from '../lib/game';
import { secondsLeft, useNow } from '../lib/useNow';
import Board from './Board';
import TurnQueue from './TurnQueue';
import { useLift } from './useLift';

export default function HostGame({ state }: { state: GameState }) {
  const now = useNow();
  const lift = useLift(state);
  const current = playerById(state, currentPlayerId(state));
  const match = state.reveal?.stage === 'shown' && state.reveal.match ? state.lastMatch : undefined;
  const matcher = playerById(state, match?.playerId);

  return (
    <main className="host-game">
      <header className="top-bar">
        <span className="top-code">{state.code}</span>
        <span>
          Round {state.round}/{state.totalRounds} · {state.roundTitle}
        </span>
        <span>{pairsLeft(state)}/6 left</span>
      </header>
      <section className="board-area">
        <Board state={state} lift={lift} />
        {current && state.phase === 'playing' && (
          <p className="turn-hint">
            {current.name}&apos;s turn · {secondsLeft(state.turnEndsAt, now)}s
          </p>
        )}
      </section>
      <aside className="queue-area">
        <TurnQueue state={state} now={now} />
      </aside>

      <AnimatePresence>
        {state.phase === 'roundIntro' && (
          <motion.div
            key="intro"
            className="overlay round-intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.h1 initial={{ scale: 0.6 }} animate={{ scale: 1 }}>
              Round {state.round}: {state.roundTitle}
            </motion.h1>
          </motion.div>
        )}
        {match && matcher && (
          <motion.div
            key="featured"
            className="overlay featured"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="featured-pair"
              style={{ ['--owner' as string]: ANIMAL_BY_ID[matcher.animal].ui }}
            >
              <div className="featured-card">{match.term}</div>
              <div className="featured-card">{match.definition}</div>
            </div>
            <p className="featured-caption">
              {matcher.name} found a match! +{match.points} likes
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
