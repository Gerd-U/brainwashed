import { useState } from 'react';
import { useParams } from 'react-router';
import { storage } from '../lib/storage';
import { useGameState } from '../lib/useGameState';
import Join from './Join';
import Waiting from './Waiting';

export default function PlayerApp() {
  const code = (useParams().code ?? '').toUpperCase();
  const state = useGameState();
  const [playerId, setPlayerId] = useState<string | null>(() => storage.getPlayerId(code));

  const me = state?.players.find((p) => p.id === playerId);
  if (!playerId || !state || !me) {
    return (
      <Join
        code={code}
        onJoined={(id) => {
          storage.setPlayerId(code, id);
          setPlayerId(id);
        }}
      />
    );
  }
  return <Waiting state={state} me={me} />;
}
