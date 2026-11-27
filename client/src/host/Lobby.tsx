import { QRCodeSVG } from 'qrcode.react';
import { ANIMAL_BY_ID, type GameState, type Settings } from '@brainwashed/shared';
import Avatar from '../components/Avatar';
import { useJoinUrl } from '../lib/joinUrl';
import { socket } from '../lib/socket';

export default function Lobby({ state }: { state: GameState }) {
  const url = useJoinUrl(state.code);
  const set = (patch: Partial<Settings>) => socket.emit('room:settings', patch);
  const { settings } = state;

  return (
    <main className="lobby">
      <section className="lobby-join">
        <h1 className="brand">Brainfeed</h1>
        <p className="muted">Scan to join the feed</p>
        <div className="qr">{url && <QRCodeSVG value={url} size={320} marginSize={2} />}</div>
        <div className="room-code">{state.code}</div>
        {url && <p className="muted small">{url}</p>}
      </section>
      <section className="lobby-side">
        <h2>
          Followers <span className="muted">{state.players.length}/10</span>
        </h2>
        <ul className="lobby-players">
          {state.players.map((p) => (
            <li key={p.id} className={p.connected ? '' : 'offline'}>
              <Avatar animal={p.animal} size={72} />
              <strong>{p.name}</strong>
              <span className="muted small">{ANIMAL_BY_ID[p.animal].username}</span>
            </li>
          ))}
          {state.players.length === 0 && <li className="muted">Waiting for players…</li>}
        </ul>
        <div className="lobby-options">
          <div className="option">
            <span>Rounds</span>
            {([3, 5] as const).map((n) => (
              <button
                key={n}
                className={`chip ${settings.totalRounds === n ? 'on' : ''}`}
                onClick={() => set({ totalRounds: n })}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="option">
            <span>Turn timer</span>
            {([20, 30] as const).map((n) => (
              <button
                key={n}
                className={`chip ${settings.turnSeconds === n ? 'on' : ''}`}
                onClick={() => set({ turnSeconds: n })}
              >
                {n}s
              </button>
            ))}
          </div>
          <div className="option">
            <span>The Algorithm</span>
            <button
              className={`chip ${settings.algorithm ? 'on' : ''}`}
              onClick={() => set({ algorithm: !settings.algorithm })}
            >
              {settings.algorithm ? 'On' : 'Off'}
            </button>
          </div>
        </div>
        <button
          className="btn btn-primary btn-xl"
          disabled={state.players.length === 0}
          onClick={() => socket.emit('game:start')}
        >
          Start
        </button>
      </section>
    </main>
  );
}
