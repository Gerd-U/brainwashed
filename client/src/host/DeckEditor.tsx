import { useState } from 'react';
import { motion } from 'framer-motion';
import { exportDeck, importDeck, type CsvError, type Deck } from '@brainwashed/shared';
import { DEFAULT_DECK, decks } from '../lib/decks';
import { downloadText } from '../lib/download';
import { Download, X } from '../components/icons';

interface Props {
  selectedId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'deck';

/** Import decks from CSV or Google Sheets, preview them, pick one and download templates. */
export default function DeckEditor({ selectedId, onSelect, onClose }: Props) {
  const [list, setList] = useState(decks.all);
  const [title, setTitle] = useState('');
  const [pairs, setPairs] = useState('');
  const [questions, setQuestions] = useState('');
  const [errors, setErrors] = useState<CsvError[]>([]);
  const [preview, setPreview] = useState<Deck | null>(null);

  const selected = list.find((d) => d.id === selectedId) ?? DEFAULT_DECK;

  const readFile = (file: File | undefined, set: (text: string) => void) => {
    if (file) void file.text().then(set);
  };

  const check = () => {
    const res = importDeck(title, pairs, questions);
    if (res.ok) {
      setErrors([]);
      setPreview(res.deck);
    } else {
      setErrors(res.errors);
      setPreview(null);
    }
  };

  const save = () => {
    if (!preview) return;
    decks.save(preview);
    setList(decks.all());
    onSelect(preview.id);
    setPreview(null);
    setTitle('');
    setPairs('');
    setQuestions('');
  };

  const download = (deck: Deck) => {
    const csv = exportDeck(deck);
    downloadText(`${slug(deck.title)}-pairs.csv`, csv.pairs);
    downloadText(`${slug(deck.title)}-questions.csv`, csv.questions);
  };

  const shown = preview ?? selected;

  return (
    <motion.div
      className="overlay deck-editor-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="deck-editor">
        <header>
          <h2>Decks</h2>
          <button className="icon-btn" aria-label="Close" onClick={onClose}>
            <X size={22} />
          </button>
        </header>

        <div className="deck-columns">
          <section className="deck-list">
            <h3>Your decks</h3>
            <ul>
              {list.map((d) => (
                <li key={d.id} className={d.id === selectedId ? 'on' : ''}>
                  <button className="deck-pick" onClick={() => onSelect(d.id)}>
                    <strong>{d.title}</strong>
                    <span className="muted small">
                      {d.rounds.length} rounds{d.id === DEFAULT_DECK.id ? ' · default' : ''}
                    </span>
                  </button>
                  {d.id !== DEFAULT_DECK.id && (
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        decks.remove(d.id);
                        setList(decks.all());
                        if (d.id === selectedId) onSelect(DEFAULT_DECK.id);
                      }}
                    >
                      Delete
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <button className="btn" onClick={() => download(selected)}>
              <Download size={18} /> Download “{selected.title}” as CSV template
            </button>

            <h3>Import a deck</h3>
            <input
              className="input"
              placeholder="Deck name"
              value={title}
              maxLength={40}
              onChange={(e) => setTitle(e.target.value)}
            />
            <label className="label">
              Pairs · columns <code>cardA, cardB, round</code>
            </label>
            <textarea
              className="input csv-input"
              placeholder="Paste from Google Sheets or a CSV file"
              value={pairs}
              onChange={(e) => setPairs(e.target.value)}
            />
            <input
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={(e) => readFile(e.target.files?.[0], setPairs)}
            />
            <label className="label">
              Questions · columns{' '}
              <code>afterRound, prompt, optionA, optionB, optionC, optionD, correct, followUp</code>
            </label>
            <textarea
              className="input csv-input"
              placeholder="One question after each round except the last"
              value={questions}
              onChange={(e) => setQuestions(e.target.value)}
            />
            <input
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={(e) => readFile(e.target.files?.[0], setQuestions)}
            />
            <div className="panel-actions">
              <button className="btn" onClick={check}>
                Check
              </button>
              <button className="btn btn-primary" disabled={!preview} onClick={save}>
                Save and use
              </button>
            </div>
            {errors.length > 0 && (
              <ul className="csv-errors" role="alert">
                {errors.map((e, i) => (
                  <li key={i}>
                    <strong>
                      {e.file === 'pairs' ? 'Pairs' : 'Questions'}
                      {e.row ? `, row ${e.row}` : ''}:
                    </strong>{' '}
                    {e.message}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="deck-preview">
            <h3>
              {preview ? 'Preview: ' : ''}
              {shown.title}
            </h3>
            {shown.rounds.map((r, i) => (
              <div key={i} className="recap-round">
                <h4>
                  Round {i + 1} · {r.title}
                </h4>
                <ul>
                  {r.pairs.map((p) => (
                    <li key={p.term}>
                      <strong>{p.term}</strong>
                      <span>{p.definition}</span>
                    </li>
                  ))}
                </ul>
                {shown.questions[i] && (
                  <p className="muted small">
                    Then: {shown.questions[i].prompt} →{' '}
                    {shown.questions[i].options[shown.questions[i].correctIndex]}
                  </p>
                )}
              </div>
            ))}
          </section>
        </div>
      </div>
    </motion.div>
  );
}
