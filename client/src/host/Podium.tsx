import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ANIMAL_BY_ID, type GameState } from '@brainwashed/shared';
import Avatar from '../components/Avatar';
import Chibi from '../components/chibi/Chibi';
import Logo from '../components/Logo';
import { playerById, rankPlayers } from '../lib/game';
import { safePlay, sounds } from '../lib/sound';
import { storage } from '../lib/storage';
import { downloadText } from '../lib/download';
import { resultsCsv } from '../lib/results';
import { Download, Heart, ListChecks, Trophy } from '../components/icons';

const PLACES = [
  { label: '2nd', height: 220, order: 0, rank: 1 },
  { label: '1st', height: 300, order: 1, rank: 0 },
  { label: '3rd', height: 160, order: 2, rank: 2 },
];

/** Final screen: animated top 3, table with everybody else and a recap of the game. */
export default function Podium({ state }: { state: GameState }) {
  const [tab, setTab] = useState<'podium' | 'recap'>('podium');
  const ranking = rankPlayers(state.players);

  useEffect(() => {
    safePlay(sounds.fanfare);
  }, []);

  const downloadResults = () =>
    downloadText(`brainwashed-${state.code}-results.csv`, resultsCsv(state));

  const newRoom = () => {
    storage.setHost(null);
    window.location.reload();
  };

  return (
    <main className="final">
      <header className="final-head">
        <Logo size="sm" />
        <div className="tabs">
          <button
            className={`chip ${tab === 'podium' ? 'on' : ''}`}
            onClick={() => setTab('podium')}
          >
            <Trophy size={18} /> Podium
          </button>
          <button className={`chip ${tab === 'recap' ? 'on' : ''}`} onClick={() => setTab('recap')}>
            <ListChecks size={18} /> Recap
          </button>
        </div>
        <button className="btn btn-cyan" onClick={downloadResults}>
          <Download size={18} /> Download results
        </button>
        <button className="btn" onClick={newRoom}>
          New room
        </button>
      </header>

      {tab === 'podium' ? (
        <div className="podium-layout">
          <div className="podium">
            {PLACES.map((place) => {
              const p = ranking[place.rank];
              if (!p) return <div key={place.label} className="podium-slot" />;
              const meta = ANIMAL_BY_ID[p.animal];
              const delay = 0.4 + (2 - place.rank) * 0.6;
              return (
                <div key={place.label} className="podium-slot">
                  <motion.div
                    className="podium-chibi"
                    initial={{ y: -200, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: delay + 0.4, type: 'spring', stiffness: 160, damping: 12 }}
                  >
                    <Chibi
                      animal={p.animal}
                      state="happy"
                      size={place.rank === 0 ? 200 : 160}
                      trending={place.rank === 0}
                    />
                    <strong>{p.name}</strong>
                    <span className="podium-likes">
                      <Heart size={18} fill="currentColor" /> {p.likes.toLocaleString('en-US')}
                    </span>
                  </motion.div>
                  <motion.div
                    className="podium-block"
                    style={{ ['--ring' as string]: meta.ui }}
                    initial={{ height: 0 }}
                    animate={{ height: place.height }}
                    transition={{ delay, duration: 0.7, ease: 'easeOut' }}
                  >
                    <span>{place.label}</span>
                  </motion.div>
                </div>
              );
            })}
          </div>

          <table className="ranking">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th>Likes</th>
                <th>Pairs</th>
                <th>Best streak</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((p, i) => (
                <tr key={p.id} className={i < 3 ? 'top' : ''}>
                  <td>{i + 1}</td>
                  <td className="ranking-player">
                    <Avatar animal={p.animal} size={40} />
                    {p.name}
                    <span className="muted small">{ANIMAL_BY_ID[p.animal].username}</span>
                  </td>
                  <td className="num">{p.likes.toLocaleString('en-US')}</td>
                  <td>{p.pairsFound}</td>
                  <td>{p.bestStreak}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="recap">
          {state.recap?.rounds.map((r) => (
            <section key={r.round} className="recap-round">
              <h3>
                Round {r.round} · {r.title}
              </h3>
              <ul>
                {r.pairs.map((pair) => {
                  const by = playerById(state, pair.matchedBy);
                  return (
                    <li key={pair.term}>
                      <strong>{pair.term}</strong>
                      <span>{pair.definition}</span>
                      <span className="recap-by">
                        {by ? (
                          <>
                            <Avatar animal={by.animal} size={26} /> {by.name}
                          </>
                        ) : (
                          '—'
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {!!state.recap?.questions.length && (
            <section className="recap-round recap-questions">
              <h3>Polls</h3>
              <ul>
                {state.recap.questions.map((q) => (
                  <li key={q.prompt}>
                    <strong>{q.prompt}</strong>
                    <div className="recap-bar">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${q.correctPct}%` }}
                        transition={{ duration: 0.8 }}
                      />
                    </div>
                    <span className="recap-by">
                      {q.correctPct}% correct · {q.answered} answers
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
