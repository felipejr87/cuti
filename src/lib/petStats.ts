export type PetStats = {
  pet_id: string;
  fome: number;
  humor: number;
  energia: number;
  higiene: number;
};

export type StatKey = 'fome' | 'humor' | 'energia' | 'higiene';

export type Action = 'alimentar' | 'brincar' | 'limpar' | 'descansar';

const ACTION_TO_STAT: Record<Action, StatKey> = {
  alimentar: 'fome',
  brincar: 'humor',
  limpar: 'higiene',
  descansar: 'energia',
};

const ACTION_AMOUNT: Record<Action, number> = {
  alimentar: 30,
  brincar: 25,
  limpar: 30,
  descansar: 25,
};

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}

export function applyAction(current: PetStats, action: Action): PetStats {
  const stat = ACTION_TO_STAT[action];
  return {
    ...current,
    [stat]: clamp(current[stat] + ACTION_AMOUNT[action]),
  };
}
