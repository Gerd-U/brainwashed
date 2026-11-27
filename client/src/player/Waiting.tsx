import { ANIMAL_BY_ID, type GameState, type Player } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';
import { playerById, turnsUntil } from '../lib/game';
import ReactionBar from './ReactionBar';
import { Heart } from '../components/icons';

export default function Waiting({ state, me }: { state: GameState; me: Player }) {
  const n = turnsUntil(state, me.id);
  const last = state.lastMatch;
  const lastBy = playerById(state, last?.playerId);

  let status = '';
  if (state.phase === 'lobby') status = "You're in! Waiting for the host to start…";
  else if (state.phase === 'roundIntro') status = `Round ${state.round}: ${state.roundTitle}`;
  else if (n === 0) status = 'Watch the screen!';
  else if (n === 1) status = "You're up next!";
  else if (n > 1) status = `You're up in ${n} turns`;

  return (
    <main className="player waiting">
      <Chibi animal={me.animal} size={190} state={n === 1 ? 'turn' : 'idle'} />
      <h2>{me.name}</h2>
      <p className="muted">{ANIMAL_BY_ID[me.animal].username}</p>
      <p className="likes">
        <Heart size={22} fill="currentColor" /> {me.likes} likes
      </p>
      <p className="status">{status}</p>
      {state.settings.reactions && state.phase !== 'lobby' && state.phase !== 'finished' && (
        <ReactionBar />
      )}
      {last && lastBy && (
        <div className="last-match">
          <span className="muted small">Last match by {lastBy.name}</span>
          <strong>{last.term}</strong>
          <span>{last.definition}</span>
        </div>
      )}
    </main>
  );
}
