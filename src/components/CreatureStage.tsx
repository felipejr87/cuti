import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { CSSProperties, RefObject } from 'react';
import { computeBehavior } from '../lib/petBehavior';
import type { Behavior } from '../lib/petBehavior';
import { pickFlavorLine } from '../lib/stageFlavor';
import { playPlaceholderTone } from '../lib/placeholderSound';
import { slugify } from '../lib/slug';
import type { Reaction, ReactionKind } from '../lib/reaction';
import type { Pet } from '../lib/types';
import type { Action, PetStats } from '../lib/petStats';
import './CreatureStage.css';

// three.js é pesado (~1MB) — carrega só quando o Cuti tem espécie revelada,
// nunca no bundle inicial (importa pra PWA em conexão de celular).
const Creature3D = lazy(() => import('./Creature3D').then((m) => ({ default: m.Creature3D })));

const REACTION_TONE: Record<ReactionKind, number> = {
  tap: 523.25, // C5
  alimentar: 392.0, // G4
  brincar: 587.33, // D5
  limpar: 440.0, // A4
  descansar: 261.63, // C4
};

const REACTION_KEYFRAMES: Record<ReactionKind, { keyframes: Keyframe[]; duration: number }> = {
  tap: {
    keyframes: [
      { transform: 'scale(1)', composite: 'add' },
      { transform: 'scale(1.1)', composite: 'add' },
      { transform: 'scale(1)', composite: 'add' },
    ],
    duration: 300,
  },
  alimentar: {
    keyframes: [
      { transform: 'scaleY(1) scaleX(1)', composite: 'add' },
      { transform: 'scaleY(0.92) scaleX(1.05)', composite: 'add' },
      { transform: 'scaleY(1) scaleX(1)', composite: 'add' },
      { transform: 'scaleY(0.92) scaleX(1.05)', composite: 'add' },
      { transform: 'scaleY(1) scaleX(1)', composite: 'add' },
    ],
    duration: 900,
  },
  brincar: {
    keyframes: [
      { transform: 'translateY(0px)', composite: 'add' },
      { transform: 'translateY(-18px)', composite: 'add' },
      { transform: 'translateY(0px)', composite: 'add' },
      { transform: 'translateY(-10px)', composite: 'add' },
      { transform: 'translateY(0px)', composite: 'add' },
    ],
    duration: 800,
  },
  limpar: {
    keyframes: [
      { transform: 'rotate(0deg)', composite: 'add' },
      { transform: 'rotate(-10deg)', composite: 'add' },
      { transform: 'rotate(10deg)', composite: 'add' },
      { transform: 'rotate(-8deg)', composite: 'add' },
      { transform: 'rotate(8deg)', composite: 'add' },
      { transform: 'rotate(0deg)', composite: 'add' },
    ],
    duration: 700,
  },
  descansar: {
    keyframes: [
      { transform: 'scale(1) translateY(0px)', composite: 'add' },
      { transform: 'scale(0.95) translateY(6px)', composite: 'add' },
      { transform: 'scale(1) translateY(0px)', composite: 'add' },
    ],
    duration: 1200,
  },
};

const POSTURE_ROTATION: Record<Behavior['posture'], number> = {
  normal: 0,
  droopy: 4,
  slumped: 8,
};

function CreaturePortrait2D({
  speciesName,
  behavior,
  reaction,
}: {
  speciesName: string;
  behavior: Behavior;
  reaction: Reaction;
}) {
  const [broken, setBroken] = useState(false);
  const elementRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!reaction || !elementRef.current) return;
    const { keyframes, duration } = REACTION_KEYFRAMES[reaction.kind];
    elementRef.current.animate(keyframes, { duration, easing: 'ease-in-out' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reaction?.at]);

  const style = {
    '--idle-duration': `${2.4 / behavior.idleSpeedMultiplier}s`,
    '--posture-rotate': `${POSTURE_ROTATION[behavior.posture]}deg`,
    filter: `saturate(${1 - behavior.griminess * 0.5})`,
  } as CSSProperties;

  if (broken)
    return (
      <div ref={elementRef as RefObject<HTMLDivElement>} className="creature-portrait-fallback" style={style} />
    );
  return (
    <img
      ref={elementRef as RefObject<HTMLImageElement>}
      className="creature-portrait"
      style={style}
      src={`/species/${slugify(speciesName)}.png`}
      alt={speciesName}
      onError={() => setBroken(true)}
    />
  );
}

export function CreatureStage({
  pet,
  stats,
  actionTrigger,
}: {
  pet: Pet;
  stats: PetStats | null;
  actionTrigger: { action: Action; at: number } | null;
}) {
  const [reaction, setReaction] = useState<Reaction>(null);
  const [speech, setSpeech] = useState<string | null>(null);

  const behavior = computeBehavior(
    stats ?? { pet_id: pet.id, fome: 80, humor: 80, energia: 80, higiene: 80 },
  );

  useEffect(() => {
    if (!actionTrigger) return;
    playPlaceholderTone(REACTION_TONE[actionTrigger.action]);
    setReaction({ kind: actionTrigger.action, at: performance.now() / 1000 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionTrigger?.at]);

  function handleTap() {
    playPlaceholderTone(REACTION_TONE.tap);
    setReaction({ kind: 'tap', at: performance.now() / 1000 });
    const line = pickFlavorLine(pet.stage);
    if (line) {
      setSpeech(line);
      window.setTimeout(() => setSpeech(null), 2500);
    }
  }

  const speciesName = pet.species?.name;

  return (
    <div className="creature-stage" onClick={handleTap}>
      {behavior.criticalStats.length > 0 && <div className="creature-critical-alert" aria-hidden />}

      {speech && <div className="creature-speech">{speech}</div>}

      {speciesName ? (
        <Suspense fallback={<CreaturePortrait2D speciesName={speciesName} behavior={behavior} reaction={reaction} />}>
          <Creature3D
            slug={slugify(speciesName)}
            behavior={behavior}
            reaction={reaction}
            fallback={<CreaturePortrait2D speciesName={speciesName} behavior={behavior} reaction={reaction} />}
          />
        </Suspense>
      ) : (
        <div className="creature-egg-placeholder" />
      )}
    </div>
  );
}
