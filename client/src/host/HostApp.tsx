import { useState } from 'react';
import { socket } from '../lib/socket';
import { storage } from '../lib/storage';
import { useGameState } from '../lib/useGameState';
import Lobby from './Lobby';

export default function HostApp() {
  const state = useGameState();
  const [error, setError] = useState<string | null>(null);

  const create = () => {
    setError(null);
    socket.emit('room:create', {}, (res) => {
      if (!res.ok) return setError(res.error);
      storage.setHost({ code: res.code, hostToken: res.hostToken });
    });
  };

  if (!state) {
    return (
      <main className="host-start">
        <h1 className="brand">Brainfeed</h1>
        <p className="muted">Social Media Brainwash · memory game</p>
        <button className="btn btn-primary btn-xl" onClick={create}>
          Create room
        </button>
        {error && <p className="error">{error}</p>}
      </main>
    );
  }

  if (state.phase === 'lobby') return <Lobby state={state} />;
  return (
    <main className="host-start">
      <p>Game in progress…</p>
    </main>
  );
}
