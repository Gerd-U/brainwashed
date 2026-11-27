import { useState } from 'react';
import { useParams } from 'react-router';
import { AnimatePresence, motion } from 'framer-motion';
import type { PairResultPayload } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';
import Logo from '../components/Logo';
import { currentPlayerId } from '../lib/game';
import { useConnected, useGameState } from '../lib/useGameState';
import { usePlayerSession } from '../lib/useSession';
import { useSocketEvent } from '../lib/useSocketEvent';
import { useWakeLock } from '../lib/useWakeLock';
import { usePageColor } from '../lib/usePageColor';
import Final from './Final';
import Join from './Join';
import MyTurn from './MyTurn';
import Question from './Question';
import Waiting from './Waiting';

export default function PlayerApp() {
  const code = (useParams().code ?? '').toUpperCase();
  const state = useGameState();
  const connected = useConnected();
  const { playerId, status, kicked, error, join } = usePlayerSession(code);
  useWakeLock(Boolean(playerId && !kicked));
  usePageColor(state && state.phase !== 'lobby' && state.phase !== 'finished' ? state.round : 0);
  const [result, setResult] = useState<PairResultPayload | null>(null);

  useSocketEvent('pair:result', (r) => {
    if (r.playerId !== playerId) return;
    setResult(r);
    navigator.vibrate?.(r.match ? [60, 40, 60] : 200);
    window.setTimeout(() => setResult(null), 2600);
  });

  if (kicked) {
    return (
      <main className="player waiting">
        <Logo size="md" />
        <h2>You were removed from this room.</h2>
        <a className="btn btn-primary" href={`/play/${code}`}>
          Back
        </a>
      </main>
    );
  }

  const me = state?.players.find((p) => p.id === playerId);
  if (status === 'resuming' || (playerId && !state)) {
    return (
      <main className="player waiting">
        <Logo size="md" />
        <p className="status">Reconnecting to your feed…</p>
        {error && <p className="muted">{error}</p>}
      </main>
    );
  }
  if (!playerId || !state || !me) return <Join code={code} onJoined={join} />;

  const myTurn =
    currentPlayerId(state) === me.id && (state.phase === 'playing' || state.phase === 'revealing');

  let screen;
  if (state.phase === 'finished') screen = <Final state={state} me={me} />;
  else if ((state.phase === 'question' || state.phase === 'questionResult') && state.question)
    screen = <Question key={state.question.index} state={state} me={me} />;
  else if (myTurn) screen = <MyTurn state={state} me={me} />;
  else screen = <Waiting state={state} me={me} />;

  return (
    <div className={`player-shell ${myTurn && !state.paused ? 'lit' : ''}`}>
      {screen}
      {!connected && <div className="offline-banner">Connection lost. Reconnecting…</div>}
      <AnimatePresence>
        {state.paused && (
          <motion.div
            key="paused"
            className="result-overlay paused"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Chibi animal={me.animal} state="idle" size={150} />
            <h1>Paused</h1>
            <p className="muted">Eyes on the teacher 👀</p>
          </motion.div>
        )}
        {result && (
          <motion.div
            key="result"
            className={`result-overlay ${result.match ? 'match' : 'nope'}`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            <Chibi
              animal={me.animal}
              state={result.match ? 'happy' : 'sad'}
              size={200}
              trending={result.trending}
            />
            <h1>{result.match ? `Match! +${result.points}` : 'Nope'}</h1>
            {result.match && <p className="status">{result.term}</p>}
            {result.trending && <p className="muted">You are trending 🔥</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
