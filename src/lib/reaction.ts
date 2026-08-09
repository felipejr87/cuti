import type { Action } from './petStats';

export type ReactionKind = 'tap' | Action;

export type Reaction = { kind: ReactionKind; at: number } | null;

// Duração de cada reação em segundos — descansar fica mais longo de propósito
// (precisa ler como "deitou e ficou", não um flash rápido como as outras).
export const REACTION_DURATION: Record<ReactionKind, number> = {
  tap: 0.5,
  alimentar: 1.4,
  brincar: 1.6,
  limpar: 1.0,
  descansar: 4,
};

export const REACTION_EMOTE: Record<ReactionKind, string> = {
  tap: '💗',
  alimentar: '🍎',
  brincar: '😄',
  limpar: '🧼',
  descansar: '💤',
};
