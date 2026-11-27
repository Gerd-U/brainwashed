import { AnimatePresence, motion } from 'framer-motion';
import type { Toast } from '../host/useNotifications';
import Avatar from './Avatar';
import { BellRing } from './icons';

/** Stack of phone-style notifications. */
export default function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            className={`toast toast--${t.kind}`}
            initial={{ opacity: 0, y: -30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 80 }}
          >
            {t.animal ? (
              <Avatar animal={t.animal} size={44} />
            ) : (
              <span className="toast-icon">
                <BellRing size={22} />
              </span>
            )}
            <div>
              <span className="toast-app">Brainwashed! · now</span>
              <p>{t.text}</p>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
