import { useEffect } from 'react';
import { motion } from 'framer-motion';
import type { GameState } from '@brainwashed/shared';
import Avatar from '../components/Avatar';
import Chibi from '../components/chibi/Chibi';
import { OPTION_STYLES } from '../lib/options';
import HostPanel from './HostPanel';
import { socket } from '../lib/socket';
import { speak } from '../lib/speech';
import { secondsLeft, useClock } from '../lib/useNow';
import { Check, OptionShape, Pause, Play } from '../components/icons';

/** Question between rounds and its result, on the projector. */
export default function HostQuestion({ state }: { state: GameState }) {
  const q = state.question!;
  const now = useClock(state);
  const result = state.phase === 'questionResult';
  const counts = q.options.map(
    (_, i) => Object.values(q.answers ?? {}).filter((a) => a === i).length,
  );
  const max = Math.max(1, ...counts);
  const left = secondsLeft(q.endsAt, now);

  useEffect(() => {
    if (!result) speak([q.prompt]);
    else if (q.followUp) speak([q.followUp]);
  }, [result, q.prompt, q.followUp]);

  return (
    <main className="host-question">
      <header className="question-head">
        <span className="pill">
          Poll · after round {state.round}/{state.totalRounds}
        </span>
        <div className="question-head-right">
          {!result && (
            <span className={`question-timer ${left <= 5 && !state.paused ? 'urgent' : ''}`}>
              {state.paused ? <Pause size={36} fill="currentColor" /> : left}
            </span>
          )}
          <HostPanel state={state} />
        </div>
      </header>
      <h1 className="question-prompt">{q.prompt}</h1>

      <div className="question-options">
        {q.options.map((opt, i) => {
          const correct = result && q.correctIndex === i;
          const style = OPTION_STYLES[i];
          return (
            <div
              key={i}
              className={`question-option ${result ? (correct ? 'correct' : 'wrong') : ''}`}
              style={{ ['--opt' as string]: style.color }}
            >
              <span className="option-shape">
                <OptionShape index={i} />
              </span>
              <span className="option-text">{opt}</span>
              {result && (
                <div className="option-bar">
                  <motion.div
                    className="option-fill"
                    initial={{ width: 0 }}
                    animate={{ width: `${(counts[i] / max) * 100}%` }}
                    transition={{ duration: 0.8, delay: 0.2 + i * 0.1 }}
                  />
                  <span className="option-count">{counts[i]}</span>
                </div>
              )}
              {correct && (
                <span className="option-check">
                  <Check size={34} strokeWidth={3} />
                </span>
              )}
            </div>
          );
        })}
      </div>

      {!result && (
        <div className="question-answered">
          <span>
            {q.answeredIds.length}/
            {state.players.filter((p) => p.connected && !q.excludedIds?.includes(p.id)).length}{' '}
            answered
          </span>
          <div className="answered-avatars">
            {q.answeredIds.map((id) => {
              const p = state.players.find((x) => x.id === id);
              return p ? (
                <motion.div key={id} initial={{ scale: 0 }} animate={{ scale: 1 }}>
                  <Avatar animal={p.animal} size={52} />
                </motion.div>
              ) : null;
            })}
          </div>
        </div>
      )}

      {result && (
        <div className="question-result">
          <div className="result-chibis">
            {state.players.map((p) => {
              const ok = q.answers?.[p.id] === q.correctIndex;
              return (
                <div key={p.id} className="result-chibi">
                  <Chibi animal={p.animal} state={ok ? 'happy' : 'sad'} size={92} />
                  <span>
                    {p.name}
                    {ok && (p.id === q.firstCorrectId ? ' +200' : ' +150')}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="follow-up">
            <span className="pill">Talk about it</span>
            <h2>{q.followUp}</h2>
          </div>
          <button className="btn btn-primary btn-xl" onClick={() => socket.emit('round:next')}>
            Next round <Play size={22} fill="currentColor" />
          </button>
        </div>
      )}
    </main>
  );
}
