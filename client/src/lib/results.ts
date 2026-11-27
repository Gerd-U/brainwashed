import { ANIMAL_BY_ID, type GameState } from '@brainwashed/shared';
import { rankPlayers } from './game';

const cell = (v: string | number) => {
  const s = String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/**
 * Final results as CSV, built in the browser: one row per player (ranking order) and one
 * column per poll with correct / wrong / no answer.
 */
export function resultsCsv(state: GameState): string {
  const questions = state.recap?.questions ?? [];
  const header = [
    'name',
    'animal',
    'likes',
    'pairsFound',
    'bestStreak',
    ...questions.map((q, i) => `Q${i + 1}: ${q.prompt}`),
  ];
  const rows = rankPlayers(state.players).map((p) => [
    p.name,
    ANIMAL_BY_ID[p.animal].name,
    p.likes,
    p.pairsFound,
    p.bestStreak,
    ...questions.map((q) => q.results?.[p.id] ?? 'no answer'),
  ]);
  return [header, ...rows].map((r) => r.map(cell).join(',')).join('\n') + '\n';
}
