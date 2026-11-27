import { useMemo, useState } from 'react';
import type { GameState, Player } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';
import { OptionShape } from '../components/icons';
import { OPTION_STYLES, shuffledOrder } from '../lib/options';
import { socket } from '../lib/socket';
import { secondsLeft, useClock } from '../lib/useNow';

/** Four big colored buttons. Options are shuffled per phone; locked after answering. */
export default function Question({ state, me }: { state: GameState; me: Player }) {
  const q = state.question!;
  const now = useClock(state);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<number | null>(null);
  const order = useMemo(
    () => shuffledOrder(q.options.length, `${me.id}:${q.index}`),
    [me.id, q.index, q.options.length],
  );

  const result = state.phase === 'questionResult';
  const mine = q.answers?.[me.id] ?? sent;
  const answered = q.answeredIds.includes(me.id) || sent !== null;
  const skipping = q.excludedIds?.includes(me.id) && state.phase === 'question';
  const left = secondsLeft(q.endsAt, now);

  const answer = (optionIndex: number) => {
    if (answered || result || left <= 0) return;
    setSent(optionIndex);
    navigator.vibrate?.(40);
    socket.emit('question:answer', { optionIndex }, (res) => {
      if (!res.ok) {
        setError(res.error);
        if (res.error !== 'You already answered.') setSent(null);
      }
    });
  };

  if (skipping) {
    return (
      <main className="player waiting">
        <Chibi animal={me.animal} state="idle" size={170} />
        <h2>Welcome to the feed!</h2>
        <p className="status">You joined during this poll. You play from the next round.</p>
      </main>
    );
  }

  if (result) {
    const ok = mine === q.correctIndex;
    const points = ok ? (q.firstCorrectId === me.id ? 200 : 150) : 0;
    return (
      <main className="player question-result-phone">
        <Chibi animal={me.animal} state={ok ? 'happy' : 'sad'} size={170} />
        <h1 className={ok ? 'good' : 'bad'}>
          {ok ? `Correct! +${points}` : mine == null ? 'No answer' : 'Not quite'}
        </h1>
        <p className="muted">The answer was:</p>
        <p className="answer-box">{q.options[q.correctIndex!]}</p>
        {q.followUp && (
          <div className="last-match">
            <span className="muted small">Talk about it</span>
            <strong>{q.followUp}</strong>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="player question-phone">
      <div className="my-turn-head">
        <span className="pill">Quick poll</span>
        <span className={`turn-timer ${left <= 5 ? 'urgent' : ''}`}>{left}s</span>
      </div>
      <h2 className="question-phone-prompt">{q.prompt}</h2>
      <div className="answer-grid">
        {order.map((i) => {
          const style = OPTION_STYLES[i];
          return (
            <button
              key={i}
              className={`answer-btn ${mine === i ? 'picked' : ''} ${answered && mine !== i ? 'dim' : ''}`}
              style={{ ['--opt' as string]: style.color }}
              disabled={answered || left <= 0}
              onClick={() => answer(i)}
            >
              <span className="option-shape">
                <OptionShape index={i} />
              </span>
              {q.options[i]}
            </button>
          );
        })}
      </div>
      {answered && <p className="status">Answer locked! Look at the screen 👀</p>}
      {error && !answered && <p className="error">{error}</p>}
    </main>
  );
}
