import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { staggeredProgress } from '../../animations/constructionTimeline';

interface ScenePartProps {
  progressRef: React.MutableRefObject<number>;
}

interface ColumnSpec {
  pos: [number, number, number];
  height: number;
  radius: number;
}

export function StructuralFrame({ progressRef }: ScenePartProps) {
  const columnsGroupRef = useRef<THREE.Group>(null);
  const slabsGroupRef = useRef<THREE.Group>(null);
  const beamsGroupRef = useRef<THREE.Group>(null);

  const columns: ColumnSpec[] = useMemo(() => {
    const list: ColumnSpec[] = [];
    // Central Pavilion double-height columns
    for (const x of [-6, -2.5, 2.5, 6]) {
      for (const z of [-5.8, -2, 1.8]) {
        list.push({ pos: [x, 0.45, z], height: 9.2, radius: 0.22 });
      }
    }
    // Porte-cochere grand arrival columns
    for (const x of [-2.8, 2.8]) {
      list.push({ pos: [x, 0.32, 5.8], height: 5.4, radius: 0.25 });
    }
    // West Wing columns (rotated frame handled via child group)
    for (const x of [-16.8, -12.6, -8.4]) {
      for (const z of [-3.8, 2.2]) {
        list.push({ pos: [x, 0.42, z], height: 8.6, radius: 0.19 });
      }
    }
    // East Wing columns
    for (const x of [8.4, 12.6, 16.8]) {
      for (const z of [-3.8, 2.2]) {
        list.push({ pos: [x, 0.42, z], height: 8.6, radius: 0.19 });
      }
    }
    return list;
  }, []);

  useFrame(() => {
    const p = progressRef.current;

    // Columns rise staggered from 0.26 to 0.34
    if (columnsGroupRef.current) {
      const children = columnsGroupRef.current.children;
      for (let i = 0; i < children.length; i++) {
        const t = staggeredProgress(p, 0.26, 0.34, i, children.length, 0.45);
        const mesh = children[i] as THREE.Mesh;
        const spec = columns[i];
        mesh.visible = t > 0.01;
        mesh.scale.y = Math.max(0.01, t);
        mesh.position.y = spec.pos[1] + (spec.height * t) / 2;
      }
    }

    // Floor slabs assemble level by level (0.29 - 0.38)
    if (slabsGroupRef.current) {
      const children = slabsGroupRef.current.children;
      for (let i = 0; i < children.length; i++) {
        const t = staggeredProgress(p, 0.29, 0.38, i, children.length, 0.55);
        const slab = children[i];
        slab.visible = t > 0.01;
        slab.scale.set(0.75 + 0.25 * t, Math.max(0.1, t), 0.75 + 0.25 * t);
      }
    }

    // Structural perimeter tie-beams (0.31 - 0.38)
    if (beamsGroupRef.current) {
      const children = beamsGroupRef.current.children;
      for (let i = 0; i < children.length; i++) {
        const t = staggeredProgress(p, 0.31, 0.38, i, children.length, 0.4);
        const beam = children[i];
        beam.visible = t > 0.01;
        beam.scale.x = Math.max(0.01, t);
      }
    }
  });

  return (
    <group name="scene-structural-frame">
      {/* Vertical Structural Columns */}
      <group ref={columnsGroupRef}>
        {columns.map((c, idx) => (
          <mesh key={idx} position={[c.pos[0], c.pos[1], c.pos[2]]} castShadow receiveShadow>
            <cylinderGeometry args={[c.radius, c.radius * 1.06, c.height, 12]} />
            <meshStandardMaterial color="#dcd5c9" roughness={0.65} metalness={0.12} />
          </mesh>
        ))}
      </group>

      {/* Multi-level Floor Slabs */}
      <group ref={slabsGroupRef}>
        {/* Central Level 2 & Level 3 */}
        <mesh position={[0, 3.6, -2]} castShadow receiveShadow>
          <boxGeometry args={[13.6, 0.28, 8.6]} />
          <meshStandardMaterial color="#d2cabe" roughness={0.75} />
        </mesh>
        <mesh position={[0, 6.7, -2]} castShadow receiveShadow>
          <boxGeometry args={[13.6, 0.28, 8.6]} />
          <meshStandardMaterial color="#d2cabe" roughness={0.75} />
        </mesh>
        {/* West Wing Slabs */}
        <mesh position={[-12.6, 3.3, -0.8]} rotation={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.4, 0.26, 7.4]} />
          <meshStandardMaterial color="#cec6ba" roughness={0.76} />
        </mesh>
        <mesh position={[-12.6, 6.2, -0.8]} rotation={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.4, 0.26, 7.4]} />
          <meshStandardMaterial color="#cec6ba" roughness={0.76} />
        </mesh>
        {/* East Wing Slabs */}
        <mesh position={[12.6, 3.3, -0.8]} rotation={[0, -0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.4, 0.26, 7.4]} />
          <meshStandardMaterial color="#cec6ba" roughness={0.76} />
        </mesh>
        <mesh position={[12.6, 6.2, -0.8]} rotation={[0, -0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.4, 0.26, 7.4]} />
          <meshStandardMaterial color="#cec6ba" roughness={0.76} />
        </mesh>
      </group>

      {/* Horizontal Structural Beams */}
      <group ref={beamsGroupRef}>
        <mesh position={[0, 9.5, 1.8]} castShadow>
          <boxGeometry args={[13.8, 0.32, 0.4]} />
          <meshStandardMaterial color="#bcae98" roughness={0.6} />
        </mesh>
        <mesh position={[0, 5.7, 5.8]} castShadow>
          <boxGeometry args={[6.4, 0.34, 0.45]} />
          <meshStandardMaterial color="#bcae98" roughness={0.6} />
        </mesh>
        <mesh position={[-12.6, 8.95, 2.2]} rotation={[0, 0.14, 0]} castShadow>
          <boxGeometry args={[10.5, 0.28, 0.36]} />
          <meshStandardMaterial color="#bcae98" roughness={0.6} />
        </mesh>
        <mesh position={[12.6, 8.95, 2.2]} rotation={[0, -0.14, 0]} castShadow>
          <boxGeometry args={[10.5, 0.28, 0.36]} />
          <meshStandardMaterial color="#bcae98" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}
