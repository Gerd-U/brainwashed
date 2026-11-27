/** Colors and shapes for the four answer options (A-D). */
export const OPTION_STYLES = [
  { color: '#a855f7', shape: '▲' },
  { color: '#ec4899', shape: '◆' },
  { color: '#22d3ee', shape: '●' },
  { color: '#f59e0b', shape: '■' },
] as const;

/** Deterministic shuffle per player and question, so it survives re-renders and reloads. */
export function shuffledOrder(n: number, seedText: string): number[] {
  let seed = 0;
  for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
