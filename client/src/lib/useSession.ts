import { useEffect, useState } from 'react';
import { HOST_OFFLINE } from '@brainwashed/shared';
import { socket } from './socket';
import { storage, type PlayerCredentials } from './storage';

/**
 * Keeps a player attached to their room: on every (re)connection it sends player:resume
 * with the id and secret saved in localStorage, so a reload keeps the animal and the likes.
 */
export function usePlayerSession(code: string) {
  const [creds, setCreds] = useState<PlayerCredentials | null>(() => storage.getPlayer(code));
  const [status, setStatus] = useState<'resuming' | 'ready'>(() =>
    storage.getPlayer(code) ? 'resuming' : 'ready',
  );
  const [error, setError] = useState<string | null>(null);
  const [kicked, setKicked] = useState(false);

  useEffect(() => {
    const resume = () => {
      const saved = storage.getPlayer(code);
      if (!saved) return setStatus('ready');
      socket.emit('player:resume', { code, ...saved }, (res) => {
        if (res.ok) setError(null);
        else if (res.error === HOST_OFFLINE) {
          // Keep the credentials: the projector may just be reloading. Try again soon.
          setError(res.error);
          window.setTimeout(resume, 3000);
          return;
        } else {
          storage.setPlayer(code, null);
          setCreds(null);
        }
        setStatus('ready');
      });
    };
    const onKicked = () => {
      storage.setPlayer(code, null);
      setCreds(null);
      setKicked(true);
    };
    resume();
    socket.on('connect', resume);
    socket.on('player:kicked', onKicked);
    return () => {
      socket.off('connect', resume);
      socket.off('player:kicked', onKicked);
    };
  }, [code]);

  const join = (c: PlayerCredentials) => {
    storage.setPlayer(code, c);
    setCreds(c);
    setKicked(false);
  };
  return { playerId: creds?.playerId ?? null, status, kicked, error, join };
}

/** Same idea for the host: the projector page can be reloaded without losing the room. */
export function useHostSession() {
  const [status, setStatus] = useState<'resuming' | 'ready'>(() =>
    storage.getHost() ? 'resuming' : 'ready',
  );
  useEffect(() => {
    const saved = storage.getHost();
    if (!saved) return;
    socket.emit('host:resume', saved, (res) => {
      if (!res.ok) storage.setHost(null);
      setStatus('ready');
    });
  }, []);
  return status;
}
