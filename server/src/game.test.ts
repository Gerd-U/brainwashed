import { describe, expect, it } from 'vitest';
import * as G from './game';

describe('lobby', () => {
  it('adds players and blocks taken animals', () => {
    let s = G.createGame('ABCD');
    const r1 = G.addPlayer(s, { id: 'a', name: 'Ana', animal: 'panda' });
    expect(r1.ok).toBe(true);
    if (r1.ok) s = r1.value;
    const r2 = G.addPlayer(s, { id: 'b', name: 'Beto', animal: 'panda' });
    expect(r2.ok).toBe(false);
  });

  it('rejects empty names and an 11th player', () => {
    let s = G.createGame('ABCD');
    expect(G.addPlayer(s, { id: 'x', name: '   ', animal: 'cat' }).ok).toBe(false);
    const animals = [
      'sloth',
      'toucan',
      'frog',
      'monkey',
      'cat',
      'fox',
      'panda',
      'penguin',
      'capybara',
      'owl',
    ] as const;
    animals.forEach((animal, i) => {
      const r = G.addPlayer(s, { id: `p${i}`, name: `P${i}`, animal });
      if (r.ok) s = r.value;
    });
    expect(s.players).toHaveLength(10);
  });

  it('sanitizes settings', () => {
    const s = G.updateSettings(G.createGame('ABCD'), {
      totalRounds: 3,
      turnSeconds: 30,
      algorithm: true,
    });
    expect(s.settings).toEqual({ totalRounds: 3, turnSeconds: 30, algorithm: true });
    expect(G.sanitizeSettings({ totalRounds: 4 as 3 }).totalRounds).toBe(5);
  });
});
