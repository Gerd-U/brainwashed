import { ANIMAL_BY_ID, type GameState } from '@brainwashed/shared';
import Avatar from '../components/Avatar';
import TimerRing from '../components/TimerRing';
import { queue } from '../lib/game';

export default function TurnQueue({ state, now }: { state: GameState; now: number }) {
  const list = queue(state);
  const playing = state.phase === 'playing';
  return (
    <ol className="turn-queue">
      {list.map((p, k) => {
        const meta = ANIMAL_BY_ID[p.animal];
        const size = k === 0 ? 132 : 64;
        return (
          <li
            key={p.id}
            className={`queue-item ${k === 0 ? 'current' : ''} ${p.connected ? '' : 'offline'}`}
          >
            <div className="queue-avatar" style={{ width: size, height: size }}>
              {k === 0 && (
                <TimerRing
                  endsAt={playing ? state.turnEndsAt : null}
                  totalMs={state.settings.turnSeconds * 1000}
                  now={now}
                  size={size + 16}
                  stroke={7}
                  paused={state.paused}
                />
              )}
              <div className="story-ring" style={{ ['--ring' as string]: meta.ui }}>
                <Avatar animal={p.animal} size={size - 8} />
              </div>
            </div>
            <div className="queue-info">
              {k === 1 && <span className="queue-tag">Next</span>}
              {k === 2 && <span className="queue-tag">After</span>}
              <strong>{p.name}</strong>
              <span className="queue-likes">♥ {p.likes}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
