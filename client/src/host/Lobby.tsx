import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AnimatePresence, motion } from 'framer-motion';
import { ANIMAL_BY_ID, MAX_PLAYERS, type GameState, type Settings } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';
import Logo from '../components/Logo';
import { decks } from '../lib/decks';
import { useJoinUrl } from '../lib/joinUrl';
import DeckEditor from './DeckEditor';
import { socket, usingSupabase } from '../lib/socket';
import { Pencil } from '../components/icons';

export default function Lobby({ state }: { state: GameState }) {
  const url = useJoinUrl(state.code);
  const set = (patch: Partial<Settings>) => socket.emit('room:settings', patch);
  const [deckId, setDeckId] = useState(decks.selectedId);
  const [editing, setEditing] = useState(false);
  const deck = decks.get(deckId);

  // The host engine plays with the deck chosen here (saved in this browser).
  useEffect(() => {
    socket.emit('room:deck', { deck: decks.get(deckId) });
  }, [deckId, state.code]);

  const pickDeck = (id: string) => {
    decks.select(id);
    setDeckId(id);
  };
  const { settings } = state;

  return (
    <main className="lobby">
      <section className="lobby-join">
        <Logo size="lg" />
        <p className="tagline">Scan to join the feed</p>
        <div className="qr">{url && <QRCodeSVG value={url} size={360} marginSize={2} />}</div>
        <div className="room-code" aria-label="Room code">
          {state.code.split('').map((ch, i) => (
            <span key={i}>{ch}</span>
          ))}
        </div>
        {url && <p className="muted join-url">{url}</p>}
        {!usingSupabase && (
          <p className="local-warning">
            Local mode: only tabs in this browser can join. Add the Supabase keys to play with
            phones.
          </p>
        )}
      </section>

      <section className="lobby-side">
        <h2 className="lobby-title">
          New followers{' '}
          <span className="pill">
            {state.players.length}/{MAX_PLAYERS}
          </span>
        </h2>
        <ul className="lobby-players">
          <AnimatePresence>
            {state.players.map((p) => (
              <motion.li
                key={p.id}
                className={p.connected ? '' : 'offline'}
                initial={{ y: 80, opacity: 0, scale: 0.5 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                transition={{ type: 'spring', stiffness: 220, damping: 14 }}
              >
                <Chibi animal={p.animal} size={104} state="happy" />
                <strong>{p.name}</strong>
                <span className="muted small">{ANIMAL_BY_ID[p.animal].username}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {state.players.length === 0 && <p className="muted empty">Waiting for players…</p>}

        <div className="lobby-options">
          <div className="option">
            <span>Deck</span>
            <select
              className="input deck-select"
              value={deckId}
              onChange={(e) => pickDeck(e.target.value)}
              aria-label="Deck"
            >
              {decks.all().map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
            <button className="chip" onClick={() => setEditing(true)}>
              <Pencil size={16} /> Edit decks
            </button>
          </div>
          <div className="option">
            <span>Rounds</span>
            {([3, 5] as const).map((n) => (
              <button
                key={n}
                className={`chip ${settings.totalRounds === n ? 'on' : ''}`}
                onClick={() => set({ totalRounds: n })}
              >
                {Math.min(n, deck.rounds.length)}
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
              className={`chip toggle ${settings.algorithm ? 'on' : ''}`}
              onClick={() => set({ algorithm: !settings.algorithm })}
              aria-pressed={settings.algorithm}
            >
              {settings.algorithm ? 'On' : 'Off'}
            </button>
            <span className="muted small option-help">
              Every 6 turns two hidden posts swap places
            </span>
          </div>
          <div className="option">
            <span>Reactions</span>
            <button
              className={`chip toggle ${settings.reactions ? 'on' : ''}`}
              onClick={() => set({ reactions: !settings.reactions })}
              aria-pressed={settings.reactions}
            >
              {settings.reactions ? 'On' : 'Off'}
            </button>
            <span className="muted small option-help">Waiting players can send emoji</span>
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
      {editing && (
        <DeckEditor selectedId={deckId} onSelect={pickDeck} onClose={() => setEditing(false)} />
      )}
    </main>
  );
}
