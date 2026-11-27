import { useState } from 'react';
import { socket } from '../lib/socket';

export const REACTION_EMOJIS = ['😂', '😮', '🔥', '👏', '🧠'] as const;
const COOLDOWN_MS = 3000;

/** Emoji buttons for waiting players. The host enforces the 3 s limit too. */
export default function ReactionBar() {
  const [coolUntil, setCoolUntil] = useState(0);
  const [, force] = useState(0);
  const cooling = Date.now() < coolUntil;

  const send = (emoji: string) => {
    if (Date.now() < coolUntil) return;
    setCoolUntil(Date.now() + COOLDOWN_MS);
    window.setTimeout(() => force((n) => n + 1), COOLDOWN_MS);
    navigator.vibrate?.(20);
    socket.emit('reaction:send', { emoji }, () => {});
  };

  return (
    <div className={`reaction-bar ${cooling ? 'cooling' : ''}`} aria-label="Reactions">
      {REACTION_EMOJIS.map((e) => (
        <button key={e} className="reaction-btn" disabled={cooling} onClick={() => send(e)}>
          {e}
        </button>
      ))}
    </div>
  );
}
