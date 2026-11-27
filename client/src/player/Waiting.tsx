import { ANIMAL_BY_ID, type GameState, type Player } from '@brainwashed/shared';
import Avatar from '../components/Avatar';

export default function Waiting({ state, me }: { state: GameState; me: Player }) {
  return (
    <main className="player waiting">
      <Avatar animal={me.animal} size={160} />
      <h2>{me.name}</h2>
      <p className="muted">{ANIMAL_BY_ID[me.animal].username}</p>
      <p className="likes">♥ {me.likes} likes</p>
      {state.phase === 'lobby' && (
        <p className="muted">You're in! Waiting for the host to start…</p>
      )}
    </main>
  );
}
