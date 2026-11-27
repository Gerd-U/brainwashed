import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { ANIMAL_BY_ID, type LastMatch, type Player } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';
import { socket } from '../lib/socket';
import { speak } from '../lib/speech';

/** Full-screen "featured post" shown when a pair is found. The voice reads it in English. */
export default function FeaturedPost({ match, player }: { match: LastMatch; player: Player }) {
  const meta = ANIMAL_BY_ID[player.animal];

  useEffect(() => {
    speak([match.term, match.definition]);
  }, [match.term, match.definition]);

  return (
    <motion.div
      className="overlay featured"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <span className="featured-label">⭐ Featured post</span>
      <motion.article
        className="featured-post"
        style={{ ['--owner' as string]: meta.ui }}
        initial={{ y: 60, scale: 0.9 }}
        animate={{ y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 160, damping: 18 }}
      >
        <header>
          <Chibi animal={player.animal} variant="head" size={64} state="happy" />
          <div>
            <strong>{player.name}</strong>
            <span className="muted">{meta.username}</span>
          </div>
          <span className="featured-likes">+{match.points} ♥</span>
        </header>
        <div className="featured-pair">
          <div className="featured-card term">{match.term}</div>
          <div className="featured-equals">=</div>
          <div className="featured-card">{match.definition}</div>
        </div>
        <footer>
          <button className="btn" onClick={() => speak([match.term, match.definition])}>
            🔊 Listen again
          </button>
          <button
            className="btn btn-cyan"
            disabled={match.pronunciationAwarded}
            onClick={() => socket.emit('host:award', { playerId: player.id })}
          >
            {match.pronunciationAwarded ? '🎤 Pronunciation +100 ✓' : '🎤 +100 pronunciation'}
          </button>
          <button className="btn btn-primary" onClick={() => socket.emit('host:continue')}>
            Continue ▶
          </button>
        </footer>
      </motion.article>
      <div className="featured-chibi">
        <Chibi animal={player.animal} state="happy" size={190} trending={player.streak >= 3} />
      </div>
    </motion.div>
  );
}
