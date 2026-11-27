import { socialMediaDeck, type Deck } from '@brainwashed/shared';

const DECKS_KEY = 'brainfeed.decks';
const SELECTED_KEY = 'brainfeed.deck.selected';

/** The built-in deck: always first, cannot be deleted. */
export const DEFAULT_DECK: Deck = socialMediaDeck;

function readCustom(): Deck[] {
  try {
    const list = JSON.parse(localStorage.getItem(DECKS_KEY) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export const decks = {
  all: (): Deck[] => [DEFAULT_DECK, ...readCustom()],
  get: (id: string | null) => decks.all().find((d) => d.id === id) ?? DEFAULT_DECK,
  save(deck: Deck) {
    const list = readCustom().filter((d) => d.id !== deck.id);
    localStorage.setItem(DECKS_KEY, JSON.stringify([...list, deck]));
  },
  remove(id: string) {
    if (id === DEFAULT_DECK.id) return;
    localStorage.setItem(DECKS_KEY, JSON.stringify(readCustom().filter((d) => d.id !== id)));
    if (decks.selectedId() === id) decks.select(DEFAULT_DECK.id);
  },
  selectedId: () => decks.get(localStorage.getItem(SELECTED_KEY)).id,
  select(id: string) {
    localStorage.setItem(SELECTED_KEY, id);
  },
};
