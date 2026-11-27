import Logo from '../components/Logo';
import { useEffect, useState } from 'react';
import { ANIMALS, type AnimalId, type RoomPeek } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';
import { socket } from '../lib/socket';

export default function Join({
  code,
  onJoined,
}: {
  code: string;
  onJoined: (c: { playerId: string; secret: string }) => void;
}) {
  const [room, setRoom] = useState<RoomPeek | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [picked, setAnimal] = useState<AnimalId | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const peek = () =>
      socket.emit('room:peek', { code }, (res) => {
        if (res.ok) setRoom(res.room);
        else setError(res.error);
      });
    peek();
    const t = setInterval(peek, 3000);
    return () => clearInterval(t);
  }, [code]);

  const taken = new Set(room?.takenAnimals ?? []);
  const animal = picked && !taken.has(picked) ? picked : null;

  const submit = () => {
    if (!animal || !name.trim()) return;
    setBusy(true);
    socket.emit('player:join', { code, name, animal }, (res) => {
      setBusy(false);
      if (res.ok) onJoined({ playerId: res.playerId, secret: res.secret });
      else setError(res.error);
    });
  };

  if (room && room.phase === 'finished') {
    return (
      <main className="player join">
        <Logo size="md" />
        <p>This game is over. Ask the host for a new room.</p>
      </main>
    );
  }

  return (
    <main className="player join">
      <Logo size="md" />
      <p className="muted">
        Room <strong>{code}</strong>
      </p>
      <label htmlFor="name">Nickname</label>
      <input
        id="name"
        className="input"
        value={name}
        maxLength={15}
        placeholder="Your nickname (max 15)"
        onChange={(e) => setName(e.target.value)}
      />
      <p className="label">Pick your animal</p>
      <div className="animal-grid">
        {ANIMALS.map((a) => {
          const isTaken = taken.has(a.id);
          return (
            <button
              key={a.id}
              className={`animal-pick ${animal === a.id ? 'on' : ''} ${isTaken ? 'taken' : ''}`}
              disabled={isTaken}
              onClick={() => setAnimal(a.id)}
              style={{ ['--ring' as string]: a.ui }}
            >
              <Chibi animal={a.id} variant="head" size={58} />
              <span className="small">{a.username}</span>
            </button>
          );
        })}
      </div>
      {error && <p className="error">{error}</p>}
      <button
        className="btn btn-primary btn-wide"
        disabled={!animal || !name.trim() || busy}
        onClick={submit}
      >
        Join the feed
      </button>
    </main>
  );
}
