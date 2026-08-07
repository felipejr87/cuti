import { lazy, Suspense, useState } from 'react';
import type { CSSProperties } from 'react';
import { computeBehavior } from '../lib/petBehavior';
import type { Behavior } from '../lib/petBehavior';
import { pickFlavorLine } from '../lib/stageFlavor';
import { playPlaceholderTone } from '../lib/placeholderSound';
import { slugify } from '../lib/slug';
import type { Pet } from '../lib/types';
import type { PetStats } from '../lib/petStats';
import './CreatureStage.css';

// three.js é pesado (~1MB) — carrega só quando o Cuti tem espécie revelada,
// nunca no bundle inicial (importa pra PWA em conexão de celular).
const Creature3D = lazy(() => import('./Creature3D').then((m) => ({ default: m.Creature3D })));

const TAP_TONE = 523.25; // C5 — reação curta ao toque, não é a mesma dos ovos

const POSTURE_ROTATION: Record<Behavior['posture'], number> = {
  normal: 0,
  droopy: 4,
  slumped: 8,
};

function CreaturePortrait2D({ speciesName, behavior }: { speciesName: string; behavior: Behavior }) {
  const [broken, setBroken] = useState(false);
  const style = {
    '--idle-duration': `${2.4 / behavior.idleSpeedMultiplier}s`,
    '--posture-rotate': `${POSTURE_ROTATION[behavior.posture]}deg`,
    filter: `saturate(${1 - behavior.griminess * 0.5})`,
  } as CSSProperties;

  if (broken) return <div className="creature-portrait-fallback" style={style} />;
  return (
    <img
      className="creature-portrait"
      style={style}
      src={`/species/${slugify(speciesName)}.png`}
      alt={speciesName}
      onError={() => setBroken(true)}
    />
  );
}

export function CreatureStage({ pet, stats }: { pet: Pet; stats: PetStats | null }) {
  const [tapSignal, setTapSignal] = useState(0);
  const [speech, setSpeech] = useState<string | null>(null);

  const behavior = computeBehavior(
    stats ?? { pet_id: pet.id, fome: 80, humor: 80, energia: 80, higiene: 80 },
  );

  function handleTap() {
    playPlaceholderTone(TAP_TONE);
    setTapSignal(performance.now() / 1000);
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
        <Suspense fallback={<CreaturePortrait2D speciesName={speciesName} behavior={behavior} />}>
          <Creature3D
            slug={slugify(speciesName)}
            behavior={behavior}
            tapSignal={tapSignal}
            fallback={<CreaturePortrait2D speciesName={speciesName} behavior={behavior} />}
          />
        </Suspense>
      ) : (
        <div className="creature-egg-placeholder" />
      )}
    </div>
  );
}
