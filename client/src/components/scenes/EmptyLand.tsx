import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { segmentEase } from '../../animations/constructionTimeline';

interface ScenePartProps {
  progressRef: React.MutableRefObject<number>;
}

export function EmptyLand({ progressRef }: ScenePartProps) {
  const contourGroupRef = useRef<THREE.Group>(null);
  const horizonRef = useRef<THREE.Mesh>(null);

  const contourLines = useMemo(() => {
    const radii = [16, 22, 28, 35, 43];
    return radii.map((radius, i) => {
      const pts: THREE.Vector3[] = [];
      const segments = 72;
      for (let s = 0; s <= segments; s++) {
        const a = (s / segments) * Math.PI * 2;
        const wobble = Math.sin(a * 3 + i) * 1.1 + Math.cos(a * 5 - i) * 0.6;
        const r = radius + wobble;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0.03 + i * 0.015, Math.sin(a) * r));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: '#c8a464', transparent: true, opacity: 0.22 });
      return new THREE.Line(geo, mat);
    });
  }, []);

  useFrame(() => {
    const p = progressRef.current;
    const landFade = segmentEase(p, 0.0, 0.08);
    if (contourGroupRef.current) {
      contourLines.forEach((line, idx) => {
        const mat = line.material as THREE.LineBasicMaterial;
        mat.opacity = 0.25 * landFade * (1 - idx * 0.12);
      });
    }
    if (horizonRef.current) {
      const mat = horizonRef.current.material as THREE.MeshStandardMaterial;
      mat.opacity = 0.45 + 0.55 * segmentEase(p, 0.2, 0.8);
    }
  });

  return (
    <group name="scene-empty-land">
      {/* Main architectural ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[68, 64]} />
        <meshStandardMaterial color="#141a16" roughness={0.94} metalness={0.05} />
      </mesh>

      {/* Subtle landscaped terrain grass plinth emerging in later stage */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 2]} receiveShadow>
        <circleGeometry args={[32, 48]} />
        <meshStandardMaterial color="#19231c" roughness={0.92} metalness={0.04} />
      </mesh>

      {/* Topographical survey contour lines */}
      <group ref={contourGroupRef}>
        {contourLines.map((lineObj, idx) => (
          <primitive key={idx} object={lineObj} />
        ))}
      </group>

      {/* Distant Western Ghats silhouette ring */}
      <mesh ref={horizonRef} position={[0, 2.2, -38]}>
        <cylinderGeometry args={[52, 58, 7, 48, 1, true, Math.PI * 0.65, Math.PI * 0.7]} />
        <meshStandardMaterial
          color="#131c17"
          roughness={1}
          side={THREE.BackSide}
          transparent
          opacity={0.7}
        />
      </mesh>
    </group>
  );
}
