import { useRef } from 'react';
import { motion } from 'framer-motion';
import type { Card, Player } from '@brainwashed/shared';
import Chibi from './chibi/Chibi';
import { Heart, MessageCircle, Send } from './icons';

interface Props {
  card: Card;
  index: number;
  matchedColor?: string;
  lifted?: boolean;
  glow?: boolean;
  /** Who found this pair: their chibi face is shown in the corner. */
  matchedBy?: Player;
}

/** A board card shaped like a social media post. */
export default function PostCard({ card, index, matchedColor, lifted, glow, matchedBy }: Props) {
  const faceUp = Boolean(card.text);
  // Keep the last text so it does not vanish while the card turns back over.
  const last = useRef<Card>(card);
  if (card.text) last.current = card;
  const shown = last.current;

  return (
    <motion.div
      layout
      className={`post-card ${card.matchedBy ? 'matched' : ''} ${glow ? 'glow' : ''} ${faceUp ? 'up' : ''}`}
      style={{ ['--owner' as string]: matchedColor ?? 'transparent' }}
      animate={{ y: lifted ? -18 : 0, scale: lifted ? 1.06 : 1 }}
      transition={{ layout: { duration: 1.8, ease: 'easeInOut' }, default: { duration: 0.35 } }}
    >
      <motion.div
        className="post-inner"
        initial={false}
        animate={{ rotateY: faceUp ? 180 : 0 }}
        transition={{ duration: 0.55, ease: 'easeInOut' }}
      >
        <div className="post-face post-back">
          <span className="post-number">{index + 1}</span>
          <span className="post-logo">Brainwashed!</span>
        </div>
        <div className={`post-face post-front ${shown.side ?? ''}`}>
          <div className="post-header">
            <span className="post-dot" />
            <span>{shown.side === 'term' ? 'Word' : 'Meaning'}</span>
          </div>
          <p className={`post-text ${(shown.text?.length ?? 0) > 34 ? 'long' : ''}`}>
            {shown.text}
          </p>
          <div className="post-actions" aria-hidden>
            <Heart size={16} />
            <MessageCircle size={16} />
            <Send size={16} />
          </div>
          {card.matchedBy && matchedBy && (
            <span className="match-badge" title={`Matched by ${matchedBy.name}`}>
              <Chibi animal={matchedBy.animal} variant="head" size={30} state="happy" />
              <span className="sr-only">Matched by {matchedBy.name}</span>
            </span>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
