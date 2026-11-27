import { useEffect, useState } from 'react';
import { socket } from './socket';
import { storage } from './storage';

/**
 * Keeps a player attached to their room: on every (re)connection it sends player:resume
 * with the playerId saved in localStorage, so a reload keeps the animal and the likes.
 */
export function usePlayerSession(code: string) {
  const [playerId, setPlayerId] = useState<string | null>(() => storage.getPlayerId(code));
  const [status, setStatus] = useState<'resuming' | 'ready'>(() =>
    storage.getPlayerId(code) ? 'resuming' : 'ready',
  );
  const [kicked, setKicked] = useState(false);

  useEffect(() => {
    const resume = () => {
      const id = storage.getPlayerId(code);
      if (!id) return setStatus('ready');
      socket.emit('player:resume', { code, playerId: id }, (res) => {
        if (!res.ok) {
          storage.setPlayerId(code, null);
          setPlayerId(null);
        }
        setStatus('ready');
      });
    };
    const onKicked = () => {
      storage.setPlayerId(code, null);
      setPlayerId(null);
      setKicked(true);
    };
    if (socket.connected) resume();
    socket.on('connect', resume);
    socket.on('player:kicked', onKicked);
    return () => {
      socket.off('connect', resume);
      socket.off('player:kicked', onKicked);
    };
  }, [code]);

  const join = (id: string) => {
    storage.setPlayerId(code, id);
    setPlayerId(id);
    setKicked(false);
  };
  return { playerId, status, kicked, join };
}

/** Same idea for the host: the projector page can be reloaded without losing the room. */
export function useHostSession() {
  const [status, setStatus] = useState<'resuming' | 'ready'>(() =>
    storage.getHost() ? 'resuming' : 'ready',
  );
  useEffect(() => {
    const resume = () => {
      const saved = storage.getHost();
      if (!saved) return setStatus('ready');
      socket.emit('host:resume', saved, (res) => {
        if (!res.ok) storage.setHost(null);
        setStatus('ready');
      });
    };
    if (socket.connected) resume();
    socket.on('connect', resume);
    return () => {
      socket.off('connect', resume);
    };
  }, []);
  return status;
}
