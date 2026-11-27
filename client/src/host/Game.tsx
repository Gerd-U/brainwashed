import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { GameState } from '@brainwashed/shared';
import Logo from '../components/Logo';
import { currentPlayerId, pairsLeft, playerById } from '../lib/game';
import { socket } from '../lib/socket';
import { useClock } from '../lib/useNow';
import { useSocketEvent } from '../lib/useSocketEvent';
import Board from './Board';
import FeaturedPost from './FeaturedPost';
import HostPanel from './HostPanel';
import TurnQueue from './TurnQueue';
import { useLift } from './useLift';
import { Play, Zap } from '../components/icons';

export default function HostGame({ state }: { state: GameState }) {
  const now = useClock(state);
  const lift = useLift(state);
  const [swapped, setSwapped] = useState<number[]>([]);
  const current = playerById(state, currentPlayerId(state));
  const match = state.reveal?.stage === 'shown' && state.reveal.match ? state.lastMatch : undefined;
  const matcher = playerById(state, match?.playerId);

  useSocketEvent('algorithm:swap', ({ a, b }) => {
    setSwapped([a, b]);
    window.setTimeout(() => setSwapped([]), 2600);
  });

  return (
    <main className="host-game">
      <header className="top-bar">
        <Logo size="sm" />
        <span className="top-code">
          Room <strong>{state.code}</strong>
        </span>
        <span className="top-round">
          Round {state.round}/{state.totalRounds} · {state.roundTitle}
        </span>
        <span className="pill">{pairsLeft(state)}/6 left</span>
        {state.settings.algorithm && (
          <span className="pill pill-algo">
            <Zap size={16} /> The Algorithm
          </span>
        )}
        <HostPanel state={state} />
      </header>

      <section className="board-area">
        <Board state={state} lift={lift} swapped={swapped} />
        <p className="turn-hint">
          {current && state.phase === 'playing' && (
            <>
              <strong>{current.name}</strong>, pick two posts on your phone
            </>
          )}
          {state.phase === 'revealing' &&
            state.reveal?.stage === 'shown' &&
            !state.reveal.match && <>Not a match… the cards will flip back</>}
        </p>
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
            <motion.span
              className="round-number"
              initial={{ y: -40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
            >
              Round {state.round}
            </motion.span>
            <motion.h1
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 140, damping: 12, delay: 0.15 }}
            >
              {state.roundTitle}
            </motion.h1>
          </motion.div>
        )}
        {match && matcher && !state.paused && (
          <FeaturedPost key="featured" match={match} player={matcher} />
        )}
        {state.paused && (
          <motion.div
            key="paused"
            className="overlay paused-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <h1>Paused</h1>
            <p className="tagline">Take a break from the feed ☕</p>
            <button
              className="btn btn-primary btn-xl"
              onClick={() => socket.emit('host:pause', { paused: false })}
            >
              <Play size={20} fill="currentColor" /> Resume
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
