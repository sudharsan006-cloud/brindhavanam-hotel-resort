import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { segmentEase } from '../../animations/constructionTimeline';

interface ScenePartProps {
  progressRef: React.MutableRefObject<number>;
}

export function CompletedResort({ progressRef }: ScenePartProps) {
  const lotusHaloRef = useRef<THREE.Mesh>(null);
  const sunsetHorizonRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const p = progressRef.current;
    const completedT = segmentEase(p, 0.84, 0.96);

    if (lotusHaloRef.current) {
      lotusHaloRef.current.visible = completedT > 0.02;
      const mat = lotusHaloRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = completedT * (1.1 + Math.sin(clock.elapsedTime * 1.5) * 0.18);
      mat.opacity = completedT * 0.75;
    }

    if (sunsetHorizonRef.current) {
      sunsetHorizonRef.current.visible = completedT > 0.02;
      const mat = sunsetHorizonRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = completedT * 0.32;
    }
  });

  return (
    <group name="scene-completed-resort">
      {/* Glowing Courtyard Lotus Water Feature */}
      <mesh ref={lotusHaloRef} position={[0, 0.25, 12.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.1, 1.45, 40]} />
        <meshStandardMaterial
          color="#dfc38c"
          emissive="#ffca7a"
          emissiveIntensity={0}
          transparent
          opacity={0}
        />
      </mesh>

      {/* Golden Hour Horizon Atmosphere Band */}
      <mesh ref={sunsetHorizonRef} position={[0, 8, -46]}>
        <planeGeometry args={[130, 26]} />
        <meshBasicMaterial color="#d98d54" transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
