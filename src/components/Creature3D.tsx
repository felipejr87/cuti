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

function reactionOffset(reaction: Reaction, now: number) {
  if (!reaction) return null;
  const elapsed = now - reaction.at;
  if (elapsed < 0 || elapsed > REACTION_DURATION) return null;
  const p = 1 - elapsed / REACTION_DURATION; // 1 -> 0 ao longo da reação

  switch (reaction.kind) {
    case 'tap':
      return { scale: 1 + p * 0.08, posY: 0, rotX: 0, rotY: 0 };
    case 'alimentar':
      return { scale: 1, posY: 0, rotX: Math.sin(elapsed * 18) * 0.18 * p, rotY: 0 };
    case 'brincar':
      return { scale: 1, posY: Math.abs(Math.sin(elapsed * 10)) * 0.22 * p, rotX: 0, rotY: Math.sin(elapsed * 6) * 0.12 * p };
    case 'limpar':
      return { scale: 1, posY: 0, rotX: 0, rotY: Math.sin(elapsed * 30) * 0.22 * p };
    case 'descansar':
      return { scale: 1 - p * 0.06, posY: -p * 0.05, rotX: p * 0.15, rotY: 0 };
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
    group.rotation.z = Math.sin(t * 0.8) * 0.03 + POSTURE_TILT[behavior.posture];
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
