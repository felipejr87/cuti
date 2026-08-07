import type { Action } from './petStats';

export type ReactionKind = 'tap' | Action;

export type Reaction = { kind: ReactionKind; at: number } | null;

export const REACTION_DURATION = 1.2; // segundos que a reação fica visível/audível
