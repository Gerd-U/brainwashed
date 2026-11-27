import type { AnimalId } from './types';

export interface AnimalMeta {
  id: AnimalId;
  name: string;
  username: string;
  /** Main body color. */
  color: string;
  /** Color used for borders, rings and highlights in the UI. */
  ui: string;
  accessory: string;
}

export const ANIMALS: AnimalMeta[] = [
  {
    id: 'sloth',
    name: 'Sloth',
    username: '@slow.sloth',
    color: '#7d8f4e',
    ui: '#9bbf5a',
    accessory: 'headphones',
  },
  {
    id: 'toucan',
    name: 'Toucan',
    username: '@toucan.tv',
    color: '#f28c28',
    ui: '#ffa53d',
    accessory: 'microphone',
  },
  {
    id: 'frog',
    name: 'Red frog',
    username: '@froggy.fit',
    color: '#e0383e',
    ui: '#ff5a5f',
    accessory: 'sweatband',
  },
  {
    id: 'monkey',
    name: 'Howler monkey',
    username: '@monkey.memes',
    color: '#8a5a3b',
    ui: '#c4874f',
    accessory: 'backwards cap',
  },
  {
    id: 'cat',
    name: 'Cat',
    username: '@cat.vibes',
    color: '#b9a3e3',
    ui: '#c9b2ff',
    accessory: 'sunglasses',
  },
  {
    id: 'fox',
    name: 'Fox',
    username: '@foxy.fashion',
    color: '#d9561f',
    ui: '#ff7a3d',
    accessory: 'scarf',
  },
  {
    id: 'panda',
    name: 'Panda',
    username: '@panda.eats',
    color: '#f4f4f4',
    ui: '#ffffff',
    accessory: 'chopsticks',
  },
  {
    id: 'penguin',
    name: 'Penguin',
    username: '@pingu.gamer',
    color: '#2f5fa8',
    ui: '#4f8dff',
    accessory: 'game controller',
  },
  {
    id: 'capybara',
    name: 'Capybara',
    username: '@capy.chill',
    color: '#c8a27a',
    ui: '#e3bf94',
    accessory: 'tangerine',
  },
  {
    id: 'owl',
    name: 'Owl',
    username: '@owl.news',
    color: '#6b4aa8',
    ui: '#a37bff',
    accessory: 'round glasses',
  },
  {
    id: 'raccoon',
    name: 'Raccoon',
    username: '@trash.panda.tv',
    color: '#8e909c',
    ui: '#b7bac6',
    accessory: 'bucket hat',
  },
];

export const ANIMAL_BY_ID: Record<AnimalId, AnimalMeta> = Object.fromEntries(
  ANIMALS.map((a) => [a.id, a]),
) as Record<AnimalId, AnimalMeta>;

export const ANIMAL_IDS = ANIMALS.map((a) => a.id);

export const MAX_PLAYERS = 10;
