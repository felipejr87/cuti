import { Component, Suspense, useRef } from 'react';
import type { ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import type { Group } from 'three';
import type { Behavior } from '../lib/petBehavior';

const POSTURE_TILT: Record<Behavior['posture'], number> = {
  normal: 0,
  droopy: 0.12,
  slumped: 0.22,
};

function Model({ slug, behavior, tapSignal }: { slug: string; behavior: Behavior; tapSignal: number }) {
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
    group.position.y = Math.sin(t * 1.6) * bob;
    group.rotation.z = Math.sin(t * 0.8) * 0.03 + POSTURE_TILT[behavior.posture];
    group.rotation.x = POSTURE_TILT[behavior.posture] * 0.5;
    const tapBounce = tapSignal > 0 ? Math.max(0, 1 - (state.clock.elapsedTime - tapSignal) * 4) : 0;
    const scale = 1 + tapBounce * 0.08;
    group.scale.setScalar(scale);
  });

  return <primitive ref={groupRef} object={scene} />;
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
  tapSignal,
  fallback,
}: {
  slug: string;
  behavior: Behavior;
  tapSignal: number;
  fallback: ReactNode;
}) {
  return (
    <Creature3DBoundary fallback={fallback}>
      <Canvas camera={{ position: [0, 0.3, 3], fov: 40 }}>
        <ambientLight intensity={1.1} />
        <directionalLight position={[2, 3, 2]} intensity={1.2} />
        <Suspense fallback={null}>
          <Model slug={slug} behavior={behavior} tapSignal={tapSignal} />
        </Suspense>
      </Canvas>
    </Creature3DBoundary>
  );
}
