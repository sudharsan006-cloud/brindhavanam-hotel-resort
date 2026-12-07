import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { staggeredProgress } from '../../animations/constructionTimeline';

interface ScenePartProps {
  progressRef: React.MutableRefObject<number>;
}

export function BuildingConstruction({ progressRef }: ScenePartProps) {
  const wallsRef = useRef<THREE.Group>(null);
  const balconiesRef = useRef<THREE.Group>(null);
  const porticoRoofRef = useRef<THREE.Group>(null);
  const mainRoofsRef = useRef<THREE.Group>(null);
  const villasRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const p = progressRef.current;

    const wallsT = staggeredProgress(p, 0.38, 0.46, 0, 3);
    const balcT = staggeredProgress(p, 0.40, 0.48, 1, 3);
    const roofT = staggeredProgress(p, 0.43, 0.50, 2, 3);

    if (wallsRef.current) {
      wallsRef.current.visible = wallsT > 0.01;
      wallsRef.current.children.forEach((child, i) => {
        const t = staggeredProgress(p, 0.38, 0.46, i, wallsRef.current!.children.length, 0.4);
        child.visible = t > 0.01;
        child.scale.y = Math.max(0.01, t);
      });
    }

    if (balconiesRef.current) {
      balconiesRef.current.visible = balcT > 0.01;
      balconiesRef.current.children.forEach((child, i) => {
        const t = staggeredProgress(p, 0.40, 0.48, i, balconiesRef.current!.children.length, 0.45);
        child.visible = t > 0.01;
        child.scale.z = Math.max(0.05, t);
      });
    }

    if (porticoRoofRef.current) {
      porticoRoofRef.current.visible = roofT > 0.01;
      porticoRoofRef.current.position.y = THREE.MathUtils.lerp(7.5, 5.85, roofT);
      porticoRoofRef.current.scale.setScalar(0.85 + 0.15 * roofT);
    }

    if (mainRoofsRef.current) {
      mainRoofsRef.current.visible = roofT > 0.01;
      mainRoofsRef.current.position.y = THREE.MathUtils.lerp(2.5, 0, roofT);
      mainRoofsRef.current.scale.y = Math.max(0.05, roofT);
    }

    if (villasRef.current) {
      const vt = staggeredProgress(p, 0.41, 0.50, 0, 2);
      villasRef.current.visible = vt > 0.01;
      villasRef.current.scale.y = Math.max(0.05, vt);
    }
  });

  return (
    <group name="scene-building-shape">
      {/* Architectural Stone Walls & Room Dividers */}
      <group ref={wallsRef}>
        {/* Central Atrium Rear Wall & Feature Cladding */}
        <mesh position={[0, 5.0, -5.9]} castShadow receiveShadow>
          <boxGeometry args={[12.8, 9.0, 0.4]} />
          <meshStandardMaterial color="#e6dfd1" roughness={0.82} />
        </mesh>
        {/* Central Side Wings & Partition Cores */}
        <mesh position={[-6.4, 5.0, -2.0]} castShadow receiveShadow>
          <boxGeometry args={[0.45, 9.0, 7.8]} />
          <meshStandardMaterial color="#ded6c7" roughness={0.82} />
        </mesh>
        <mesh position={[6.4, 5.0, -2.0]} castShadow receiveShadow>
          <boxGeometry args={[0.45, 9.0, 7.8]} />
          <meshStandardMaterial color="#ded6c7" roughness={0.82} />
        </mesh>
        {/* West Wing Core Wall & Suite Partitions */}
        <mesh position={[-12.6, 4.7, -4.1]} rotation={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.0, 8.6, 0.4]} />
          <meshStandardMaterial color="#e4ddd0" roughness={0.82} />
        </mesh>
        <mesh position={[-12.6, 4.7, -0.8]} rotation={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.35, 8.6, 6.8]} />
          <meshStandardMaterial color="#d8d0c1" roughness={0.82} />
        </mesh>
        {/* East Wing Core Wall & Suite Partitions */}
        <mesh position={[12.6, 4.7, -4.1]} rotation={[0, -0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.0, 8.6, 0.4]} />
          <meshStandardMaterial color="#e4ddd0" roughness={0.82} />
        </mesh>
        <mesh position={[12.6, 4.7, -0.8]} rotation={[0, -0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.35, 8.6, 6.8]} />
          <meshStandardMaterial color="#d8d0c1" roughness={0.82} />
        </mesh>
      </group>

      {/* Cantilevered Suite Balconies */}
      <group ref={balconiesRef}>
        <mesh position={[0, 3.6, 2.7]} castShadow receiveShadow>
          <boxGeometry args={[11.2, 0.22, 1.8]} />
          <meshStandardMaterial color="#c9bfae" roughness={0.78} />
        </mesh>
        <mesh position={[0, 6.7, 2.7]} castShadow receiveShadow>
          <boxGeometry args={[11.2, 0.22, 1.8]} />
          <meshStandardMaterial color="#c9bfae" roughness={0.78} />
        </mesh>
        <mesh position={[-12.5, 3.3, 3.3]} rotation={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.6, 0.2, 1.6]} />
          <meshStandardMaterial color="#c9bfae" roughness={0.78} />
        </mesh>
        <mesh position={[-12.5, 6.2, 3.3]} rotation={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.6, 0.2, 1.6]} />
          <meshStandardMaterial color="#c9bfae" roughness={0.78} />
        </mesh>
        <mesh position={[12.5, 3.3, 3.3]} rotation={[0, -0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.6, 0.2, 1.6]} />
          <meshStandardMaterial color="#c9bfae" roughness={0.78} />
        </mesh>
        <mesh position={[12.5, 6.2, 3.3]} rotation={[0, -0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.6, 0.2, 1.6]} />
          <meshStandardMaterial color="#c9bfae" roughness={0.78} />
        </mesh>
      </group>

      {/* Porte-Cochère Entrance Canopy */}
      <group ref={porticoRoofRef} position={[0, 5.85, 4.2]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[7.8, 0.36, 4.8]} />
          <meshStandardMaterial color="#2b3830" roughness={0.65} metalness={0.18} />
        </mesh>
        <mesh position={[0, -0.19, 0]}>
          <boxGeometry args={[7.2, 0.06, 4.3]} />
          <meshStandardMaterial color="#8d6241" roughness={0.72} />
        </mesh>
      </group>

      {/* Overhanging Tropical Modernist Roof Canopies */}
      <group ref={mainRoofsRef}>
        {/* Central Stepped Pavilion Roof */}
        <mesh position={[0, 9.85, -2]} castShadow receiveShadow>
          <boxGeometry args={[15.4, 0.38, 10.4]} />
          <meshStandardMaterial color="#222d26" roughness={0.7} metalness={0.15} />
        </mesh>
        <mesh position={[0, 10.65, -2]} castShadow>
          <boxGeometry args={[10.4, 0.72, 6.8]} />
          <meshStandardMaterial color="#2d3b32" roughness={0.65} metalness={0.15} />
        </mesh>
        <mesh position={[0, 11.2, -2]} castShadow>
          <boxGeometry args={[11.6, 0.28, 7.8]} />
          <meshStandardMaterial color="#1f2923" roughness={0.7} />
        </mesh>

        {/* West & East Wing Overhanging Roofs */}
        <mesh position={[-12.6, 9.2, -0.8]} rotation={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[11.8, 0.34, 8.8]} />
          <meshStandardMaterial color="#232e27" roughness={0.7} />
        </mesh>
        <mesh position={[12.6, 9.2, -0.8]} rotation={[0, -0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[11.8, 0.34, 8.8]} />
          <meshStandardMaterial color="#232e27" roughness={0.7} />
        </mesh>
      </group>

      {/* Courtyard Plunge Pool Villas */}
      <group ref={villasRef}>
        {([-12.5, 12.5] as const).map((vx, i) => (
          <group key={i} position={[vx, 0.28, 9.8]}>
            <mesh position={[0, 1.4, -0.4]} castShadow receiveShadow>
              <boxGeometry args={[4.2, 2.8, 3.4]} />
              <meshStandardMaterial color="#e5ded0" roughness={0.82} />
            </mesh>
            <mesh position={[0, 3.0, 0]} castShadow>
              <boxGeometry args={[5.4, 0.28, 5.2]} />
              <meshStandardMaterial color="#2a362e" roughness={0.68} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
