import { Component, Suspense, useRef } from 'react';
import type { ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations, Environment, Bounds, Center } from '@react-three/drei';
import type { Group } from 'three';
import type { Behavior } from '../lib/petBehavior';
import type { Reaction } from '../lib/reaction';
import { REACTION_DURATION } from '../lib/reaction';

const POSTURE_TILT: Record<Behavior['posture'], number> = {
  normal: 0,
  droopy: 0.12,
  slumped: 0.22,
};

type Offset = { scale: number; posY: number; rotX: number; rotY: number; rotZ: number };

function reactionOffset(reaction: Reaction, now: number): Offset | null {
  if (!reaction) return null;
  const duration = REACTION_DURATION[reaction.kind];
  const elapsed = now - reaction.at;
  if (elapsed < 0 || elapsed > duration) return null;
  const p = 1 - elapsed / duration; // 1 -> 0 ao longo da reação

  switch (reaction.kind) {
    case 'tap':
      return { scale: 1 + p * 0.1, posY: 0, rotX: 0, rotY: Math.sin(elapsed * 20) * 0.08 * p, rotZ: 0 };
    case 'alimentar':
      // acena a cabeça pra frente/baixo repetidamente, como uma mordida
      return {
        scale: 1,
        posY: 0,
        rotX: Math.sin(elapsed * 14) * 0.22 * p + 0.1 * p,
        rotY: 0,
        rotZ: 0,
      };
    case 'brincar':
      // pulo animado com giro leve — a reação mais "divertida" das quatro
      return {
        scale: 1 + Math.abs(Math.sin(elapsed * 8)) * 0.06 * p,
        posY: Math.abs(Math.sin(elapsed * 9)) * 0.3 * p,
        rotX: 0,
        rotY: Math.sin(elapsed * 5) * 0.4 * p,
        rotZ: Math.sin(elapsed * 7) * 0.12 * p,
      };
    case 'limpar':
      return {
        scale: 1,
        posY: Math.abs(Math.sin(elapsed * 16)) * 0.05 * p,
        rotX: 0,
        rotY: Math.sin(elapsed * 26) * 0.26 * p,
        rotZ: 0,
      };
    case 'descansar': {
      // desce rápido até "deitado", segura a postura, e só volta a levantar
      // nos últimos instantes da janela — precisa ler como sono, não um blip
      const settleIn = Math.min(1, elapsed / 0.6);
      const wakeUp = elapsed > duration - 0.8 ? (elapsed - (duration - 0.8)) / 0.8 : 0;
      const amount = settleIn * (1 - wakeUp);
      return { scale: 1 - amount * 0.1, posY: -amount * 0.15, rotX: amount * 1.1, rotY: 0, rotZ: 0 };
    }
    default:
      return null;
  }
}

function Model({ slug, behavior, reaction }: { slug: string; behavior: Behavior; reaction: Reaction }) {
  const groupRef = useRef<Group>(null);
  const { scene, animations } = useGLTF(`/species/${slug}.glb`);
  const { actions } = useAnimations(animations, groupRef);

  const hasIdleClip = Boolean(actions.idle);

  useFrame((state) => {
    if (hasIdleClip) {
      actions.idle?.setEffectiveTimeScale(behavior.idleSpeedMultiplier).play();
      return;
    }
    const group = groupRef.current;
    if (!group) return;

    const t = state.clock.elapsedTime * behavior.idleSpeedMultiplier;
    const bob = behavior.reactive ? 0.06 : 0.03;
    const r = reactionOffset(reaction, state.clock.elapsedTime);

    group.position.y = Math.sin(t * 1.6) * bob + (r?.posY ?? 0);
    group.rotation.z = Math.sin(t * 0.8) * 0.03 + POSTURE_TILT[behavior.posture] + (r?.rotZ ?? 0);
    group.rotation.x = POSTURE_TILT[behavior.posture] * 0.5 + (r?.rotX ?? 0);
    group.rotation.y = r?.rotY ?? 0;
    group.scale.setScalar(r?.scale ?? 1);
  });

  return (
    <group ref={groupRef}>
      <primitive object={scene} />
    </group>
  );
}

class Creature3DBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Creature3D({
  slug,
  behavior,
  reaction,
  fallback,
}: {
  slug: string;
  behavior: Behavior;
  reaction: Reaction;
  fallback: ReactNode;
}) {
  return (
    <Creature3DBoundary fallback={fallback}>
      <Canvas camera={{ position: [0, 0.3, 3], fov: 40 }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[2, 3, 2]} intensity={2.2} />
        <directionalLight position={[-2, 1, -2]} intensity={0.5} />
        <Environment preset="city" />
        <Suspense fallback={null}>
          {/* Bounds enquadra a câmera pro tamanho real do modelo (escala de
              export de IA é imprevisível); Center corrige o pivot pra sempre
              ficar centralizado, mesmo que a malha não tenha origem em 0,0,0. */}
          <Bounds fit clip observe margin={1.4}>
            <Center>
              <Model slug={slug} behavior={behavior} reaction={reaction} />
            </Center>
          </Bounds>
        </Suspense>
      </Canvas>
    </Creature3DBoundary>
  );
}
