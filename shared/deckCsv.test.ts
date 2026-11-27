import { describe, expect, it } from 'vitest';
import { exportDeck, importDeck, parseCsv } from './deckCsv';
import { socialMediaDeck } from './decks/socialMedia';

const pairsCsv = (rounds: number, perRound = 6) =>
  [
    'cardA,cardB,round',
    ...Array.from({ length: rounds }, (_, r) =>
      Array.from({ length: perRound }, (_, p) => `Word ${r}-${p},Meaning ${r}-${p},${r + 1}`),
    ).flat(),
  ].join('\n');

const questionsCsv = (rounds: number) =>
  [
    'afterRound,prompt,optionA,optionB,optionC,optionD,correct,followUp',
    ...Array.from({ length: rounds - 1 }, (_, i) => `${i + 1},Q${i + 1}?,a,b,c,d,B,Talk ${i + 1}`),
  ].join('\n');

describe('parseCsv', () => {
  it('reads quoted cells, commas inside quotes and tabs from Google Sheets', () => {
    expect(parseCsv('a,b\n"x, y","say ""hi"""')).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
    ]);
    expect(parseCsv('cardA\tcardB\tround\nOne\tTwo\t1')).toEqual([
      ['cardA', 'cardB', 'round'],
      ['One', 'Two', '1'],
    ]);
  });
});

describe('importDeck', () => {
  it('accepts 3, 4 and 5 rounds of 6 pairs with their questions', () => {
    for (const n of [3, 4, 5]) {
      const res = importDeck('My deck', pairsCsv(n), questionsCsv(n));
      expect(res.ok).toBe(true);
      if (!res.ok) continue;
      expect(res.deck.rounds).toHaveLength(n);
      expect(res.deck.questions).toHaveLength(n - 1);
      expect(res.deck.questions[0].correctIndex).toBe(1);
    }
  });

  it('rejects too few or too many rounds', () => {
    const two = importDeck('x', pairsCsv(2), questionsCsv(2));
    expect(two.ok).toBe(false);
    if (!two.ok) expect(two.errors.some((e) => /3 to 5 rounds/.test(e.message))).toBe(true);
    const six = importDeck('x', pairsCsv(5) + '\nA,B,6', questionsCsv(5));
    expect(six.ok).toBe(false);
  });

  it('reports rounds without exactly 6 pairs', () => {
    const res = importDeck('x', pairsCsv(3, 5), questionsCsv(3));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.map((e) => e.message).join()).toMatch(/Round 1 has 5 pairs/);
  });

  it('gives the line number of a bad row', () => {
    const text = pairsCsv(3).replace('Word 0-2,Meaning 0-2,1', ',Meaning 0-2,x');
    const res = importDeck('x', text, questionsCsv(3));
    expect(res.ok).toBe(false);
    if (!res.ok) {
      const err = res.errors.find((e) => e.row === 4)!;
      expect(err.file).toBe('pairs');
      expect(err.message).toMatch(/cardA is empty/);
      expect(err.message).toMatch(/round must be/);
    }
  });

  it('reports missing columns and bad questions', () => {
    const cols = importDeck('x', 'front,back,round\na,b,1', questionsCsv(3));
    expect(cols.ok).toBe(false);
    if (!cols.ok) expect(cols.errors[0].message).toMatch(/Missing column\(s\): cardA, cardB/);

    const q = questionsCsv(3).replace('1,Q1?,a,b,c,d,B', '1,Q1?,a,b,c,d,E');
    const bad = importDeck('x', pairsCsv(3), q);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors.find((e) => e.file === 'questions')?.row).toBe(2);

    const missing = importDeck('x', pairsCsv(3), questionsCsv(2));
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.errors.at(-1)?.message).toMatch(/after round 2/);
  });

  it('round-trips the default deck through the CSV template', () => {
    const { pairs, questions } = exportDeck(socialMediaDeck);
    const res = importDeck(socialMediaDeck.title, pairs, questions);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.deck.rounds.map((r) => r.pairs)).toEqual(socialMediaDeck.rounds.map((r) => r.pairs));
    expect(res.deck.questions).toEqual(socialMediaDeck.questions);
  });
});
