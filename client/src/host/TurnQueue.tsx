import { motion } from 'framer-motion';
import { ANIMAL_BY_ID, type GameState } from '@brainwashed/shared';
import Avatar from '../components/Avatar';
import TimerRing from '../components/TimerRing';
import { queue } from '../lib/game';
import { secondsLeft } from '../lib/useNow';
import { Flame, Heart, Zap } from '../components/icons';

/** Vertical stories-style queue: current player big with a timer ring, then Next / After. */
export default function TurnQueue({ state, now }: { state: GameState; now: number }) {
  const list = queue(state);
  const playing = state.phase === 'playing' && !state.paused;
  const totalMs = state.settings.turnSeconds * 1000;

  return (
    <ol className="turn-queue">
      {list.map((p, k) => {
        const meta = ANIMAL_BY_ID[p.animal];
        const size = k === 0 ? 128 : 60;
        const trending = p.streak >= 3;
        return (
          <motion.li
            key={p.id}
            layout
            transition={{ type: 'spring', stiffness: 200, damping: 26 }}
            className={`queue-item ${k === 0 ? 'current' : ''} ${p.connected ? '' : 'offline'}`}
          >
            <div className="queue-avatar" style={{ width: size, height: size }}>
              {k === 0 && (
                <TimerRing
                  endsAt={playing ? state.turnEndsAt : null}
                  totalMs={totalMs}
                  now={now}
                  size={size + 18}
                  stroke={7}
                  paused={state.paused}
                />
              )}
              <div className="story-ring" style={{ ['--ring' as string]: meta.ui }}>
                <Avatar
                  animal={p.animal}
                  size={size - 8}
                  state={k === 0 && state.phase === 'playing' ? 'turn' : 'idle'}
                  trending={trending}
                />
              </div>
            </div>
            <div className="queue-info">
              {k === 0 && <span className="queue-tag now">Now playing</span>}
              {k === 1 && <span className="queue-tag">Next</span>}
              {k === 2 && <span className="queue-tag">After</span>}
              <strong>{p.name}</strong>
              <span className="queue-stats">
                <span className="queue-likes">
                  <Heart size={14} fill="currentColor" /> {p.likes.toLocaleString('en-US')}
                </span>
                {p.streak > 0 && (
                  <span className={`queue-streak ${trending ? 'hot' : ''}`}>
                    {trending ? <Flame size={14} fill="currentColor" /> : <Zap size={14} />} x
                    {p.streak}
                  </span>
                )}
                {!p.connected && <span className="queue-offline">offline</span>}
              </span>
              {k === 0 && playing && (
                <span className="queue-seconds">{secondsLeft(state.turnEndsAt, now)}s</span>
              )}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
