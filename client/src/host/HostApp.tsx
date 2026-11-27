import { useState } from 'react';
import type { GameState } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';
import Logo from '../components/Logo';
import Toasts from '../components/Toasts';
import { socket } from '../lib/socket';
import { storage } from '../lib/storage';
import { useGameState } from '../lib/useGameState';
import HostGame from './Game';
import HostQuestion from './HostQuestion';
import Lobby from './Lobby';
import { useNotifications } from './useNotifications';

function HostScreens({ state }: { state: GameState }) {
  const toasts = useNotifications(state);
  let screen;
  if (state.phase === 'lobby') screen = <Lobby state={state} />;
  else if ((state.phase === 'question' || state.phase === 'questionResult') && state.question)
    screen = <HostQuestion state={state} />;
  else if (state.phase === 'finished')
    screen = (
      <main className="host-start">
        <Logo size="lg" />
        <h1>Game over</h1>
      </main>
    );
  else screen = <HostGame state={state} />;
  return (
    <>
      {screen}
      {state.phase !== 'lobby' && <Toasts toasts={toasts} />}
    </>
  );
}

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
        <Logo size="lg" />
        <p className="tagline">Social Media Brainwash · a memory game for English class</p>
        <div className="start-chibis">
          {(['panda', 'fox', 'owl', 'capybara', 'cat'] as const).map((a, i) => (
            <Chibi key={a} animal={a} size={110} state={i === 2 ? 'happy' : 'idle'} />
          ))}
        </div>
        <button className="btn btn-primary btn-xl" onClick={create}>
          Create room
        </button>
        {error && <p className="error">{error}</p>}
      </main>
    );
  }

  return <HostScreens state={state} />;
}
