import type { GameState, Player } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';
import { rankPlayers } from '../lib/game';

const ORDINAL = ['1st', '2nd', '3rd'];

/** End screen on the phone: position, likes and pairs found. */
export default function Final({ state, me }: { state: GameState; me: Player }) {
  const ranking = rankPlayers(state.players);
  const pos = ranking.findIndex((p) => p.id === me.id);
  const podium = pos < 3;
  return (
    <main className="player final-phone">
      <Chibi animal={me.animal} state={podium ? 'happy' : 'idle'} size={190} />
      <span className="pill">Final results</span>
      <h1 className="final-pos">{ORDINAL[pos] ?? `#${pos + 1}`}</h1>
      <p className="muted">of {ranking.length} players</p>
      <div className="final-stats">
        <div>
          <strong>{me.likes.toLocaleString('en-US')}</strong>
          <span>likes</span>
        </div>
        <div>
          <strong>{me.pairsFound}</strong>
          <span>pairs found</span>
        </div>
        <div>
          <strong>{me.bestStreak}</strong>
          <span>best streak</span>
        </div>
      </div>
      <p className="status">
        {podium ? 'You made it to the podium! 🏆' : 'Thanks for playing! Log off for a bit 😉'}
      </p>
    </main>
  );
}
