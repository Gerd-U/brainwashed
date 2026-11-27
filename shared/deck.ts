export interface DeckPair {
  term: string;
  definition: string;
}

export interface DeckRound {
  title: string;
  /** Exactly 6 pairs -> 12 cards on a 4x3 board. */
  pairs: [DeckPair, DeckPair, DeckPair, DeckPair, DeckPair, DeckPair];
}

export interface DeckQuestion {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  followUp: string;
}

export interface Deck {
  id: string;
  title: string;
  rounds: DeckRound[];
  /** questions[i] is asked after round i + 1. */
  questions: DeckQuestion[];
}
