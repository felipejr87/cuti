import type { PetStats, StatKey } from './petStats';

const CRITICAL_THRESHOLD = 15;

export type Posture = 'normal' | 'droopy' | 'slumped';

export type Behavior = {
  idleSpeedMultiplier: number;
  posture: Posture;
  reactive: boolean;
  griminess: number;
  criticalStats: StatKey[];
};

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function computeBehavior(stats: PetStats): Behavior {
  const posture: Posture = stats.energia < 30 ? 'slumped' : stats.fome < 30 ? 'droopy' : 'normal';

  const criticalStats: StatKey[] = (['fome', 'humor', 'energia', 'higiene'] as StatKey[]).filter(
    (key) => stats[key] < CRITICAL_THRESHOLD,
  );

  return {
    idleSpeedMultiplier: 0.4 + 0.6 * clamp01(stats.energia / 100),
    posture,
    reactive: stats.humor >= 40,
    griminess: clamp01((100 - stats.higiene) / 100),
    criticalStats,
  };
}
