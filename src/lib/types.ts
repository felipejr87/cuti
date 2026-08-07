import type { Genome } from './genome';

export type Rarity = 'comum' | 'raro' | 'epico';

export type Species = {
  id: string;
  name: string;
  rarity: Rarity;
  base_traits: Genome;
};

export type Pet = {
  id: string;
  name: string;
  stage: string;
};
