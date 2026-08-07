import type { Genome } from './genome';

export type Rarity = 'comum' | 'raro' | 'epico';

export type Stage = 'incubacao' | 'infancia' | 'adolescencia' | 'adulto' | 'idoso';

export type Species = {
  id: string;
  name: string;
  rarity: Rarity;
  base_traits: Genome;
};

export type Pet = {
  id: string;
  name: string;
  stage: Stage;
  created_at: string;
  bond_score: number;
  species: { name: string; rarity: Rarity } | null;
};
