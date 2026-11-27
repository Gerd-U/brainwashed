import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ANIMAL_BY_ID, type GameState } from '@brainwashed/shared';
import Avatar from '../components/Avatar';
import { currentPlayerId } from '../lib/game';
import { socket } from '../lib/socket';
import { Pause, Play, Settings, SkipForward, Smile, StopIcon, X } from '../components/icons';

/** Gear button + side drawer with the teacher controls. */
export default function HostPanel({ state }: { state: GameState }) {
  const [open, setOpen] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmKick, setConfirmKick] = useState<string | null>(null);
  const canPause = ['roundIntro', 'playing', 'revealing', 'question'].includes(state.phase);
  const current = currentPlayerId(state);

  return (
    <>
      <div className="top-actions">
        <button
          className="icon-btn"
          title={state.paused ? 'Resume' : 'Pause'}
          aria-label={state.paused ? 'Resume' : 'Pause'}
          disabled={!canPause && !state.paused}
          onClick={() => socket.emit('host:pause', { paused: !state.paused })}
        >
          {state.paused ? (
            <Play size={20} fill="currentColor" />
          ) : (
            <Pause size={20} fill="currentColor" />
          )}
        </button>
        <button
          className="icon-btn"
          title="Control panel"
          aria-label="Control panel"
          onClick={() => setOpen(true)}
        >
          <Settings size={20} />
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="panel-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="host-panel"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            >
              <header>
                <h2>Control panel</h2>
                <button className="icon-btn" aria-label="Close" onClick={() => setOpen(false)}>
                  <X size={20} />
                </button>
              </header>

              <div className="panel-actions">
                <button
                  className="btn"
                  disabled={!canPause && !state.paused}
                  onClick={() => socket.emit('host:pause', { paused: !state.paused })}
                >
                  {state.paused ? <Play size={18} /> : <Pause size={18} />}
                  {state.paused ? 'Resume game' : 'Pause game'}
                </button>
                <button
                  className="btn"
                  disabled={state.phase !== 'playing'}
                  onClick={() => socket.emit('host:skip')}
                >
                  <SkipForward size={18} /> Skip turn
                </button>
                <button
                  className={`btn ${state.settings.reactions ? '' : 'btn-danger'}`}
                  aria-pressed={state.settings.reactions}
                  onClick={() =>
                    socket.emit('room:settings', { reactions: !state.settings.reactions })
                  }
                >
                  <Smile size={18} />
                  {state.settings.reactions ? 'Reactions: on' : 'Reactions: off'}
                </button>
              </div>

              <h3>Players</h3>
              <ul className="panel-players">
                {state.players.map((p) => (
                  <li key={p.id}>
                    <Avatar animal={p.animal} size={44} />
                    <div>
                      <strong>
                        {p.name} {p.id === current && <span className="pill">now</span>}
                      </strong>
                      <span className="muted small">
                        {ANIMAL_BY_ID[p.animal].username} · {p.likes} likes ·{' '}
                        {p.connected ? 'online' : 'offline'}
                      </span>
                    </div>
                    {confirmKick === p.id ? (
                      <button
                        className="btn btn-danger"
                        onClick={() => {
                          socket.emit('host:kick', { playerId: p.id });
                          setConfirmKick(null);
                        }}
                      >
                        Confirm
                      </button>
                    ) : (
                      <button className="btn" onClick={() => setConfirmKick(p.id)}>
                        Kick
                      </button>
                    )}
                  </li>
                ))}
              </ul>

              <div className="panel-end">
                {confirmEnd ? (
                  <>
                    <p>End the game now and show the podium?</p>
                    <div className="panel-actions">
                      <button
                        className="btn btn-danger"
                        onClick={() => {
                          socket.emit('host:end');
                          setOpen(false);
                          setConfirmEnd(false);
                        }}
                      >
                        Yes, end game
                      </button>
                      <button className="btn" onClick={() => setConfirmEnd(false)}>
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    className="btn btn-danger"
                    disabled={state.phase === 'finished' || state.phase === 'lobby'}
                    onClick={() => setConfirmEnd(true)}
                  >
                    <StopIcon size={18} /> End game
                  </button>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
