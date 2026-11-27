import type { GameState, Player } from '@brainwashed/shared';

export const currentPlayerId = (s: GameState) =>
  s.turnOrder.length ? s.turnOrder[s.currentTurn % s.turnOrder.length] : null;

export const playerById = (s: GameState, id: string | null | undefined): Player | undefined =>
  s.players.find((p) => p.id === id);

/** How many turns until this player plays (0 = now). */
export function turnsUntil(s: GameState, playerId: string): number {
  const n = s.turnOrder.length;
  const mine = s.turnOrder.indexOf(playerId);
  if (mine < 0 || n === 0) return -1;
  return (mine - (s.currentTurn % n) + n) % n;
}

/** Players in turn order starting with the current one. */
export function queue(s: GameState): Player[] {
  const n = s.turnOrder.length;
  return Array.from({ length: n }, (_, k) =>
    playerById(s, s.turnOrder[(s.currentTurn + k) % n]),
  ).filter((p): p is Player => Boolean(p));
}

export const pairsLeft = (s: GameState) => s.board.filter((c) => !c.matchedBy).length / 2;

/** Same order as the server: likes, then pairs found, then best streak. */
export function rankPlayers(players: Player[]): Player[] {
  return [...players].sort(
    (a, b) => b.likes - a.likes || b.pairsFound - a.pairsFound || b.bestStreak - a.bestStreak,
  );
}
