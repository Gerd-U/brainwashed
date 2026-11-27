import type { Deck, DeckPair, DeckQuestion, DeckRound } from './deck';

/**
 * CSV import/export for custom decks. Accepts a file or text pasted from Google Sheets
 * (tab separated) as well as comma or semicolon separated CSV.
 *   pairs:     cardA, cardB, round
 *   questions: afterRound, prompt, optionA, optionB, optionC, optionD, correct, followUp
 */

export const MIN_ROUNDS = 3;
export const MAX_ROUNDS = 5;
export const PAIRS_PER_ROUND = 6;
const MAX_CARD_LENGTH = 90;

export const PAIR_COLUMNS = ['cardA', 'cardB', 'round'] as const;
export const QUESTION_COLUMNS = [
  'afterRound',
  'prompt',
  'optionA',
  'optionB',
  'optionC',
  'optionD',
  'correct',
  'followUp',
] as const;

export interface CsvError {
  file: 'pairs' | 'questions';
  /** 1-based line number in the pasted text (the header is line 1); 0 = whole file. */
  row: number;
  message: string;
}

export type DeckImport = { ok: true; deck: Deck } | { ok: false; errors: CsvError[] };

/** Splits CSV/TSV text into rows of cells. Supports quoted cells with commas and newlines. */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const firstLine = clean.split('\n', 1)[0] ?? '';
  const sep = firstLine.includes('\t')
    ? '\t'
    : firstLine.includes(';') && !firstLine.includes(',')
      ? ';'
      : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim()));
}

/** Rows as objects keyed by header (case-insensitive), with their line number. */
function table<C extends string>(
  text: string,
  columns: readonly C[],
  file: CsvError['file'],
  errors: CsvError[],
): { line: number; cells: Record<C, string> }[] {
  const rows = parseCsv(text);
  if (rows.length === 0 || rows.every((r) => r.every((c) => !c))) {
    errors.push({ file, row: 0, message: 'The file is empty.' });
    return [];
  }
  const header = rows[0].map((h) => h.toLowerCase());
  const index = {} as Record<C, number>;
  const missing = columns.filter((c) => {
    index[c] = header.indexOf(c.toLowerCase());
    return index[c] < 0;
  });
  if (missing.length) {
    errors.push({
      file,
      row: 1,
      message: `Missing column(s): ${missing.join(', ')}. Expected: ${columns.join(', ')}.`,
    });
    return [];
  }
  return rows
    .slice(1)
    .map((r, i) => ({
      line: i + 2,
      cells: Object.fromEntries(columns.map((c) => [c, r[index[c]] ?? ''])) as Record<C, string>,
    }))
    .filter((r) => Object.values<string>(r.cells).some((v) => v));
}

export function importDeck(title: string, pairsText: string, questionsText: string): DeckImport {
  const errors: CsvError[] = [];
  const name = title.trim();
  if (!name) errors.push({ file: 'pairs', row: 0, message: 'Give the deck a name.' });

  /* ---- pairs ---- */
  const byRound = new Map<number, DeckPair[]>();
  for (const { line, cells } of table(pairsText, PAIR_COLUMNS, 'pairs', errors)) {
    const round = Number(cells.round);
    const problems: string[] = [];
    if (!cells.cardA) problems.push('cardA is empty');
    if (!cells.cardB) problems.push('cardB is empty');
    if (cells.cardA.length > MAX_CARD_LENGTH || cells.cardB.length > MAX_CARD_LENGTH)
      problems.push(`cards must have at most ${MAX_CARD_LENGTH} characters`);
    if (!Number.isInteger(round) || round < 1 || round > MAX_ROUNDS)
      problems.push(`round must be a number from 1 to ${MAX_ROUNDS} (got "${cells.round}")`);
    if (problems.length) {
      errors.push({ file: 'pairs', row: line, message: problems.join('; ') });
      continue;
    }
    byRound.set(round, [
      ...(byRound.get(round) ?? []),
      { term: cells.cardA, definition: cells.cardB },
    ]);
  }
  const roundNumbers = [...byRound.keys()].sort((a, b) => a - b);
  const count = roundNumbers.length;
  if (byRound.size || !errors.some((e) => e.file === 'pairs')) {
    if (count < MIN_ROUNDS || count > MAX_ROUNDS)
      errors.push({
        file: 'pairs',
        row: 0,
        message: `The deck needs ${MIN_ROUNDS} to ${MAX_ROUNDS} rounds (found ${count}).`,
      });
    roundNumbers.forEach((r, i) => {
      if (r !== i + 1)
        errors.push({
          file: 'pairs',
          row: 0,
          message: `Rounds must be numbered 1, 2, 3… (missing round ${i + 1}).`,
        });
    });
    for (const r of roundNumbers) {
      const n = byRound.get(r)!.length;
      if (n !== PAIRS_PER_ROUND)
        errors.push({
          file: 'pairs',
          row: 0,
          message: `Round ${r} has ${n} pairs; it needs exactly ${PAIRS_PER_ROUND}.`,
        });
    }
  }

  /* ---- questions: one after every round except the last ---- */
  const questions = new Map<number, DeckQuestion>();
  for (const { line, cells } of table(questionsText, QUESTION_COLUMNS, 'questions', errors)) {
    const after = Number(cells.afterRound);
    const correct = 'ABCD'.indexOf(cells.correct.toUpperCase());
    const options = [cells.optionA, cells.optionB, cells.optionC, cells.optionD];
    const problems: string[] = [];
    if (!Number.isInteger(after) || after < 1 || (count && after >= count))
      problems.push(
        `afterRound must be from 1 to ${Math.max(1, count - 1)} (got "${cells.afterRound}")`,
      );
    if (!cells.prompt) problems.push('prompt is empty');
    if (options.some((o) => !o)) problems.push('the four options are required');
    if (cells.correct.length !== 1 || correct < 0) problems.push('correct must be A, B, C or D');
    if (!cells.followUp) problems.push('followUp is empty');
    if (questions.has(after)) problems.push(`there is already a question after round ${after}`);
    if (problems.length) {
      errors.push({ file: 'questions', row: line, message: problems.join('; ') });
      continue;
    }
    questions.set(after, {
      prompt: cells.prompt,
      options: options as DeckQuestion['options'],
      correctIndex: correct as DeckQuestion['correctIndex'],
      followUp: cells.followUp,
    });
  }
  for (let r = 1; r < count; r++) {
    if (!questions.has(r) && !errors.some((e) => e.file === 'questions' && e.row !== 0))
      errors.push({ file: 'questions', row: 0, message: `Missing the question after round ${r}.` });
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    deck: {
      id: `custom-${Date.now().toString(36)}`,
      title: name,
      rounds: roundNumbers.map((r) => ({
        title: `Round ${r}`,
        pairs: byRound.get(r) as DeckRound['pairs'],
      })),
      questions: roundNumbers.slice(0, -1).map((r) => questions.get(r)!),
    },
  };
}

const cell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const line = (cells: (string | number)[]) => cells.map(cell).join(',');

/** The two CSV files of a deck, ready to edit and import again. */
export function exportDeck(deck: Deck): { pairs: string; questions: string } {
  const pairs = [
    line([...PAIR_COLUMNS]),
    ...deck.rounds.flatMap((r, i) => r.pairs.map((p) => line([p.term, p.definition, i + 1]))),
  ].join('\n');
  const questions = [
    line([...QUESTION_COLUMNS]),
    ...deck.questions.map((q, i) =>
      line([i + 1, q.prompt, ...q.options, 'ABCD'[q.correctIndex], q.followUp]),
    ),
  ].join('\n');
  return { pairs: pairs + '\n', questions: questions + '\n' };
}
