import { useState } from 'react';
import { useParams } from 'react-router';
import { AnimatePresence, motion } from 'framer-motion';
import type { PairResultPayload } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';
import { currentPlayerId } from '../lib/game';
import { storage } from '../lib/storage';
import { useGameState } from '../lib/useGameState';
import { useSocketEvent } from '../lib/useSocketEvent';
import Join from './Join';
import MyTurn from './MyTurn';
import Question from './Question';
import Waiting from './Waiting';

export default function PlayerApp() {
  const code = (useParams().code ?? '').toUpperCase();
  const state = useGameState();
  const [playerId, setPlayerId] = useState<string | null>(() => storage.getPlayerId(code));
  const [result, setResult] = useState<PairResultPayload | null>(null);

  useSocketEvent('pair:result', (r) => {
    if (r.playerId !== playerId) return;
    setResult(r);
    navigator.vibrate?.(r.match ? [60, 40, 60] : 200);
    setTimeout(() => setResult(null), 2600);
  });

  const me = state?.players.find((p) => p.id === playerId);
  if (!playerId || !state || !me) {
    return (
      <Join
        code={code}
        onJoined={(id) => {
          storage.setPlayerId(code, id);
          setPlayerId(id);
        }}
      />
    );
  }

  const myTurn =
    currentPlayerId(state) === me.id && (state.phase === 'playing' || state.phase === 'revealing');

  return (
    <div className={`player-shell ${myTurn ? 'lit' : ''}`}>
      {(state.phase === 'question' || state.phase === 'questionResult') && state.question ? (
        <Question key={state.question.index} state={state} me={me} />
      ) : myTurn ? (
        <MyTurn state={state} me={me} />
      ) : (
        <Waiting state={state} me={me} />
      )}
      <AnimatePresence>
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
            {result.match && <p>{result.term}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
