import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { segmentEase, staggeredProgress } from '../../animations/constructionTimeline';

interface ScenePartProps {
  progressRef: React.MutableRefObject<number>;
}

export function Foundation({ progressRef }: ScenePartProps) {
  const mainPodiumRef = useRef<THREE.Mesh>(null);
  const westPadRef = useRef<THREE.Mesh>(null);
  const eastPadRef = useRef<THREE.Mesh>(null);
  const entryStepsRef = useRef<THREE.Group>(null);
  const poolBasinRef = useRef<THREE.Group>(null);
  const villaPadsRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const p = progressRef.current;

    const podiumT = staggeredProgress(p, 0.16, 0.25, 0, 4);
    const wingsT = staggeredProgress(p, 0.16, 0.26, 1, 4);
    const poolT = staggeredProgress(p, 0.17, 0.26, 2, 4);
    const stepsT = staggeredProgress(p, 0.18, 0.26, 3, 4);

    if (mainPodiumRef.current) {
      mainPodiumRef.current.visible = podiumT > 0.01;
      mainPodiumRef.current.position.y = THREE.MathUtils.lerp(-0.9, 0.22, podiumT);
      mainPodiumRef.current.scale.y = Math.max(0.05, podiumT);
    }

    if (westPadRef.current && eastPadRef.current) {
      const visible = wingsT > 0.01;
      westPadRef.current.visible = visible;
      eastPadRef.current.visible = visible;
      const y = THREE.MathUtils.lerp(-0.8, 0.2, wingsT);
      westPadRef.current.position.y = y;
      eastPadRef.current.position.y = y;
      westPadRef.current.scale.y = Math.max(0.05, wingsT);
      eastPadRef.current.scale.y = Math.max(0.05, wingsT);
    }

    if (poolBasinRef.current) {
      poolBasinRef.current.visible = poolT > 0.01;
      poolBasinRef.current.position.y = THREE.MathUtils.lerp(-0.75, 0.06, poolT);
    }

    if (entryStepsRef.current) {
      entryStepsRef.current.visible = stepsT > 0.01;
      entryStepsRef.current.position.y = THREE.MathUtils.lerp(-0.6, 0, stepsT);
    }

    if (villaPadsRef.current) {
      villaPadsRef.current.visible = wingsT > 0.01;
      villaPadsRef.current.position.y = THREE.MathUtils.lerp(-0.6, 0.14, wingsT);
    }
  });

  return (
    <group name="scene-foundation">
      {/* Central Grand Plinth */}
      <mesh ref={mainPodiumRef} position={[0, 0.22, -2]} receiveShadow castShadow>
        <boxGeometry args={[14, 0.45, 9]} />
        <meshStandardMaterial color="#cfc6b8" roughness={0.85} metalness={0.05} />
      </mesh>

      {/* West & East Wing Plinths */}
      <mesh
        ref={westPadRef}
        position={[-12.6, 0.2, -0.8]}
        rotation={[0, 0.14, 0]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[10.8, 0.42, 7.6]} />
        <meshStandardMaterial color="#c8bfb0" roughness={0.86} metalness={0.05} />
      </mesh>

      <mesh
        ref={eastPadRef}
        position={[12.6, 0.2, -0.8]}
        rotation={[0, -0.14, 0]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[10.8, 0.42, 7.6]} />
        <meshStandardMaterial color="#c8bfb0" roughness={0.86} metalness={0.05} />
      </mesh>

      {/* Stepped Arrival Terrace & Porte-Cochère Plinth */}
      <group ref={entryStepsRef} position={[0, 0, 4.2]}>
        <mesh position={[0, 0.1, 0.4]} receiveShadow>
          <boxGeometry args={[8.6, 0.2, 5.2]} />
          <meshStandardMaterial color="#d8d1c4" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.24, -0.3]} receiveShadow>
          <boxGeometry args={[7.2, 0.18, 3.8]} />
          <meshStandardMaterial color="#e3dccf" roughness={0.8} />
        </mesh>
      </group>

      {/* Pool Basin Coping & Structural Deck */}
      <group ref={poolBasinRef} position={[0, 0.06, 12.2]}>
        {/* Outer travertine sun deck */}
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <boxGeometry args={[15.8, 0.14, 10.2]} />
          <meshStandardMaterial color="#d2c9ba" roughness={0.82} />
        </mesh>
        {/* Recessed stone basin */}
        <mesh position={[0, 0.12, 0]} receiveShadow>
          <boxGeometry args={[13.2, 0.06, 7.8]} />
          <meshStandardMaterial color="#2a464b" roughness={0.65} />
        </mesh>
      </group>

      {/* Private Villa Foundation Plinths */}
      <group ref={villaPadsRef}>
        <mesh position={[-12.5, 0, 9.8]} receiveShadow>
          <boxGeometry args={[5.2, 0.28, 5.2]} />
          <meshStandardMaterial color="#ccc3b4" roughness={0.85} />
        </mesh>
        <mesh position={[12.5, 0, 9.8]} receiveShadow>
          <boxGeometry args={[5.2, 0.28, 5.2]} />
          <meshStandardMaterial color="#ccc3b4" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}
